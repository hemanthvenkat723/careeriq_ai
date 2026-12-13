"""Resume parsing, NLP/Scikit-learn analysis, and optional LLM coaching service."""

from io import BytesIO
from pathlib import Path
import re
from typing import Dict, List, Tuple

from docx import Document
from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.resume import ResumeAnalysis
from app.models.user import User
from app.schemas.resume import ResumeAnalysisResponse, ResumeHistoryItem
from app.services.domain_catalog import (
    extract_skills_from_text,
    find_role_profile,
    normalize_skill_name,
)
from app.services.llm_client import request_structured_llm_json
from app.services.profile_service import get_or_create_profile

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}

SECTION_PATTERNS: Dict[str, re.Pattern[str]] = {
    "summary": re.compile(r"\b(summary|objective|profile|about me)\b", re.IGNORECASE),
    "education": re.compile(
        r"\b(education|university|college|b\.?tech|b\.?s\.?|b\.?e\.?|m\.?s\.?|gpa|cgpa|coursework)\b",
        re.IGNORECASE,
    ),
    "experience": re.compile(
        r"\b(experience|internship|internships|work history|employment)\b",
        re.IGNORECASE,
    ),
    "projects": re.compile(
        r"\b(projects|academic projects|personal projects|key projects)\b",
        re.IGNORECASE,
    ),
    "skills": re.compile(
        r"\b(skills|technical skills|technologies|tech stack|tools)\b",
        re.IGNORECASE,
    ),
    "certifications": re.compile(
        r"\b(certifications|certificates|achievements|awards|publications)\b",
        re.IGNORECASE,
    ),
}

ACTION_VERBS = {
    "architected",
    "automated",
    "built",
    "collaborated",
    "created",
    "delivered",
    "deployed",
    "designed",
    "developed",
    "engineered",
    "enhanced",
    "implemented",
    "improved",
    "increased",
    "integrated",
    "launched",
    "led",
    "optimized",
    "reduced",
    "refactored",
    "researched",
    "scaled",
    "tested",
}

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}")
LINK_RE = re.compile(r"(https?://\S+|github\.com/\S+|linkedin\.com/in/\S+)", re.IGNORECASE)
METRIC_RE = re.compile(
    r"(?:\b\d+(?:\.\d+)?\s*(?:%|x|ms|sec|seconds|users|requests|req/s|gb|mb|k|m)\b|\$\d+|\b\d+\+)",
    re.IGNORECASE,
)


def extract_text_from_upload(upload: UploadFile) -> Tuple[str, str]:
    """Validate and extract plain text from an uploaded PDF, DOCX, or TXT resume."""
    filename = Path(upload.filename or "resume.txt").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Please upload a PDF, DOCX, TXT, or MD file.",
        )

    raw_bytes = upload.file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume file exceeds the 5 MB size limit.",
        )
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    try:
        if ext == ".pdf":
            reader = PdfReader(BytesIO(raw_bytes))
            text = "\n".join((page.extract_text() or "") for page in reader.pages)
        elif ext == ".docx":
            doc = Document(BytesIO(raw_bytes))
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    row_text = " ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                    if row_text:
                        parts.append(row_text)
            text = "\n".join(parts)
        else:
            text = raw_bytes.decode("utf-8", errors="replace")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Could not extract text from {filename}: {exc}",
        ) from exc

    cleaned = _clean_resume_text(text)
    if len(cleaned) < 50:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Extracted text is too short (minimum 50 characters). Ensure the PDF/DOCX contains selectable text.",
        )
    return filename, cleaned


def _clean_resume_text(text: str) -> str:
    lines = [" ".join(line.split()) for line in text.splitlines()]
    return "\n".join(line for line in lines if line)


def _compute_role_match_score(
    resume_text: str, extracted_skills: List[str], target_role: str | None
) -> tuple[int | None, List[str]]:
    """Compute TF-IDF + skill overlap match against a target career role."""
    if not target_role or not target_role.strip():
        return None, []

    role = find_role_profile(target_role)
    if role is not None:
        role_corpus = " ".join(
            [
                role.title,
                role.description,
                *role.core_skills,
                *role.supporting_skills,
                *role.keywords,
            ]
        )
        required_skills = list(role.core_skills)
    else:
        role_corpus = target_role.strip()
        required_skills = extract_skills_from_text(target_role)

    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform([resume_text, role_corpus])
    tfidf_sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])

    extracted_lower = {s.lower() for s in extracted_skills}
    missing_core = [s for s in required_skills if s.lower() not in extracted_lower]

    if required_skills:
        overlap_ratio = (len(required_skills) - len(missing_core)) / len(required_skills)
        combined = 0.65 * overlap_ratio + 0.35 * min(1.0, tfidf_sim * 2.2)
    else:
        combined = min(1.0, tfidf_sim * 2.5)

    return round(max(0.0, min(1.0, combined)) * 100), missing_core


def _evaluate_resume_nlp(
    text: str, target_role: str | None
) -> dict:
    """Perform deterministic NLP + Scikit-learn evaluation of resume text."""
    words = re.findall(r"\b\w+\b", text)
    word_count = len(words)
    lowered_words = {w.lower() for w in words}

    has_email = bool(EMAIL_RE.search(text))
    has_phone = bool(PHONE_RE.search(text))
    has_link = bool(LINK_RE.search(text))

    contact_score = (45 if has_email else 0) + (25 if has_phone else 0) + (30 if has_link else 0)

    detected_sections: List[str] = []
    missing_sections: List[str] = []
    core_sections = ("summary", "education", "experience", "projects", "skills")
    for name, pattern in SECTION_PATTERNS.items():
        if pattern.search(text):
            detected_sections.append(name)
        elif name in core_sections:
            missing_sections.append(name)

    core_found = sum(1 for sec in core_sections if sec in detected_sections)
    structure_score = round((core_found / len(core_sections)) * 100)

    extracted_skills = extract_skills_from_text(text)
    skills_score = min(100, round((len(extracted_skills) / 10) * 100))

    verbs_found = sorted(lowered_words & ACTION_VERBS)
    metrics_found = METRIC_RE.findall(text)
    verb_component = min(60, len(verbs_found) * 10)
    metric_component = min(40, len(metrics_found) * 10)
    impact_score = min(100, verb_component + metric_component)

    if 250 <= word_count <= 900:
        readability_score = 100
    elif 150 <= word_count < 250 or 900 < word_count <= 1200:
        readability_score = 75
    elif 80 <= word_count < 150:
        readability_score = 50
    else:
        readability_score = 35

    section_scores = {
        "contact": contact_score,
        "structure": structure_score,
        "skills": skills_score,
        "impact": impact_score,
        "readability": readability_score,
    }

    overall_score = round(
        0.15 * contact_score
        + 0.25 * structure_score
        + 0.25 * skills_score
        + 0.25 * impact_score
        + 0.10 * readability_score
    )

    role_match_score, missing_role_skills = _compute_role_match_score(
        text, extracted_skills, target_role
    )

    strengths: List[str] = []
    improvements: List[str] = []

    if has_email and has_link:
        strengths.append("Includes professional contact details and portfolio/profile links.")
    elif not has_email or not has_link:
        missing_parts = []
        if not has_email:
            missing_parts.append("email address")
        if not has_phone:
            missing_parts.append("phone number")
        if not has_link:
            missing_parts.append("GitHub or LinkedIn URL")
        improvements.append(f"Add missing contact details: {', '.join(missing_parts)}.")

    if len(extracted_skills) >= 6:
        strengths.append(
            f"Strong technical keyword coverage with {len(extracted_skills)} recognized skills."
        )
    else:
        improvements.append(
            "List specific languages, frameworks, and tools in a dedicated Technical Skills section."
        )

    if len(verbs_found) >= 4:
        strengths.append(
            f"Uses action-oriented engineering verbs ({', '.join(verbs_found[:5])})."
        )
    else:
        improvements.append(
            "Start project and experience bullets with strong action verbs (e.g., Built, Designed, Optimized, Deployed)."
        )

    if len(metrics_found) >= 2:
        strengths.append(
            f"Demonstrates measurable impact with {len(metrics_found)} quantified metrics."
        )
    else:
        improvements.append(
            "Quantify bullet outcomes using metrics (e.g., latency reduced by 30%, 500+ users, 95% test coverage)."
        )

    if missing_sections:
        improvements.append(
            f"Include clear headings for missing core sections: {', '.join(missing_sections)}."
        )
    else:
        strengths.append("Contains all core student resume sections (Summary, Education, Experience, Projects, Skills).")

    if word_count < 200:
        improvements.append(
            f"Resume is brief ({word_count} words); expand project descriptions with architecture and outcomes."
        )
    elif word_count > 1100:
        improvements.append(
            f"Resume is lengthy ({word_count} words); tighten bullets to keep it concise for 1-page student screening."
        )

    if missing_role_skills:
        improvements.append(
            f"For {target_role}, consider highlighting or building experience in: {', '.join(missing_role_skills[:5])}."
        )

    if not strengths:
        strengths.append("Resume text parsed successfully and ready for iterative improvements.")

    role_note = (
        f" Target role alignment for '{target_role}' is {role_match_score}%."
        if role_match_score is not None and target_role
        else ""
    )
    summary_feedback = (
        f"Evaluated {word_count} words and identified {len(extracted_skills)} recognized skills "
        f"across {len(detected_sections)} resume sections (overall readiness score: {overall_score}/100)."
        f"{role_note}"
    )

    return {
        "word_count": word_count,
        "overall_score": overall_score,
        "role_match_score": role_match_score,
        "section_scores": section_scores,
        "extracted_skills": extracted_skills,
        "detected_sections": detected_sections,
        "missing_sections": missing_sections,
        "strengths": strengths,
        "improvements": improvements,
        "summary_feedback": summary_feedback,
    }


def _enrich_with_llm(
    settings: Settings,
    resume_text: str,
    target_role: str | None,
    nlp_result: dict,
) -> tuple[str, list[str], list[str], str]:
    """Optionally enhance coaching feedback using an external LLM if configured."""
    if not settings.llm_configured:
        return (
            "nlp_ml",
            nlp_result["strengths"],
            nlp_result["improvements"],
            nlp_result["summary_feedback"],
        )

    system_prompt = (
        "You are an expert student career coach and technical recruiter. "
        "Respond strictly with JSON containing keys: "
        "'summary_feedback' (string, 2-3 sentences), "
        "'strengths' (array of 2-4 concise strings), and "
        "'improvements' (array of 3-5 specific actionable strings). "
        "Base feedback strictly on the provided resume and metrics."
    )
    user_prompt = (
        f"Target role: {target_role or 'General Software/Tech Student'}\n"
        f"NLP score: {nlp_result['overall_score']}/100\n"
        f"Extracted skills: {', '.join(nlp_result['extracted_skills']) or 'None'}\n"
        f"Missing sections: {', '.join(nlp_result['missing_sections']) or 'None'}\n\n"
        f"Resume excerpt:\n{resume_text[:3500]}"
    )

    llm_data = request_structured_llm_json(settings, system_prompt, user_prompt)
    if not llm_data:
        return (
            "nlp_ml",
            nlp_result["strengths"],
            nlp_result["improvements"],
            nlp_result["summary_feedback"],
        )

    summary = str(llm_data.get("summary_feedback") or nlp_result["summary_feedback"]).strip()
    strengths = [
        str(item).strip()
        for item in (llm_data.get("strengths") or nlp_result["strengths"])
        if str(item).strip()
    ][:5]
    improvements = [
        str(item).strip()
        for item in (llm_data.get("improvements") or nlp_result["improvements"])
        if str(item).strip()
    ][:6]
    return "llm_assisted", strengths, improvements, summary


def analyze_and_save_resume(
    db: Session,
    user: User,
    settings: Settings,
    filename: str,
    resume_text: str,
    target_role: str | None = None,
    sync_skills_to_profile: bool = False,
) -> ResumeAnalysisResponse:
    """Run NLP/ML + optional LLM resume analysis, persist to SQLite, and return response."""
    cleaned_text = _clean_resume_text(resume_text)
    if len(cleaned_text) < 50:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Resume text must be at least 50 characters long.",
        )

    profile = get_or_create_profile(db, user)
    effective_target_role = (
        target_role.strip() if target_role and target_role.strip() else profile.target_role
    )

    nlp_result = _evaluate_resume_nlp(cleaned_text, effective_target_role)
    mode, strengths, improvements, summary_feedback = _enrich_with_llm(
        settings, cleaned_text, effective_target_role, nlp_result
    )

    record = ResumeAnalysis(
        user_id=user.id,
        filename=filename[:255],
        target_role=effective_target_role,
        word_count=nlp_result["word_count"],
        overall_score=nlp_result["overall_score"],
        role_match_score=nlp_result["role_match_score"],
        section_scores=nlp_result["section_scores"],
        extracted_skills=nlp_result["extracted_skills"],
        detected_sections=nlp_result["detected_sections"],
        missing_sections=nlp_result["missing_sections"],
        strengths=strengths,
        improvements=improvements,
        analysis_mode=mode,
        summary_feedback=summary_feedback,
        raw_text_preview=cleaned_text[:1200],
    )
    db.add(record)

    if sync_skills_to_profile and nlp_result["extracted_skills"]:
        merged: List[str] = []
        seen: set[str] = set()
        for skill in [*(profile.skills or []), *nlp_result["extracted_skills"]]:
            canonical = normalize_skill_name(skill)
            if canonical and canonical.lower() not in seen:
                seen.add(canonical.lower())
                merged.append(canonical)
        profile.skills = merged[:30]
        db.add(profile)

    db.commit()
    db.refresh(record)
    return to_resume_response(record)


def to_resume_response(record: ResumeAnalysis) -> ResumeAnalysisResponse:
    """Convert a ResumeAnalysis ORM record to its Pydantic response schema."""
    return ResumeAnalysisResponse(
        id=record.id,
        filename=record.filename,
        target_role=record.target_role,
        word_count=record.word_count,
        overall_score=record.overall_score,
        role_match_score=record.role_match_score,
        section_scores=dict(record.section_scores or {}),
        extracted_skills=list(record.extracted_skills or []),
        detected_sections=list(record.detected_sections or []),
        missing_sections=list(record.missing_sections or []),
        strengths=list(record.strengths or []),
        improvements=list(record.improvements or []),
        analysis_mode=record.analysis_mode,  # type: ignore[arg-type]
        summary_feedback=record.summary_feedback,
        raw_text_preview=record.raw_text_preview,
        created_at=record.created_at,
    )


def list_resume_history(db: Session, user: User) -> List[ResumeHistoryItem]:
    """Return all past resume analyses for the authenticated user, newest first."""
    records = db.scalars(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.user_id == user.id)
        .order_by(desc(ResumeAnalysis.created_at), desc(ResumeAnalysis.id))
    ).all()
    return [
        ResumeHistoryItem(
            id=rec.id,
            filename=rec.filename,
            target_role=rec.target_role,
            overall_score=rec.overall_score,
            role_match_score=rec.role_match_score,
            analysis_mode=rec.analysis_mode,  # type: ignore[arg-type]
            extracted_skills_count=len(rec.extracted_skills or []),
            created_at=rec.created_at,
        )
        for rec in records
    ]


def get_resume_analysis(
    db: Session, user: User, analysis_id: int
) -> ResumeAnalysisResponse:
    """Fetch a single resume analysis owned by the current user."""
    record = db.scalar(
        select(ResumeAnalysis).where(
            ResumeAnalysis.id == analysis_id,
            ResumeAnalysis.user_id == user.id,
        )
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume analysis not found.",
        )
    return to_resume_response(record)


def delete_resume_analysis(db: Session, user: User, analysis_id: int) -> None:
    """Delete a resume analysis owned by the current user."""
    record = db.scalar(
        select(ResumeAnalysis).where(
            ResumeAnalysis.id == analysis_id,
            ResumeAnalysis.user_id == user.id,
        )
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume analysis not found.",
        )
    db.delete(record)
    db.commit()

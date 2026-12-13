"""Career Recommendation Engine using Scikit-learn TF-IDF and skill matching."""

from typing import List, Tuple

from fastapi import HTTPException, status
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.career import CareerRecommendationRun
from app.models.resume import ResumeAnalysis
from app.models.user import User
from app.schemas.career import (
    CareerMatchItem,
    CareerRecommendationRequest,
    CareerRecommendationResponse,
    CareerRoleInfo,
)
from app.services.domain_catalog import (
    CAREER_ROLES,
    RoleProfile,
    normalize_skill_name,
)
from app.services.profile_service import get_or_create_profile


def merge_unique_skills(*skill_lists: List[str] | None) -> List[str]:
    """Normalize and deduplicate skills across profile, resume, and request inputs."""
    merged: List[str] = []
    seen: set[str] = set()
    for group in skill_lists:
        if not group:
            continue
        for raw in group:
            canonical = normalize_skill_name(raw)
            if canonical and canonical.lower() not in seen:
                seen.add(canonical.lower())
                merged.append(canonical)
    return merged


def gather_student_context(
    db: Session,
    user: User,
    include_latest_resume: bool = True,
    extra_skills: List[str] | None = None,
    extra_interests: List[str] | None = None,
) -> Tuple[List[str], List[str], ResumeAnalysis | None, str]:
    """Collect consolidated skills, interests, latest resume, and text corpus for a student."""
    profile = get_or_create_profile(db, user)
    latest_resume: ResumeAnalysis | None = None
    if include_latest_resume:
        latest_resume = db.scalar(
            select(ResumeAnalysis)
            .where(ResumeAnalysis.user_id == user.id)
            .order_by(desc(ResumeAnalysis.created_at), desc(ResumeAnalysis.id))
        )

    skills = merge_unique_skills(
        profile.skills,
        latest_resume.extracted_skills if latest_resume else None,
        extra_skills,
    )

    interests: List[str] = []
    seen_interests: set[str] = set()
    for raw in [*(profile.interests or []), *(extra_interests or [])]:
        cleaned = " ".join(raw.split())
        if cleaned and cleaned.lower() not in seen_interests:
            seen_interests.add(cleaned.lower())
            interests.append(cleaned)

    text_parts = [
        profile.degree or "",
        profile.major or "",
        profile.target_role or "",
        profile.bio or "",
        " ".join(skills),
        " ".join(interests),
        latest_resume.raw_text_preview if latest_resume else "",
    ]
    student_corpus = " ".join(part for part in text_parts if part).strip() or "student software technology"
    return skills, interests, latest_resume, student_corpus


def list_catalog_roles() -> List[CareerRoleInfo]:
    """Return all structured career role profiles from the shared domain catalog."""
    return [
        CareerRoleInfo(
            id=role.id,
            title=role.title,
            category=role.category,
            description=role.description,
            core_skills=list(role.core_skills),
            supporting_skills=list(role.supporting_skills),
        )
        for role in CAREER_ROLES
    ]


def _role_corpus(role: RoleProfile) -> str:
    return " ".join(
        [
            role.title,
            role.category,
            role.description,
            *role.core_skills,
            *role.supporting_skills,
            *role.keywords,
        ]
    )


def generate_career_recommendations(
    db: Session,
    user: User,
    settings: Settings,  # reserved for optional future LLM rationale extension
    payload: CareerRecommendationRequest,
) -> CareerRecommendationResponse:
    """Rank career paths using Scikit-learn TF-IDF similarity and competency coverage."""
    _ = settings
    skills, interests, latest_resume, student_corpus = gather_student_context(
        db=db,
        user=user,
        include_latest_resume=payload.include_latest_resume,
        extra_skills=payload.additional_skills,
        extra_interests=payload.interests,
    )

    candidate_roles = list(CAREER_ROLES)
    if payload.preferred_category and payload.preferred_category.strip():
        cat_filter = payload.preferred_category.strip().lower()
        filtered = [r for r in candidate_roles if cat_filter in r.category.lower()]
        if filtered:
            candidate_roles = filtered

    role_corpora = [_role_corpus(role) for role in candidate_roles]
    vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
    matrix = vectorizer.fit_transform([student_corpus, *role_corpora])
    similarities = cosine_similarity(matrix[0:1], matrix[1:])[0]

    skill_lower = {s.lower() for s in skills}
    interest_text = " ".join(interests).lower()
    profile = get_or_create_profile(db, user)
    target_lower = (profile.target_role or "").lower()

    ranked: List[CareerMatchItem] = []
    for idx, role in enumerate(candidate_roles):
        matched_core = [s for s in role.core_skills if s.lower() in skill_lower]
        missing_core = [s for s in role.core_skills if s.lower() not in skill_lower]
        matched_support = [s for s in role.supporting_skills if s.lower() in skill_lower]
        missing_support = [s for s in role.supporting_skills if s.lower() not in skill_lower]

        core_ratio = len(matched_core) / len(role.core_skills) if role.core_skills else 0.0
        support_ratio = (
            len(matched_support) / len(role.supporting_skills)
            if role.supporting_skills
            else 0.0
        )
        semantic_raw = float(similarities[idx])
        semantic_norm = min(1.0, semantic_raw * 2.4)

        keyword_hits = sum(
            1
            for kw in [*role.keywords, role.title.lower(), role.category.lower()]
            if kw in interest_text or kw in target_lower
        )
        interest_score = min(1.0, keyword_hits / 3.0)

        # If student has no skills/interests yet, TF-IDF over major/bio still differentiates cleanly
        overall_ratio = (
            0.50 * core_ratio
            + 0.15 * support_ratio
            + 0.25 * semantic_norm
            + 0.10 * interest_score
        )
        match_score = round(max(0.0, min(1.0, overall_ratio)) * 100)

        if match_score >= 65:
            tier = "Strong Fit"
        elif match_score >= 35:
            tier = "Emerging Fit"
        else:
            tier = "Foundational"

        matched_all = matched_core + matched_support
        if matched_all:
            why = (
                f"Matches {len(matched_core)}/{len(role.core_skills)} core skills "
                f"({', '.join(matched_all[:4])}) with {round(semantic_norm * 100)}% profile alignment."
            )
        else:
            why = (
                f"Recommended as an exploratory path based on your academic profile "
                f"({round(semantic_norm * 100)}% semantic alignment); start by building {role.core_skills[0]}."
            )

        ranked.append(
            CareerMatchItem(
                role_id=role.id,
                title=role.title,
                category=role.category,
                description=role.description,
                match_score=match_score,
                readiness_tier=tier,  # type: ignore[arg-type]
                core_skill_match_percent=round(core_ratio * 100),
                semantic_similarity_percent=round(semantic_norm * 100),
                matched_skills=matched_all,
                missing_core_skills=missing_core,
                missing_supporting_skills=missing_support,
                why_recommended=why,
                sample_projects=list(role.sample_projects),
            )
        )

    ranked.sort(key=lambda item: (item.match_score, item.core_skill_match_percent), reverse=True)
    top_items = ranked[: payload.top_n]

    run = CareerRecommendationRun(
        user_id=user.id,
        input_skills=skills,
        input_interests=interests,
        recommendations=[item.model_dump() for item in top_items],
        top_role_title=top_items[0].title if top_items else None,
        top_match_score=top_items[0].match_score if top_items else 0,
        analysis_mode="nlp_ml",
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    return CareerRecommendationResponse(
        id=run.id,
        input_skills=skills,
        input_interests=interests,
        used_resume_filename=latest_resume.filename if latest_resume else None,
        analysis_mode="nlp_ml",
        recommendations=top_items,
        created_at=run.created_at,
    )


def get_latest_recommendation_run(
    db: Session, user: User
) -> CareerRecommendationResponse:
    """Return the student's most recent CareerRecommendationRun."""
    run = db.scalar(
        select(CareerRecommendationRun)
        .where(CareerRecommendationRun.user_id == user.id)
        .order_by(desc(CareerRecommendationRun.created_at), desc(CareerRecommendationRun.id))
    )
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No career recommendation runs found yet.",
        )

    return CareerRecommendationResponse(
        id=run.id,
        input_skills=list(run.input_skills or []),
        input_interests=list(run.input_interests or []),
        used_resume_filename=None,
        analysis_mode=run.analysis_mode,  # type: ignore[arg-type]
        recommendations=[CareerMatchItem(**item) for item in (run.recommendations or [])],
        created_at=run.created_at,
    )

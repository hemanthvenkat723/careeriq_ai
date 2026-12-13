"""AI Interview Preparation Assistant service with NLP/TF-IDF rubric evaluation."""

from datetime import datetime, timezone
import re
from typing import Dict, List, Tuple

from fastapi import HTTPException, status
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.learning import InterviewSession, InterviewTurn
from app.models.user import User
from app.schemas.interview import (
    InterviewAnswerRequest,
    InterviewSessionResponse,
    InterviewStartRequest,
    InterviewTurnResponse,
)
from app.services.domain_catalog import find_role_profile
from app.services.llm_client import request_structured_llm_json
from app.services.profile_service import get_or_create_profile

SKILL_QUESTION_BANK: Dict[str, Tuple[str, List[str]]] = {
    "Python": (
        "Explain how you structure a maintainable Python service—covering virtual environments, type hints, error handling, and testing.",
        ["virtual environment", "type hints", "exception", "pytest", "modular", "dependencies"],
    ),
    "SQL": (
        "How do you optimize a slow SQL query joining large tables, and what is the difference between INNER JOIN and LEFT JOIN?",
        ["index", "explain", "inner join", "left join", "foreign key", "filter", "scan"],
    ),
    "PostgreSQL": (
        "Describe how database transactions, indexes, and schema constraints protect data integrity in PostgreSQL.",
        ["acid", "transaction", "index", "constraint", "foreign key", "rollback"],
    ),
    "React": (
        "How do you manage component state, side effects, and API loading/error states cleanly in a React application?",
        ["useState", "useEffect", "props", "loading", "error", "component", "re-render"],
    ),
    "JavaScript": (
        "Explain asynchronous programming in JavaScript using Promises and async/await, including how you handle rejected requests.",
        ["promise", "async", "await", "try", "catch", "event loop", "fetch"],
    ),
    "TypeScript": (
        "What practical bugs does TypeScript prevent compared to plain JavaScript, and when do you use interfaces vs union types?",
        ["type safety", "interface", "union", "compile", "autocomplete", "null"],
    ),
    "FastAPI": (
        "Walk through how FastAPI validates incoming payloads, handles dependencies, and returns consistent HTTP error responses.",
        ["pydantic", "depends", "validation", "status code", "openapi", "router"],
    ),
    "REST APIs": (
        "How do you design a secure, versioned REST API including authentication, HTTP status codes, and input validation?",
        ["status code", "401", "422", "jwt", "validation", "endpoint", "idempotent"],
    ),
    "Node.js": (
        "How does the Node.js event loop handle concurrent I/O requests, and what precautions prevent blocking it?",
        ["event loop", "non-blocking", "async", "callback", "cpu", "stream"],
    ),
    "Docker": (
        "Why do teams containerize applications with Docker, and how do you keep container images small and reproducible?",
        ["container", "dockerfile", "image", "multi-stage", "environment", "port"],
    ),
    "Machine Learning": (
        "How do you prevent data leakage and choose evaluation metrics when training a classification model on imbalanced data?",
        ["train-test split", "cross-validation", "precision", "recall", "f1", "leakage", "overfitting"],
    ),
    "Scikit-learn": (
        "Explain why you wrap preprocessing steps like TF-IDF or scaling inside a Scikit-learn Pipeline before cross-validation.",
        ["pipeline", "fit", "transform", "leakage", "cross-validation", "tfidf"],
    ),
    "Pandas": (
        "How do you handle missing values, duplicate rows, and memory efficiency when cleaning a tabular dataset in Pandas?",
        ["dropna", "fillna", "groupby", "merge", "dtype", "null"],
    ),
    "NLP": (
        "Compare TF-IDF keyword representations with LLM embeddings or prompts—when is each approach most appropriate?",
        ["tfidf", "token", "cosine similarity", "embedding", "latency", "fallback", "cost"],
    ),
    "Linux": (
        "How would you diagnose a backend service that is running slowly or failing to bind a port on a Linux server?",
        ["logs", "ps", "port", "cpu", "memory", "permissions", "systemd"],
    ),
    "CI/CD": (
        "What checks should run in an automated CI pipeline before merging code to main, and why?",
        ["lint", "unit test", "build", "pull request", "automated", "rollback"],
    ),
    "Cybersecurity": (
        "How do you protect a web API against injection attacks, broken authentication, and leaked secrets?",
        ["parameterized", "orm", "hash", "jwt", "environment", "validation", "owasp"],
    ),
}

BEHAVIORAL_QUESTIONS: List[Tuple[str, List[str]]] = [
    (
        "Tell me about a challenging technical bug or integration issue you encountered in a project and how you resolved it.",
        ["situation", "problem", "debug", "root cause", "fix", "tested", "result", "learned"],
    ),
    (
        "Describe a time you had to learn an unfamiliar technology quickly to meet a deadline. How did you approach it?",
        ["goal", "documentation", "prototype", "iterated", "delivered", "outcome", "deadline"],
    ),
    (
        "Tell me about a team project where there was a disagreement on architecture or priorities. How did you handle it?",
        ["team", "trade-off", "listened", "compromise", "decision", "outcome"],
    ),
]

BEHAVIORAL_CUE_WORDS = {
    "situation",
    "context",
    "task",
    "goal",
    "built",
    "implemented",
    "debugged",
    "resolved",
    "designed",
    "collaborated",
    "tested",
    "result",
    "improved",
    "reduced",
    "learned",
    "delivered",
}

REASONING_CUES = (
    "because",
    "therefore",
    "for example",
    "such as",
    "trade-off",
    "whereas",
    "compared to",
    "prevent",
    "ensure",
    "measure",
)


def _generate_questions(
    target_role: str,
    interview_type: str,
    difficulty: str,
    question_count: int,
) -> List[dict]:
    """Generate role-grounded technical and behavioral questions."""
    role = find_role_profile(target_role)
    role_skills = list(role.core_skills) if role else ["Python", "SQL", "REST APIs", "Git"]

    tech_pool: List[dict] = []
    for skill in role_skills:
        if skill in SKILL_QUESTION_BANK:
            q_text, concepts = SKILL_QUESTION_BANK[skill]
            if difficulty == "intermediate":
                q_text = f"{q_text} Include concrete trade-offs or failure modes you would watch for in production."
            tech_pool.append(
                {
                    "category": "technical",
                    "question_text": f"[{skill}] {q_text}",
                    "expected_concepts": concepts,
                }
            )
    if not tech_pool:
        q_text, concepts = SKILL_QUESTION_BANK["REST APIs"]
        tech_pool.append(
            {
                "category": "technical",
                "question_text": q_text,
                "expected_concepts": concepts,
            }
        )

    behav_pool = [
        {
            "category": "behavioral",
            "question_text": q_text,
            "expected_concepts": concepts,
        }
        for q_text, concepts in BEHAVIORAL_QUESTIONS
    ]

    selected: List[dict] = []
    if interview_type == "technical":
        for i in range(question_count):
            selected.append(tech_pool[i % len(tech_pool)])
    elif interview_type == "behavioral":
        for i in range(question_count):
            selected.append(behav_pool[i % len(behav_pool)])
    else:
        tech_target = max(1, (question_count + 1) // 2)
        for i in range(tech_target):
            selected.append(tech_pool[i % len(tech_pool)])
        for i in range(question_count - tech_target):
            selected.append(behav_pool[i % len(behav_pool)])

    return [
        {
            "question_order": idx + 1,
            **item,
        }
        for idx, item in enumerate(selected)
    ]


def _evaluate_answer_nlp(turn: InterviewTurn, answer: str) -> tuple[int, str, List[str], List[str]]:
    """Evaluate a student's interview response using concept coverage, TF-IDF, and structure cues."""
    cleaned = " ".join(answer.split())
    lowered = cleaned.lower()
    words = re.findall(r"\b\w+\b", lowered)
    word_count = len(words)

    concepts = list(turn.expected_concepts or [])
    matched_concepts = [c for c in concepts if c.lower() in lowered]
    missing_concepts = [c for c in concepts if c.lower() not in lowered]
    concept_ratio = len(matched_concepts) / len(concepts) if concepts else 0.5

    # TF-IDF similarity against question + expected concepts rubric
    rubric_text = f"{turn.question_text} {' '.join(concepts)}"
    vectorizer = TfidfVectorizer(stop_words="english")
    matrix = vectorizer.fit_transform([cleaned, rubric_text])
    tfidf_sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    semantic_ratio = min(1.0, tfidf_sim * 2.5)

    # Depth & reasoning evaluation
    if word_count >= 60:
        length_score = 1.0
    elif word_count >= 35:
        length_score = 0.78
    elif word_count >= 18:
        length_score = 0.55
    else:
        length_score = 0.30

    reasoning_hits = sum(1 for cue in REASONING_CUES if cue in lowered)
    if turn.category == "behavioral":
        star_hits = len(set(words) & BEHAVIORAL_CUE_WORDS)
        structure_ratio = min(1.0, (star_hits + reasoning_hits) / 5.0)
    else:
        structure_ratio = min(1.0, (reasoning_hits + (1 if word_count >= 40 else 0)) / 3.0)

    raw_score = (
        0.45 * concept_ratio
        + 0.20 * semantic_ratio
        + 0.20 * length_score
        + 0.15 * structure_ratio
    )
    score = max(15, min(98, round(raw_score * 100)))

    strengths: List[str] = []
    improvements: List[str] = []

    if matched_concepts:
        strengths.append(f"Covered key concepts: {', '.join(matched_concepts[:5])}.")
    else:
        improvements.append(
            f"Directly address core concepts expected for this prompt: {', '.join(concepts[:4])}."
        )

    if word_count >= 40:
        strengths.append(f"Provided a detailed response ({word_count} words).")
    else:
        improvements.append(
            "Expand your explanation with concrete implementation details or measurable outcomes."
        )

    if reasoning_hits > 0:
        strengths.append("Included clear reasoning or concrete examples to support your answer.")
    else:
        improvements.append(
            "Explain the 'why' or trade-offs using concrete examples (e.g., 'because...', 'for example...')."
        )

    if missing_concepts and len(matched_concepts) > 0:
        improvements.append(
            f"Strengthen completeness by mentioning: {', '.join(missing_concepts[:3])}."
        )

    if turn.category == "behavioral" and len(set(words) & BEHAVIORAL_CUE_WORDS) < 3:
        improvements.append(
            "Structure behavioral stories using STAR: Situation, Task, Action you took, and measurable Result."
        )

    feedback = (
        f"Scored {score}/100 ({len(matched_concepts)}/{len(concepts)} target concepts addressed across {word_count} words)."
    )
    return score, feedback, strengths, improvements


def _evaluate_answer_with_llm(
    settings: Settings,
    target_role: str,
    turn: InterviewTurn,
    answer: str,
    nlp_tuple: tuple[int, str, List[str], List[str]],
) -> tuple[str, int, str, List[str], List[str]]:
    """Optionally enrich interview answer evaluation with LLM feedback."""
    nlp_score, nlp_feedback, nlp_strengths, nlp_improvements = nlp_tuple
    if not settings.llm_configured:
        return "nlp_ml", nlp_score, nlp_feedback, nlp_strengths, nlp_improvements

    system_prompt = (
        "You are a fair, constructive technical interviewer evaluating a student candidate. "
        "Return strict JSON with keys: 'score' (integer 0-100), 'feedback' (2-sentence string), "
        "'strengths' (array of 2-3 strings), and 'improvements' (array of 2-3 strings)."
    )
    user_prompt = (
        f"Role: {target_role}\nCategory: {turn.category}\n"
        f"Question: {turn.question_text}\nExpected concepts: {', '.join(turn.expected_concepts)}\n"
        f"Candidate answer:\n{answer[:2500]}"
    )
    llm_data = request_structured_llm_json(settings, system_prompt, user_prompt)
    if not llm_data or "score" not in llm_data:
        return "nlp_ml", nlp_score, nlp_feedback, nlp_strengths, nlp_improvements

    try:
        score = max(0, min(100, int(llm_data["score"])))
    except (TypeError, ValueError):
        score = nlp_score
    feedback = str(llm_data.get("feedback") or nlp_feedback).strip()
    strengths = [str(x).strip() for x in (llm_data.get("strengths") or nlp_strengths) if str(x).strip()][:4]
    improvements = [str(x).strip() for x in (llm_data.get("improvements") or nlp_improvements) if str(x).strip()][:4]
    return "llm_assisted", score, feedback, strengths, improvements


def start_interview_session(
    db: Session,
    user: User,
    settings: Settings,
    payload: InterviewStartRequest,
) -> InterviewSessionResponse:
    """Create a new mock interview session with generated questions."""
    profile = get_or_create_profile(db, user)
    target_role = (
        payload.target_role.strip()
        if payload.target_role and payload.target_role.strip()
        else (profile.target_role or "Full Stack Developer")
    )

    questions = _generate_questions(
        target_role=target_role,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
    )

    mode = "llm_assisted" if settings.llm_configured else "nlp_ml"
    session = InterviewSession(
        user_id=user.id,
        target_role=target_role,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        analysis_mode=mode,
    )
    for q in questions:
        session.turns.append(
            InterviewTurn(
                question_order=q["question_order"],
                category=q["category"],
                question_text=q["question_text"],
                expected_concepts=q["expected_concepts"],
                strengths=[],
                improvements=[],
            )
        )

    db.add(session)
    db.commit()
    db.refresh(session)
    return to_session_response(session)


def submit_interview_answer(
    db: Session,
    user: User,
    settings: Settings,
    session_id: int,
    payload: InterviewAnswerRequest,
) -> InterviewSessionResponse:
    """Evaluate a student's answer for a turn and update the session average score."""
    session = db.scalar(
        select(InterviewSession).where(
            InterviewSession.id == session_id,
            InterviewSession.user_id == user.id,
        )
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found.",
        )

    turn = db.scalar(
        select(InterviewTurn).where(
            InterviewTurn.id == payload.turn_id,
            InterviewTurn.session_id == session.id,
        )
    )
    if turn is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview question turn not found in this session.",
        )

    cleaned_answer = payload.answer.strip()
    if len(cleaned_answer) < 15:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Answer must be at least 15 characters long.",
        )

    nlp_result = _evaluate_answer_nlp(turn, cleaned_answer)
    mode, score, feedback, strengths, improvements = _evaluate_answer_with_llm(
        settings, session.target_role, turn, cleaned_answer, nlp_result
    )

    turn.user_answer = cleaned_answer
    turn.score = score
    turn.feedback = feedback
    turn.strengths = strengths
    turn.improvements = improvements
    turn.answered_at = datetime.now(timezone.utc)
    session.analysis_mode = mode

    db.add(turn)
    db.flush()

    scored_turns = [t.score for t in session.turns if t.score is not None]
    session.average_score = round(sum(scored_turns) / len(scored_turns)) if scored_turns else None
    db.add(session)
    db.commit()
    db.refresh(session)
    return to_session_response(session)


def to_session_response(session: InterviewSession) -> InterviewSessionResponse:
    """Convert InterviewSession ORM entity to Pydantic response."""
    turns = [
        InterviewTurnResponse(
            id=t.id,
            question_order=t.question_order,
            category=t.category,
            question_text=t.question_text,
            expected_concepts=list(t.expected_concepts or []),
            user_answer=t.user_answer,
            score=t.score,
            feedback=t.feedback,
            strengths=list(t.strengths or []),
            improvements=list(t.improvements or []),
            answered_at=t.answered_at,
        )
        for t in session.turns
    ]
    answered_count = sum(1 for t in turns if t.user_answer is not None)
    return InterviewSessionResponse(
        id=session.id,
        target_role=session.target_role,
        interview_type=session.interview_type,  # type: ignore[arg-type]
        difficulty=session.difficulty,  # type: ignore[arg-type]
        average_score=session.average_score,
        answered_count=answered_count,
        total_questions=len(turns),
        analysis_mode=session.analysis_mode,  # type: ignore[arg-type]
        turns=turns,
        created_at=session.created_at,
    )


def list_interview_sessions(db: Session, user: User) -> List[InterviewSessionResponse]:
    """List past mock interview sessions for the current user, newest first."""
    sessions = db.scalars(
        select(InterviewSession)
        .where(InterviewSession.user_id == user.id)
        .order_by(desc(InterviewSession.created_at), desc(InterviewSession.id))
    ).all()
    return [to_session_response(s) for s in sessions]


def get_interview_session(
    db: Session, user: User, session_id: int
) -> InterviewSessionResponse:
    """Return a single interview session owned by the current user."""
    session = db.scalar(
        select(InterviewSession).where(
            InterviewSession.id == session_id,
            InterviewSession.user_id == user.id,
        )
    )
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found.",
        )
    return to_session_response(session)

"""AI Interview Preparation Assistant API endpoints."""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.interview import (
    InterviewAnswerRequest,
    InterviewSessionResponse,
    InterviewStartRequest,
)
from app.services.interview_service import (
    get_interview_session,
    list_interview_sessions,
    start_interview_session,
    submit_interview_answer,
)

router = APIRouter(prefix="/interview", tags=["AI Interview Assistant"])


@router.post(
    "/sessions",
    response_model=InterviewSessionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start a new mock interview session",
)
def create_session(
    payload: InterviewStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> InterviewSessionResponse:
    """Generate role-specific mock interview questions and start a session."""
    return start_interview_session(db, current_user, settings, payload)


@router.get(
    "/sessions",
    response_model=List[InterviewSessionResponse],
    summary="List past mock interview sessions",
)
def read_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[InterviewSessionResponse]:
    """Return all mock interview sessions for the authenticated student."""
    return list_interview_sessions(db, current_user)


@router.get(
    "/sessions/{session_id}",
    response_model=InterviewSessionResponse,
    summary="Get details of a specific mock interview session",
)
def read_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InterviewSessionResponse:
    """Return questions, answers, and evaluation scores for an interview session."""
    return get_interview_session(db, current_user, session_id)


@router.post(
    "/sessions/{session_id}/answer",
    response_model=InterviewSessionResponse,
    summary="Submit and evaluate an answer for an interview question",
)
def answer_question(
    session_id: int,
    payload: InterviewAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> InterviewSessionResponse:
    """Evaluate the student's answer using NLP/TF-IDF (and optional LLM) and update session score."""
    return submit_interview_answer(db, current_user, settings, session_id, payload)

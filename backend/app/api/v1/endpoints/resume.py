"""AI Resume Analyzer API endpoints."""

from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.resume import ResumeAnalysisResponse, ResumeHistoryItem
from app.services.resume_service import (
    analyze_and_save_resume,
    delete_resume_analysis,
    extract_text_from_upload,
    get_resume_analysis,
    list_resume_history,
)

router = APIRouter(prefix="/resume", tags=["AI Resume Analyzer"])


@router.post(
    "/analyze",
    response_model=ResumeAnalysisResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Analyze a resume file or raw resume text",
)
def analyze_resume(
    file: UploadFile | None = File(default=None),
    resume_text: str | None = Form(default=None),
    target_role: str | None = Form(default=None),
    sync_skills_to_profile: bool = Form(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ResumeAnalysisResponse:
    """Parse an uploaded resume or pasted text, score it with NLP/ML, and store results."""
    if file is not None and file.filename:
        filename, extracted_text = extract_text_from_upload(file)
    elif resume_text and resume_text.strip():
        filename = "pasted_resume.txt"
        extracted_text = resume_text
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a resume file (PDF/DOCX/TXT) or paste resume text.",
        )

    return analyze_and_save_resume(
        db=db,
        user=current_user,
        settings=settings,
        filename=filename,
        resume_text=extracted_text,
        target_role=target_role,
        sync_skills_to_profile=sync_skills_to_profile,
    )


@router.get(
    "/history",
    response_model=List[ResumeHistoryItem],
    summary="List past resume analyses for the current student",
)
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[ResumeHistoryItem]:
    """Return past resume analysis summaries ordered newest first."""
    return list_resume_history(db, current_user)


@router.get(
    "/{analysis_id}",
    response_model=ResumeAnalysisResponse,
    summary="Get a specific resume analysis by ID",
)
def read_analysis(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeAnalysisResponse:
    """Return full details for a single stored resume analysis."""
    return get_resume_analysis(db, current_user, analysis_id)


@router.delete(
    "/{analysis_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a stored resume analysis",
)
def remove_analysis(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a resume analysis owned by the current user."""
    delete_resume_analysis(db, current_user, analysis_id)

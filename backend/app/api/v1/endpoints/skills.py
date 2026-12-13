"""Skill Gap Analyzer API endpoints."""

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.career import SkillGapReportResponse, SkillGapRequest
from app.services.skill_gap_service import (
    get_latest_skill_gap_report,
    list_skill_gap_history,
    run_skill_gap_analysis,
)

router = APIRouter(prefix="/skills", tags=["Skill Gap Analyzer"])


@router.post(
    "/gap-analysis",
    response_model=SkillGapReportResponse,
    summary="Run a skill gap analysis against a target career role",
)
def analyze_skill_gaps(
    payload: SkillGapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillGapReportResponse:
    """Compare student skills against target role competencies and persist report."""
    return run_skill_gap_analysis(db, current_user, payload)


@router.get(
    "/gap-analysis/latest",
    response_model=SkillGapReportResponse,
    summary="Get the student's latest skill gap report",
)
def read_latest_skill_gap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillGapReportResponse:
    """Fetch the most recent skill gap report for the authenticated student."""
    return get_latest_skill_gap_report(db, current_user)


@router.get(
    "/gap-analysis/history",
    response_model=List[SkillGapReportResponse],
    summary="List recent skill gap reports",
)
def read_skill_gap_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[SkillGapReportResponse]:
    """Return up to 10 most recent skill gap reports for the student."""
    return list_skill_gap_history(db, current_user)

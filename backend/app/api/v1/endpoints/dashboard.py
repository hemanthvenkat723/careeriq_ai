"""Unified Student Dashboard API endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.dashboard import DashboardOverviewResponse
from app.services.dashboard_service import get_dashboard_overview

router = APIRouter(prefix="/dashboard", tags=["Unified Student Dashboard"])


@router.get(
    "",
    response_model=DashboardOverviewResponse,
    summary="Get unified employability overview for the authenticated student",
)
def read_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardOverviewResponse:
    """Aggregate live metrics across profile, resume, career, skill gaps, roadmap, and interviews."""
    return get_dashboard_overview(db, current_user)

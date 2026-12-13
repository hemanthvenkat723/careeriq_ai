"""Career Recommendation Engine API endpoints."""

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.career import (
    CareerRecommendationRequest,
    CareerRecommendationResponse,
    CareerRoleInfo,
)
from app.services.career_service import (
    generate_career_recommendations,
    get_latest_recommendation_run,
    list_catalog_roles,
)

router = APIRouter(prefix="/career", tags=["Career Recommendation Engine"])


@router.get(
    "/roles",
    response_model=List[CareerRoleInfo],
    summary="List supported career roles and competencies",
)
def get_roles() -> List[CareerRoleInfo]:
    """Return structured target career roles from the domain catalog."""
    return list_catalog_roles()


@router.post(
    "/recommend",
    response_model=CareerRecommendationResponse,
    summary="Generate ranked career recommendations",
)
def recommend_careers(
    payload: CareerRecommendationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> CareerRecommendationResponse:
    """Rank career paths using student profile, optional resume skills, and TF-IDF."""
    return generate_career_recommendations(db, current_user, settings, payload)


@router.get(
    "/latest",
    response_model=CareerRecommendationResponse,
    summary="Get the latest career recommendation run",
)
def read_latest_recommendations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerRecommendationResponse:
    """Return the authenticated student's most recent recommendation run."""
    return get_latest_recommendation_run(db, current_user)

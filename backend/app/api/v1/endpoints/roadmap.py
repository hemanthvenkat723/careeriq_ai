"""Personalized Learning Roadmap Generator API endpoints."""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.roadmap import (
    LearningRoadmapResponse,
    MilestoneToggleRequest,
    RoadmapGenerateRequest,
)
from app.services.roadmap_service import (
    generate_learning_roadmap,
    get_latest_roadmap,
    get_roadmap,
    list_roadmaps,
    toggle_milestone_completion,
)

router = APIRouter(prefix="/roadmap", tags=["Learning Roadmap Generator"])


@router.post(
    "/generate",
    response_model=LearningRoadmapResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate a personalized multi-week learning roadmap",
)
def generate_roadmap(
    payload: RoadmapGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> LearningRoadmapResponse:
    """Create and persist a learning roadmap grounded in the student's skill gaps."""
    return generate_learning_roadmap(db, current_user, settings, payload)


@router.get(
    "/list",
    response_model=List[LearningRoadmapResponse],
    summary="List saved learning roadmaps for the current student",
)
def read_roadmaps(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[LearningRoadmapResponse]:
    """Return all saved roadmaps ordered newest first."""
    return list_roadmaps(db, current_user)


@router.get(
    "/latest",
    response_model=LearningRoadmapResponse,
    summary="Get the student's latest learning roadmap",
)
def read_latest_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapResponse:
    """Return the most recently generated learning roadmap."""
    return get_latest_roadmap(db, current_user)


@router.get(
    "/{roadmap_id}",
    response_model=LearningRoadmapResponse,
    summary="Get a specific learning roadmap by ID",
)
def read_roadmap_by_id(
    roadmap_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapResponse:
    """Return a single learning roadmap owned by the authenticated student."""
    return get_roadmap(db, current_user, roadmap_id)


@router.patch(
    "/{roadmap_id}/milestones/{milestone_id}",
    response_model=LearningRoadmapResponse,
    summary="Mark a roadmap milestone completed or incomplete",
)
def update_milestone_status(
    roadmap_id: int,
    milestone_id: int,
    payload: MilestoneToggleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LearningRoadmapResponse:
    """Update completion state of a milestone and return updated progress."""
    return toggle_milestone_completion(
        db=db,
        user=current_user,
        roadmap_id=roadmap_id,
        milestone_id=milestone_id,
        is_completed=payload.is_completed,
    )

"""Student profile endpoints for retrieving and updating career profile data."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.profile import StudentProfileResponse, StudentProfileUpdate
from app.services.profile_service import (
    get_or_create_profile,
    to_profile_response,
    update_profile,
)

router = APIRouter(prefix="/profile", tags=["Student Profile"])


@router.get(
    "",
    response_model=StudentProfileResponse,
    summary="Get the authenticated student's profile",
)
def read_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StudentProfileResponse:
    """Return the authenticated student's academic and career profile."""
    profile = get_or_create_profile(db, current_user)
    return to_profile_response(current_user, profile)


@router.put(
    "",
    response_model=StudentProfileResponse,
    summary="Update the authenticated student's profile",
)
def save_profile(
    payload: StudentProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StudentProfileResponse:
    """Update and persist the authenticated student's profile."""
    return update_profile(db, current_user, payload)

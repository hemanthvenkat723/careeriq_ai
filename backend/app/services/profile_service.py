"""Student profile service for reading, updating, and scoring profile completion."""

from sqlalchemy.orm import Session

from app.models.user import StudentProfile, User
from app.schemas.profile import StudentProfileResponse, StudentProfileUpdate


def calculate_profile_completion(user: User, profile: StudentProfile) -> int:
    """Compute a genuine 0-100% completion score from populated profile fields."""
    checkpoints = [
        bool(user.full_name and user.full_name.strip()),
        bool(profile.degree),
        bool(profile.major),
        profile.graduation_year is not None,
        bool(profile.target_role),
        len(profile.skills) > 0,
        len(profile.interests) > 0,
        bool(profile.bio),
    ]
    completed = sum(1 for item in checkpoints if item)
    return round((completed / len(checkpoints)) * 100)


def get_or_create_profile(db: Session, user: User) -> StudentProfile:
    """Fetch the user's StudentProfile, creating one if missing."""
    if user.profile is not None:
        return user.profile
    profile = StudentProfile(user_id=user.id, experience_level="student", skills=[], interests=[])
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def to_profile_response(user: User, profile: StudentProfile) -> StudentProfileResponse:
    """Map User + StudentProfile ORM objects to the API response schema."""
    return StudentProfileResponse(
        user_id=user.id,
        email=user.email,
        full_name=user.full_name,
        degree=profile.degree,
        major=profile.major,
        graduation_year=profile.graduation_year,
        target_role=profile.target_role,
        experience_level=profile.experience_level,
        skills=list(profile.skills or []),
        interests=list(profile.interests or []),
        bio=profile.bio,
        profile_completion=calculate_profile_completion(user, profile),
        updated_at=profile.updated_at,
    )


def update_profile(
    db: Session, user: User, payload: StudentProfileUpdate
) -> StudentProfileResponse:
    """Update student profile fields and persist changes in SQLite."""
    profile = get_or_create_profile(db, user)

    if payload.full_name is not None:
        user.full_name = payload.full_name

    profile.degree = payload.degree
    profile.major = payload.major
    profile.graduation_year = payload.graduation_year
    profile.target_role = payload.target_role
    profile.experience_level = payload.experience_level
    profile.skills = payload.skills
    profile.interests = payload.interests
    profile.bio = payload.bio

    db.add(user)
    db.add(profile)
    db.commit()
    db.refresh(user)
    db.refresh(profile)
    return to_profile_response(user, profile)

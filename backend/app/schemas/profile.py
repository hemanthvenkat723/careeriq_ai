"""Pydantic schemas for student profile retrieval and updates."""

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

EXPERIENCE_LEVELS = ("student", "intern", "entry_level", "career_switcher")


def _normalize_tags(values: List[str], max_items: int = 30) -> List[str]:
    """Strip, deduplicate case-insensitively, and cap tag lists."""
    seen: set[str] = set()
    cleaned: List[str] = []
    for raw in values:
        item = " ".join(raw.split())
        if not item:
            continue
        key = item.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(item[:60])
        if len(cleaned) >= max_items:
            break
    return cleaned


class StudentProfileUpdate(BaseModel):
    """Payload to update the authenticated student's academic and career profile."""

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    degree: str | None = Field(default=None, max_length=120)
    major: str | None = Field(default=None, max_length=120)
    graduation_year: int | None = Field(default=None, ge=2000, le=2035)
    target_role: str | None = Field(default=None, max_length=150)
    experience_level: Literal["student", "intern", "entry_level", "career_switcher"] = (
        "student"
    )
    skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    bio: str | None = Field(default=None, max_length=1000)

    @field_validator("full_name", "degree", "major", "target_role", "bio")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("skills", "interests")
    @classmethod
    def validate_tag_lists(cls, value: List[str]) -> List[str]:
        return _normalize_tags(value)


class StudentProfileResponse(BaseModel):
    """Combined user and academic/career profile payload."""

    user_id: int
    email: EmailStr
    full_name: str
    degree: str | None = None
    major: str | None = None
    graduation_year: int | None = None
    target_role: str | None = None
    experience_level: str
    skills: List[str]
    interests: List[str]
    bio: str | None = None
    profile_completion: int
    updated_at: datetime

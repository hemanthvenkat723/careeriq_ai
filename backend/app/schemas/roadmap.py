"""Pydantic schemas for Personalized Learning Roadmap Generator."""

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, Field


class RoadmapGenerateRequest(BaseModel):
    """Parameters to generate a personalized learning roadmap."""

    target_role: str | None = Field(default=None, max_length=150)
    duration_weeks: Literal[4, 6, 8, 12] = 6
    hours_per_week: int = Field(default=10, ge=3, le=40)
    include_latest_resume: bool = True


class RoadmapMilestoneResponse(BaseModel):
    """Single weekly milestone inside a learning roadmap."""

    id: int
    week_number: int
    title: str
    skill_focus: str
    description: str
    deliverable: str
    resources: List[str]
    is_completed: bool
    completed_at: datetime | None = None


class MilestoneToggleRequest(BaseModel):
    """Payload to update milestone completion state."""

    is_completed: bool


class LearningRoadmapResponse(BaseModel):
    """Complete personalized learning roadmap with live completion stats."""

    id: int
    target_role: str
    duration_weeks: int
    hours_per_week: int
    focus_skills: List[str]
    overview: str
    analysis_mode: Literal["curated_ml", "llm_assisted"]
    completed_count: int
    total_count: int
    progress_percent: int
    milestones: List[RoadmapMilestoneResponse]
    created_at: datetime

"""Pydantic schemas for the Unified Student Dashboard."""

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel


class ResumeSnapshot(BaseModel):
    """Latest resume evaluation snapshot."""

    id: int
    filename: str
    overall_score: int
    role_match_score: int | None = None
    created_at: datetime


class CareerSnapshot(BaseModel):
    """Top career recommendation snapshot."""

    title: str
    match_score: int
    readiness_tier: str
    created_at: datetime


class SkillGapSnapshot(BaseModel):
    """Latest skill gap readiness snapshot."""

    target_role: str
    readiness_score: int
    missing_core_skills: List[str]
    created_at: datetime


class RoadmapSnapshot(BaseModel):
    """Active learning roadmap progress snapshot."""

    id: int
    target_role: str
    completed_count: int
    total_count: int
    progress_percent: int


class InterviewSnapshot(BaseModel):
    """Latest mock interview session snapshot."""

    id: int
    target_role: str
    average_score: int | None = None
    answered_count: int
    total_questions: int


class ActivityCounts(BaseModel):
    """Total persisted records per CareerIQ AI module."""

    resume_analyses_count: int
    career_runs_count: int
    skill_gap_reports_count: int
    roadmaps_count: int
    interview_sessions_count: int


class NextActionItem(BaseModel):
    """Actionable next step derived from real student progress."""

    module_id: Literal["profile", "resume", "career", "skills", "roadmap", "interview"]
    title: str
    description: str
    priority: Literal["high", "medium", "low"]


class DashboardOverviewResponse(BaseModel):
    """Aggregated employability overview for the authenticated student."""

    student_name: str
    email: str
    target_role: str | None = None
    employability_score: int
    completed_signals_count: int
    total_signals_count: int
    profile_completion: int
    skills_count: int
    skills: List[str]
    latest_resume: ResumeSnapshot | None = None
    top_career_match: CareerSnapshot | None = None
    latest_skill_gap: SkillGapSnapshot | None = None
    active_roadmap: RoadmapSnapshot | None = None
    latest_interview: InterviewSnapshot | None = None
    activity_counts: ActivityCounts
    next_actions: List[NextActionItem]

"""Pydantic schemas for Career Recommendation Engine and Skill Gap Analyzer."""

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, Field


class CareerRoleInfo(BaseModel):
    """Catalog summary for a supported career path."""

    id: str
    title: str
    category: str
    description: str
    core_skills: List[str]
    supporting_skills: List[str]


class CareerRecommendationRequest(BaseModel):
    """Optional parameters to customize career recommendations."""

    additional_skills: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    preferred_category: str | None = Field(default=None, max_length=100)
    include_latest_resume: bool = True
    top_n: int = Field(default=5, ge=1, le=8)


class CareerMatchItem(BaseModel):
    """Single ranked career match with transparent score breakdown."""

    role_id: str
    title: str
    category: str
    description: str
    match_score: int
    readiness_tier: Literal["Strong Fit", "Emerging Fit", "Foundational"]
    core_skill_match_percent: int
    semantic_similarity_percent: int
    matched_skills: List[str]
    missing_core_skills: List[str]
    missing_supporting_skills: List[str]
    why_recommended: str
    sample_projects: List[str]


class CareerRecommendationResponse(BaseModel):
    """Complete recommendation run response persisted in SQLite."""

    id: int
    input_skills: List[str]
    input_interests: List[str]
    used_resume_filename: str | None = None
    analysis_mode: Literal["nlp_ml", "llm_assisted"]
    recommendations: List[CareerMatchItem]
    created_at: datetime


class SkillGapRequest(BaseModel):
    """Payload to run a skill gap evaluation for a target role."""

    target_role: str | None = Field(default=None, max_length=150)
    current_skills: List[str] | None = None
    include_latest_resume: bool = True


class SkillGapItem(BaseModel):
    """Individual skill evaluation entry."""

    skill: str
    importance: Literal["core", "supporting"]
    status: Literal["acquired", "missing"]
    priority: Literal["High", "Medium", "Met"]


class SkillGapReportResponse(BaseModel):
    """Detailed skill gap report persisted in SQLite."""

    id: int
    target_role: str
    matched_role_title: str | None = None
    readiness_score: int
    core_coverage_percent: int
    supporting_coverage_percent: int
    current_skills: List[str]
    matched_core_skills: List[str]
    missing_core_skills: List[str]
    matched_supporting_skills: List[str]
    missing_supporting_skills: List[str]
    bonus_skills: List[str]
    skill_breakdown: List[SkillGapItem]
    action_summary: str
    created_at: datetime

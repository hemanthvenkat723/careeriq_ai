"""Pydantic schemas for AI Resume Analyzer requests and responses."""

from datetime import datetime
from typing import Dict, List, Literal

from pydantic import BaseModel


class ResumeAnalysisResponse(BaseModel):
    """Detailed resume analysis result persisted in SQLite."""

    id: int
    filename: str
    target_role: str | None = None
    word_count: int
    overall_score: int
    role_match_score: int | None = None
    section_scores: Dict[str, int]
    extracted_skills: List[str]
    detected_sections: List[str]
    missing_sections: List[str]
    strengths: List[str]
    improvements: List[str]
    analysis_mode: Literal["nlp_ml", "llm_assisted"]
    summary_feedback: str
    raw_text_preview: str
    created_at: datetime


class ResumeHistoryItem(BaseModel):
    """Compact summary item for listing past resume analyses."""

    id: int
    filename: str
    target_role: str | None = None
    overall_score: int
    role_match_score: int | None = None
    analysis_mode: Literal["nlp_ml", "llm_assisted"]
    extracted_skills_count: int
    created_at: datetime

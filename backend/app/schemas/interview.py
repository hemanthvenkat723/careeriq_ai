"""Pydantic schemas for AI Interview Preparation Assistant."""

from datetime import datetime
from typing import List, Literal

from pydantic import BaseModel, Field


class InterviewStartRequest(BaseModel):
    """Parameters to start a tailored mock interview session."""

    target_role: str | None = Field(default=None, max_length=150)
    interview_type: Literal["mixed", "technical", "behavioral"] = "mixed"
    difficulty: Literal["entry", "intermediate"] = "entry"
    question_count: int = Field(default=4, ge=2, le=6)


class InterviewAnswerRequest(BaseModel):
    """Student answer submission for a specific interview question."""

    turn_id: int
    answer: str = Field(..., min_length=15, max_length=5000)


class InterviewTurnResponse(BaseModel):
    """Question and optional student answer evaluation."""

    id: int
    question_order: int
    category: str
    question_text: str
    expected_concepts: List[str]
    user_answer: str | None = None
    score: int | None = None
    feedback: str | None = None
    strengths: List[str]
    improvements: List[str]
    answered_at: datetime | None = None


class InterviewSessionResponse(BaseModel):
    """Complete mock interview session with turns and aggregate score."""

    id: int
    target_role: str
    interview_type: Literal["mixed", "technical", "behavioral"]
    difficulty: Literal["entry", "intermediate"]
    average_score: int | None = None
    answered_count: int
    total_questions: int
    analysis_mode: Literal["nlp_ml", "llm_assisted"]
    turns: List[InterviewTurnResponse]
    created_at: datetime

"""SQLAlchemy ORM models for career recommendations and skill gap reports."""

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class CareerRecommendationRun(Base):
    """Persisted career recommendation ranking run for a student."""

    __tablename__ = "career_recommendation_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    input_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    input_interests: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    recommendations: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    top_role_title: Mapped[str | None] = mapped_column(String(150), nullable=True)
    top_match_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    analysis_mode: Mapped[str] = mapped_column(String(32), default="nlp_ml", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)

    user = relationship("User", back_populates="career_runs")


class SkillGapReport(Base):
    """Persisted skill gap comparison between student competencies and a target role."""

    __tablename__ = "skill_gap_reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    target_role: Mapped[str] = mapped_column(String(150), nullable=False)
    matched_role_title: Mapped[str | None] = mapped_column(String(150), nullable=True)
    readiness_score: Mapped[int] = mapped_column(Integer, nullable=False)
    core_coverage_percent: Mapped[int] = mapped_column(Integer, nullable=False)
    supporting_coverage_percent: Mapped[int] = mapped_column(Integer, nullable=False)
    current_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    matched_core_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    missing_core_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    matched_supporting_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    missing_supporting_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    bonus_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    skill_breakdown: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    action_summary: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)

    user = relationship("User", back_populates="skill_gap_reports")

"""SQLAlchemy ORM model for persisted AI resume analyses."""

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ResumeAnalysis(Base):
    """Stores parsed resume metrics, extracted skills, and feedback per student."""

    __tablename__ = "resume_analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    target_role: Mapped[str | None] = mapped_column(String(150), nullable=True)
    word_count: Mapped[int] = mapped_column(Integer, nullable=False)
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)
    role_match_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    section_scores: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    extracted_skills: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    detected_sections: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    missing_sections: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    strengths: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    improvements: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    analysis_mode: Mapped[str] = mapped_column(String(32), default="nlp_ml", nullable=False)
    summary_feedback: Mapped[str] = mapped_column(Text, nullable=False)
    raw_text_preview: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utc_now)

    user = relationship("User", back_populates="resume_analyses")

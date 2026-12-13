"""Service aggregating genuine employability metrics for the Unified Student Dashboard."""

from typing import List

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.models.career import CareerRecommendationRun, SkillGapReport
from app.models.learning import InterviewSession, LearningRoadmap
from app.models.resume import ResumeAnalysis
from app.models.user import User
from app.schemas.dashboard import (
    ActivityCounts,
    CareerSnapshot,
    DashboardOverviewResponse,
    InterviewSnapshot,
    NextActionItem,
    ResumeSnapshot,
    RoadmapSnapshot,
    SkillGapSnapshot,
)
from app.services.career_service import merge_unique_skills
from app.services.profile_service import (
    calculate_profile_completion,
    get_or_create_profile,
)
from app.services.roadmap_service import to_roadmap_response


def get_dashboard_overview(db: Session, user: User) -> DashboardOverviewResponse:
    """Aggregate real SQLite records across all modules for the student dashboard."""
    profile = get_or_create_profile(db, user)
    profile_completion = calculate_profile_completion(user, profile)

    latest_resume_orm = db.scalar(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.user_id == user.id)
        .order_by(desc(ResumeAnalysis.created_at), desc(ResumeAnalysis.id))
    )
    latest_career_orm = db.scalar(
        select(CareerRecommendationRun)
        .where(CareerRecommendationRun.user_id == user.id)
        .order_by(desc(CareerRecommendationRun.created_at), desc(CareerRecommendationRun.id))
    )
    latest_gap_orm = db.scalar(
        select(SkillGapReport)
        .where(SkillGapReport.user_id == user.id)
        .order_by(desc(SkillGapReport.created_at), desc(SkillGapReport.id))
    )
    latest_roadmap_orm = db.scalar(
        select(LearningRoadmap)
        .where(LearningRoadmap.user_id == user.id)
        .order_by(desc(LearningRoadmap.created_at), desc(LearningRoadmap.id))
    )
    latest_interview_orm = db.scalar(
        select(InterviewSession)
        .where(InterviewSession.user_id == user.id)
        .order_by(desc(InterviewSession.created_at), desc(InterviewSession.id))
    )

    counts = ActivityCounts(
        resume_analyses_count=db.scalar(
            select(func.count(ResumeAnalysis.id)).where(ResumeAnalysis.user_id == user.id)
        )
        or 0,
        career_runs_count=db.scalar(
            select(func.count(CareerRecommendationRun.id)).where(
                CareerRecommendationRun.user_id == user.id
            )
        )
        or 0,
        skill_gap_reports_count=db.scalar(
            select(func.count(SkillGapReport.id)).where(SkillGapReport.user_id == user.id)
        )
        or 0,
        roadmaps_count=db.scalar(
            select(func.count(LearningRoadmap.id)).where(LearningRoadmap.user_id == user.id)
        )
        or 0,
        interview_sessions_count=db.scalar(
            select(func.count(InterviewSession.id)).where(InterviewSession.user_id == user.id)
        )
        or 0,
    )

    skills = merge_unique_skills(
        profile.skills,
        latest_resume_orm.extracted_skills if latest_resume_orm else None,
    )

    latest_resume = (
        ResumeSnapshot(
            id=latest_resume_orm.id,
            filename=latest_resume_orm.filename,
            overall_score=latest_resume_orm.overall_score,
            role_match_score=latest_resume_orm.role_match_score,
            created_at=latest_resume_orm.created_at,
        )
        if latest_resume_orm
        else None
    )

    top_career_match = None
    if latest_career_orm and latest_career_orm.recommendations:
        first = latest_career_orm.recommendations[0]
        top_career_match = CareerSnapshot(
            title=first.get("title") or (latest_career_orm.top_role_title or "Career Match"),
            match_score=int(first.get("match_score", latest_career_orm.top_match_score)),
            readiness_tier=str(first.get("readiness_tier", "Emerging Fit")),
            created_at=latest_career_orm.created_at,
        )

    latest_skill_gap = (
        SkillGapSnapshot(
            target_role=latest_gap_orm.target_role,
            readiness_score=latest_gap_orm.readiness_score,
            missing_core_skills=list(latest_gap_orm.missing_core_skills or []),
            created_at=latest_gap_orm.created_at,
        )
        if latest_gap_orm
        else None
    )

    active_roadmap = None
    if latest_roadmap_orm:
        rm_dto = to_roadmap_response(latest_roadmap_orm)
        active_roadmap = RoadmapSnapshot(
            id=rm_dto.id,
            target_role=rm_dto.target_role,
            completed_count=rm_dto.completed_count,
            total_count=rm_dto.total_count,
            progress_percent=rm_dto.progress_percent,
        )

    latest_interview = None
    if latest_interview_orm:
        answered = sum(
            1 for t in latest_interview_orm.turns if t.user_answer is not None
        )
        latest_interview = InterviewSnapshot(
            id=latest_interview_orm.id,
            target_role=latest_interview_orm.target_role,
            average_score=latest_interview_orm.average_score,
            answered_count=answered,
            total_questions=len(latest_interview_orm.turns),
        )

    # Genuine weighted Employability Readiness Index across 5 core signals
    resume_component = latest_resume.overall_score if latest_resume else 0
    gap_component = latest_skill_gap.readiness_score if latest_skill_gap else 0
    roadmap_component = active_roadmap.progress_percent if active_roadmap else 0
    interview_component = (
        latest_interview.average_score
        if latest_interview and latest_interview.average_score is not None
        else 0
    )

    employability_score = round(
        0.15 * profile_completion
        + 0.25 * resume_component
        + 0.25 * gap_component
        + 0.15 * roadmap_component
        + 0.20 * interview_component
    )

    signals = [
        profile_completion >= 50,
        latest_resume is not None,
        latest_skill_gap is not None,
        active_roadmap is not None and active_roadmap.completed_count > 0,
        latest_interview is not None and latest_interview.average_score is not None,
    ]
    completed_signals_count = sum(1 for ok in signals if ok)

    next_actions: List[NextActionItem] = []
    if profile_completion < 75:
        next_actions.append(
            NextActionItem(
                module_id="profile",
                title="Complete your Student Profile",
                description=f"Your profile is {profile_completion}% complete. Add your degree, target role, and core skills.",
                priority="high",
            )
        )
    if latest_resume is None:
        next_actions.append(
            NextActionItem(
                module_id="resume",
                title="Analyze your Resume",
                description="Upload a PDF/DOCX or paste your resume to extract skills and get an ATS/NLP score.",
                priority="high",
            )
        )
    elif latest_resume.overall_score < 75:
        next_actions.append(
            NextActionItem(
                module_id="resume",
                title="Strengthen your Resume",
                description=f"Your latest resume scored {latest_resume.overall_score}/100. Review action verbs and quantified impact tips.",
                priority="medium",
            )
        )
    if top_career_match is None:
        next_actions.append(
            NextActionItem(
                module_id="career",
                title="Run Career Recommendations",
                description="Use Scikit-learn matching to discover top-fit career paths based on your skills.",
                priority="medium",
            )
        )
    if latest_skill_gap is None:
        next_actions.append(
            NextActionItem(
                module_id="skills",
                title="Run Skill Gap Analysis",
                description="Benchmark your current skills against your target role to identify high-priority gaps.",
                priority="high",
            )
        )
    elif latest_skill_gap.missing_core_skills:
        next_actions.append(
            NextActionItem(
                module_id="skills",
                title="Close Missing Core Skills",
                description=f"Focus on {len(latest_skill_gap.missing_core_skills)} core gaps for {latest_skill_gap.target_role}: {', '.join(latest_skill_gap.missing_core_skills[:3])}.",
                priority="high",
            )
        )
    if active_roadmap is None:
        next_actions.append(
            NextActionItem(
                module_id="roadmap",
                title="Generate a Learning Roadmap",
                description="Create a structured multi-week study plan tailored to your missing skills.",
                priority="medium",
            )
        )
    elif active_roadmap.progress_percent < 100:
        next_actions.append(
            NextActionItem(
                module_id="roadmap",
                title="Continue Roadmap Milestones",
                description=f"You have completed {active_roadmap.completed_count}/{active_roadmap.total_count} milestones ({active_roadmap.progress_percent}%).",
                priority="low",
            )
        )
    if latest_interview is None or latest_interview.average_score is None:
        next_actions.append(
            NextActionItem(
                module_id="interview",
                title="Complete a Mock Interview",
                description="Practice technical and behavioral questions to receive scored rubric feedback.",
                priority="medium",
            )
        )

    return DashboardOverviewResponse(
        student_name=user.full_name,
        email=user.email,
        target_role=profile.target_role,
        employability_score=employability_score,
        completed_signals_count=completed_signals_count,
        total_signals_count=len(signals),
        profile_completion=profile_completion,
        skills_count=len(skills),
        skills=skills,
        latest_resume=latest_resume,
        top_career_match=top_career_match,
        latest_skill_gap=latest_skill_gap,
        active_roadmap=active_roadmap,
        latest_interview=latest_interview,
        activity_counts=counts,
        next_actions=next_actions[:5],
    )

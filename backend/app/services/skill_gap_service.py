"""Skill Gap Analyzer service comparing student competencies against target roles."""

from typing import List, Tuple

from fastapi import HTTPException, status
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.career import SkillGapReport
from app.models.user import User
from app.schemas.career import (
    SkillGapItem,
    SkillGapReportResponse,
    SkillGapRequest,
)
from app.services.career_service import gather_student_context, merge_unique_skills
from app.services.domain_catalog import (
    CAREER_ROLES,
    RoleProfile,
    extract_skills_from_text,
    find_role_profile,
)
from app.services.profile_service import get_or_create_profile


def _resolve_role_benchmark(target_role: str) -> Tuple[RoleProfile, List[str], List[str]]:
    """Map target role string to a catalog RoleProfile (via exact/TF-IDF fallback)."""
    direct = find_role_profile(target_role)
    if direct is not None:
        return direct, list(direct.core_skills), list(direct.supporting_skills)

    # Custom role string: find closest catalog benchmark via TF-IDF + extract explicit role skills
    role_texts = [
        f"{r.title} {r.description} {' '.join(r.core_skills)} {' '.join(r.keywords)}"
        for r in CAREER_ROLES
    ]
    vectorizer = TfidfVectorizer(stop_words="english")
    matrix = vectorizer.fit_transform([target_role, *role_texts])
    sims = cosine_similarity(matrix[0:1], matrix[1:])[0]
    best_idx = int(sims.argmax())
    benchmark = CAREER_ROLES[best_idx]

    explicit = extract_skills_from_text(target_role)
    core_skills = merge_unique_skills(explicit, list(benchmark.core_skills))
    return benchmark, core_skills, list(benchmark.supporting_skills)


def run_skill_gap_analysis(
    db: Session,
    user: User,
    payload: SkillGapRequest,
) -> SkillGapReportResponse:
    """Evaluate missing core/supporting skills for a target role and persist report."""
    profile = get_or_create_profile(db, user)
    target_role = (
        payload.target_role.strip()
        if payload.target_role and payload.target_role.strip()
        else (profile.target_role or "")
    )
    if not target_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please specify a target role or set one in your Student Profile.",
        )

    if payload.current_skills is not None:
        current_skills = merge_unique_skills(payload.current_skills)
    else:
        current_skills, _, _, _ = gather_student_context(
            db=db,
            user=user,
            include_latest_resume=payload.include_latest_resume,
        )

    benchmark, core_skills, supporting_skills = _resolve_role_benchmark(target_role)
    current_lower = {s.lower() for s in current_skills}

    matched_core = [s for s in core_skills if s.lower() in current_lower]
    missing_core = [s for s in core_skills if s.lower() not in current_lower]
    matched_support = [s for s in supporting_skills if s.lower() in current_lower]
    missing_support = [s for s in supporting_skills if s.lower() not in current_lower]

    benchmark_lower = {s.lower() for s in [*core_skills, *supporting_skills]}
    bonus_skills = [s for s in current_skills if s.lower() not in benchmark_lower]

    core_pct = round((len(matched_core) / len(core_skills)) * 100) if core_skills else 100
    support_pct = (
        round((len(matched_support) / len(supporting_skills)) * 100)
        if supporting_skills
        else 100
    )
    readiness_score = round(0.75 * core_pct + 0.25 * support_pct)

    breakdown: List[SkillGapItem] = []
    for skill in core_skills:
        acquired = skill.lower() in current_lower
        breakdown.append(
            SkillGapItem(
                skill=skill,
                importance="core",
                status="acquired" if acquired else "missing",
                priority="Met" if acquired else "High",
            )
        )
    for skill in supporting_skills:
        acquired = skill.lower() in current_lower
        breakdown.append(
            SkillGapItem(
                skill=skill,
                importance="supporting",
                status="acquired" if acquired else "missing",
                priority="Met" if acquired else "Medium",
            )
        )

    if missing_core:
        action_summary = (
            f"You have {len(matched_core)}/{len(core_skills)} core skills for {target_role} "
            f"({readiness_score}% ready). Prioritize closing high-impact core gaps first: "
            f"{', '.join(missing_core[:4])}."
        )
    elif missing_support:
        action_summary = (
            f"You meet all {len(core_skills)} core skills for {target_role} ({readiness_score}% ready). "
            f"Strengthen competitiveness with supporting skills: {', '.join(missing_support[:3])}."
        )
    else:
        action_summary = (
            f"Excellent readiness ({readiness_score}%): you cover all core and supporting competencies "
            f"tracked for {target_role}."
        )

    report = SkillGapReport(
        user_id=user.id,
        target_role=target_role,
        matched_role_title=benchmark.title,
        readiness_score=readiness_score,
        core_coverage_percent=core_pct,
        supporting_coverage_percent=support_pct,
        current_skills=current_skills,
        matched_core_skills=matched_core,
        missing_core_skills=missing_core,
        matched_supporting_skills=matched_support,
        missing_supporting_skills=missing_support,
        bonus_skills=bonus_skills,
        skill_breakdown=[item.model_dump() for item in breakdown],
        action_summary=action_summary,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return _to_response(report)


def _to_response(report: SkillGapReport) -> SkillGapReportResponse:
    return SkillGapReportResponse(
        id=report.id,
        target_role=report.target_role,
        matched_role_title=report.matched_role_title,
        readiness_score=report.readiness_score,
        core_coverage_percent=report.core_coverage_percent,
        supporting_coverage_percent=report.supporting_coverage_percent,
        current_skills=list(report.current_skills or []),
        matched_core_skills=list(report.matched_core_skills or []),
        missing_core_skills=list(report.missing_core_skills or []),
        matched_supporting_skills=list(report.matched_supporting_skills or []),
        missing_supporting_skills=list(report.missing_supporting_skills or []),
        bonus_skills=list(report.bonus_skills or []),
        skill_breakdown=[SkillGapItem(**item) for item in (report.skill_breakdown or [])],
        action_summary=report.action_summary,
        created_at=report.created_at,
    )


def get_latest_skill_gap_report(db: Session, user: User) -> SkillGapReportResponse:
    """Return the authenticated student's most recent SkillGapReport."""
    report = db.scalar(
        select(SkillGapReport)
        .where(SkillGapReport.user_id == user.id)
        .order_by(desc(SkillGapReport.created_at), desc(SkillGapReport.id))
    )
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No skill gap analysis reports found yet.",
        )
    return _to_response(report)


def list_skill_gap_history(db: Session, user: User) -> List[SkillGapReportResponse]:
    """List past skill gap reports for the authenticated student, newest first."""
    records = db.scalars(
        select(SkillGapReport)
        .where(SkillGapReport.user_id == user.id)
        .order_by(desc(SkillGapReport.created_at), desc(SkillGapReport.id))
        .limit(10)
    ).all()
    return [_to_response(rec) for rec in records]

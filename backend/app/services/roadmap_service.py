"""Personalized Learning Roadmap Generator backed by skill gap analysis and optional LLM."""

from datetime import datetime, timezone
from typing import Dict, List

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models.learning import LearningRoadmap, RoadmapMilestone
from app.models.user import User
from app.schemas.career import SkillGapRequest
from app.schemas.roadmap import (
    LearningRoadmapResponse,
    RoadmapGenerateRequest,
    RoadmapMilestoneResponse,
)
from app.services.domain_catalog import find_role_profile
from app.services.llm_client import request_structured_llm_json
from app.services.profile_service import get_or_create_profile
from app.services.skill_gap_service import run_skill_gap_analysis

SKILL_RESOURCE_GUIDES: Dict[str, tuple[str, List[str]]] = {
    "Python": (
        "Build a modular CLI or data-processing utility with type hints and clean virtual environments.",
        ["Official Python 3 Tutorial (docs.python.org)", "Real Python: Functions, OOP & Packaging", "Exercism Python Track"],
    ),
    "JavaScript": (
        "Create an interactive DOM + async fetch mini-app using ES6+ modules and error handling.",
        ["MDN Web Docs: JavaScript Guide", "JavaScript.info: Async/Await & Promises"],
    ),
    "TypeScript": (
        "Migrate a JavaScript module to strict TypeScript interfaces, generics, and discriminated unions.",
        ["TypeScript Handbook (typescriptlang.org)", "Total TypeScript Beginners Tutorial"],
    ),
    "React": (
        "Build a multi-view SPA with reusable components, custom hooks, and live API state.",
        ["React Official Docs (react.dev/learn)", "Testing Library & Component Patterns"],
    ),
    "FastAPI": (
        "Implement a CRUD + JWT-protected FastAPI service with Pydantic validation and pytest endpoints.",
        ["FastAPI Official Tutorial (fastapi.tiangolo.com)", "SQLAlchemy 2.0 ORM Quickstart"],
    ),
    "Node.js": (
        "Develop a REST service with structured routing, validation middleware, and environment configs.",
        ["Node.js Official Guides", "Express/REST API Best Practices"],
    ),
    "SQL": (
        "Write analytical queries using JOINs, GROUP BY, CTEs, window functions, and indexes.",
        ["SQLBolt Interactive Lessons", "PostgreSQL Tutorial: Joins & Aggregations"],
    ),
    "PostgreSQL": (
        "Design normalized schemas with foreign keys, migrations, and query EXPLAIN checks.",
        ["PostgreSQL Official Documentation", "Use The Index, Luke!"],
    ),
    "REST APIs": (
        "Design versioned REST endpoints with OpenAPI docs, status codes, pagination, and auth.",
        ["Microsoft REST API Guidelines", "OpenAPI 3 Specification Guide"],
    ),
    "Docker": (
        "Containerize frontend and backend services with multi-stage Dockerfiles and Docker Compose.",
        ["Docker Getting Started Guide", "Play with Docker Labs"],
    ),
    "Git": (
        "Practice feature branching, rebasing, pull request reviews, and clean commit history.",
        ["Pro Git Book (git-scm.com)", "Learn Git Branching Interactive"],
    ),
    "Unit Testing": (
        "Achieve 80%+ automated test coverage on core services using fixtures and edge-case assertions.",
        ["Pytest Official Documentation", "Martin Fowler: Practical Test Pyramid"],
    ),
    "Pandas": (
        "Clean, merge, and aggregate a real public dataset into reproducible summary notebooks.",
        ["Pandas Getting Started Tutorials", "Kaggle Pandas Micro-Course"],
    ),
    "NumPy": (
        "Implement vectorized numerical transformations and matrix operations cleanly.",
        ["NumPy Quickstart Guide", "From Python to NumPy"],
    ),
    "Scikit-learn": (
        "Train, cross-validate, and evaluate classification/regression and TF-IDF pipelines.",
        ["Scikit-learn User Guide", "Kaggle Intro to Machine Learning"],
    ),
    "Machine Learning": (
        "Compare baseline vs tuned models using precision/recall/F1 and document error analysis.",
        ["Google Machine Learning Crash Course", "StatQuest ML Fundamentals"],
    ),
    "Statistics": (
        "Perform hypothesis testing, confidence intervals, and A/B test power calculations.",
        ["Khan Academy Statistics & Probability", "Seeing Theory Visual Guide"],
    ),
    "NLP": (
        "Build a text classification or keyword extraction pipeline using TF-IDF and evaluation metrics.",
        ["Scikit-learn Working With Text Data", "Hugging Face NLP Course"],
    ),
    "Linux": (
        "Automate log inspection, permissions, process management, and bash scripts in Linux.",
        ["Linux Journey", "OverTheWire Bandit Wargame"],
    ),
    "CI/CD": (
        "Configure an automated GitHub Actions workflow that runs lint, tests, and build checks on push.",
        ["GitHub Actions Quickstart", "Continuous Integration Best Practices"],
    ),
    "AWS": (
        "Deploy a stateless web API and managed database with least-privilege IAM roles.",
        ["AWS Skill Builder Cloud Essentials", "AWS Free Tier Architecture Guides"],
    ),
    "Cybersecurity": (
        "Audit a sample web application against the OWASP Top 10 and document remediation steps.",
        ["OWASP Top 10 Documentation", "PortSwigger Web Security Academy"],
    ),
    "Networking": (
        "Trace HTTP/TLS handshakes, DNS resolution, and TCP packets using diagnostic tools.",
        ["Cloudflare Learning Center: How the Internet Works", "Beej's Guide to Network Concepts"],
    ),
    "Tailwind CSS": (
        "Build a responsive design system with accessible contrast, grid layouts, and reusable UI primitives.",
        ["Tailwind CSS Official Docs", "Refactoring UI Principles"],
    ),
}


def _default_guide(skill: str, target_role: str) -> tuple[str, List[str]]:
    if skill in SKILL_RESOURCE_GUIDES:
        return SKILL_RESOURCE_GUIDES[skill]
    return (
        f"Build a focused practice module applying {skill} in a {target_role} workflow and document it on GitHub.",
        [f"{skill} Official Documentation", f"Applied {skill} Mini-Project Tutorial"],
    )


def _build_weekly_plan(
    target_role: str,
    duration_weeks: int,
    hours_per_week: int,
    missing_core: List[str],
    missing_support: List[str],
    matched_skills: List[str],
) -> tuple[List[str], List[dict]]:
    """Construct a deterministic, skill-gap-driven multi-week roadmap."""
    role = find_role_profile(target_role)
    prioritized = [*missing_core, *missing_support]
    if not prioritized:
        prioritized = list(role.core_skills[:4]) if role else ["System Design", "Unit Testing", "Portfolio Capstone"]

    focus_skills = prioritized[: max(duration_weeks - 1, 2)]
    milestones: List[dict] = []

    for week in range(1, duration_weeks + 1):
        if week == duration_weeks:
            capstone_project = (
                role.sample_projects[0]
                if role and role.sample_projects
                else f"End-to-end {target_role} portfolio project with tests and README"
            )
            milestones.append(
                {
                    "week_number": week,
                    "title": f"Capstone Integration & {target_role} Interview Readiness",
                    "skill_focus": "Capstone & Portfolio",
                    "description": (
                        f"Combine {', '.join(focus_skills[:3])} into a cohesive deployable project (~{hours_per_week} hrs). "
                        "Write architecture documentation, add automated tests, and rehearse technical walkthroughs."
                    ),
                    "deliverable": capstone_project,
                    "resources": [
                        "GitHub README & Architecture Diagram Template",
                        "CareerIQ AI Interview Preparation Assistant (Mock Session)",
                    ],
                }
            )
        else:
            skill = focus_skills[(week - 1) % len(focus_skills)]
            is_core_gap = skill in missing_core
            deliverable, resources = _default_guide(skill, target_role)
            priority_note = "high-priority core gap" if is_core_gap else "competitiveness booster"
            milestones.append(
                {
                    "week_number": week,
                    "title": f"Master {skill} Fundamentals & Applied Practice",
                    "skill_focus": skill,
                    "description": (
                        f"Dedicated {hours_per_week}-hour sprint addressing {skill} ({priority_note}) "
                        f"for {target_role}. Review core concepts and complete hands-on exercises."
                    ),
                    "deliverable": deliverable,
                    "resources": resources,
                }
            )

    _ = matched_skills
    return focus_skills, milestones


def _enrich_roadmap_with_llm(
    settings: Settings,
    target_role: str,
    duration_weeks: int,
    hours_per_week: int,
    focus_skills: List[str],
    milestones: List[dict],
) -> tuple[str, str, List[dict]]:
    """Optionally enrich overview and milestone wording via LLM if configured."""
    default_overview = (
        f"{duration_weeks}-week structured plan ({hours_per_week} hrs/week) targeting {target_role}, "
        f"prioritizing missing skills: {', '.join(focus_skills[:5])}."
    )
    if not settings.llm_configured:
        return "curated_ml", default_overview, milestones

    system_prompt = (
        "You are a student technical mentor. Respond strictly with JSON having keys: "
        "'overview' (2-sentence string) and 'milestones' (array matching each week_number with keys "
        "'week_number', 'title', 'description', 'deliverable'). Keep deliverables practical and verifiable."
    )
    user_prompt = (
        f"Target role: {target_role}\nDuration: {duration_weeks} weeks at {hours_per_week} hrs/week\n"
        f"Focus skills: {', '.join(focus_skills)}\n"
        f"Draft milestones: {milestones}"
    )
    llm_data = request_structured_llm_json(settings, system_prompt, user_prompt)
    if not llm_data or not isinstance(llm_data.get("milestones"), list):
        return "curated_ml", default_overview, milestones

    by_week = {
        int(m["week_number"]): m
        for m in llm_data["milestones"]
        if isinstance(m, dict) and "week_number" in m
    }
    enriched: List[dict] = []
    for base in milestones:
        override = by_week.get(base["week_number"], {})
        enriched.append(
            {
                **base,
                "title": str(override.get("title") or base["title"])[:200],
                "description": str(override.get("description") or base["description"]),
                "deliverable": str(override.get("deliverable") or base["deliverable"])[:300],
            }
        )
    overview = str(llm_data.get("overview") or default_overview).strip()
    return "llm_assisted", overview, enriched


def generate_learning_roadmap(
    db: Session,
    user: User,
    settings: Settings,
    payload: RoadmapGenerateRequest,
) -> LearningRoadmapResponse:
    """Generate and persist a personalized multi-week roadmap from student skill gaps."""
    profile = get_or_create_profile(db, user)
    target_role = (
        payload.target_role.strip()
        if payload.target_role and payload.target_role.strip()
        else (profile.target_role or "")
    )
    if not target_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a target role or set one in your Student Profile.",
        )

    gap_report = run_skill_gap_analysis(
        db=db,
        user=user,
        payload=SkillGapRequest(
            target_role=target_role,
            include_latest_resume=payload.include_latest_resume,
        ),
    )

    focus_skills, milestones_data = _build_weekly_plan(
        target_role=target_role,
        duration_weeks=payload.duration_weeks,
        hours_per_week=payload.hours_per_week,
        missing_core=gap_report.missing_core_skills,
        missing_support=gap_report.missing_supporting_skills,
        matched_skills=gap_report.matched_core_skills,
    )

    mode, overview, final_milestones = _enrich_roadmap_with_llm(
        settings=settings,
        target_role=target_role,
        duration_weeks=payload.duration_weeks,
        hours_per_week=payload.hours_per_week,
        focus_skills=focus_skills,
        milestones=milestones_data,
    )

    roadmap = LearningRoadmap(
        user_id=user.id,
        target_role=target_role,
        duration_weeks=payload.duration_weeks,
        hours_per_week=payload.hours_per_week,
        focus_skills=focus_skills,
        overview=overview,
        analysis_mode=mode,
    )
    for item in final_milestones:
        roadmap.milestones.append(
            RoadmapMilestone(
                week_number=item["week_number"],
                title=item["title"],
                skill_focus=item["skill_focus"],
                description=item["description"],
                deliverable=item["deliverable"],
                resources=item["resources"],
                is_completed=False,
            )
        )

    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)
    return to_roadmap_response(roadmap)


def to_roadmap_response(roadmap: LearningRoadmap) -> LearningRoadmapResponse:
    """Map LearningRoadmap ORM entity and milestones to API schema."""
    milestones = [
        RoadmapMilestoneResponse(
            id=m.id,
            week_number=m.week_number,
            title=m.title,
            skill_focus=m.skill_focus,
            description=m.description,
            deliverable=m.deliverable,
            resources=list(m.resources or []),
            is_completed=m.is_completed,
            completed_at=m.completed_at,
        )
        for m in roadmap.milestones
    ]
    total = len(milestones)
    completed = sum(1 for m in milestones if m.is_completed)
    progress = round((completed / total) * 100) if total else 0

    return LearningRoadmapResponse(
        id=roadmap.id,
        target_role=roadmap.target_role,
        duration_weeks=roadmap.duration_weeks,
        hours_per_week=roadmap.hours_per_week,
        focus_skills=list(roadmap.focus_skills or []),
        overview=roadmap.overview,
        analysis_mode=roadmap.analysis_mode,  # type: ignore[arg-type]
        completed_count=completed,
        total_count=total,
        progress_percent=progress,
        milestones=milestones,
        created_at=roadmap.created_at,
    )


def list_roadmaps(db: Session, user: User) -> List[LearningRoadmapResponse]:
    """List saved roadmaps for the authenticated student, newest first."""
    records = db.scalars(
        select(LearningRoadmap)
        .where(LearningRoadmap.user_id == user.id)
        .order_by(desc(LearningRoadmap.created_at), desc(LearningRoadmap.id))
    ).all()
    return [to_roadmap_response(r) for r in records]


def get_roadmap(db: Session, user: User, roadmap_id: int) -> LearningRoadmapResponse:
    """Fetch a specific roadmap owned by the current user."""
    roadmap = db.scalar(
        select(LearningRoadmap).where(
            LearningRoadmap.id == roadmap_id,
            LearningRoadmap.user_id == user.id,
        )
    )
    if roadmap is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning roadmap not found.",
        )
    return to_roadmap_response(roadmap)


def get_latest_roadmap(db: Session, user: User) -> LearningRoadmapResponse:
    """Fetch the student's most recently generated roadmap."""
    roadmap = db.scalar(
        select(LearningRoadmap)
        .where(LearningRoadmap.user_id == user.id)
        .order_by(desc(LearningRoadmap.created_at), desc(LearningRoadmap.id))
    )
    if roadmap is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No learning roadmaps found yet.",
        )
    return to_roadmap_response(roadmap)


def toggle_milestone_completion(
    db: Session,
    user: User,
    roadmap_id: int,
    milestone_id: int,
    is_completed: bool,
) -> LearningRoadmapResponse:
    """Toggle completion status on a roadmap milestone and return updated roadmap."""
    roadmap = db.scalar(
        select(LearningRoadmap).where(
            LearningRoadmap.id == roadmap_id,
            LearningRoadmap.user_id == user.id,
        )
    )
    if roadmap is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning roadmap not found.",
        )

    milestone = db.scalar(
        select(RoadmapMilestone).where(
            RoadmapMilestone.id == milestone_id,
            RoadmapMilestone.roadmap_id == roadmap.id,
        )
    )
    if milestone is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Milestone not found in this roadmap.",
        )

    milestone.is_completed = is_completed
    milestone.completed_at = datetime.now(timezone.utc) if is_completed else None
    db.add(milestone)
    db.commit()
    db.refresh(roadmap)
    return to_roadmap_response(roadmap)

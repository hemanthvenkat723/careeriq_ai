"""Health check and platform readiness endpoint."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import check_db_connection, get_db
from app.schemas.health import HealthResponse, ModuleReadiness

router = APIRouter(prefix="/health", tags=["Health"])

PLATFORM_MODULES = [
    ModuleReadiness(
        id="platform-core",
        name="Platform Core & SQLite Storage",
        description="FastAPI service, environment configuration, and SQLite database connectivity.",
        status="active",
    ),
    ModuleReadiness(
        id="auth-profile",
        name="Authentication & Student Profile",
        description="Argon2 password hashing, JWT authentication, and academic profile storage.",
        status="active",
    ),
    ModuleReadiness(
        id="resume-analyzer",
        name="AI Resume Analyzer",
        description="NLP-powered resume parsing, section evaluation, and improvement insights.",
        status="active",
    ),
    ModuleReadiness(
        id="career-engine",
        name="Career Recommendation Engine",
        description="Scikit-learn and profile-based matching for student career paths.",
        status="active",
    ),
    ModuleReadiness(
        id="skill-gap",
        name="Skill Gap Analyzer",
        description="Compares student skills against target job role competencies.",
        status="active",
    ),
    ModuleReadiness(
        id="learning-roadmap",
        name="Personalized Learning Roadmap Generator",
        description="Structured milestone plans with LLM enrichment and deterministic fallback.",
        status="active",
    ),
    ModuleReadiness(
        id="interview-assistant",
        name="AI Interview Preparation Assistant",
        description="Role-tailored mock interview questions, evaluation rubrics, and feedback.",
        status="active",
    ),
    ModuleReadiness(
        id="student-dashboard",
        name="Unified Student Dashboard",
        description="Consolidated employability metrics, progress tracking, and recommendations.",
        status="active",
    ),
]


@router.get("", response_model=HealthResponse, summary="Check backend and database health")
def get_health(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> HealthResponse | JSONResponse:
    """Return live backend, SQLite connectivity, and module readiness status."""
    db_ok = check_db_connection(db)
    payload = HealthResponse(
        status="healthy" if db_ok else "degraded",
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        database="connected" if db_ok else "disconnected",
        llm_mode="configured" if settings.llm_configured else "fallback_ready",
        timestamp_utc=datetime.now(timezone.utc).isoformat(),
        modules=PLATFORM_MODULES,
    )
    if not db_ok:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(),
        )
    return payload

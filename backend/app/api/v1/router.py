"""Central API v1 router aggregating all module routers."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    career,
    dashboard,
    health,
    interview,
    profile,
    resume,
    roadmap,
    skills,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(profile.router)
api_router.include_router(resume.router)
api_router.include_router(career.router)
api_router.include_router(skills.router)
api_router.include_router(roadmap.router)
api_router.include_router(interview.router)
api_router.include_router(dashboard.router)

"""Schemas for system health and architecture readiness responses."""

from typing import List, Literal

from pydantic import BaseModel


class ModuleReadiness(BaseModel):
    """Represents a CareerIQ AI platform module and its current build status."""

    id: str
    name: str
    description: str
    status: Literal["active", "planned"]


class HealthResponse(BaseModel):
    """Response payload returned by the `/api/v1/health` endpoint."""

    status: Literal["healthy", "degraded"]
    app_name: str
    version: str
    environment: str
    database: Literal["connected", "disconnected"]
    llm_mode: Literal["configured", "fallback_ready"]
    timestamp_utc: str
    modules: List[ModuleReadiness]

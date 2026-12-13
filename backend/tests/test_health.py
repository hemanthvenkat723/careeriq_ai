"""Tests for root and `/api/v1/health` endpoints."""

from fastapi.testclient import TestClient

from app.main import app


def test_root_endpoint() -> None:
    """Root endpoint should return API metadata and navigation links."""
    with TestClient(app) as client:
        response = client.get("/")

    assert response.status_code == 200
    payload = response.json()
    assert payload["name"] == "CareerIQ AI API"
    assert payload["health_url"] == "/api/v1/health"


def test_health_endpoint() -> None:
    """Health endpoint should verify SQLite connectivity and module readiness."""
    with TestClient(app) as client:
        response = client.get("/api/v1/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "healthy"
    assert payload["database"] == "connected"
    assert payload["llm_mode"] in ("configured", "fallback_ready")
    assert len(payload["modules"]) == 8
    active_ids = {mod["id"] for mod in payload["modules"] if mod["status"] == "active"}
    assert len(active_ids) == 8

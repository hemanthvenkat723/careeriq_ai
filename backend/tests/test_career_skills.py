"""Tests for Career Recommendation Engine and Skill Gap Analyzer endpoints."""

from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app


@pytest.fixture()
def auth_client(tmp_path: Path):
    """Provide an authenticated TestClient backed by an isolated SQLite database."""
    db_path = tmp_path / "test_career_skills.db"
    engine = create_engine(
        f"sqlite:///{db_path}", connect_args={"check_same_thread": False}, future=True
    )
    testing_session_local = sessionmaker(
        autocommit=False, autoflush=False, bind=engine, future=True
    )
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = testing_session_local()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        reg_res = test_client.post(
            "/api/v1/auth/register",
            json={
                "email": "data.student@example.edu",
                "full_name": "Meera Nair",
                "password": "DataPass123",
            },
        )
        token = reg_res.json()["access_token"]
        yield test_client, {"Authorization": f"Bearer {token}"}
    app.dependency_overrides.clear()
    engine.dispose()


def test_career_recommendations_rank_matching_domain_first(auth_client) -> None:
    """A student with Python/ML/Pandas skills should rank Data Scientist highest."""
    client, headers = auth_client

    roles_res = client.get("/api/v1/career/roles")
    assert roles_res.status_code == 200
    assert len(roles_res.json()) == 8

    client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": "Meera Nair",
            "major": "Data Science",
            "target_role": "Data Scientist & ML Engineer",
            "experience_level": "student",
            "skills": ["Python", "SQL", "Pandas", "NumPy", "Scikit-learn", "Machine Learning"],
            "interests": ["Machine Learning", "NLP"],
        },
    )

    rec_res = client.post(
        "/api/v1/career/recommend",
        headers=headers,
        json={"include_latest_resume": True, "top_n": 5},
    )
    assert rec_res.status_code == 200
    recs = rec_res.json()["recommendations"]
    assert len(recs) == 5
    assert recs[0]["role_id"] == "data-scientist"
    assert recs[0]["match_score"] >= 70
    assert "Statistics" in recs[0]["missing_core_skills"]

    latest_res = client.get("/api/v1/career/latest", headers=headers)
    assert latest_res.status_code == 200
    assert latest_res.json()["recommendations"][0]["role_id"] == "data-scientist"


def test_skill_gap_analysis_and_history(auth_client) -> None:
    """Skill gap analyzer should accurately compute coverage, missing skills, and persist history."""
    client, headers = auth_client

    client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": "Meera Nair",
            "target_role": "Backend Software Engineer",
            "experience_level": "student",
            "skills": ["Python", "SQL", "Git"],
            "interests": [],
        },
    )

    gap_res = client.post(
        "/api/v1/skills/gap-analysis",
        headers=headers,
        json={"include_latest_resume": False},
    )
    assert gap_res.status_code == 200
    report = gap_res.json()
    assert report["target_role"] == "Backend Software Engineer"
    assert set(report["matched_core_skills"]) == {"Python", "SQL", "Git"}
    assert "Docker" in report["missing_core_skills"]
    assert 0 < report["readiness_score"] < 100

    # Custom role string fallback should still work cleanly
    custom_res = client.post(
        "/api/v1/skills/gap-analysis",
        headers=headers,
        json={"target_role": "FastAPI Cloud Backend Developer"},
    )
    assert custom_res.status_code == 200
    assert "FastAPI" in [item["skill"] for item in custom_res.json()["skill_breakdown"]]

    hist_res = client.get("/api/v1/skills/gap-analysis/history", headers=headers)
    assert hist_res.status_code == 200
    assert len(hist_res.json()) == 2

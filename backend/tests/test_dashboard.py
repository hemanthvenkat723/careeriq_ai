"""Tests for the Unified Student Dashboard aggregation endpoint."""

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
    db_path = tmp_path / "test_dashboard.db"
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
                "email": "dash@example.edu",
                "full_name": "Ananya Rao",
                "password": "DashPassword123",
            },
        )
        token = reg_res.json()["access_token"]
        yield test_client, {"Authorization": f"Bearer {token}"}
    app.dependency_overrides.clear()
    engine.dispose()


def test_dashboard_aggregates_real_progress(auth_client) -> None:
    """Dashboard should start with zero fabricated scores and climb as modules are completed."""
    client, headers = auth_client

    empty_dash = client.get("/api/v1/dashboard", headers=headers)
    assert empty_dash.status_code == 200
    d0 = empty_dash.json()
    assert d0["latest_resume"] is None
    assert d0["top_career_match"] is None
    assert d0["latest_skill_gap"] is None
    assert d0["active_roadmap"] is None
    assert d0["latest_interview"] is None
    assert d0["completed_signals_count"] == 0
    assert d0["employability_score"] <= 5
    assert len(d0["next_actions"]) >= 4

    # Populate Profile, Resume, Career, Skill Gap, Roadmap, and Interview
    client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": "Ananya Rao",
            "degree": "B.Tech",
            "major": "Computer Science",
            "graduation_year": 2027,
            "target_role": "Backend Software Engineer",
            "experience_level": "student",
            "skills": ["Python", "SQL", "FastAPI", "Git"],
            "interests": ["Backend Systems"],
            "bio": "CS student building backend APIs.",
        },
    )
    client.post(
        "/api/v1/resume/analyze",
        headers=headers,
        data={
            "resume_text": (
                "Ananya Rao | ananya@example.edu | https://github.com/ananya\n"
                "Education: B.Tech CS 2027\n"
                "Experience: Built Python FastAPI SQL REST APIs reducing latency by 30%.\n"
                "Projects: Designed Dockerized microservices with 90% pytest coverage.\n"
                "Skills: Python, FastAPI, SQL, PostgreSQL, Docker, Git"
            ),
            "target_role": "Backend Software Engineer",
        },
    )
    client.post("/api/v1/career/recommend", headers=headers, json={"top_n": 3})
    rm = client.post(
        "/api/v1/roadmap/generate",
        headers=headers,
        json={"target_role": "Backend Software Engineer", "duration_weeks": 4, "hours_per_week": 8},
    ).json()
    client.patch(
        f"/api/v1/roadmap/{rm['id']}/milestones/{rm['milestones'][0]['id']}",
        headers=headers,
        json={"is_completed": True},
    )
    sess = client.post(
        "/api/v1/interview/sessions",
        headers=headers,
        json={"target_role": "Backend Software Engineer", "question_count": 3},
    ).json()
    client.post(
        f"/api/v1/interview/sessions/{sess['id']}/answer",
        headers=headers,
        json={
            "turn_id": sess["turns"][0]["id"],
            "answer": (
                "I organize Python services using a virtual environment, type hints, modular routers, "
                "explicit exception handling, and pytest suites because clear separation makes APIs reliable."
            ),
        },
    )

    full_dash = client.get("/api/v1/dashboard", headers=headers)
    assert full_dash.status_code == 200
    d1 = full_dash.json()
    assert d1["completed_signals_count"] == 5
    assert d1["employability_score"] >= 50
    assert d1["latest_resume"] is not None
    assert d1["top_career_match"] is not None
    assert d1["latest_skill_gap"] is not None
    assert d1["active_roadmap"]["progress_percent"] == 25
    assert d1["latest_interview"]["average_score"] is not None
    assert d1["activity_counts"]["resume_analyses_count"] == 1

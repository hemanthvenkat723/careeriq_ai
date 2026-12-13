"""Tests for Personalized Learning Roadmap Generator and AI Interview Assistant."""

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
    db_path = tmp_path / "test_roadmap_interview.db"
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
                "email": "roadmap.student@example.edu",
                "full_name": "Karan Shah",
                "password": "RoadmapPass123",
            },
        )
        token = reg_res.json()["access_token"]
        yield test_client, {"Authorization": f"Bearer {token}"}
    app.dependency_overrides.clear()
    engine.dispose()


def test_roadmap_generation_and_milestone_toggling(auth_client) -> None:
    """Generating a roadmap should build weekly milestones from skill gaps and track completion."""
    client, headers = auth_client

    client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": "Karan Shah",
            "target_role": "Backend Software Engineer",
            "experience_level": "student",
            "skills": ["Python", "Git"],
            "interests": ["Backend Systems"],
        },
    )

    gen_res = client.post(
        "/api/v1/roadmap/generate",
        headers=headers,
        json={"duration_weeks": 4, "hours_per_week": 12},
    )
    assert gen_res.status_code == 201
    roadmap = gen_res.json()
    assert roadmap["target_role"] == "Backend Software Engineer"
    assert roadmap["total_count"] == 4
    assert roadmap["completed_count"] == 0
    assert roadmap["progress_percent"] == 0
    assert roadmap["analysis_mode"] == "curated_ml"

    first_milestone_id = roadmap["milestones"][0]["id"]
    toggle_res = client.patch(
        f"/api/v1/roadmap/{roadmap['id']}/milestones/{first_milestone_id}",
        headers=headers,
        json={"is_completed": True},
    )
    assert toggle_res.status_code == 200
    updated = toggle_res.json()
    assert updated["completed_count"] == 1
    assert updated["progress_percent"] == 25

    latest_res = client.get("/api/v1/roadmap/latest", headers=headers)
    assert latest_res.status_code == 200
    assert latest_res.json()["id"] == roadmap["id"]


def test_interview_session_and_answer_scoring(auth_client) -> None:
    """Mock interview sessions should generate questions and score substantive answers higher."""
    client, headers = auth_client

    start_res = client.post(
        "/api/v1/interview/sessions",
        headers=headers,
        json={
            "target_role": "Backend Software Engineer",
            "interview_type": "mixed",
            "difficulty": "entry",
            "question_count": 3,
        },
    )
    assert start_res.status_code == 201
    session = start_res.json()
    assert session["total_questions"] == 3
    assert session["answered_count"] == 0
    assert session["average_score"] is None

    first_turn = session["turns"][0]
    strong_answer = (
        "I structure Python backend services using a dedicated virtual environment with pinned dependencies, "
        "type hints on modular service functions, explicit exception handling, and automated pytest test suites "
        "because isolating side effects makes endpoints easier to verify and maintain."
    )
    ans_res = client.post(
        f"/api/v1/interview/sessions/{session['id']}/answer",
        headers=headers,
        json={"turn_id": first_turn["id"], "answer": strong_answer},
    )
    assert ans_res.status_code == 200
    updated_session = ans_res.json()
    assert updated_session["answered_count"] == 1
    assert updated_session["average_score"] is not None
    assert updated_session["average_score"] >= 60
    assert len(updated_session["turns"][0]["strengths"]) >= 1

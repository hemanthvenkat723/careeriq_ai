"""Tests for the AI Resume Analyzer endpoints and NLP/ML scoring service."""

from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app

SAMPLE_RESUME_TEXT = """
Asha Patel
asha.patel@university.edu | +1 (555) 234-5678 | https://github.com/ashapatel

Summary
Computer Science undergraduate focused on full stack web engineering and applied machine learning.

Education
B.Tech in Computer Science, State University (2023 - 2027), GPA: 3.8/4.0

Experience
Software Engineering Intern, Acme Labs (Summer 2026)
- Built REST APIs with Python, FastAPI, and PostgreSQL reducing query latency by 35%.
- Implemented automated pytest test suites achieving 92% coverage across 12 endpoints.

Projects
CareerIQ Web Prototype
- Designed React and Tailwind CSS frontend connected to Dockerized FastAPI services for 200+ student users.

Technical Skills
Python, FastAPI, JavaScript, React, SQL, PostgreSQL, Docker, Git, Pytest
"""


@pytest.fixture()
def auth_client(tmp_path: Path):
    """Provide an authenticated TestClient backed by an isolated SQLite database."""
    db_path = tmp_path / "test_resume.db"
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
                "email": "asha.resume@example.edu",
                "full_name": "Asha Patel",
                "password": "ResumePass123",
            },
        )
        token = reg_res.json()["access_token"]
        yield test_client, {"Authorization": f"Bearer {token}"}
    app.dependency_overrides.clear()
    engine.dispose()


def test_analyze_pasted_resume_and_history_lifecycle(auth_client) -> None:
    """Submitting resume text should return NLP scores, persist history, and allow deletion."""
    client, headers = auth_client

    res = client.post(
        "/api/v1/resume/analyze",
        headers=headers,
        data={
            "resume_text": SAMPLE_RESUME_TEXT,
            "target_role": "Backend Software Engineer",
            "sync_skills_to_profile": "true",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["overall_score"] >= 70
    assert data["role_match_score"] is not None
    assert data["role_match_score"] >= 50
    assert data["analysis_mode"] == "nlp_ml"
    assert "Python" in data["extracted_skills"]
    assert "FastAPI" in data["extracted_skills"]
    assert "education" in data["detected_sections"]
    assert "experience" in data["detected_sections"]

    # Confirm extracted skills were merged into student profile
    profile_res = client.get("/api/v1/profile", headers=headers)
    assert profile_res.status_code == 200
    assert "Python" in profile_res.json()["skills"]

    # Confirm history lists the saved analysis
    hist_res = client.get("/api/v1/resume/history", headers=headers)
    assert hist_res.status_code == 200
    assert len(hist_res.json()) == 1
    analysis_id = hist_res.json()[0]["id"]

    # Fetch single record
    detail_res = client.get(f"/api/v1/resume/{analysis_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["id"] == analysis_id

    # Delete record
    del_res = client.delete(f"/api/v1/resume/{analysis_id}", headers=headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/v1/resume/{analysis_id}", headers=headers).status_code == 404


def test_analyze_uploaded_txt_and_validation_errors(auth_client) -> None:
    """Uploading a valid TXT file should succeed; unsupported or short inputs should fail."""
    client, headers = auth_client

    txt_bytes = BytesIO(SAMPLE_RESUME_TEXT.encode("utf-8"))
    ok_res = client.post(
        "/api/v1/resume/analyze",
        headers=headers,
        files={"file": ("asha_cv.txt", txt_bytes, "text/plain")},
    )
    assert ok_res.status_code == 201
    assert ok_res.json()["filename"] == "asha_cv.txt"

    bad_ext = client.post(
        "/api/v1/resume/analyze",
        headers=headers,
        files={"file": ("malware.exe", BytesIO(b"MZ..."), "application/octet-stream")},
    )
    assert bad_ext.status_code == 400

    short_text = client.post(
        "/api/v1/resume/analyze",
        headers=headers,
        data={"resume_text": "Too short"},
    )
    assert short_text.status_code == 422

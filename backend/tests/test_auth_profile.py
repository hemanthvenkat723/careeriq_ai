"""Tests for student registration, JWT authentication, and profile persistence."""

from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path: Path):
    """Provide a TestClient backed by an isolated temporary SQLite database."""
    db_path = tmp_path / "test_careeriq.db"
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
        yield test_client
    app.dependency_overrides.clear()
    engine.dispose()


def test_register_login_and_me(client: TestClient) -> None:
    """Students should be able to register, log in, and query `/auth/me`."""
    register_payload = {
        "email": "Asha.Student@example.edu",
        "full_name": "Asha Patel",
        "password": "StrongPassword123",
    }
    reg_res = client.post("/api/v1/auth/register", json=register_payload)
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    assert reg_data["token_type"] == "bearer"
    assert reg_data["user"]["email"] == "asha.student@example.edu"
    assert reg_data["user"]["full_name"] == "Asha Patel"

    # Duplicate email should fail cleanly with 409
    dup_res = client.post("/api/v1/auth/register", json=register_payload)
    assert dup_res.status_code == 409

    # Wrong password should return 401
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "asha.student@example.edu", "password": "WrongPassword99"},
    )
    assert bad_login.status_code == 401

    # Valid login should return a fresh JWT
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "asha.student@example.edu", "password": "StrongPassword123"},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]

    # Unauthenticated `/auth/me` should fail with 401
    unauth_res = client.get("/api/v1/auth/me")
    assert unauth_res.status_code == 401

    # Authenticated `/auth/me` should return the user
    me_res = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "asha.student@example.edu"


def test_profile_get_and_update(client: TestClient) -> None:
    """Authenticated students should be able to read and update their profile."""
    reg_res = client.post(
        "/api/v1/auth/register",
        json={
            "email": "rahul@example.edu",
            "full_name": "Rahul Verma",
            "password": "CareerPass2026",
        },
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    initial_profile = client.get("/api/v1/profile", headers=headers)
    assert initial_profile.status_code == 200
    assert initial_profile.json()["profile_completion"] == 12  # full_name only (1/8)

    update_payload = {
        "full_name": "Rahul Verma",
        "degree": "B.Tech",
        "major": "Computer Science",
        "graduation_year": 2027,
        "target_role": "Backend Software Engineer",
        "experience_level": "student",
        "skills": ["Python", "python", "FastAPI", "SQLite"],
        "interests": ["Distributed Systems", "Applied AI"],
        "bio": "Final-year CS undergraduate building backend and AI web systems.",
    }
    update_res = client.put("/api/v1/profile", json=update_payload, headers=headers)
    assert update_res.status_code == 200
    data = update_res.json()
    assert data["degree"] == "B.Tech"
    assert data["skills"] == ["Python", "FastAPI", "SQLite"]
    assert data["profile_completion"] == 100

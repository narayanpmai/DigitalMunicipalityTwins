import os
import sys
from typing import Iterator

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from main import app
from core.database import SessionLocal
from models.user import User, UserRole


@pytest.fixture(scope="session")
def client() -> Iterator[TestClient]:
    """Shared TestClient wrapping the FastAPI app with automatic dependency cleanup."""
    with TestClient(app) as tc:
        yield tc


@pytest.fixture()
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def clear_dependency_overrides():
    yield
    app.dependency_overrides.clear()


def make_test_user(role: UserRole, tenant_id: str = "panchpokhari", user_id: str = "test-user-id") -> User:
    return User(
        id=user_id,
        email=f"{user_id}@test.local",
        role=role,
        tenant_id=tenant_id,
        is_active=True,
    )

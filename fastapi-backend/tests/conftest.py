import os
import sys
from typing import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL", "").strip()
if TEST_DATABASE_URL:
    os.environ["DATABASE_URL"] = TEST_DATABASE_URL

from core.config import get_settings

get_settings.cache_clear()

from core.database import SessionLocal as DefaultSessionLocal, create_configured_engine, get_db
from main import app
from models.user import User, UserRole

if TEST_DATABASE_URL:
    test_engine = create_configured_engine(TEST_DATABASE_URL)
    TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
else:
    test_engine = None
    TestSessionLocal = DefaultSessionLocal


def _override_get_db():
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="session")
def client() -> Iterator[TestClient]:
    """Shared TestClient wrapping the FastAPI app with automatic dependency cleanup."""
    if TEST_DATABASE_URL:
        app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as tc:
        yield tc


@pytest.fixture()
def db_session():
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def clear_dependency_overrides():
    if TEST_DATABASE_URL:
        app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()
    if TEST_DATABASE_URL:
        app.dependency_overrides[get_db] = _override_get_db


def make_test_user(role: UserRole, tenant_id: str = "panchpokhari", user_id: str = "test-user-id") -> User:
    return User(
        id=user_id,
        email=f"{user_id}@test.local",
        role=role,
        tenant_id=tenant_id,
        is_active=True,
    )

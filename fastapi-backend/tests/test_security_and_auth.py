import io
import os
import pytest
from fastapi import HTTPException

from api.routers.auth import get_current_user
from core.security import (
    SlidingWindowRateLimiter,
    _resolve_jwt_secret,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    hash_password,
    verify_password,
)
from main import app
from models.user import UserRole
from tests.conftest import make_test_user


def test_production_secret_guard_rejects_weak_secrets(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "production")
    monkeypatch.setenv("JWT_SECRET", "changeme")
    with pytest.raises(RuntimeError):
        _resolve_jwt_secret("JWT_SECRET")


def test_sliding_window_rate_limiter_enforces_limit_and_reset():
    limiter = SlidingWindowRateLimiter(max_attempts=3, window_seconds=60)
    limiter.hit_or_raise("ip:1.2.3.4")
    limiter.hit_or_raise("ip:1.2.3.4")
    limiter.hit_or_raise("ip:1.2.3.4")
    with pytest.raises(HTTPException) as exc:
        limiter.hit_or_raise("ip:1.2.3.4")
    assert exc.value.status_code == 429
    # Independent keys remain unblocked
    limiter.hit_or_raise("ip:5.6.7.8")
    limiter.reset("ip:1.2.3.4")
    limiter.hit_or_raise("ip:1.2.3.4")


def test_password_hashing_and_jwt_type_separation():
    hashed = hash_password("StrongPass!2026")
    assert verify_password("StrongPass!2026", hashed) is True
    assert verify_password("WrongPass", hashed) is False

    access = create_access_token({"sub": "u-1", "type": "access"})
    refresh = create_refresh_token({"sub": "u-1", "type": "refresh"})
    assert decode_access_token(access)["sub"] == "u-1"
    assert decode_refresh_token(refresh)["sub"] == "u-1"
    # Access token must not decode with refresh secret (unless identical keys)
    if access != refresh:
        assert decode_refresh_token(access) is None


def test_security_headers_and_no_store_on_auth(client):
    res = client.get("/api/v1/settings/public", headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 200
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "SAMEORIGIN"

    auth_res = client.post("/api/v1/auth/refresh", json={"refresh_token": "invalid"})
    assert auth_res.status_code in (400, 401, 422)
    assert "no-store" in (auth_res.headers.get("Cache-Control") or "").lower()


@pytest.mark.parametrize("bad_file", ["xss.svg", "payload.html", "payload.js", "xxe.xml", "bad.htm"])
def test_dangerous_upload_paths_blocked(client, bad_file):
    res = client.get(f"/uploads/{bad_file}")
    assert res.status_code == 403


def test_media_upload_rejects_svg_xss(client):
    staff = make_test_user(UserRole.ADMIN, tenant_id="panchpokhari", user_id="media-admin")
    app.dependency_overrides[get_current_user] = lambda: staff
    svg_bytes = io.BytesIO(b"<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>")
    res = client.post(
        "/api/v1/media/upload",
        files={"file": ("exploit.svg", svg_bytes, "image/svg+xml")},
        headers={"X-Tenant-Id": "panchpokhari"},
    )
    assert res.status_code in (400, 415)

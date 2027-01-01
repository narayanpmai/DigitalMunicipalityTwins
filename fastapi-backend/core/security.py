"""
JWT Security utilities for Municipal Digital Twins FastAPI Backend.
Handles access token generation, refresh token generation, and verification.
"""
import hashlib
import logging
import os
import secrets
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import HTTPException, status

logger = logging.getLogger("uvicorn.error")

_ENV_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
if os.path.exists(_ENV_PATH):
    load_dotenv(_ENV_PATH, override=False)

_INSECURE_PLACEHOLDERS = {
    "",
    "p5digital-jwt-secret-change-in-production",
    "p5digital-refresh-secret-change-in-production",
    "production-jwt-secret-key-change-me",
    "production-refresh-secret-key-change-me",
    "your-super-secret-key",
    "changeme",
    "secret",
}


_INSECURE_SUBSTRINGS = (
    "change-in-production",
    "change-me",
    "changeme",
    "placeholder",
    "your-super-secret",
    "local-dev",
    "example-secret",
    "default-secret",
)


def _resolve_jwt_secret(env_var: str) -> str:
    val = (os.getenv(env_var) or "").strip()
    val_lower = val.lower()
    is_prod = os.getenv("ENVIRONMENT", "").strip().lower() == "production"
    is_weak = (
        val in _INSECURE_PLACEHOLDERS
        or len(val) < 32
        or any(tok in val_lower for tok in _INSECURE_SUBSTRINGS)
    )
    if is_weak:
        if is_prod:
            raise RuntimeError(
                f"{env_var} must be configured in .env with a strong secret (>= 32 chars) when ENVIRONMENT=production."
            )
        logger.warning(f"{env_var} is missing or weak; using deterministic non-production dev key across workers.")
        seed = f"municipal-digital-twins-local-dev:{env_var}:{os.getenv('DB_NAME', 'p5digital')}"
        return hashlib.sha256(seed.encode("utf-8")).hexdigest()
    return val


# ─── Config ──────────────────────────────────────────────────────────────────
JWT_SECRET = _resolve_jwt_secret("JWT_SECRET")
JWT_REFRESH_SECRET = _resolve_jwt_secret("JWT_REFRESH_SECRET")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("JWT_ACCESS_EXPIRES_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("JWT_REFRESH_EXPIRES_DAYS", "30"))


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter for auth and sensitive endpoints."""

    def __init__(self, max_attempts: int = 15, window_seconds: int = 300, max_keys: int = 10000):
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self.max_keys = max_keys
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit_or_raise(self, key: str, detail: str = "धेरै पटक असफल प्रयास भयो। कृपया केही मिनेटपछि पुनः प्रयास गर्नुहोस्।") -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            if len(self._hits) > self.max_keys:
                expired_keys = [k for k, dq in self._hits.items() if not dq or dq[-1] < cutoff]
                for k in expired_keys:
                    self._hits.pop(k, None)
                if len(self._hits) > self.max_keys:
                    self._hits.clear()
            bucket = self._hits[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_attempts:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=detail,
                )
            bucket.append(now)

    def reset(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)


login_rate_limiter = SlidingWindowRateLimiter(max_attempts=20, window_seconds=300)

def hash_password(password: str) -> str:
    # Hash a password for the first time
    # (Using bcrypt, the salt is saved into the hash itself)
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(plain_password: str, hashed_password: str) -> bool:
    # Check hashed password. Using bcrypt, the salt is saved into the hash itself
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except ValueError:
        return False


# ─── JWT Token utilities ─────────────────────────────────────────────────────

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now_utc = datetime.now(timezone.utc)
    expire = now_utc + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "iat": now_utc})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now_utc = datetime.now(timezone.utc)
    expire = now_utc + (expires_delta or timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS))
    to_encode.update({"exp": expire, "iat": now_utc})
    return jwt.encode(to_encode, JWT_REFRESH_SECRET, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def decode_refresh_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, JWT_REFRESH_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        return None

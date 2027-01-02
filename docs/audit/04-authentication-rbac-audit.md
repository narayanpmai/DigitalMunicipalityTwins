# 04. Authentication, RBAC & Access Control Audit

**Audit Date:** 2026-12-31  
**Primary Sources:** `fastapi-backend/core/security.py`, `fastapi-backend/core/permissions.py`, `fastapi-backend/api/routers/auth.py`, `fastapi-backend/models/user.py`

## Verified Strengths
- Password hashing uses **`bcrypt`** (`core/security.py:93-105`).
- Refresh tokens are stored **SHA-256 hashed** in PostgreSQL (`auth.py:132,369`).
- Strong JWT secret enforcement raises `RuntimeError` when `ENVIRONMENT=production` and secret is weak/placeholder (`core/security.py:37-49`).
- Login and public registration apply sliding-window rate limiting (`auth.py:254,397`).
- Publicly registered accounts default to `is_active = False` pending municipal approval (`auth.py:402`).
- `Cache-Control: no-store` is set on `/api/v1/auth` responses (`main.py:96-97`).

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Root Cause | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| AUTH-001 | Auth / Login | **Global** | `fastapi-backend/api/routers/auth.py:276-305` | Removed **both** the dev weak-password/DB-overwrite bypass **and** the hardcoded `is_explicit_dev` auto-seed block from `login()` | **P0 Critical** | `py_compile` + `AUTH_TOKEN_VERSION_IMPORT_OK` + `FULL_APP_LOAD_OK` | Use standalone CLI seed script only | **FIXED & VERIFIED** (static/import OK) |
| AUTH-002 | Session / Logout | Global | `models/user.py:54`, `alembic/versions/0013_user_token_version.py`, `auth.py`, `users.py` | Added `token_version` (`"tokenVersion"`) column, idempotent Alembic migration `0013_user_token_version`, `"tv"` JWT claim enforcement in `get_current_user()`, and immediate bump + `refresh_token = None` on logout, password change (`>=8` chars), role change, deactivate, and soft-delete *(backward-compatible rollout for legacy pre-deploy tokens when `token_version == 1`)* | P1 High | `py_compile` + `AUTH_TOKEN_VERSION_IMPORT_OK` | Apply migration `0013_user_token_version` on staging first & run pytest | **FIXED & VERIFIED** (static/import OK; migration NOT yet run on live DB) |
| AUTH-003 | Rate Limiting | Global | `fastapi-backend/core/security.py:61-91` | `SlidingWindowRateLimiter` is in-memory per process worker | P1 High | `self._hits = defaultdict(deque)` | No shared Redis/DB backing | Use Redis or PostgreSQL table for multi-worker brute-force/lockout protection | PENDING |
| AUTH-004 | RBAC Helper | Cross-Tenant | `core/permissions.py`, `document.py`, `audit.py`, `e_office.py`, `fiscal_year.py`, `ward.py`, `branch.py`, `employee.py`, `users.py`, `demographics.py`, `master_data.py`, `odk_service_router.py`, `recruitment/helpers.py` | Migrated all active `require_roles()` & `require_roles_or_feature()` callers onto `require_tenant_roles` / `require_tenant_roles_or_feature` chaining `require_tenant_access()` (`60+` routes + recruitment). *(Note: unused imports remain in `recruitment/{applications,overview,payments,vacancies}.py`.)* | P1 High | `py_compile` + isolated imports + FastAPI route binding OK | Consolidate callers onto `require_tenant_roles` / `require_tenant_roles_or_feature` | **FIXED & VERIFIED** (static/import/route binding OK; runtime pytest NOT TESTED) |
| AUTH-005 | Ward Access | Municipal | `fastapi-backend/core/permissions.py:185-198` | Restricted `require_ward_access()` bypass strictly to `is_central_admin(current_user)`, `ADMIN`, and `CAO` (municipal `IT_ADMIN` no longer bypasses ward scope) | P2 Medium | `py_compile` + import OK | Restrict bypass to `is_central_admin`, `ADMIN`, `CAO` | **FIXED & VERIFIED** (static/import OK) |
| AUTH-006 | Token Storage (Web) | Global | `frontend/src/api/client.ts:6-8` | Access token stored in `localStorage` (`p5_token`) — readable by any XSS | P1 High | `localStorage.getItem('p5_token')` | SPA bearer pattern | Evaluate `HttpOnly; Secure; SameSite=Lax` cookie auth + strict CSP | PENDING |
| AUTH-007 | JWT Timestamps | Global | `fastapi-backend/core/security.py:121-135` | Upgraded `datetime.utcnow()` → `datetime.now(timezone.utc)` for `exp`/`iat` | P3 Low | `BATCH_4_SECURITY_UNIT_TESTS_OK` | None | **FIXED & VERIFIED** (unit OK) |
| AUTH-008 | MFA Readiness | Admin | `auth.py` | No MFA / TOTP support for `SUPER_ADMIN`, `ADMIN`, `CAO` | P2 Medium | Not implemented in `auth.py` | Not yet scheduled | Add optional/mandatory TOTP 2FA for privileged roles | PENDING |
| AUTH-009 | Unauth Compute | Global | `analytics.py:1012-1058`, `tts.py:153-163` | Added `rate_limit_public(...)` to both forecast POSTs (`30/300s`) and TTS `/generate` (`20/300s`) + `2000`-char text cap | P1 High | `py_compile` + import OK | Keep rate limiter backed by Redis for multi-worker scale (`AUTH-003`) | **FIXED & VERIFIED** (static/import OK) |
| AUTH-010 | Config Placeholder Bypass | Prod Deploy | `.env.example`, `fastapi-backend/.env.example`, `core/security.py:38-60` | Scrubbed all placeholder secrets in both `.env.example` files and added `_INSECURE_SUBSTRINGS` guard in `_resolve_jwt_secret()` (verified rejecting `>=32`-char placeholders in prod) | P1 High | `BATCH_4_SECURITY_UNIT_TESTS_OK` | None | **FIXED & VERIFIED** (unit OK) |

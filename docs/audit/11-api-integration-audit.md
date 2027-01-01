# 11. API & Integration Security Audit

**Audit Date:** 2026-12-31  
**Scope:** `89` FastAPI routers + `main.py` middleware + `services/sms_gateway.py`, `services/hybrid_ai_rag.py`, `services/live_db_ai_engine.py`, `api/routers/gon_sync.py`.

## Verified Strengths
- Security headers set on every response (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, HSTS on HTTPS prod).
- `/api/v1/auth` sends `Cache-Control: no-store`.
- Swagger/ReDoc/OpenAPI disabled in `ENVIRONMENT=production` unless `ENABLE_DOCS=true`.
- Health check probes live PostgreSQL connectivity (`GET /health`, `GET /api/v1/health`).

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| API-001 | Analytics Write Endpoints | Global | `api/routers/analytics.py:1012-1058` | Added `rate_limit_public(..., max_attempts=30, window_seconds=300)` on `/crop-yield-forecast` and `/revenue-forecast` | P1 High | `py_compile` + import OK | Back limiter by Redis (`AUTH-003`) | **FIXED & VERIFIED** (static/import OK) |
| API-002 | TTS Generation Endpoint | Global | `api/routers/tts.py:153-163` | Added `rate_limit_public("tts_generate", max_attempts=20, window_seconds=300)` and `2000`-char max cap on `POST /api/v1/tts/generate` | P1 High | `py_compile` + import OK | Back limiter by Redis (`AUTH-003`) | **FIXED & VERIFIED** (static/import OK) |
| API-003 | CORS Regex | Global | `fastapi-backend/main.py:121-150` | Production CORS regex restricted to `https://([a-z0-9-]+\.)?smartptrm\.com` and fallback origin to HTTPS only | P1 High | `py_compile` OK | Set explicit `CORS_ORIGINS` env var on prod server | **FIXED & VERIFIED** (static OK) |
| API-004 | Audit Log Forgery | Audit Integrity | `api/routers/audit.py:290-316` | Now derives `user_id`, `user_email`, `user_role`, `ip_address`, `user_agent` from `current_user` & `request` | P1 High | `git diff` + `py_compile` + import OK | Derive from `current_user` and `request.client.host` | **FIXED & VERIFIED** (static/import OK) |
| API-005 | Raw SQL Review | Global | `dashboard_v2.py:74,93`, `demographics.py:1177-1266` | `dashboard_v2.py` safe allowlist + parameterized `:t_ids`; `demographics.py` now enforces tenant column inspection & fail-closed filter | **P0 (Tenant)** / PASS (SQLi) | `git diff` + `py_compile` + import OK | Add `tenant_id = ANY(:t_ids)` in `demographics.py` | **FIXED & VERIFIED** (static/import OK; live DB test NOT TESTED) |
| API-006 | External Integration Keys | Third-Party | `.env.example`, `services/` | SMS/Gemini/OpenAI keys properly read from env vars; live webhook signature & failure-handling tests require staging | P2 Medium | Env scan | Verify webhook HMAC & timeout circuit-breakers on staging | NOT TESTED |

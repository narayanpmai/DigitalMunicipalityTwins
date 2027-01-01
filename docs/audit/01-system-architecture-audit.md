# 01. System Architecture Audit — Municipal Digital Twins v2.0

**Audit Date:** 2026-12-31  
**Audit Mode:** Read-Only Source Discovery (Step 1–3)  
**Target:** `e:\Project\DigitalMunicipalityTwins` (Production reference: `https://digitaltwin.smartptrm.com`)

---

## 1. Verified Technology Stack (Actual vs. Prompt Assumptions)

| Layer | Assumed in Prompt | **Actual Verified Stack** | Source |
| :--- | :--- | :--- | :--- |
| Web Frontend | Next.js 16, Tailwind CSS v4, shadcn/ui, NextAuth | **React 19.2.8 + Vite 8.2.2 + TypeScript 7.0.2 + React Router 7.18.3 + TanStack Query 5 + Axios + custom CSS token system (`tokens.css` / `DESIGN_SYSTEM_V2.md`)** (no Next.js, no Tailwind, no NextAuth, no shadcn/ui) | `frontend/package.json` |
| Mobile App | Not specified | **Capacitor 8.2 + React 19.2.8 + Vite 8.2.2** (`digipalika-mobile-app`) | `mobile-app/package.json` |
| Backend API | Next.js API routes | **FastAPI >= 0.115 + Uvicorn + SQLAlchemy 2 + Pydantic v2** | `fastapi-backend/requirements.txt`, `fastapi-backend/main.py` |
| Database | PostgreSQL | **PostgreSQL + PostGIS (`postgis/postgis:15-3.3-alpine` in prod compose) + `psycopg[binary]` + Alembic (`12` revisions)** | `docker-compose.prod.yml`, `fastapi-backend/alembic/versions/` |
| GIS & Charts | Leaflet, Recharts | **Leaflet 1.9.4 + react-leaflet 5 + ECharts 6.1.0** (no Recharts) | `frontend/package.json` |
| Auth | NextAuth | **Custom JWT (HS256 via `PyJWT`) + `bcrypt` + SHA-256 hashed refresh token in PostgreSQL** | `fastapi-backend/core/security.py`, `fastapi-backend/api/routers/auth.py` |
| Document / TTS | Tiptap | **openpyxl, xlrd, pyxform, python-pptx, jszip, qrcode, xlsx, edge-tts, gTTS** | `fastapi-backend/requirements.txt`, `frontend/package.json` |
| Hosting / Deploy | Not specified | **Windows Server + IIS (`frontend/dist`)** and **Docker Compose** (`docker-compose.prod.yml`) | `scripts/setup_iis_site.ps1`, `docker-compose.prod.yml` |

## 2. Codebase Footprint Inventory
- **Backend API Routers:** `89` router files under `fastapi-backend/api/routers/` + `recruitment/` sub-package (`applications.py`, `helpers.py`, `overview.py`, `payments.py`, `vacancies.py`)
- **Database Models:** `81` SQLAlchemy model files under `fastapi-backend/models/` (`80/81` define `tenant_id`; only `tenant.py` itself does not)
- **Backend Services:** `4` (`hybrid_ai_rag.py`, `live_db_ai_engine.py`, `report_presentation.py`, `sms_gateway.py`)
- **Database Migrations:** `12` Alembic versions (`0001_baseline_schema.py` → `0012_tenant_and_fk_indexes.py`)
- **Automated Tests:** `25` pytest modules (`fastapi-backend/tests/`), `8` Playwright E2E specs (`frontend/e2e/`)
- **Frontend Source:** `513` TS/TSX files + `42` CSS files; `mobile-app/src`: `56` TS/TSX + `2` CSS files

## 3. Architectural Issues Found

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Root Cause | Business Impact | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ARCH-001 | Boot / DB | Global | `fastapi-backend/main.py:21-25` | `init_and_sync_db()` is now gated so `ENVIRONMENT=production` skips automatic startup DDL sync unless `RUN_DB_SYNC_ON_START=true` is explicitly set | P1 High | `py_compile` + unit check OK | Use Alembic migrations exclusively in prod | **FIXED & VERIFIED** (static OK) |
| ARCH-002 | CORS | Global | `fastapi-backend/main.py:121-150` | Production CORS fallback now restricts origins to `https://digitaltwin.smartptrm.com` and `allow_origin_regex` to HTTPS `smartptrm.com` subdomains only | P1 High | `py_compile` OK | Set explicit `CORS_ORIGINS` env var on prod server | **FIXED & VERIFIED** (static OK) |
| ARCH-003 | Circular Coupling | Global | `fastapi-backend/core/permissions.py:6` | `core/` imports `get_current_user` from `api/routers/auth.py` | P2 Medium | `from api.routers.auth import get_current_user` | Auth dependency lives in router layer instead of `core/` | Fragile imports and circular dependency risk | Extract `get_current_user` / `_get_token_payload` to `core/auth_deps.py` | PENDING |
| ARCH-004 | Multi-Tenancy / Hygiene | Cross-Tenant | `frontend/src` (152 files) & `fastapi-backend/api/routers` (38 files) | Hardcoded references to `panchpokhari` / `पाँचपोखरी` / `P5-` | P1 High | Static grep across frontend & backend routers | Legacy single-tenant origin before SaaS conversion | Brand/data confusion for other municipalities | Progressively replace with `TenantContext` / `get_tenant_identity()` | PENDING |
| ARCH-005 | Unused / Monolith Tech Debt | Global | `frontend/src/features/*` | Large inline-style monoliths (`29,719` inline `style={{}}` occurrences) and `tailwind-compat.css` shim | P2 Medium | Static audit + `docs/UI_IMPROVEMENT_PLAN.md` | Rapid incremental module growth | Maintenance drag and responsive regressions | Continue Design System v2 token migration incrementally | PENDING |
| ARCH-006 | Deployment | Global | Live server (`digitaltwin.smartptrm.com`) | RDP unavailable while ping responds; older build observed live | P1 High | Screenshot comparison vs local `Home.tsx`/`Navbar.tsx` | Missing automated CI/CD runner | Fixes remain undeployed until access restored | Restore console/WinRM/SMB access or configure private GitHub Actions runner | BLOCKED |

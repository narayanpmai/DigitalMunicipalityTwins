# System Architecture, Security, Database & Maintenance Guide

**Municipal Digital Twins (पालिका डिजिटल जुम्ल्याहा)**

This document is the authoritative developer and operations reference for architecture, multi-tenant security, RBAC authorization, Alembic database migrations, automated testing, backup/recovery, and ongoing code modularization.

---

## 1. Runtime Architecture & Request Flow

```text
Browser (React + TypeScript + Vite SPA: frontend/dist)
   │
   ▼  HTTPS (IIS Reverse Proxy -> https://digitaltwin.smartptrm.com)
   │
FastAPI Backend (http://127.0.0.1:3002, fastapi-backend/main.py)
   ├── Tenant Resolution (core/tenant.py + X-Tenant-Id / subdomain / DB aliases)
   ├── JWT Auth & Role Guards (api/routers/auth.py + core/permissions.py)
   ├── Rate Limiting & Security Headers Middleware (core/security.py, main.py)
   ├── Modular Domain Routers (fastapi-backend/api/routers/)
   └── SQLAlchemy ORM + GeoAlchemy2 (fastapi-backend/models/)
          │
          ▼
PostgreSQL + PostGIS (municipal_twin_db, migrations tracked via Alembic)
```

### Key Directories
- `frontend/src/api/` — Typed API client wrappers (`client.ts` injects JWT + `X-Tenant-Id`).
- `frontend/src/features/` — Role-protected workspace modules (`/app/*`).
- `frontend/src/pages/public/` — Public citizen transparency portal (`/`).
- `fastapi-backend/core/` — Database engine (`database.py`), config guards (`config.py`), security helpers (`security.py`), RBAC helpers (`permissions.py`), and DB-driven tenant resolution (`tenant.py`).
- `fastapi-backend/api/routers/` — HTTP API routers (e.g., `recruitment/` package split into `overview.py`, `vacancies.py`, `payments.py`, `applications.py`, `helpers.py`).
- `fastapi-backend/alembic/` — Alembic migration environment and revision history.
- `fastapi-backend/tests/` — Automated `pytest` verification suite.
- `fastapi-backend/data/` & `fastapi-backend/scripts/` — Legacy default seed payload (`legacy_seed_defaults.json`) and idempotent importer (`sync_defaults_to_db.py`).
- `scripts/` — Windows operations scripts (`restart_backend.ps1`, `healthcheck.ps1`, `backup_db.ps1`, `restore_db.ps1`, `schedule_daily_backup.ps1`, `setup_iis_site.ps1`).

---

## 2. Authentication, RBAC & Multi-Tenant Isolation

### Environment Secret Discipline (`fastapi-backend/core/config.py`)
- Production (`ENVIRONMENT=production`) enforces strong `SECRET_KEY` and refuses startup if weak/placeholder secrets or missing production CORS allowlist exist.
- Sensitive values live strictly in `fastapi-backend/.env` (gitignored); never commit `.env` or secrets.
- API documentation (`/docs`, `/redoc`, `/openapi.json`) is disabled automatically in production unless `ENABLE_DOCS=true`.

### Permission Helpers (`fastapi-backend/core/permissions.py`)
Do **not** rely on bare `Depends(get_current_user)` for municipal staff endpoints — logged-in `public_citizen` accounts hold valid JWTs! Always choose the tightest guard:
1. `require_central_super_admin` — Platform-wide `super_admin` or central `it_admin` (`tenant_id` in `'all'`, `'*'`). Required for tenant registration and cross-tenant provisioning.
2. `require_tenant_access` — Rejects cross-tenant `tenant_id` query or `X-Tenant-Id` header spoofing (`403 Forbidden`) for non-central users.
3. `require_staff_access` — Built on `require_tenant_access`; blocks non-staff roles (`public_citizen`, citizen/tourist roles) with `403`. Used across internal modules (`darta_chalani`, `circular`, `citizen_360`, `judicial`, `vital_registration`, `dalit`, `disability`, `senior_citizen`, `women_children`).
4. `require_admin_access` / `require_tenant_roles(*roles)` — Restricts administrative actions (budget/project approval, settings mutation, deletion, user management) to designated roles within the user's own municipality.

### Multi-Tenant Scoping (`fastapi-backend/core/tenant.py`)
- Every tenant-scoped DB query **must** apply `ctx.filter_query(query, Model)` and every write **must** stamp `tenant_id=ctx.write_tenant_id`.
- Tenant aliases (e.g., alternate Nepali/English hostnames or short codes) are resolved dynamically from PostgreSQL `TenantAlias`, never hardcoded in code.

### Upload & Response Hardening
- Document and media uploads reject SVG (`image/svg+xml`), HTML, JS, and XML payloads to prevent Stored XSS.
- Auth endpoints enforce sliding-window rate limiting and `Cache-Control: no-store`.

---

## 3. Database-First Defaults (No Hardcoded Business Data)

All municipal profile values, public settings, tenant aliases, economic sectors, tourism items, social inclusion stats, land classification zones, and open-data metrics belong in PostgreSQL rather than Python/TypeScript fallback constants.

To initialize or sync default seed rows into an empty database safely and idempotently:
```powershell
cd fastapi-backend
.\venv\Scripts\python.exe scripts\sync_defaults_to_db.py
```

---

## 4. Schema Management & Alembic Migrations

- Current baseline revision: `0001_baseline` (`alembic/versions/0001_baseline_schema.py`).
- Inspect live revision status:
  ```powershell
  cd fastapi-backend
  .\venv\Scripts\alembic.exe current
  .\venv\Scripts\alembic.exe history
  ```
- Generate a reviewable SQL migration script before applying to production:
  ```powershell
  .\venv\Scripts\alembic.exe upgrade head --sql > migration.sql
  ```
- **Database Privilege Note:** The runtime DB role (`muni_user`) owns `alembic_version` and schema objects it creates, whereas older baseline tables may be owned by the DB owner role (`p5admin`). When adding `ALTER TABLE` schema migrations on existing owner-managed tables, generate SQL with `alembic upgrade head --sql` and apply under the table-owner role, then run `.\venv\Scripts\alembic.exe stamp head`.

---

## 5. Automated Testing & Pre-Deploy Verification Checklist

Before deploying or committing changes:

1. **Run Backend Test Suite (`pytest`)**:
   ```powershell
   cd fastapi-backend
   .\venv\Scripts\pytest.exe -v
   ```
   Covers:
   - `tests/test_security_and_auth.py` — Secret guards, rate limiter, JWT types, security headers, XSS upload rejections
   - `tests/test_rbac_and_tenant_isolation.py` — Unauthenticated `401`, `public_citizen` `403`, cross-tenant `403`, and public portal `200` parity
   - `tests/test_db_driven_defaults.py` — Tenant aliases, settings isolation, DB-backed APIs
   - `tests/test_alembic_migrations.py` — Linear head and offline DDL SQL generation
   - `tests/test_modularization.py` — Route parity across modular packages and `/health`

2. **Type-Check & Build Frontend (`vite`)**:
   ```powershell
   cd frontend
   npx tsc --noEmit
   npm run build
   ```

3. **Restart Backend & Run Live Healthcheck**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\restart_backend.ps1
   powershell -ExecutionPolicy Bypass -File scripts\healthcheck.ps1
   ```

---

## 6. Backup, Recovery & Disaster Testing

Never edit production databases without a verified backup first:

- **Create Verified Dump + SHA-256 Checksum (`backups/`)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts\backup_db.ps1
  ```
  Reads connection details from `fastapi-backend/.env`, runs `pg_dump`, validates table inventory via `pg_restore -l`, and logs to `logs/database_backup.log`.

- **Schedule Automated Daily Backup**:
  `scripts/schedule_daily_backup.ps1`

- **Test Restore / Recovery**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts\restore_db.ps1 -BackupFile backups\<dump_file>.dump
  ```
  Verify recovery on a staging DB periodically before relying on backups in an incident.

---

## 7. Monolith Refactoring Standard for Developers

Avoid multi-thousand-line single files. Follow the exemplar patterns introduced in this codebase:
- **Backend Routers (`fastapi-backend/api/routers/recruitment/`)**: Group cohesive endpoints into sub-modules (`overview.py`, `vacancies.py`, `payments.py`, `applications.py`), put shared DB lookups and fee/date math in `helpers.py`, re-export the combined `router` from `__init__.py`, and add route-parity checks in `fastapi-backend/tests/`.
- **Frontend Features (`frontend/src/features/citizen-portal/components/household-registry/`, `frontend/src/features/recruitment/types.ts`)**: Extract pure constants/risk rules (`constants.ts`), TypeScript interfaces (`types.ts`), and stateless/prop-driven modals into sibling folders, keeping legacy re-exports in the parent only if external imports exist. Remaining large candidates (`agriculture.py`, `demographics.py`, `HouseholdRegistryTab.tsx` map/form sections, `RecruitmentPage.tsx` tabs) should be split incrementally using the same pattern.

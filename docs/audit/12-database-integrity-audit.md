# 12. Database Architecture & Data Integrity Audit

**Audit Date:** 2026-12-31  
**Engine:** PostgreSQL + PostGIS (`postgis/postgis:15-3.3-alpine` in `docker-compose.prod.yml`), SQLAlchemy 2, Alembic (`12` revisions).

## Verified Strengths
- **80 / 81** model files define `tenant_id` (only `models/tenant.py` itself omits it).
- Clean Alembic revision chain (`0001_baseline_schema.py` → `0012_tenant_and_fk_indexes.py`) including dedicated tenant & FK indexing migration.
- `backup.py` automates snapshots (`AUTO_BACKUP_HOUR=1`, `AUTO_BACKUP_SECOND_HOUR=13`, retention `14` days, keeps minimum `3` newest backups, SHA-256 checksum).

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| DB-001 | Startup DDL Sync | Global | `fastapi-backend/main.py:21-25` | `init_and_sync_db()` is skipped in `ENVIRONMENT=production` unless `RUN_DB_SYNC_ON_START=true` | P1 High | `py_compile` OK | Rely on reviewed Alembic migrations in prod | **FIXED & VERIFIED** (static OK) |
| DB-002 | NULL `tenant_id` Policy | Master Palika | `core/tenant.py:165-166`, `scripts/audit_null_tenants.sql` | `OR tenant_id IS NULL` masks missing tenant ownership; created **read-only** `scripts/audit_null_tenants.sql` for staging audit | **P0/P1 High** | SQL script created (read-only, zero mutations) | Run `audit_null_tenants.sql` on staging clone, backfill safely, then tighten fallback & add `NOT NULL` | **PENDING (SQL Audit Script Ready)** |
| DB-003 | Row-Level Security (RLS) | Defense in Depth | PostgreSQL | `0` RLS policies configured | P2 Medium | Codebase scan | Design opt-in PostgreSQL RLS after staging validation | PENDING |
| DB-004 | Live Integrity Checks | Data Integrity | Production PostgreSQL | Orphan FK counts, duplicate records, and migration rollback testing require staging DB clone (never executed on prod) | P2 Medium | Not executed in read-only audit | Clone staging DB and run `alembic check` + integrity SQL audit | NOT TESTED |
| DB-005 | `.env.example` Passwords | Deploy Risk | `.env.example`, `fastapi-backend/.env.example` | Replaced all realistic default passwords and `>=32`-char JWT placeholders with explicit `<SET_STRONG_...>` / `<GENERATE_64_CHAR_HEX_SECRET>` tokens; `_resolve_jwt_secret` rejects placeholder substrings in prod | P1 High | `BATCH_4_SECURITY_UNIT_TESTS_OK` | None | **FIXED & VERIFIED** (unit OK) |

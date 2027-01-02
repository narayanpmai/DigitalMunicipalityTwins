# 18. Bug Fixing & Controlled Remediation Plan

**Audit Date:** 2026-12-31  
**Golden Rule:** Create a Git checkpoint before every remediation batch. Never modify production DB directly. Fix **P0 → P1 → P2 → P3** sequentially with regression tests.

## Priority 0 — Critical Security & Tenant Isolation
1. **`MT-001`** (`fastapi-backend/api/routers/demographics.py:1177-1266`) — **FIXED & VERIFIED (Static/Import)**; live DB/pytest NOT TESTED.
2. **`MT-002` / `WF-002` / `RPT-002`** (`fastapi-backend/api/routers/building_permit.py:885-1085`) — **FIXED & VERIFIED (Static/Import)**; live DB/pytest NOT TESTED. (Stray duplicate return in `verify_permit_epayment` fixed; `update_document_status` switched to tenant-scoped DB persistence.)
3. **`MT-003` / `WF-003`** (`fastapi-backend/api/routers/document.py:102-336`) — **FIXED & VERIFIED (Static/Import)**; live DB/pytest NOT TESTED. (All 5 `require_roles` migrated to `require_tenant_roles`, `DocumentArchive` join + tenant filter, filename sanitization + safe URL scheme check.)
4. **`MT-004`** (`frontend/src/api/client.ts:12-65`, `frontend/src/context/AuthContext.tsx:164-173`) — **FIXED & VERIFIED (`tsc --noEmit` + `vite build` 4.17s)**; Playwright E2E NOT TESTED.
5. **`AUTH-001`** (`fastapi-backend/api/routers/auth.py:276-305`) — **FIXED & VERIFIED (Static/Import)**; removed both the weak-password overwrite bypass **and** the hardcoded `is_explicit_dev` auto-seed block from `login()`.
6. **`FILE-001` / `FILE-002` / `FILE-003` / `FILE-004`** (`fastapi-backend/main.py:81-118`, `media.py`, `document.py:166-205`) — **FIXED & VERIFIED (Static/Unit)**; blocked private `/uploads/*` prefixes + URL-decoded traversal guard, added authenticated tenant-isolated `GET /api/v1/media/private/{tenant}/{filename}`, dropped `application/octet-stream`, added magic-byte verification, stored new uploads in tenant-scoped directories, persisted validated bytes in `document.py`. *(IIS/Nginx static bypass rule & legacy flat-file migration PENDING at deploy.)*

## Priority 1 — High Security, Auth & Workflow Hardening
7. **`MT-005` / `DB-002`** — **PENDING (Read-Only SQL Script Ready)** — `fastapi-backend/scripts/audit_null_tenants.sql` created for staging clone review prior to tightening `OR tenant_id IS NULL`.
8. **`AUTH-002`** (`models/user.py`, `alembic/versions/0013_user_token_version.py`, `auth.py`, `users.py`) — **FIXED & VERIFIED (Static/Import OK)**; `token_version` JWT revocation implemented across login/refresh/logout/change-password/role-change/deactivate/soft-delete (migration NOT yet executed on live DB).
9. **`AUTH-004` / `AUTH-005` / `WF-001` / `LOG-002`** — **FIXED & VERIFIED (Static/Import/Route Binding)**; migrated all active `require_roles` callers across `9` routers (`e_office`, `fiscal_year`, `ward`, `branch`, `employee`, `users`, `demographics`, `master_data`, `odk_service_router`) + `document` + `audit` + `recruitment/helpers.py` (`require_tenant_roles_or_feature`) onto tenant-checked RBAC; tightened `require_ward_access()`.
10. **`AUTH-010` / `DB-005` / `AUTH-007`** — **FIXED & VERIFIED (Unit OK)**; scrubbed both `.env.example` files, added `_INSECURE_SUBSTRINGS` guard in `_resolve_jwt_secret()`, upgraded JWT timestamps to `datetime.now(timezone.utc)`.
11. **`API-001` / `API-002` / `AUTH-009`** — **FIXED & VERIFIED (Static/Import OK)**; added `rate_limit_public(...)` to `analytics.py` forecast POSTs and `tts.py` `/generate` + `2000`-char cap.
12. **`API-004` / `LOG-001` / `LOG-002`** (`fastapi-backend/api/routers/audit.py:17-31,290-316`) — **FIXED & VERIFIED (Static/Import)**; actor/IP derived from `current_user`/`request`, routers migrated to `require_tenant_roles`.
13. **`ARCH-001` / `ARCH-002` / `DB-001` / `API-003`** — **FIXED & VERIFIED (Static OK)**; gated `init_and_sync_db()` off by default in `ENVIRONMENT=production`, tightened prod CORS origin/regex to HTTPS `smartptrm.com` only.
14. **`FILE-003` / `FILE-004`** — **FIXED & VERIFIED (Static/Unit)** (completed with Batch 2 above).
15. **`REC-001` / `GIS-004`** (`recruitment/{helpers,payments,applications,vacancies}.py`, `gis.py`) — **FIXED & VERIFIED (Static/Import/Unit OK)**; removed silent `"panchpokhari"` fallbacks (fail-closed), scoped `Chalani` & receipt numbering per tenant, replaced hardcoded `PTRM-CHALANI-` prefix for non-Panchpokhari tenants, **closed cross-tenant admin bypass in `verify_payment()`**, stopped `gis.resolve_boundary_slug()` from falling back to Panchpokhari. *(Panchpokhari live QR/bank & land survey strictly preserved behind `ctx.is_panchpokhari` / `canonical_sub == "panchpokhari"`.)*

## Priority 2 & 3 — Performance, UI/UX & Cleanup
16. **`PERF-001`** — Self-host `Mukta` / `Noto Sans Devanagari` locally (remove `fonts.googleapis.com` CDN links).
17. **`UX-001`–`UX-005`** — Continue migrating remaining fixed grids (`396`), raw tables (`318`), ad-hoc modals (`92`), decorative emojis (`49` files), `backdrop-filter` (`313`), and purple accents (`271`).
18. **`AUTH-003` / `PERF-004`** — Move rate limiter & alias cache to Redis for multi-worker scaling.
19. **`AUTH-006`** — Evaluate `HttpOnly; Secure; SameSite=Lax` cookie auth.
20. **`ARCH-003` / `AUTH-007`** — Extract `core/auth_deps.py`; replace `datetime.utcnow()` with `datetime.now(timezone.utc)`.

## Already Completed & Verified in Workspace
- `UI/Mobile/De-AI` fixes across `GovPublicHeader`, `Home`, `PublicMobileBottomNav`, `CitizenLiveChatWidget`, `EOfficeManagement`, `TvBoardPage`, `BadapatraPage`, `PublicNoticesNewsPage`, `ComplaintsPage`, `CitizenPortal`, `DartaChalani*`, `BuildingPermitPage`, `EngineersManagementTab`, `AdminSecondaryTabs`, `PredictiveAnalytics`, `PalikaSettingsPage`, `8` feature CSS files, `mobile-app` dialogs (`16 → 0`) & fonts (`465` upgraded), `<Sparkles />` (`87 → 0`), gradient text (`4 → 0`), and `unpkg.com` Leaflet CDN removal.

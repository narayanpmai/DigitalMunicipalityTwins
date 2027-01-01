# 06. Municipal Digital Profile & Data Management Audit

**Audit Date:** 2026-12-31  
**Primary Modules:** `municipality.py`, `ward.py`, `representative.py`, `employee.py`, `demographics.py`, `education.py`, `health.py`, `agriculture.py`, `tourism.py`, `infrastructure.py`, `waste_management.py`, `disaster.py`, `social_security.py`, `social_inclusion.py`, `master_data.py`.

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| PROF-001 | Baseline Indicators | **Cross-Tenant Leakage** | `fastapi-backend/api/routers/demographics.py:1185-1215` | `/baseline-indicators` and `/baseline-indicators/stats` return un-scoped `indicators` across all tenants | **P0 Critical** | Raw SQL `FROM indicators {where}` missing `tenant_id` | Enforce `ctx.filter_query` / `:t_ids` | PENDING |
| PROF-002 | White-Label Branding | Multi-Tenant | `frontend/src` (`152` files), `fastapi-backend/api/routers` (`38` files) | Hardcoded `panchpokhari` / `पाँचपोखरी` defaults remain across secondary pages & routers | P1 High | Static repository scan | Replace defaults with `useTenant()` / `get_tenant_identity()` | PENDING |
| PROF-003 | Hero Slider Upload | Public Branding | `frontend/src/features/settings/PalikaSettingsPage.tsx:200-209` | Uploaded filenames auto-populated public `caption` (caused `"Get 1 6h8zbox"` on live homepage) | P2 Medium | Live screenshot + source inspection | Fixed to leave `caption: ''` on upload (`TSC_OK` + build OK). Existing live DB caption still needs clearing in `/app/palika-settings` | **FIXED & VERIFIED (Code; Live DB PENDING)** |
| PROF-004 | Verification & Completeness | Data Integrity | Profile & sector tables | Automated cross-check of census/ward totals vs verified DB records not executed in read-only discovery | P2 Medium | Staging DB read needed | Run non-destructive integrity report against staging snapshot | NOT TESTED |

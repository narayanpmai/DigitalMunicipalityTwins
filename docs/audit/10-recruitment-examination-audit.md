# 10. Digital Recruitment & Examination System Audit

**Audit Date:** 2026-12-31  
**Primary Files:** `fastapi-backend/api/routers/recruitment/` (`vacancies.py`, `applications.py`, `payments.py`, `overview.py`, `helpers.py`); `fastapi-backend/models/recruitment.py`; `frontend/src/features/recruitment/`.

## Verified Structure & Controls
- **All 5 active router modules** (`vacancies.py`, `applications.py`, `payments.py`, `overview.py`, `helpers.py`) import both **authentication dependencies** and **`TenantContext` filtering**.
- Dedicated manual exists (`USER_MANUAL_RECRUITMENT.md`).

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REC-001 | Hardcoded `PTRM` / Panchpokhari & Cross-Tenant Numbering/Payment | Multi-Tenant | `recruitment/{helpers,payments,applications,vacancies}.py` | Removed silent `"panchpokhari"` fallbacks (now fail-closed `400`/`ValueError`); scoped `Chalani` lookup/numbering (`helpers.py`) & receipt numbering (`payments.py`) strictly by `tenant_id`; replaced hardcoded `PTRM-CHALANI-` prefix for non-Panchpokhari tenants; fixed **cross-tenant admin bypass in `verify_payment()`** (`tok_tenant` must match `pay.tenant_id`/`app.tenant_id` for non-central admins). *(Master Palika QR/bank details preserved strictly behind `ctx.is_panchpokhari`.)* | **P0/P1 High** | `BATCH_5_VERIFIED_OK` | Execute staging recruitment E2E test (`REC-003`) | **FIXED & VERIFIED** (static/import/unit OK; runtime DB test NOT TESTED) |
| REC-002 | Uploaded Candidate Docs | Privacy / PII | `fastapi-backend/main.py:81-118`, `media.py` | Direct unauthenticated access to `/uploads/recruitment/*` and `/uploads/applicants/*` is now blocked (`403`); authenticated tenant-checked download added at `/api/v1/media/private/{tenant}/{file}`. | **P0/P1 High** | `FILE_SECURITY_UNIT_TESTS_OK` | Migrate legacy applicant files into `uploads/private/{tenant}/` | **FIXED & VERIFIED** (app layer static/unit OK; legacy migration PENDING) |
| REC-003 | Duplicate App / Payment / Admit Card Runtime QA | Functional | `recruitment/*.py`, `RecruitmentPage.tsx` | Live test of duplicate prevention, QR payment verification, exam schedule, and non-blank admit card printing pending staging DB | P1 High | Not executed in read-only audit | Run staging E2E test with synthetic applicant data (never Master Palika prod data) | NOT TESTED |
| REC-004 | UI De-AI Polish | UX | `frontend/src/features/recruitment/RecruitmentPage.tsx` | Replaced `<Sparkles />` icons with `<BadgeCheck />` | P3 Low | Verified build OK | Completed | **FIXED & VERIFIED (Build)** |

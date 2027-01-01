# 10. Digital Recruitment & Examination System Audit

**Audit Date:** 2026-12-31  
**Primary Files:** `fastapi-backend/api/routers/recruitment/` (`vacancies.py`, `applications.py`, `payments.py`, `overview.py`, `helpers.py`); `fastapi-backend/models/recruitment.py`; `frontend/src/features/recruitment/`.

## Verified Structure & Controls
- **All 5 active router modules** (`vacancies.py`, `applications.py`, `payments.py`, `overview.py`, `helpers.py`) import both **authentication dependencies** and **`TenantContext` filtering**.
- Dedicated manual exists (`USER_MANUAL_RECRUITMENT.md`).

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REC-001 | Hardcoded `P5-` / Panchpokhari | Multi-Tenant | `recruitment/payments.py` (7 hits), `applications.py` (4), `helpers.py` (3), `vacancies.py` (1) | Hardcoded Master Palika / `P5-` references in shared recruitment routers | P1 High | Static regex count across `recruitment/*.py` | Replace with `get_tenant_identity(db, ctx)` dynamic prefix/branding | PENDING |
| REC-002 | Uploaded Candidate Docs | Privacy / PII | `/uploads` static mount (`main.py:259`) | Applicant photos/citizenship scans stored under unauthenticated `/uploads` risk public URL access | **P0/P1 High** | Static mount + flat `media.py` directory | Move private applicant documents to authenticated, tenant-checked download route | PENDING |
| REC-003 | Duplicate App / Payment / Admit Card Runtime QA | Functional | `recruitment/*.py`, `RecruitmentPage.tsx` | Live test of duplicate prevention, QR payment verification, exam schedule, and non-blank admit card printing pending staging DB | P1 High | Not executed in read-only audit | Run staging E2E test with synthetic applicant data (never Master Palika prod data) | NOT TESTED |
| REC-004 | UI De-AI Polish | UX | `frontend/src/features/recruitment/RecruitmentPage.tsx` | Replaced `<Sparkles />` icons with `<BadgeCheck />` | P3 Low | Verified build OK | Completed | **FIXED & VERIFIED (Build)** |

# 09. Government Reporting & Document Generation Audit

**Audit Date:** 2026-12-31  
**Primary Files:** `fastapi-backend/api/routers/report.py`, `services/report_presentation.py`, `frontend/src/components/common/CentralLetterhead.tsx`, `CentralLetterhead.css`, `frontend/src/features/progress-reports/`.

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| RPT-001 | Multi-Tenant Reporting Defaults | Multi-Tenant | `fastapi-backend/api/routers/report.py` | Contains hardcoded `panchpokhari` reference(s); verify letterhead/logo/contact strictly read from `get_tenant_identity()` | P1 High | Static router scan | Eliminate hardcoded fallback; test PDF/Excel generation for Tenant A vs Tenant B | PENDING |
| RPT-002 | Building Permit Receipt Prefix | Cross-Tenant Branding | `fastapi-backend/api/routers/building_permit.py:950,1062` | Replaced hardcoded `पाँ.था.` & `P5-NAXAA-EP-` prefixes with `get_tenant_identity(db, ctx).get("short_code") or "PALIKA"` | P1 High | Verified via `git diff` + `py_compile` + import OK | Derive short code from `get_tenant_identity(db, ctx)["short_code"]` | **FIXED & VERIFIED** (static/import OK; runtime DB test NOT TESTED) |
| RPT-003 | Nepali Date & Digit Consistency | Localization | `GovPublicHeader.tsx`, `TvBoardPage.tsx`, `EOfficeManagement.tsx` | Mixed English/Devanagari digits on header BS date, TV notice date, and E-Office KPIs | P2 Medium | Screenshots + code inspection | Converted using `toNepaliDigits` / `toNp` (`TSC_OK` + build OK) | **FIXED & VERIFIED (Build)** |
| RPT-004 | PDF / Print Devanagari QA | Print Fidelity | `CentralLetterhead.css`, `BookPublicationView.tsx` | Real A4 PDF/print rendering across multiple tenants requires manual/automated print test | P2 Medium | `@media print` rules verified in `UI_IMPROVEMENT_PLAN.md` | Execute multi-tenant print preview & PDF check on staging | NOT TESTED |
| RPT-005 | Google Fonts Dependency | Offline Print/UI | `frontend/index.html`, `mobile-app/index.html` | `Mukta` / `Noto Sans Devanagari` loaded from external `fonts.googleapis.com` (`4` links) | P2 Medium | Static scan | Self-host font files locally for reliable offline/slow-network PDF rendering | PENDING |

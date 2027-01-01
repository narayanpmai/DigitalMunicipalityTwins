# 08. Unified BI & Analytics Audit

**Audit Date:** 2026-12-31  
**Primary Files:** `fastapi-backend/api/routers/dashboard.py`, `dashboard_v2.py`, `analytics.py`; `frontend/src/components/analytics/PredictiveAnalytics.tsx`; `frontend/src/features/dashboard/`.

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| BI-001 | Predictive Analytics UI Crash | UX / Reliability | `frontend/src/components/analytics/PredictiveAnalytics.tsx:171-178` | Calling `revResult.top_growing_sectors.map(...)` crashed `/app` DashboardOverview on empty/offline API response; `Live AI Model` label used hype phrasing | P1 High | Playwright console error log | Added `Array.isArray` & finite number guards, updated label to `सक्रिय विश्लेषण` (`TSC_OK`) | **FIXED & VERIFIED (Build)** |
| BI-002 | Forecast Endpoints | Abuse / Security | `fastapi-backend/api/routers/analytics.py:1012,1052` | `POST /crop-yield-forecast` and `POST /revenue-forecast` lack auth and rate limiting | P1 High | Router scan (`UNAUTH WRITE`) | Add `rate_limit_public(...)` or `require_staff_access` depending on intended exposure | PENDING |
| BI-003 | Dashboard v2 NULL Fallback | Cross-Tenant | `fastapi-backend/api/routers/dashboard_v2.py:66-69,86-89` | Raw SQL adds `OR tenant_id IS NULL` when `ctx.is_panchpokhari` is True | P1 High | Verified lines 60–95 (table/column names are hardcoded, so NOT SQLi) | Eliminate `NULL` inclusion once orphaned rows are backfilled on staging | PENDING |
| BI-004 | Hardcoded Fake OCR Metric | Data Integrity | `fastapi-backend/api/routers/document.py:57,60` | Returns hardcoded `"ocrAccuracyRate": 98.4` and `"P5-Nepali-Tesseract-OCR v4.2 / LayoutLM"` | P2 Medium | `document.py:57-60` | Compute from actual OCR job records or return `null` when unavailable | PENDING |
| BI-005 | KPI Source Traceability | Analytics Accuracy | `dashboard.py`, `dashboard_v2.py`, `analytics.py` | Live numeric reconciliation against PostgreSQL staging snapshots pending | P2 Medium | Requires staging DB | Compare KPI outputs per tenant against raw SQL counts | NOT TESTED |

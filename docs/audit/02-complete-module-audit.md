# 02. Complete Module-by-Module Audit Matrix

**Audit Date:** 2026-12-31  
**Scope:** Actual modules discovered from `fastapi-backend/api/routers/` (`89` routers + `recruitment/` package) and `frontend/src/features/` (`62` feature directories) + `frontend/src/pages/public/` (`64` pages).

> **Honesty Note:** Static discovery confirms presence, auth dependency wiring, and tenant filtering in source code. Full interactive runtime CRUD testing (`save/edit/delete/export/print`) against a live multi-tenant staging database is marked **`NOT TESTED`** until staging DB execution is performed in Step 10.

| Group | Module / Router | API File | Write Auth Wired? | Tenant Filter Wired? | Hardcoded `panchpokhari` / `P5-`? | Runtime CRUD / UI QA | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Command & Analytics | Dashboard / V2 / Analytics | `dashboard.py`, `dashboard_v2.py`, `analytics.py` | `analytics.py` POSTs unauth | Yes (`dashboard_v2` adds `IS NULL` for P5) | Yes | NOT TESTED | FAIL (P1 unauth POST) |
| Core MDM & Admin | Tenants / Settings / Municipality / Wards / Fiscal Years / Branches / Master Data | `tenant.py`, `setting.py`, `municipality.py`, `ward.py`, `fiscal_year.py`, `branch.py`, `master_data.py` | `require_roles` on ward/fy (verify tenant lock) | Yes (except `tenant.py` global) | Yes | NOT TESTED | PENDING |
| E-Office & Workflow | E-Office / Darta-Chalani / Circulars / Employee Tasks / Evaluations | `e_office.py`, `darta_chalani.py`, `circular.py`, `employee_task.py`, `employee_evaluation.py` | Yes (`require_roles` / `require_staff_access`) | Yes (`e_office.py` needs per-ID audit) | Yes (`branch.py`, `employee.py`) | E-Office UI: PASS (Design v2) | PENDING |
| Citizen Services | Badapatra / Citizen Services / E-Service / Citizen 360 / Complaints / OSSD / Civic Feed | `badapatra.py`, `citizen_services.py`, `e_service.py`, `citizen_360.py`, `complaint.py`, `ossd.py`, `civic_feed.py` | Yes | Yes (`complaint.py:363` review) | Yes | Badapatra/Notices/Complaints UI: PASS | PENDING |
| Documents & Archive | Documents / OCR Extractions / Media | `document.py`, `media.py` | Yes (`DOC_WRITE_ROLES`, `require_staff_access`) | **NO on `verify_extraction`/`publish_extraction`** | No (`document.py` uses fake OCR metric) | NOT TESTED | **FAIL (P0 IDOR)** |
| GIS & Digital Twin | GIS / Land Classification / Digital Twin / Sensors / Cameras / Infrastructure / Assets | `gis.py`, `land_classification.py`, `digital_twin.py`, `sensor.py`, `camera.py`, `infrastructure.py`, `asset.py` | Verify per endpoint | Yes | Yes | NOT TESTED | PENDING |
| Planning, Budget & Procurement | Action Plans / Planning / Budget / Projects / Project Lifecycle / Contracts / Procurement / Open Procurement / Engineer Payment | `action_plan.py`, `planning.py`, `budget.py`, `project.py`, `project_lifecycle.py`, `contract.py`, `procurement.py`, `open_procurement.py`, `engineer_payment.py` | Verify per endpoint | Yes | Yes (`project.py`) | NOT TESTED | PENDING |
| Building Permit (e-BPS) | Building Permit & e-BPS | `building_permit.py`, `ebps.py` | Yes (`require_staff_access`) | **NO on L921, L982, L1026, L1079** | Yes (`P5-NAXAA-EP-`) | Engineers tab `<DataTable>`: PASS | **FAIL (P0 IDOR)** |
| Demographics & Surveys | Demographics / ODK Service / Open Data / Reports | `demographics.py`, `odk_service_router.py`, `open_data.py`, `report.py` | Verify per endpoint | **NO on `/baseline-indicators` & `/stats`** | Yes | NOT TESTED | **FAIL (P0 Leak)** |
| Recruitment & HR | Recruitment (`vacancies`, `applications`, `payments`, `overview`) / Employees / Employment | `recruitment/*.py`, `employee.py`, `employment.py` | Yes | Yes | Yes (`payments.py`: 7 hits) | NOT TESTED | PENDING |
| Revenue & Economy | Revenue / Business / Cooperatives / Tourism / Heritage / Agriculture / Livestock / Vet Hospital | `revenue.py`, `business.py`, `cooperative.py`, `tourism.py`, `heritage.py`, `agriculture.py`, `livestock.py`, `vet_hospital.py` | Verify per endpoint | Yes | Yes | NOT TESTED | PENDING |
| Social & Public Safety | Health / Education / Social Security / Social Inclusion / Senior / Women / Disability / Dalit / Disaster / Waste / Judicial / Library / Open Training / Public Notices / RTI / LGOA / GoN Sync | Respective routers | Verify per endpoint | Yes | Yes | Public notices/library/education UI checked | PENDING |
| System & Platform | Auth / Users / Audit / Backup / Notifications / IT Branch / AI Assistant / TTS / Weather / Calendar / Visitor | `auth.py`, `users.py`, `audit.py`, `backup.py`, `notification.py`, `it_branch.py`, `ai_assistant.py`, `tts.py`, `weather.py`, `calendar.py`, `visitor.py` | `tts.py` POST unauth; `audit.py` trusts payload user fields | `backup.py` Super Admin only | Yes (`auth.py`, `users.py`, `it_branch.py`) | NOT TESTED | FAIL (P0/P1) |

## Summary Count
- Total discovered backend router files: `89` (+ `recruitment/` 5-module package)
- Confirmed **P0 FAIL** modules (immediate remediation required): **`document.py`**, **`building_permit.py`**, **`demographics.py`**, plus core **`core/tenant.py`**, **`frontend/src/api/client.ts`**, **`auth.py`**
- Detailed interactive 15-point checklist per module requires staging DB access: **`NOT TESTED`**.

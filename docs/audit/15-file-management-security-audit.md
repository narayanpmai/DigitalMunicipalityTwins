# 15. File Management & Document Security Audit

**Audit Date:** 2026-12-31  
**Primary Sources:** `fastapi-backend/main.py:81-99,259`, `fastapi-backend/api/routers/media.py`, `fastapi-backend/api/routers/document.py`.

## Verified Strengths
- `main.py` blocks dangerous extensions under `/uploads` (`.svg`, `.html`, `.htm`, `.js`, `.mjs`, `.xhtml`, `.xml`, `.exe`, `.bat`, `.ps1`, `.php`) and rejects `..` traversal.
- `/uploads` responses include `Content-Security-Policy: default-src 'none'; sandbox` and `X-Content-Type-Options: nosniff`.
- `media.py` enforces authentication (`require_staff_access`), 15 MB size limit, and extension/MIME allowlist.

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| FILE-001 | Static `/uploads` Exposure | **Cross-Tenant / PII** | `fastapi-backend/main.py:81-118,259` | Middleware now blocks direct unauthenticated access (`403`) to `/uploads/private`, `/uploads/documents`, `/uploads/recruitment`, `/uploads/applicants`, `/uploads/sifaris`, `/uploads/citizens`, `/uploads/darta`, `/uploads/eoffice` (including URL-encoded `%2e%2e`/`%2f` traversal). Authenticated tenant-checked download added at `GET /api/v1/media/private/{tenant_slug}/{filename}`. *(Note: verify IIS/Nginx `web.config` does not bypass FastAPI for private folders on deploy.)* | **P0 Critical** | `py_compile` + `FILE_SECURITY_UNIT_TESTS_OK` | Block private prefixes at reverse proxy too; migrate existing private files into `uploads/private/{tenant}/` | **FIXED & VERIFIED** (app layer static/unit OK; runtime HTTP/IIS check NOT TESTED) |
| FILE-002 | Flat Upload Storage | Cross-Tenant | `fastapi-backend/api/routers/media.py:114-184` | New uploads now store in tenant-scoped directories: `uploads/{tenant_slug}/` (public) or `uploads/private/{tenant_slug}/` (private via `purpose="private"`). Legacy flat public files remain readable for backward compatibility. | P1 High | `py_compile` + isolated import + `sanitize_tenant_slug` unit test OK | Migrate legacy flat files by tenant in controlled maintenance window | **FIXED & VERIFIED** (new uploads; legacy migration PENDING) |
| FILE-003 | Permissive MIME & No Magic Bytes | Malware / Spoofing | `fastapi-backend/api/routers/media.py:25-80` | Removed `application/octet-stream` from `ALLOWED_MIME_TYPES`; added `verify_magic_bytes()` for JPG/JPEG/PNG/GIF/WEBP/PDF/DOCX/XLSX/DOC/XLS/CSV on both `/upload` and `/upload-base64`. | P1 High | `FILE_SECURITY_UNIT_TESTS_OK` (accepted valid PNG/JPG/PDF/DOCX/CSV; rejected spoofed script/NUL/empty) | Keep magic-byte check active; consider AV scan (ClamAV) for citizen uploads | **FIXED & VERIFIED** (unit OK; HTTP TestClient NOT TESTED) |
| FILE-004 | Unsanitized Filename in `document.py` | Path / Spoofing | `fastapi-backend/api/routers/document.py:166-205` | Filename sanitized (`os.path.basename` + UUID prefix + extension allowlist + tenant slug), bytes now validated with `verify_magic_bytes()` (`<= 15 MB`), persisted under `uploads/private/{tenant}/`, and returned via `/api/v1/media/private/{tenant}/{fname}`. | P1 High | `py_compile` + isolated import OK | None (optional: checksum column in DB) | **FIXED & VERIFIED** (static/import OK; runtime DB test NOT TESTED) |
| FILE-005 | SVG / Stored XSS Risk | Global | `media.py`, `main.py` | `.svg` properly blocked from `/uploads`; verify frontend doesn't render user-supplied HTML/SVG unsafely | P3 Low | `main.py:81` | Keep `.svg` blocked | PASS (Static) |

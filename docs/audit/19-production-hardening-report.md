# 19. Production Hardening & DevOps Report

**Audit Date:** 2026-12-31  
**Current Live Host:** `https://digitaltwin.smartptrm.com`  
**Deployment Model:** Windows Server + IIS (`scripts/setup_iis_site.ps1`, serving `frontend/dist`) and optional Docker Compose (`docker-compose.prod.yml`).

## Hardening Status Matrix (Updated 2027-01-01)
| Control | Current State | Status |
| :--- | :--- | :--- |
| Production JWT Secret Enforcement | `core/security.py` rejects weak, missing, and `>=32`-char placeholder substrings (`_INSECURE_SUBSTRINGS`) in `ENVIRONMENT=production`; both `.env.example` scrubbed | **FIXED & VERIFIED (Unit OK)** |
| Access Token Revocation (`AUTH-002`) | `token_version` (`0013_user_token_version.py`) enforced on `get_current_user()`, bumped on logout/password/role/deactivate/delete | **FIXED & VERIFIED (Static; migration pending staging)** |
| Startup DDL Sync Safety (`ARCH-001`) | `init_and_sync_db()` skipped in `ENVIRONMENT=production` unless `RUN_DB_SYNC_ON_START=true` | **FIXED & VERIFIED (Static)** |
| API Docs Disabled in Prod | `ENABLE_DOCS=false` default in `main.py` & `docker-compose.prod.yml` | **PASS (Static)** |
| Security HTTP Headers | `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, HSTS on HTTPS prod, `no-store` on `/api/v1/auth` | **PASS (Static)** |
| Automated DB Backups | Scheduled twice daily (`1:00` & `13:00` NPT), `14`-day retention, min `3` snapshots preserved, SHA-256 checksum | **PASS (Static)** |
| Backup Restore Drill | Restore test on isolated staging DB not verified | **NOT TESTED** |
| HTTPS-Only CORS (`ARCH-002`) | Prod fallback origin restricted to `https://digitaltwin.smartptrm.com`; regex restricted to HTTPS `smartptrm.com` subdomains | **FIXED & VERIFIED (Static)** |
| Private File Access Control (`FILE-001`–`004`) | Private `/uploads/*` prefixes blocked (`403`), magic-byte checks enforced, authenticated `/api/v1/media/private/{tenant}/{file}` added *(ensure IIS/Nginx `web.config` blocks direct static access to private folders)* | **FIXED & VERIFIED (App Layer Unit/Static; IIS pending)** |
| Local Python Environment Drift | `fastapi-backend\venv` is missing `python-pptx` (imported by `services/report_presentation.py`) | **PENDING** (install via `requirements.txt` on deploy target) |
| Health Probe | `/health` and `/api/v1/health` execute `SELECT 1` | **PASS (Static)** |
| Runtime Access / CI-CD | RDP (`3389`) currently inaccessible despite ping; no `.github/workflows/` pipeline configured | **BLOCKED (`ARCH-006`)** |
| Monitoring / Central Alerting | External uptime alerting, centralized error tracking (e.g., Sentry), and disk-full alerts not configured | **PENDING** |

## Recommended Deployment Pipeline (Once Server Access Restored)
1. Take verified PostgreSQL backup (`pg_dump`) + copy `frontend/dist` → `frontend/dist_prev`.
2. Deploy **only** after P0 security remediation (`MT-001`–`MT-004`, `AUTH-001`, `FILE-001`) passes pytest + Playwright regression suite on staging.
3. Configure private GitHub Actions self-hosted Windows runner (`--runasservice`) with `.github/workflows/deploy-frontend.yml` so future frontend updates never depend on RDP.
4. **Approval Gate:** No automatic production deployment, live DB migration, or server firewall modification without explicit owner approval.

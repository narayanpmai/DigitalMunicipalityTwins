# 19. Production Hardening & DevOps Report

**Audit Date:** 2026-12-31  
**Current Live Host:** `https://digitaltwin.smartptrm.com`  
**Deployment Model:** Windows Server + IIS (`scripts/setup_iis_site.ps1`, serving `frontend/dist`) and optional Docker Compose (`docker-compose.prod.yml`).

## Hardening Status Matrix
| Control | Current State | Status |
| :--- | :--- | :--- |
| Production JWT Secret Enforcement | `core/security.py` raises `RuntimeError` if weak/missing in `ENVIRONMENT=production` (needs substring placeholder check) | PENDING (`AUTH-010`) |
| API Docs Disabled in Prod | `ENABLE_DOCS=false` default in `main.py` & `docker-compose.prod.yml` | PASS (Static) |
| Security HTTP Headers | `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, HSTS on HTTPS prod, `no-store` on `/api/v1/auth` | PASS (Static) |
| Automated DB Backups | Scheduled twice daily (`1:00` & `13:00` NPT), `14`-day retention, min `3` snapshots preserved, SHA-256 checksum | PASS (Static) |
| Backup Restore Drill | Restore test on isolated staging DB not verified | NOT TESTED |
| HTTPS-Only CORS | `allow_origin_regex` allows `http://` and raw IPs | FAIL (`ARCH-002`) |
| Private File Access Control | `/uploads` publicly mounted via `StaticFiles` | **FAIL (`FILE-001`)** |
| Health Probe | `/health` and `/api/v1/health` execute `SELECT 1` | PASS (Static) |
| Runtime Access / CI-CD | RDP (`3389`) currently inaccessible despite ping; no `.github/workflows/` pipeline configured | BLOCKED (`ARCH-006`) |
| Monitoring / Central Alerting | External uptime alerting, centralized error tracking (e.g., Sentry), and disk-full alerts not configured | PENDING |

## Recommended Deployment Pipeline (Once Server Access Restored)
1. Take verified PostgreSQL backup (`pg_dump`) + copy `frontend/dist` → `frontend/dist_prev`.
2. Deploy **only** after P0 security remediation (`MT-001`–`MT-004`, `AUTH-001`, `FILE-001`) passes pytest + Playwright regression suite on staging.
3. Configure private GitHub Actions self-hosted Windows runner (`--runasservice`) with `.github/workflows/deploy-frontend.yml` so future frontend updates never depend on RDP.
4. **Approval Gate:** No automatic production deployment, live DB migration, or server firewall modification without explicit owner approval.

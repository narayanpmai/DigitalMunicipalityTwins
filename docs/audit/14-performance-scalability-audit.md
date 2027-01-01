# 14. Performance & Scalability Audit

**Audit Date:** 2026-12-31  
**Verified Build Output (Latest):**
- `frontend/dist`: `vite build` succeeds in `2.79s` (`3151` modules); chunk splitting separates `react-vendor` (`219.78 kB`), `map-vendor` (`164.97 kB`), `ui-vendor` (`157.36 kB`), `xlsx-vendor` (`492.48 kB`), `echarts-vendor` (`524.76 kB`).
- `mobile-app/dist`: `vite build` succeeds in `1.26s` (`2238` modules); lazy-loaded sub-tabs; `pdf-vendor` (`600.14 kB`).

| Issue ID | Module | Severity | File Path | Description | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| PERF-001 | External Fonts CDN | P2 Medium | `frontend/index.html`, `mobile-app/index.html` | `4` `fonts.googleapis.com` links add latency & fail on offline/slow municipal networks | Self-host `Mukta` / `Noto Sans Devanagari` via `@fontsource` or `public/fonts/` | PENDING |
| PERF-002 | Leaflet CSS CDN | P2 Medium | `frontend/index.html`, `PalikaMap.tsx` | Removed redundant `unpkg.com` link; `leaflet.css` now bundled locally | Completed (`TSC_OK` + build OK) | **FIXED & VERIFIED (Build)** |
| PERF-003 | Large Vendor Chunks | P3 Low | `frontend/dist`, `mobile-app/dist` | `echarts-vendor` (`524 kB`) and `pdf-vendor` (`600 kB`) exceed 500 kB Vite warning | Load ECharts/PDF modules strictly inside lazy routes (verify dynamic import tree) | PENDING |
| PERF-004 | In-Memory Rate Limiter / Alias Cache | P2 Medium | `core/security.py`, `core/tenant.py` | Per-worker memory state doesn't scale cleanly across multi-worker / multi-container prod | Move rate limiting & alias invalidation to Redis for multi-node scale | PENDING |
| PERF-005 | Database N+1 & Load Testing | P2 Medium | Backend routers | Staging load testing & `EXPLAIN ANALYZE` under realistic multi-palika volume not yet executed | Run controlled staging benchmark (never load-test production) | NOT TESTED |
| PERF-006 | List Virtualization | P2 Medium | Large registry tables | `useVirtualWindow` already exists (`DataTable`, `HouseholdRegistryTable`, `RawSurveyDataTab`) | Extend to remaining large admin tables | PENDING |

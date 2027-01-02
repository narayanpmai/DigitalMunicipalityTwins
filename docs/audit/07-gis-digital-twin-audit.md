# 07. GIS & 3D Digital Twin Audit

**Audit Date:** 2026-12-31  
**Primary Files:** `fastapi-backend/api/routers/gis.py`, `land_classification.py`, `digital_twin.py`, `sensor.py`, `camera.py`; `frontend/src/components/maps/PalikaMap.tsx`, `MunicipalGISMap.tsx`, `Terrain3DView.tsx`; `fastapi-backend/data/*.geojson`.

## Verified Strengths
- `PalikaMap.tsx` now imports `leaflet/dist/leaflet.css` locally; external `unpkg.com` CDN dependency removed from `frontend/index.html`.
- `PalikaMap.tsx` imports `escapeHtml` and `safeMediaUrl` (`frontend/src/utils/html.ts`) for popup HTML hardening.
- `gis.py` uses tenant context filtering (`get_tenant_context` / `filter_query`).

## Findings

| Issue ID | Module | Tenant Impact | File Path | Description | Severity | Evidence | Recommended Fix | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| GIS-001 | Asset GIS Twin UI | UX / Theme | `frontend/src/pages/public/AssetGisTwin.css` | Dark cyberpunk `#111827` theme, gradient heading, no `@media` queries | P2 Medium | Earlier CSS audit | Unified to flat Nepal Gov light theme + mobile `@media` (`TSC_OK` + build OK) | **FIXED & VERIFIED (Build)** |
| GIS-002 | Leaflet Offline Assets | Performance | `frontend/index.html`, `PalikaMap.tsx` | Missing local CSS import in `PalikaMap.tsx` and external `unpkg.com` CDN dependency | P2 Medium | Static audit | Added local import and removed `unpkg.com` (`TSC_OK` + build OK) | **FIXED & VERIFIED (Build)** |
| GIS-003 | GeoJSON Upload & Geometry Validation | Security / Integrity | `gis.py`, `land_classification.py` | Malicious/oversized GeoJSON validation, coordinate range checks, and invalid-geometry tests require dedicated staging testing | P1 High | Not yet fuzz-tested | Enforce max payload size, strict `shapely` validity & Nepal lat/lon bounds checks | NOT TESTED |
| GIS-004 | Multi-Tenant GIS Data | Multi-Tenant | `fastapi-backend/api/routers/gis.py:62,370` | `resolve_boundary_slug()` no longer silently returns `"panchpokhari"` for unknown municipalities (returns `""`); GIS location override creation now fails closed (`400`) if tenant context is ambiguous (`all`/`*`). *(Master Palika alias mapping preserved.)* | P1 High | `BATCH_5_VERIFIED_OK` | Check `land_classification.py` fallback on staging | **FIXED & VERIFIED** (`gis.py` static/unit OK; runtime GeoJSON test NOT TESTED) |
| GIS-005 | 3D Terrain Mobile Performance | Performance | `frontend/src/components/maps/Terrain3DView.tsx` | Low-end mobile device rendering/FPS benchmark pending | P2 Medium | Requires real-device profiling | Benchmark & add low-power fallback | NOT TESTED |

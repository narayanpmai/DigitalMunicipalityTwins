# 13. Complete UI/UX & Responsive QA Audit

**Audit Date:** 2026-12-31  
**Design Standard:** [DESIGN_SYSTEM_V2.md](../DESIGN_SYSTEM_V2.md) (`90–8–2` civic palette, `4–10px` radii, flat shadows, `400–700` weights, `12px` UI floor, `44px` mobile touch target).

## Completed & Verified Improvements
| Area | Details | Verification |
| :--- | :--- | :--- |
| Public Mobile Header & Bottom Nav | Compacted `GovPublicHeader`, Devanagari `वि.सं.` date, added `PublicMobileBottomNav` (`<=640px`) | `TSC_OK`, `vite build`, Playwright `16/16` |
| Floating Chat Widget | Collapses to `48×48px` circle above bottom nav on mobile; full-screen `100dvh` dialog | `TSC_OK`, `vite build`, Playwright `16/16` |
| Home Page (`/`) & `E-Office` | Design System v2 Golden Templates (`90–8–2`, flat hairline KPI strip, zero card soup) | `TSC_OK`, `vite build` |
| `TvBoardPage` | Fixed blank `270px` cover-image gap (`brokenCovers`), mobile header, `toNp()` dates, `clamp()` fonts | `TSC_OK`, `vite build` |
| Phase 3 Citizen Pages | Normalized `Badapatra`, `PublicNoticesNews`, `Complaints`, `CitizenPortal`, `CitizenServices` | `TSC_OK`, `vite build` |
| 6 Core Modules | Polished `BuildingPermit`, `CitizenPortalPage`, `Complaints`, `DartaChalani*` (`9` grids mobile-stacked, `55` weights, `20` radii, indigo→`#1B3B6F`) | `TSC_OK`, `vite build` |
| Feature CSS Media Queries | Added `@media` to all `8` previously missing feature CSS files (`0` remaining besides `tokens.css`) | Static scan + build |
| `mobile-app` Dialogs & Fonts | Replaced all `16` native `alert/confirm` with `MobileFeedbackHost`; upgraded `465` `<12px` fonts | `MOBILE_TSC_OK`, build OK |
| `frontend` Tiny UI Fonts | Upgraded `366` non-print `<0.70rem`/`≤11.5px` declarations across `96` files | `TSC_OK`, `vite build` |
| De-AI Visual Cleanup | `<Sparkles />`: **`87 → 0`**; `background-clip: text`: **`4 → 0`**; purple UI accents: **`368 → 271`** | Static scan + builds |
| Shared Primitives Adoption | Migrated `EngineersManagementTab` & `AdminSecondaryTabs` branch table to `<DataTable mobileCards />` / `<Modal>` / `<StatusBadge>` | `TSC_OK`, `vite build` |

## Remaining UI/UX Debt

| Issue ID | Severity | Count / Scope | Recommended Action | Status |
| :--- | :--- | :--- | :--- | :--- |
| UX-001 | P2 Medium | `396` fixed inline `gridTemplateColumns` remaining | Progressively add `.dt-responsive-grid-stack` on high-traffic forms/modals | PENDING |
| UX-002 | P2 Medium | `318` raw `<table>` elements; `92` ad-hoc modals | Progressively migrate to `<DataTable mobileCards />` / `<Modal>` | PENDING |
| UX-003 | P2 Medium | `49` TSX files with decorative emojis; `313` `backdrop-filter: blur` hits; `271` purple hex hits (incl. maps/charts) | Continue incremental De-AI sweep per `DESIGN_SYSTEM_V2.md` | PENDING |
| UX-004 | P2 Medium | `29,719` inline `style={{}}` occurrences in `frontend/src` | Avoid adding new inline styles; extract shared CSS classes as files are touched | PENDING |
| UX-005 | P3 Low | `responsive-shell.spec.ts` covers core shell routes only (`16/16` pass) | Expand E2E coverage to 15–20 major citizen/staff routes & real-device test post-deploy | PENDING |

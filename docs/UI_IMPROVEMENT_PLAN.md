# UI Improvement Roadmap & Design System Guide

**Municipal Digital Twins (पालिका डिजिटल जुम्ल्याहा)**

This document defines the phased UI/UX, styling, accessibility, and frontend modularization roadmap across both applications in the ecosystem:
- **Web Application (`frontend/`)** — Public Citizen Transparency Portal (`/`), Staff Workspace (`/app/*`), Standalone Admin (`AdminApp.tsx`), and Super Admin (`SuperAdminApp.tsx`), built with React 19 + TypeScript + Vite 8 (`vite.config.js` on port `5174`, multi-entry HTML targets `index.html`, `app.html`, `badapatra.html`, `one-pager.html`, `public-report.html`, `super-admin.html`).
- **Mobile Citizen App (`mobile-app/`)** — Capacitor 8 + React 19 + Vite 8 hybrid app (`digipalika-mobile-app` on port `5175`).

This roadmap complements [SYSTEM_ARCHITECTURE_AND_SECURITY.md](./SYSTEM_ARCHITECTURE_AND_SECURITY.md), extending its database-first tenant defaults and monolith refactoring standards to the UI layer.

---

## 1. Current UI Architecture Audit

### 1.1 Styling & Design Token Fragmentation
- **Overlapping Web Stylesheets**: `frontend/src/main.tsx` imports three global CSS layers (`styles/app.css`, `gov-design-system.css`, `styles/tailwind-compat.css`), while `AdminApp.tsx` loads `admin.css` (1,727 lines) and individual public pages import dedicated `.css` files (`Education.css`, `Health.css`, `Library.css`, `Museum.css`, `MasterDataManagement.css`, etc.).
- **Manual Utility Shim vs. Native CSS**: `package.json` in both `frontend/` and `mobile-app/` does not use Tailwind CSS; `styles/tailwind-compat.css` (437 lines) emulates utility classes with `!important`.
- **`!important` Layout Overrides**: `styles/app.css` relies on `[style*="1440px"]`, `[style*="850px"]`, and global tab-class overrides (`.dt-tabs`, `.tabs-pills-row`, `.mdm-tabs`, etc.) to normalize inline widths and legacy tab ribbons.
- **Duplicate Font Loads**: Google Fonts (`Noto Sans Devanagari`, `Inter`, `Outfit`, `Mukta`) are loaded in `frontend/index.html` and re-imported via `@import url(...)` inside `gov-design-system.css` and `admin.css`.
- **Mobile App Styling Gap**: `mobile-app/` previously lacked a shared CSS token/shell layer; styles were inline in `mobile-app/index.html` and `mobile-app/src/App.tsx`, and `mobile-app/index.html` blocked accessibility zoom (`user-scalable=no`).

### 1.2 Brand Identity Contract (Preserved Per App)
| Surface | Primary Brand | Secondary / Accent | Structural Tokens |
| :--- | :--- | :--- | :--- |
| **Web (`frontend/`)** | Nepal Gov Blue (`#2460B9` / `#19478C`) | Crimson (`#DC143C`) | Shared `--dt-*` scale (typography, spacing, radius, shadows, z-index, focus ring) |
| **Mobile (`mobile-app/`)** | DigiPalika Crimson (`#a81c3c` → `#7c1d4a`) | Deep Navy (`#253368` / `#1E355B`), Amber (`#F59E0B`) | Shared `--dt-*` scale (typography, spacing, radius, shadows, z-index, focus ring) |

### 1.3 Monolithic UI Files Inventory (Refactoring Candidates)
Files exceeding maintainable component thresholds (100 KB+):
- **Web Features & Public Pages**:
  - `frontend/src/features/progress-reports/components/BookPublicationView.tsx` (~173 KB, 2,642 lines)
  - `frontend/src/features/building-permit/components/BuildingPermitModals.tsx` (~151 KB)
  - `frontend/src/pages/public/FacilityDetailPage.tsx` (~148 KB)
  - `frontend/src/features/citizen-portal/components/household-registry/EditHouseholdModal.tsx` (~147 KB)
  - `frontend/src/features/employment/EmploymentPage.tsx` (~139 KB)
  - `frontend/src/pages/public/MasterDataManagement.tsx` (~136 KB)
  - `frontend/src/features/recruitment/components/RecruitmentAdminModals.tsx` (~124 KB)
  - `frontend/src/features/citizen-portal/components/HouseholdRegistryTab.tsx` (~120 KB)
  - `frontend/src/features/cooperatives/CooperativesPage.tsx` (~119 KB)
  - `frontend/src/features/recruitment/SelectionAndContractTab.tsx` (~118 KB)
  - `frontend/src/pages/public/EOfficeManagement.tsx` (~116 KB)
  - `frontend/src/features/action-plans/AnnualProcurementPlanWorkspace.tsx` (~112 KB)
  - `frontend/src/features/building-permit/BuildingPermitPage.tsx` (~110 KB)
- **Layout Shells**:
  - `frontend/src/components/layout/Sidebar.tsx` (~64 KB, 1,698 lines)
  - `frontend/src/components/layout/GovPublicHeader.tsx` (~53 KB, 1,146 lines)
  - `frontend/src/components/layout/Navbar.tsx` (~50 KB, 1,125 lines)
- **Mobile App**:
  - `mobile-app/src/App.tsx` (~80 KB, 1,878 lines)
  - `mobile-app/src/components/DigiDashboard/DigiHomeDashboard.tsx` (~80 KB+, 1,783 lines)
  - `mobile-app/src/components/CriticalCivic/CriticalCivicHub.tsx` (~67 KB)
  - `mobile-app/src/components/DynamicSurvey/DynamicSurveyEngine.tsx` (~62 KB)

---

## 2. Phased UI Improvement Plan

### Phase 1 — Design Tokens, Navigation, Responsive Shell & Mobile UX (Current Priority)
**Goals:** Establish a zero-dependency shared CSS token contract and eliminate shell, navigation, responsiveness, and accessibility friction across Web and Mobile.

- [x] **Shared Token Contract (`tokens.css`)**: Mirror `--dt-*` typography, spacing, radius, shadow, z-index, and `:focus-visible` tokens in `frontend/src/styles/tokens.css` and `mobile-app/src/styles/tokens.css` while preserving each app's brand palette.
- [x] **CSS Waterfall Cleanup**: Remove duplicate Google Fonts `@import` from `gov-design-system.css`; introduce `.dt-staff-shell-row` (`min-width: 0`) and focus-visible defaults in `app.css`.
- [x] **Web Public Header (`GovPublicHeader.tsx` + `shell.css`)**:
  - Add `aria-expanded`, `aria-haspopup="true"`, and `Escape` key dismissal on dropdowns and mega-menu.
  - Apply `isPathAllowed(...)` filtering in the mobile drawer and add mobile access to ward directory and digital service categories.
  - Prevent search bar horizontal overflow on `360px–420px` viewports.
- [x] **Web Staff Shell (`Navbar.tsx`, `Sidebar.tsx`, `App.tsx`)**:
  - Integrate the mobile sidebar toggle into `Navbar` instead of a floating bottom-right FAB that collides with pagination and widgets.
  - Fix invalid `<button>` inside `<NavLink>` nesting for sidebar pin buttons.
  - Bind sticky sidebar offset/height to `var(--dt-navbar-height)` (`68px`) and add `Escape` / backdrop dismissal + `role="dialog"`.
- [x] **Mobile App Shell (`mobile-app/`)**:
  - Remove `user-scalable=no` and `maximum-scale=1.0` from `mobile-app/index.html` to restore pinch-to-zoom accessibility.
  - Introduce `mobile-app/src/styles/mobile-shell.css` for safe-area insets, tablet framing (`max-width: 640px`), standardized z-index layers, and readable bottom-dock labels (`11px`).
  - Remove the redundant floating `AI साथी` pill on non-home tabs (retaining header trigger + center dock assistant), and add `role="dialog"`, `aria-modal="true"`, `aria-current="page"`, and `Escape` handling to `App.tsx` and `DigiSideDrawer.tsx`.
- [x] **Responsive E2E Baseline**: Align `frontend/playwright.config.ts` with port `5174`, add `mobile-chromium` (`375x812`), and add `e2e/responsive-shell.spec.ts`.

---

### Phase 2 — Shared UI Primitives, Multi-Tenant Branding & Print Fidelity
**Goals:** Replace duplicated ad-hoc modals, tables, and hardcoded municipality defaults with consistent, accessible components.

1. **Shared Component Library (`frontend/src/components/common/`)**:
   - [x] Added `--dt-*` styled shared primitives in `frontend/src/components/common/` (`primitives.css`, `Modal.tsx`, `Drawer.tsx`, `DataTable.tsx` with horizontal scroll + `mobileCards` fallback, `StatusBadge.tsx`, `EmptyState.tsx`, `SkeletonLoader.tsx`, and barrel `index.ts`) complementing existing `ConfirmDialog.tsx`, `Pagination.tsx`, and `ErrorBoundary.tsx`.
   - [x] Retired `!important` legacy tab-bar override block in `app.css` after migrating all remaining tab bars (`FarmerProfileAdminPage`, `PublicRegistrationPage`, `BusinessRegistrationPage`, `DashboardOverview`, `PalikaProfileMasterPage`, `AssetGisTwin`, `DigitalSifaris`, `FacilityDetailPage`, `Health`, `MasterDataManagement`, `ProjectLifecycle`) to `.gov-tab-dock` + `.gov-tab-btn`.
2. **Database-First Tenant Branding Cleanup**:
   - [x] Removed duplicated hardcoded 5-tenant slogan fallbacks in `frontend/src/components/layout/Navbar.tsx`, delegating cleanly to `TenantContext` settings per `SYSTEM_ARCHITECTURE_AND_SECURITY.md`.
   - [x] Added reactive `useMobileTenantBranding()` hook and live `tenantSettingsUpdated` event sync in `mobile-app/src/services/tenant.ts`, replacing hardcoded municipal header/title strings in `mobile-app/src/App.tsx` and `mobile-app/src/components/DigiDashboard/DigiHomeDashboard.tsx` (preserving neutral offline fallback).
   - [x] Updated `frontend/index.html` `<title>` to white-label `Municipal Digital Twins | एकीकृत डिजिटल पालिका नागरिक पोर्टल` (matching `app.html`; dynamic `document.title` hydrates from `TenantContext`); Capacitor configs (`frontend/capacitor.config.ts`, `mobile-app/capacitor.config.ts`) retain app-store bundle identifiers for white-label build flavors.
3. **Accessibility & Official Print Standards**:
   - [x] Audited icon-only header actions in `Navbar.tsx` and `DigiHomeDashboard.tsx` (`aria-label` coverage).
   - [x] Hardened `@media print` rules in `CentralLetterhead.css` (explicit Devanagari font enforcement, QR `image-rendering: pixelated`, and link URL suffix suppression).

---

### Phase 3 — Feature Monolith Modularization
**Goals:** Split 100 KB+ UI monoliths into cohesive sub-components, typed hooks, and data modules without changing API contracts.

| Priority | Target Module | Status & Split Strategy |
| :--- | :--- | :--- |
| **P1** | `mobile-app/src/App.tsx` & `DigiHomeDashboard.tsx` | **Complete:** Extracted `MobileHeader`, `BottomDock`, `CharterDetailModal`, `SifarishFormModal`, `NotificationsDrawer`, `SosSirenPanel`, `DigiNoticeModal`, `DigiChairmanModal`, and `digiHomeData.ts`; converted all 16 heavy sub-tabs/modals to `React.lazy(...)` + `<Suspense>`. |
| **P1** | `frontend/src/components/layout/Sidebar.tsx` | **Complete:** Extracted `adminNavSections`, `publicNavSections`, `ROLE_DEFAULT_PINS`, `NavItem`, and `NavSection` into `frontend/src/components/layout/sidebarNavConfig.tsx`; updated `Navbar.tsx` command search to import config directly without pulling `Sidebar.tsx`. |
| **P2** | `frontend/src/features/citizen-portal/` (`HouseholdRegistryTab.tsx`, `EditHouseholdModal.tsx`) | **Complete:** Extracted `WardFilterTabs`, `HouseholdKpiRow`, `HouseholdGisMapPanel`, and `HouseholdRegistryTable` from `HouseholdRegistryTab.tsx` (2,747 → ~610 lines) plus `EditBasicTab`, `EditFamilyTab`, `EditAgricultureTab`, and `EditWasteTab` from `EditHouseholdModal.tsx` (2,533 → ~360 lines) inside `household-registry/`. |
| **P2** | `frontend/src/features/building-permit/` (`BuildingPermitPage.tsx`, `BuildingPermitModals.tsx`) | **Complete:** Extracted `BuildingPermitApplyModal.tsx`, `BuildingPermitPrintModal.tsx`, `BuildingPermitScrutinyModals.tsx` from `BuildingPermitModals.tsx` (2,200 → 624 lines) plus `BuildingPermitRegistryTab.tsx`, `BuildingPermitWorkflowTab.tsx`, `BuildingPermitCertificatesTab.tsx`, and `BuildingPermitGisTab.tsx` from `BuildingPermitPage.tsx` (2,280 → ~1,207 lines). |
| **P2** | `frontend/src/features/progress-reports/components/BookPublicationView.tsx` | **Complete:** Extracted `bookPublicationUtils.tsx`, `BookBestPracticesSection.tsx`, `BookWardSnapshotsSection.tsx`, `BookEditorialModal.tsx`, `BookTocAndPartOneSection.tsx`, and `BookDemographicsSurveySummarySection.tsx` (2,642 → ~1,267 lines). |
| **P3** | `EmploymentPage.tsx`, `CooperativesPage.tsx`, `MasterDataManagement.tsx`, `FacilityDetailPage.tsx`, `EOfficeManagement.tsx` | **Complete:** Extracted `employmentTypes.ts`, `EmploymentModals.tsx`, and `EmploymentTabPanels.tsx` from `EmploymentPage.tsx` (2,940 → ~940 lines); `CooperativesTabPanels.tsx` and `CooperativesModals.tsx` from `CooperativesPage.tsx` (1,991 → ~545 lines); `eofficeTypes.ts`, `EOfficeTabPanels.tsx`, and `EOfficeModals.tsx` from `EOfficeManagement.tsx` (2,551 → 1,034 lines); `masterDataHelpers.tsx`, `MasterDataTabPanels.tsx`, and `MasterDataModals.tsx` from `MasterDataManagement.tsx` (2,099 → 837 lines); `facilityDetailHelpers.ts` and `FacilityDetailTabPanels.tsx` from `FacilityDetailPage.tsx` (2,383 → 795 lines). Added `Escape` key dismissal & `role="dialog"` accessibility across extracted modals. |

---

### Phase 4 — Performance, Theme Modes & Visual Regression
**Goals:** Improve perceived speed on low-end devices and catch UI regressions automatically.

1. **Bundle & Runtime Performance**:
   - [x] Added route/tab `React.lazy(...)` + `<Suspense>` boundaries in `mobile-app/src/App.tsx` and vendor `manualChunks` (`react-vendor`, `ocr-vendor`, `pdf-vendor`, `map-vendor`, `ui-vendor`) in `mobile-app/vite.config.ts` alongside `frontend/vite.config.js` chunking.
   - [x] Added shimmer skeleton loaders (`.dt-mobile-skeleton`) for async population, household, and flood-risk cards in `DigiHomeDashboard.tsx`, `MobileTabFallback` in `mobile-app/src/App.tsx`, and `SkeletonLoader` `<Suspense>` fallbacks in `DashboardOverview.tsx`.
   - [x] Added zero-dependency table/list windowing via `frontend/src/hooks/useVirtualWindow.ts` across `DataTable.tsx` (opt-in `virtualized` prop), `RawSurveyDataTab.tsx`, `HouseholdRegistryTable.tsx` (`>60` rows / `100` / `250` / `All` page-size selector), and `FarmerProfileAdminPage.tsx` household sidebar, plus pagination on `Citizen360Page.tsx` household cards.
2. **Admin Theme Harmonization (`admin.css`)**:
   - [x] Mapped `admin.css` `--p5-blue`, `--sidebar-w`, `--brand-primary`, `--font-primary`, `--font-nepali`, and `body.theme-light` surface/text/border variables onto shared `--dt-*` tokens, and removed duplicate Google Fonts `@import`.
3. **Visual & E2E Coverage**:
   - [x] Repaired legacy E2E title assertion + `/api/v1/**` stubbing in `frontend/e2e/home.spec.ts` and expanded `frontend/e2e/responsive-shell.spec.ts` across `375x812`, `768x1024`, and `1440x900` to cover `/`, `/login`, `/badapatra`, `/citizen-services`, and the authenticated `/app` staff workspace shell (`Navbar` + `Sidebar` Escape dismissal).

---

### Phase 5 — Official Nepal Government Staff Sidebar Template (Clean Light SUTRA / e-Office Style)
**Goals:** Align the staff workspace sidebar with official Nepal Government administrative templates (`#FFFFFF` / `#F8FAFC` surfaces, WCAG-AA slate typography `#1E293B`, Nepal Gov Blue `#19478C` + Crimson `#DC143C` active indicator), remove duplicate top-navbar branding, and widen/slim scroll styling for long Nepali menu titles.

- [x] **Design Tokens (`frontend/src/styles/tokens.css`)**: Added `--dt-sidebar-bg` (`#FFFFFF`), `--dt-sidebar-hover` (`#F1F5F9`), `--dt-sidebar-active-bg` (`#EBF3FE`), `--dt-sidebar-text` (`#1E293B`), `--dt-sidebar-muted` (`#64748B`), and expanded `--dt-sidebar-width` from `256px` to `268px`.
- [x] **Sidebar Shell CSS & Slim Scrollbar (`frontend/src/components/layout/shell.css`, `app.css`)**: Switched `.dt-sidebar-desktop` and `.dt-sidebar-mobile-drawer` to clean light surface with crisp `1px solid #CBD5E1` border, `--dt-brand-primary-dark` (`#19478C`) active/hover text, `3.5px` Crimson (`#DC143C`) active indicator bar, subtle hover section headers (`.dt-sidebar-section-btn`), accessible search input contrast, and `5px` thin scrollbar (`.dt-sidebar-scroll`).
- [x] **Sidebar Component (`frontend/src/components/layout/Sidebar.tsx`)**: Replaced duplicated municipality logo/tagline header with a compact workspace badge (`कार्यालय कार्यकक्ष` / `नेपाल सरकार • एकीकृत प्रणाली v2.0`), light theme pinned-items & accordion contrast, and high-contrast mobile drawer header (`#19478C` + `#DC143C`).

---

### Phase 6 — Full Official Nepal Government UI Harmonization (Retiring AI Neon / Glassmorphism Templates)
**Goals:** Replace remaining AI-generated dark/neon/purple gradients and `backdrop-filter: blur` glass cards across public and admin portals with the unified Nepal Government Standard (`--dt-surface` `#FFFFFF`, `--dt-brand-primary-dark` `#19478C`, `--dt-brand-accent` `#DC143C`, `--dt-border-strong` `#CBD5E1`).

- [x] **Shared Official Hero & Metric Strip (`frontend/src/styles/app.css`)**: Added `.gov-hero-banner`, `.gov-hero-banner__kicker`, `.gov-hero-banner__title-accent`, `.gov-hero-metrics`, and `.gov-hero-metric` (`--green`, `--amber`, `--crimson`).
- [x] **Public Modules Directory & Unified Command Dashboard**:
  - Replaced dark-navy glass/radial-gradient hero banner, neon `#38bdf8`/`#4ade80`/`#fbbf24`/`#c084fc` metric bar, and rainbow filter pills in `frontend/src/components/home/PublicModulesDirectory.tsx` with `.gov-hero-banner` + `.gov-tab-btn` and dignified Nepal Gov domain/badge colors.
  - Standardized the public `readOnly` banner and KPI accent palette in `frontend/src/features/dashboard/DashboardOverview.tsx` and retired pastel/purple gradients (`#faf5ff` / `#9333ea`) in `frontend/src/features/dashboard/components/DashboardOperationsTab.tsx`.
- [x] **Batch 2 — Remaining Thematic & Portal CSS/Components**: Retired dark/cyberpunk/glassmorphism heroes and purple/pink gradient rules across `it-branch.css`, `ITBranchPage.tsx`, `DocumentArchivePage.tsx`, `SocialInclusionPage.tsx`, `DemographicsPage.css`, `health.css`, `palika-profile.css`, `Library.css`, `Museum.css`, `AiAssistantPortal.css`, `recruitment.css`, `agriculture-pro.css`, and `tourism.css`, aligning all heroes, sidebars, tabs, and KPI cards onto Official Nepal Government Blue (`#19478C`) + Crimson (`#DC143C`) and clean light `#FFFFFF`/`#F8FAFC` surfaces.

---

## 3. Verification Standard for UI Changes

Every UI pull request should pass:
```powershell
# 1. Web typecheck & build
cd frontend
npx tsc --noEmit
npm run build

# 2. Mobile app typecheck & build
cd ..\mobile-app
npx tsc --noEmit
npm run build

# 3. Responsive & navigation E2E smoke tests
cd ..\frontend
npx playwright test e2e/responsive-shell.spec.ts
```

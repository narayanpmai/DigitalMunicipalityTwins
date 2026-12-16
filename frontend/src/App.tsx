import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { TenantProvider } from './context/TenantContext';
import { Navbar, AdminBreadcrumb } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { PrivateRoute } from './components/auth/PrivateRoute';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PublicLayout } from './layouts/PublicLayout';
import { Home } from './pages/public/Home';

const CHUNK_RELOAD_KEY = 'dt_chunk_reload_at';

function isChunkLoadError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    (err as any)?.name === 'ChunkLoadError'
  );
}

function importWithChunkRetry<T>(importer: () => Promise<T>): Promise<T> {
  return importer().catch((err) => {
    if (typeof window !== 'undefined' && isChunkLoadError(err)) {
      try {
        const lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (!lastReload || Date.now() - lastReload > 15000) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
          return new Promise<T>(() => {});
        }
      } catch {
        // Ignore storage access errors and let ErrorBoundary render recovery UI
      }
    }
    throw err;
  });
}

function lazyDefault<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(() => importWithChunkRetry(importer));
}

function lazyNamed<T, K extends keyof T>(
  importer: () => Promise<T>,
  name: K
): React.LazyExoticComponent<T[K] extends React.ComponentType<any> ? T[K] : React.ComponentType<any>> {
  return lazy(() => importWithChunkRetry(importer).then((m) => ({ default: m[name] as any })));
}

const PageLoader: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    style={{
      minHeight: '50vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.85rem',
      padding: '3rem 1.5rem',
      color: '#475569',
    }}
  >
    <div
      style={{
        width: '38px',
        height: '38px',
        borderRadius: '50%',
        border: '3px solid #e2e8f0',
        borderTopColor: '#0f4c81',
        animation: 'spin 0.8s linear infinite',
      }}
    />
    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#334155' }}>
      पृष्ठ लोड हुँदैछ, कृपया प्रतीक्षा गर्नुहोस्...
    </span>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

const DashboardOverview = lazyNamed(() => import('./features/dashboard/DashboardOverview'), 'DashboardOverview');
const OrganizationsPage = lazyNamed(() => import('./features/organizations/OrganizationsPage'), 'OrganizationsPage');
const BadapatraPage = lazyNamed(() => import('./features/badapatra/BadapatraPage'), 'BadapatraPage');
const BadapatraTvPage = lazyNamed(() => import('./features/badapatra/BadapatraTvPage'), 'BadapatraTvPage');
const TvBoardPage = lazyNamed(() => import('./features/open-portal/TvBoardPage'), 'TvBoardPage');
const ComplaintsPage = lazyNamed(() => import('./features/complaints/ComplaintsPage'), 'ComplaintsPage');
const AIDemoPage = lazyNamed(() => import('./pages/public/AIDemoPage'), 'AIDemoPage');
const Agriculture = lazyNamed(() => import('./pages/public/Agriculture'), 'Agriculture');
const Education = lazyNamed(() => import('./pages/public/Education'), 'Education');
const Health = lazyNamed(() => import('./pages/public/Health'), 'Health');
const Profile = lazyNamed(() => import('./pages/public/Profile'), 'Profile');
const Demographics = lazyNamed(() => import('./pages/public/Demographics'), 'Demographics');
const Geography = lazyNamed(() => import('./pages/public/Geography'), 'Geography');
const CitizenServices = lazyNamed(() => import('./pages/public/CitizenServices'), 'CitizenServices');
const CitizenPortal = lazyNamed(() => import('./pages/public/CitizenPortal'), 'CitizenPortal');
const Complaints = lazyNamed(() => import('./pages/public/Complaints'), 'Complaints');
const Tourism = lazyNamed(() => import('./pages/public/Tourism'), 'Tourism');
const Disaster = lazyNamed(() => import('./pages/public/Disaster'), 'Disaster');
const Projects = lazyNamed(() => import('./pages/public/Projects'), 'Projects');
const OpenData = lazyNamed(() => import('./pages/public/OpenData'), 'OpenData');
const CitizenPwa = lazyNamed(() => import('./pages/public/CitizenPwa'), 'CitizenPwa');
const HouseQrVerifyPage = lazyNamed(() => import('./pages/public/HouseQrVerifyPage'), 'HouseQrVerifyPage');
const AnnualReport = lazyNamed(() => import('./pages/public/AnnualReport'), 'AnnualReport');
const BusinessRegistration = lazyNamed(() => import('./pages/public/BusinessRegistration'), 'BusinessRegistration');
const ChallengesAchievements = lazyNamed(() => import('./pages/public/ChallengesAchievements'), 'ChallengesAchievements');
const CultureInfo = lazyNamed(() => import('./pages/public/CultureInfo'), 'CultureInfo');
const DigitalGovernance = lazyNamed(() => import('./pages/public/DigitalGovernance'), 'DigitalGovernance');
const DigitalReport = lazyNamed(() => import('./pages/public/DigitalReport'), 'DigitalReport');
const Disability = lazyNamed(() => import('./pages/public/Disability'), 'Disability');
const EconomicDev = lazyNamed(() => import('./pages/public/EconomicDev'), 'EconomicDev');
const Enterprise = lazyNamed(() => import('./pages/public/Enterprise'), 'Enterprise');
const GoodPractices = lazyNamed(() => import('./pages/public/GoodPractices'), 'GoodPractices');
const Library = lazyNamed(() => import('./pages/public/Library'), 'Library');
const Livestock = lazyNamed(() => import('./pages/public/Livestock'), 'Livestock');
const LongTermPlan = lazyNamed(() => import('./pages/public/LongTermPlan'), 'LongTermPlan');
const MTED = lazyNamed(() => import('./pages/public/MTED'), 'MTED');
const Museum = lazyNamed(() => import('./pages/public/Museum'), 'Museum');
const FacilityDetailPage = lazyNamed(() => import('./pages/public/FacilityDetailPage'), 'FacilityDetailPage');
const Organizations = lazyNamed(() => import('./pages/public/Organizations'), 'Organizations');
const SocialDev = lazyNamed(() => import('./pages/public/SocialDev'), 'SocialDev');
const StrategicPriorities = lazyNamed(() => import('./pages/public/StrategicPriorities'), 'StrategicPriorities');
const WomenChildrenSenior = lazyNamed(() => import('./pages/public/WomenChildrenSenior'), 'WomenChildrenSenior');
const ProjectAgreement = lazyNamed(() => import('./pages/public/ProjectAgreement'), 'ProjectAgreement');
const PublicProcurement = lazyNamed(() => import('./pages/public/PublicProcurement'), 'PublicProcurement');
const PrivacyPolicy = lazyNamed(() => import('./pages/PrivacyPolicy'), 'PrivacyPolicy');
const PublicBuildingPermit = lazyNamed(() => import('./pages/public/PublicBuildingPermit'), 'PublicBuildingPermit');
const LegalRepository = lazyNamed(() => import('./pages/public/LegalRepository'), 'LegalRepository');
const BudgetTrackerPage = lazyNamed(() => import('./pages/public/BudgetTracker'), 'BudgetTrackerPage');
const MeetingDecisionPage = lazyNamed(() => import('./pages/public/MeetingDecision'), 'MeetingDecisionPage');
const EventCalendarPage = lazyNamed(() => import('./pages/public/EventCalendar'), 'EventCalendarPage');
const CertificateVerification = lazyNamed(() => import('./pages/public/CertificateVerification'), 'CertificateVerification');
const DartaChalaniPage = lazyNamed(() => import('./features/darta-chalani/DartaChalaniPage'), 'DartaChalaniPage');
const ProfilePage = lazyNamed(() => import('./features/profile/ProfilePage'), 'ProfilePage');
const PalikaProfileMasterPage = lazyNamed(() => import('./features/palika-profile/PalikaProfileMasterPage'), 'PalikaProfileMasterPage');
const RepresentativesPage = lazyNamed(() => import('./features/profile/RepresentativesPage'), 'RepresentativesPage');
const WardsPage = lazyNamed(() => import('./features/profile/WardsPage'), 'WardsPage');
const DemographicsPage = lazyNamed(() => import('./features/demographics/DemographicsPage'), 'DemographicsPage');
const HouseholdMasterPage = lazyNamed(() => import('./features/demographics/HouseholdMasterPage'), 'HouseholdMasterPage');
const TourismPage = lazyNamed(() => import('./features/tourism/TourismPage'), 'TourismPage');
const GisMapPage = lazyNamed(() => import('./features/gis/GisMapPage'), 'GisMapPage');
const AgriculturePage = lazyNamed(() => import('./features/agriculture/AgriculturePage'), 'AgriculturePage');
const VetMedicinePage = lazyNamed(() => import('./features/agriculture/VetMedicinePage'), 'VetMedicinePage');
const AgriMarketAdminPage = lazyNamed(() => import('./features/agriculture/AgriMarketAdminPage'), 'AgriMarketAdminPage');
const AgriAdvisoryAdminPage = lazyNamed(() => import('./features/agriculture/AgriAdvisoryAdminPage'), 'AgriAdvisoryAdminPage');
const FarmerProfileAdminPage = lazyNamed(() => import('./features/agriculture/FarmerProfileAdminPage'), 'FarmerProfileAdminPage');
const WasteManagementDashboard = lazyNamed(() => import('./features/waste-management/WasteManagementDashboard'), 'WasteManagementDashboard');
const ProjectsPage = lazyNamed(() => import('./features/projects/ProjectsPage'), 'ProjectsPage');
const DisasterPage = lazyNamed(() => import('./features/disaster/DisasterPage'), 'DisasterPage');
const LoginPage = lazyNamed(() => import('./features/auth/LoginPage'), 'LoginPage');
const RegistrationPage = lazyNamed(() => import('./features/auth/RegistrationPage'), 'RegistrationPage');
const PublicRegistrationPage = lazyNamed(() => import('./features/auth/PublicRegistrationPage'), 'PublicRegistrationPage');
const AiAssistantPage = lazyNamed(() => import('./features/ai/AiAssistantPage'), 'AiAssistantPage');
const CameraModule = lazyNamed(() => import('./features/camera/CameraModule'), 'CameraModule');
const AdminInfoPage = lazyNamed(() => import('./features/admin-info/AdminInfoPage'), 'AdminInfoPage');
const AdminConsolePage = lazyNamed(() => import('./features/admin/AdminConsolePage'), 'AdminConsolePage');
const HealthPage = lazyNamed(() => import('./features/health/HealthPage'), 'HealthPage');
const EducationPage = lazyNamed(() => import('./features/education/EducationPage'), 'EducationPage');
const LibraryPage = lazyNamed(() => import('./features/library/LibraryPage'), 'LibraryPage');
const MuseumPage = lazyNamed(() => import('./features/museum/MuseumPage'), 'MuseumPage');
const CitizenServicesPage = lazyNamed(() => import('./features/citizen-services/CitizenServicesPage'), 'CitizenServicesPage');
const CitizenPortalPage = lazyNamed(() => import('./features/citizen-portal/CitizenPortalPage'), 'CitizenPortalPage');
const SocialInclusionPage = lazyNamed(() => import('./features/social-inclusion/SocialInclusionPage'), 'SocialInclusionPage');
const OpenDataReportsPage = lazyNamed(() => import('./features/open-data/OpenDataReportsPage'), 'OpenDataReportsPage');
const SuperAdminPage = lazyNamed(() => import('./features/super-admin/SuperAdminPage'), 'SuperAdminPage');
const PalikaSettingsPage = lazyNamed(() => import('./features/settings/PalikaSettingsPage'), 'PalikaSettingsPage');
const FaqHelpPage = lazyNamed(() => import('./features/help/FaqHelpPage'), 'FaqHelpPage');
const ProgressReportsPage = lazyNamed(() => import('./features/progress-reports/ProgressReportsPage'), 'ProgressReportsPage');
const OnePagerPublicReportPage = lazyNamed(() => import('./features/progress-reports/OnePagerPublicReportPage'), 'OnePagerPublicReportPage');
const SocialSecurityPage = lazyNamed(() => import('./features/social-security/SocialSecurityPage'), 'SocialSecurityPage');
const EmploymentPage = lazyNamed(() => import('./features/employment/EmploymentPage'), 'EmploymentPage');
const RecruitmentPage = lazyNamed(() => import('./features/recruitment/RecruitmentPage'), 'RecruitmentPage');
const BuildingPermitPage = lazyNamed(() => import('./features/building-permit/BuildingPermitPage'), 'BuildingPermitPage');
const RevenueTaxPage = lazyNamed(() => import('./features/revenue/RevenueTaxPage'), 'RevenueTaxPage');
const ProcurementPage = lazyNamed(() => import('./features/procurement/ProcurementPage'), 'ProcurementPage');
const AssetsPamsPage = lazyNamed(() => import('./features/assets/AssetsPamsPage'), 'AssetsPamsPage');
const JudicialCommitteePage = lazyNamed(() => import('./features/judicial/JudicialCommitteePage'), 'JudicialCommitteePage');
const VitalRegistrationPage = lazyNamed(() => import('./features/vital-registration/VitalRegistrationPage'), 'VitalRegistrationPage');
const BusinessRegistrationPage = lazyNamed(() => import('./features/business/BusinessRegistrationPage'), 'BusinessRegistrationPage');
const EngineersDirectoryPage = lazyNamed(() => import('./features/engineers/EngineersDirectoryPage'), 'EngineersDirectoryPage');
const EmployeeManagementPage = lazyNamed(() => import('./features/hrms/EmployeeManagementPage'), 'EmployeeManagementPage');
const TaskBoardPage = lazyNamed(() => import('./features/hrms/TaskBoardPage'), 'TaskBoardPage');
const ITBranchPage = lazyNamed(() => import('./features/admin-info/ITBranchPage'), 'ITBranchPage');
const CooperativesPage = lazyNamed(() => import('./features/cooperatives/CooperativesPage'), 'CooperativesPage');
const MasterDataManagement = lazyDefault(() => import('./pages/public/MasterDataManagement'));
const EOfficeManagement = lazyDefault(() => import('./pages/public/EOfficeManagement'));
const ProjectLifecycle = lazyDefault(() => import('./pages/public/ProjectLifecycle'));
const DigitalSifaris = lazyDefault(() => import('./pages/public/DigitalSifaris'));
const DigitalEBPS = lazyDefault(() => import('./pages/public/DigitalEBPS'));
const AssetGisTwin = lazyDefault(() => import('./pages/public/AssetGisTwin'));
const AiAssistantPortal = lazyDefault(() => import('./pages/public/AiAssistantPortal'));
const ExecutiveDashboard = lazyDefault(() => import('./pages/public/ExecutiveDashboard'));
const LandClassificationPage = lazyNamed(() => import('./features/land-classification/LandClassificationPage'), 'LandClassificationPage');
const SecurityAuditPage = lazyNamed(() => import('./features/security-audit/SecurityAuditPage'), 'SecurityAuditPage');
const DocumentArchivePage = lazyNamed(() => import('./features/document-archive/DocumentArchivePage'), 'DocumentArchivePage');
const Citizen360Page = lazyNamed(() => import('./features/citizen-360/Citizen360Page'), 'Citizen360Page');
const WashPage = lazyNamed(() => import('./features/wash/WashPage'), 'WashPage');
const RoadsPage = lazyNamed(() => import('./features/roads/RoadsPage'), 'RoadsPage');
const EnvironmentPage = lazyNamed(() => import('./features/environment/EnvironmentPage'), 'EnvironmentPage');
const MarketInspectionPage = lazyNamed(() => import('./features/market-inspection/MarketInspectionPage'), 'MarketInspectionPage');
const CflgSportsPage = lazyNamed(() => import('./features/cflg-sports/CflgSportsPage'), 'CflgSportsPage');
const SocialAuditPage = lazyNamed(() => import('./features/social-audit/SocialAuditPage'), 'SocialAuditPage');
const CircularCorrespondencePage = lazyNamed(() => import('./features/circulars/CircularCorrespondencePage'), 'CircularCorrespondencePage');
const LgoaCompliancePage = lazyNamed(() => import('./features/lgoa/LgoaCompliancePage'), 'LgoaCompliancePage');
const GonSyncHubPage = lazyNamed(() => import('./features/gon-sync/GonSyncHubPage'), 'GonSyncHubPage');
const ActionPlansPage = lazyNamed(() => import('./features/action-plans/ActionPlansPage'), 'ActionPlansPage');
const OpenProcurementPortalPage = lazyNamed(() => import('./features/open-portal/OpenProcurementPortalPage'), 'OpenProcurementPortalPage');
const OpenTrainingPortalPage = lazyNamed(() => import('./features/open-portal/OpenTrainingPortalPage'), 'OpenTrainingPortalPage');
const PublicNoticesNewsPage = lazyNamed(() => import('./features/open-portal/PublicNoticesNewsPage'), 'PublicNoticesNewsPage');
const WardProfileSettingsPage = lazyNamed(() => import('./features/profile/WardProfileSettingsPage'), 'WardProfileSettingsPage');

const ADMIN_ROLES = [
  'super_admin',
  'admin',
  'cao',
  'it_admin',
  'planning_officer',
  'revenue_officer',
  'ward_secretary',
  'ward_user',
  'disaster_officer',
  'tourism_officer',
  'data_entry',
  'health_officer',
  'medical_officer',
  'lab_technician',
  'pharmacist',
  'education_officer',
  'agriculture_officer',
  'accountant',
  'engineer',
];
const CENTRAL_ADMIN_ROLES = ['super_admin', 'admin', 'cao', 'it_admin'];
const RECRUITMENT_ACCESS_ROLES = [
  'super_admin',
  'admin',
  'cao',
  'it_admin',
  'revenue_officer',
  'education_officer',
];
const NON_WARD_STAFF_ROLES = [
  'super_admin',
  'admin',
  'cao',
  'it_admin',
  'planning_officer',
  'revenue_officer',
  'accountant',
  'engineer',
];
const SECTORAL_BRANCH_ROLES = [
  'super_admin',
  'admin',
  'cao',
  'it_admin',
  'planning_officer',
  'revenue_officer',
  'accountant',
  'engineer',
  'education_officer',
  'health_officer',
  'agriculture_officer',
  'disaster_officer',
  'tourism_officer',
];
const SUPER_ADMIN_ROLES = ['super_admin', 'it_admin'];

export const App: React.FC = () => {
  const location = useLocation();
  const isSuperAdmin = location.pathname.startsWith('/super-admin');

  // Public One Pager Report page - accessible directly without authentication/login
  if (
    location.pathname.startsWith('/public-report') ||
    location.pathname === '/public' ||
    location.pathname === '/one-pager' ||
    location.pathname === '/pragati-pratiwedan'
  ) {
    return (
      <TenantProvider>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <OnePagerPublicReportPage />
          </Suspense>
        </ErrorBoundary>
      </TenantProvider>
    );
  }

  // Public Dedicated Facility Profile Pages (Schools SMEPMS, Health HMIS, Wards, Tourism)
  if (
    location.pathname.startsWith('/schools/') ||
    location.pathname.startsWith('/facilities/') ||
    location.pathname === '/schools' ||
    location.pathname === '/facilities'
  ) {
    return (
      <TenantProvider>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/schools/:id" element={<FacilityDetailPage forcedType="school" />} />
              <Route path="/facilities/:id" element={<FacilityDetailPage />} />
              <Route path="/facilities/:category/:id" element={<FacilityDetailPage />} />
              <Route path="*" element={<FacilityDetailPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </TenantProvider>
    );
  }

  // Super Admin uses its own dedicated full-page administrative layout
  if (isSuperAdmin) {
    return (
      <TenantProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route
              path="/super-admin/*"
              element={
                <PrivateRoute requiredRoles={SUPER_ADMIN_ROLES}>
                  <ErrorBoundary>
                    <SuperAdminPage />
                  </ErrorBoundary>
                </PrivateRoute>
              }
            />
            <Route
              path="/super-admin"
              element={
                <PrivateRoute requiredRoles={SUPER_ADMIN_ROLES}>
                  <ErrorBoundary>
                    <SuperAdminPage />
                  </ErrorBoundary>
                </PrivateRoute>
              }
            />
          </Routes>
        </Suspense>
      </TenantProvider>
    );
  }

  // Login page has its own clean, centered layout
  if (location.pathname === '/login') {
    return (
      <TenantProvider>
        <Suspense fallback={<PageLoader />}>
          <LoginPage />
        </Suspense>
      </TenantProvider>
    );
  }

  // Tenant Registration page (standalone layout)
  if (location.pathname === '/register-tenant') {
    return (
      <TenantProvider>
        <Suspense fallback={<PageLoader />}>
          <RegistrationPage />
        </Suspense>
      </TenantProvider>
    );
  }

  return (
    <TenantProvider>
      <Suspense fallback={<PageLoader />}>
        <Routes>
        {/* STANDALONE FULLSCREEN PRESENTATION / TV SIGNAGE ROUTES */}
        <Route path="/badapatra-tv" element={<ErrorBoundary><BadapatraTvPage /></ErrorBoundary>} />
        <Route path="/tv-board" element={<ErrorBoundary><TvBoardPage /></ErrorBoundary>} />

        {/* PUBLIC PORTAL ROUTES */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/ai-demo" element={<AIDemoPage />} />
          <Route path="/register" element={<PublicRegistrationPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/agriculture" element={<Agriculture />} />
          <Route path="/education" element={<Education />} />
          <Route path="/health" element={<Health />} />
          <Route path="/engineers-directory" element={<EngineersDirectoryPage />} />
          <Route path="/profile" element={<ErrorBoundary><PalikaProfileMasterPage /></ErrorBoundary>} />
          <Route path="/demographics" element={<ErrorBoundary><DemographicsPage isPublicMode={true} standaloneTab="analytics" /></ErrorBoundary>} />
          <Route path="/demographics/households" element={<Navigate to="/demographics/analytics" replace />} />
          <Route path="/demographics/analytics" element={<ErrorBoundary><DemographicsPage isPublicMode={true} standaloneTab="analytics" /></ErrorBoundary>} />
          <Route path="/demographics/survey" element={<Navigate to="/demographics/analytics" replace />} />
          <Route path="/verify-house" element={<ErrorBoundary><HouseQrVerifyPage /></ErrorBoundary>} />
          <Route path="/verify-house/:token" element={<ErrorBoundary><HouseQrVerifyPage /></ErrorBoundary>} />
          <Route path="/geography" element={<Geography />} />
          <Route path="/citizen-services" element={<CitizenServices />} />
          <Route path="/citizen-portal" element={<ErrorBoundary><CitizenPortal initialView="portal" /></ErrorBoundary>} />
          <Route path="/civic-feed" element={<ErrorBoundary><CitizenPortal initialView="social" /></ErrorBoundary>} />
          <Route path="/verified-citizens" element={<ErrorBoundary><CitizenPortal initialView="directory" /></ErrorBoundary>} />
          <Route path="/complaints" element={<Complaints />} />
          <Route path="/tourism" element={<Tourism />} />
          <Route path="/disaster" element={<Disaster />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/opendata" element={<Navigate to="/open-data" replace />} />
          <Route path="/procurement" element={<PublicProcurement />} />
          <Route path="/open-procurement" element={<ErrorBoundary><OpenProcurementPortalPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/open-training" element={<ErrorBoundary><OpenTrainingPortalPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/notices" element={<ErrorBoundary><PublicNoticesNewsPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/news-events" element={<Navigate to="/notices" replace />} />
          <Route path="/revenue" element={<ErrorBoundary><RevenueTaxPage /></ErrorBoundary>} />
          <Route path="/tax" element={<ErrorBoundary><RevenueTaxPage /></ErrorBoundary>} />
          <Route path="/revenue.html" element={<Navigate to="/revenue" replace />} />
          <Route path="/tax.html" element={<Navigate to="/tax" replace />} />
          <Route path="/ebps" element={<PublicBuildingPermit />} />
          <Route path="/building-permit" element={<PublicBuildingPermit />} />
          <Route path="/ebps-admin" element={<Navigate to="/app/ebps-admin" replace />} />
          <Route path="/building-permits" element={<Navigate to="/building-permit" replace />} />
          <Route path="/building-permits.html" element={<Navigate to="/building-permit" replace />} />
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="/ebps.html" element={<Navigate to="/ebps" replace />} />
          <Route path="/building-permit.html" element={<Navigate to="/building-permit" replace />} />
          <Route path="/citizen-portal.html" element={<Navigate to="/citizen-portal" replace />} />
          <Route path="/agriculture.html" element={<Navigate to="/agriculture" replace />} />
          <Route path="/education.html" element={<Navigate to="/education" replace />} />
          <Route path="/health.html" element={<Navigate to="/health" replace />} />
          <Route path="/profile.html" element={<Navigate to="/profile" replace />} />
          <Route path="/demographics.html" element={<Navigate to="/demographics" replace />} />
          <Route path="/geography.html" element={<Navigate to="/geography" replace />} />
          <Route path="/citizen-services.html" element={<Navigate to="/citizen-services" replace />} />
          <Route path="/pwa" element={<CitizenPwa />} />
          <Route path="/mobile" element={<CitizenPwa />} />
          <Route path="/badapatra" element={<ErrorBoundary><BadapatraPage readOnly={true} /></ErrorBoundary>} />
          <Route path="/badapatra.html" element={<ErrorBoundary><BadapatraPage readOnly={true} /></ErrorBoundary>} />
          <Route path="/recruitment" element={<ErrorBoundary><RecruitmentPage /></ErrorBoundary>} />
          <Route path="/recruitment.html" element={<Navigate to="/recruitment" replace />} />
          <Route path="/complaints.html" element={<Navigate to="/complaints" replace />} />
          <Route path="/tourism.html" element={<Navigate to="/tourism" replace />} />
          <Route path="/disaster.html" element={<Navigate to="/disaster" replace />} />
          <Route path="/projects.html" element={<Navigate to="/projects" replace />} />
          <Route path="/opendata.html" element={<Navigate to="/opendata" replace />} />
          <Route path="/procurement.html" element={<Navigate to="/procurement" replace />} />
          {/* PUBLIC PORTAL REPORTS & CORE MODULES (read-only public access) */}
          <Route path="/progress-reports" element={<ErrorBoundary><ProgressReportsPage isReadOnly={true} /></ErrorBoundary>} />
          <Route path="/ai-assistant" element={<ErrorBoundary><AiAssistantPage /></ErrorBoundary>} />
          <Route path="/open-data" element={<ErrorBoundary><OpenDataReportsPage isReadOnly={true} /></ErrorBoundary>} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="/dashboard.html" element={<Navigate to="/" replace />} />
          <Route path="/executive-dashboard" element={<Navigate to="/" replace />} />
          <Route path="/executive-dashboard.html" element={<Navigate to="/" replace />} />

          {/* Public-readable pages (no data entry) */}
          <Route path="/representatives" element={<ErrorBoundary><RepresentativesPage isReadOnly={true} /></ErrorBoundary>} />
          <Route path="/businesses" element={<ErrorBoundary><BusinessRegistrationPage isReadOnly={true} /></ErrorBoundary>} />

          {/* Admin-only routes redirected to login if not authenticated */}
          {/* /vital-events → now has public page, see below */}
          <Route path="/employees" element={<Navigate to="/app/employees" replace />} />
          <Route path="/tasks" element={<Navigate to="/app/tasks" replace />} />
          <Route path="/darta-chalani" element={<Navigate to="/app/darta-chalani" replace />} />
          <Route path="/judicial" element={<Navigate to="/app/judicial" replace />} />
          <Route path="/assets" element={<Navigate to="/app/assets" replace />} />
          <Route path="/social-security" element={<Navigate to="/app/vital-events?tab=beneficiaries" replace />} />
          {/* /employment → now has public page, see below */}
          <Route path="/it-branch" element={<Navigate to="/app/it-branch" replace />} />
          {/* /social-inclusion → now has public page, see below */}
          <Route path="/farmer-profile" element={<Navigate to="/app/farmer-profile" replace />} />
          <Route path="/agri-market" element={<Navigate to="/app/agri-market" replace />} />
          <Route path="/agri-advisory" element={<Navigate to="/app/agri-advisory" replace />} />
          <Route path="/household-system" element={<Navigate to="/app/households" replace />} />
          <Route path="/households" element={<Navigate to="/app/households" replace />} />
          <Route path="/cooperatives" element={<ErrorBoundary><CooperativesPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/cooperatives.html" element={<Navigate to="/cooperatives" replace />} />
          <Route path="/copomis" element={<Navigate to="/cooperatives" replace />} />
          <Route path="/copomis.html" element={<Navigate to="/cooperatives" replace />} />
          <Route path="/audit-logs" element={<Navigate to="/app/audit-logs" replace />} />
          <Route path="/audit-logs.html" element={<Navigate to="/app/audit-logs" replace />} />
          <Route path="/audit" element={<Navigate to="/app/audit-logs" replace />} />
          <Route path="/audit.html" element={<Navigate to="/app/audit-logs" replace />} />
          <Route path="/document-archive" element={<Navigate to="/app/document-archive" replace />} />
          <Route path="/document-archive.html" element={<Navigate to="/app/document-archive" replace />} />
          <Route path="/documents.html" element={<Navigate to="/app/document-archive" replace />} />



          {/* Phase 4 – Final Pages */}
          <Route path="/annual-report" element={<AnnualReport />} />
          <Route path="/business-registration" element={<BusinessRegistrationPage />} />
          <Route path="/challenges-achievements" element={<ChallengesAchievements />} />
          <Route path="/culture-info" element={<CultureInfo />} />
          <Route path="/digital-governance" element={<DigitalGovernance />} />
          <Route path="/digital-report" element={<DigitalReport />} />
          <Route path="/disability" element={<Navigate to="/app/social-inclusion" replace />} />
          <Route path="/economic-dev" element={<EconomicDev />} />
          <Route path="/enterprise" element={<Enterprise />} />
          <Route path="/good-practices" element={<GoodPractices />} />
          <Route path="/library" element={<Library />} />
          <Route path="/livestock" element={<Livestock />} />
          <Route path="/long-term-plan" element={<LongTermPlan />} />
          <Route path="/mted" element={<MTED />} />
          <Route path="/museum" element={<Museum />} />
          <Route path="/legal-repository" element={<ErrorBoundary><LegalRepository /></ErrorBoundary>} />
          <Route path="/budget-tracker" element={<ErrorBoundary><BudgetTrackerPage /></ErrorBoundary>} />
          <Route path="/meetings" element={<ErrorBoundary><MeetingDecisionPage /></ErrorBoundary>} />
          <Route path="/verify-certificate" element={<ErrorBoundary><CertificateVerification /></ErrorBoundary>} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/social-dev" element={<SocialDev />} />
          <Route path="/strategic-priorities" element={<StrategicPriorities />} />
          <Route path="/women-children-senior" element={<Navigate to="/app/social-inclusion" replace />} />
          <Route path="/project-agreement" element={<ProjectAgreement />} />
          <Route path="/waste-management" element={<ErrorBoundary><WasteManagementDashboard /></ErrorBoundary>} />
          <Route path="/project-lifecycle" element={<ErrorBoundary><ProjectLifecycle /></ErrorBoundary>} />
          <Route path="/project-lifecycle.html" element={<Navigate to="/project-lifecycle" replace />} />
          <Route path="/asset-twin" element={<ErrorBoundary><AssetGisTwin /></ErrorBoundary>} />
          <Route path="/asset-twin.html" element={<Navigate to="/asset-twin" replace />} />
          <Route path="/vital-events" element={<Navigate to="/app/vital-events" replace />} />
          <Route path="/vital-events.html" element={<Navigate to="/app/vital-events" replace />} />
          <Route path="/employment" element={<ErrorBoundary><EmploymentPage /></ErrorBoundary>} />
          <Route path="/employment.html" element={<Navigate to="/employment" replace />} />
          <Route path="/social-inclusion" element={<Navigate to="/app/social-inclusion" replace />} />
          <Route path="/gis-map" element={<ErrorBoundary><GisMapPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/land-classification" element={<ErrorBoundary><LandClassificationPage /></ErrorBoundary>} />
          <Route path="/land-classification.html" element={<Navigate to="/land-classification" replace />} />
          <Route path="/event-calendar" element={<ErrorBoundary><EventCalendarPage /></ErrorBoundary>} />
          <Route path="/vet-medicine" element={<ErrorBoundary><VetMedicinePage isPublic={true} /></ErrorBoundary>} />
          <Route path="/vet-medicine.html" element={<Navigate to="/vet-medicine" replace />} />
          <Route path="/gis-map.html" element={<Navigate to="/gis-map" replace />} />
          <Route path="/gis" element={<Navigate to="/gis-map" replace />} />
          <Route path="/app/gis" element={<Navigate to="/app/gis-map" replace />} />
          {/* .html redirects */}
          <Route path="/progress-reports.html" element={<Navigate to="/progress-reports" replace />} />
          <Route path="/ai-assistant.html" element={<Navigate to="/ai-assistant" replace />} />
          <Route path="/vital-events.html" element={<Navigate to="/vital-events" replace />} />
          <Route path="/businesses.html" element={<Navigate to="/businesses" replace />} />
          <Route path="/representatives.html" element={<Navigate to="/representatives" replace />} />
          <Route path="/employees.html" element={<Navigate to="/employees" replace />} />
          <Route path="/tasks.html" element={<Navigate to="/tasks" replace />} />
          <Route path="/waste-management.html" element={<Navigate to="/waste-management" replace />} />
          <Route path="/open-data.html" element={<Navigate to="/open-data" replace />} />
          <Route path="/faq-help" element={<ErrorBoundary><FaqHelpPage /></ErrorBoundary>} />
          <Route path="/faq-help.html" element={<Navigate to="/faq-help" replace />} />
          <Route path="/annual-report.html" element={<Navigate to="/annual-report" replace />} />
          <Route path="/business-registration.html" element={<Navigate to="/business-registration" replace />} />
          <Route path="/challenges-achievements.html" element={<Navigate to="/challenges-achievements" replace />} />
          <Route path="/culture-info.html" element={<Navigate to="/culture-info" replace />} />
          <Route path="/digital-governance.html" element={<Navigate to="/digital-governance" replace />} />
          <Route path="/digital-report.html" element={<Navigate to="/digital-report" replace />} />
          <Route path="/disability.html" element={<Navigate to="/disability" replace />} />
          <Route path="/economic-dev.html" element={<Navigate to="/economic-dev" replace />} />
          <Route path="/enterprise.html" element={<Navigate to="/enterprise" replace />} />
          <Route path="/good-practices.html" element={<Navigate to="/good-practices" replace />} />
          <Route path="/library.html" element={<Navigate to="/library" replace />} />
          <Route path="/livestock.html" element={<Navigate to="/livestock" replace />} />
          <Route path="/long-term-plan.html" element={<Navigate to="/long-term-plan" replace />} />
          <Route path="/mted.html" element={<Navigate to="/mted" replace />} />
          <Route path="/museum.html" element={<Navigate to="/museum" replace />} />
          <Route path="/organizations.html" element={<Navigate to="/organizations" replace />} />
          <Route path="/social-dev.html" element={<Navigate to="/social-dev" replace />} />
          <Route path="/strategic-priorities.html" element={<Navigate to="/strategic-priorities" replace />} />
          <Route path="/women-children-senior.html" element={<Navigate to="/women-children-senior" replace />} />
          <Route path="/project-agreement.html" element={<Navigate to="/project-agreement" replace />} />

          {/* Comprehensive Sectoral Modules (Public Citizen Access) */}
          <Route path="/wash" element={<ErrorBoundary><WashPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/wash.html" element={<Navigate to="/wash" replace />} />
          <Route path="/roads" element={<ErrorBoundary><RoadsPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/roads.html" element={<Navigate to="/roads" replace />} />
          <Route path="/environment" element={<ErrorBoundary><EnvironmentPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/environment.html" element={<Navigate to="/environment" replace />} />
          <Route path="/market-inspection" element={<ErrorBoundary><MarketInspectionPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/market-inspection.html" element={<Navigate to="/market-inspection" replace />} />
          <Route path="/cflg-sports" element={<ErrorBoundary><CflgSportsPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/cflg-sports.html" element={<Navigate to="/cflg-sports" replace />} />
          <Route path="/social-audit" element={<ErrorBoundary><SocialAuditPage isPublic={true} /></ErrorBoundary>} />
          <Route path="/social-audit.html" element={<Navigate to="/social-audit" replace />} />
        </Route>

        {/* ADMIN DASHBOARD ROUTES */}
        <Route
          element={
            <PrivateRoute requiredRoles={ADMIN_ROLES}>
              <div className="app-container">
                <div className="main-content">
                  <Navbar />
                  <div style={{ display: 'flex', flex: 1 }}>
                    <Sidebar />
                    <main className="page-body">
                      <AdminBreadcrumb />
                      <Outlet />
                    </main>
                  </div>
                </div>
              </div>
            </PrivateRoute>
          }
        >
          <Route path="/app" element={<ErrorBoundary><DashboardOverview /></ErrorBoundary>} />
          <Route path="/app/dashboard" element={<ErrorBoundary><DashboardOverview /></ErrorBoundary>} />
          <Route path="/admin" element={<Navigate to="/app/admin" replace />} />
          <Route path="/admin.html" element={<Navigate to="/app" replace />} />
          <Route path="/app.html" element={<Navigate to="/app" replace />} />
          <Route path="/households" element={<Navigate to="/app/households" replace />} />

          {/* Admin Feature Routes under /app/... (Matrix-driven featureId + System requiredRoles) */}
          <Route path="/app/progress-reports" element={<PrivateRoute featureId="f_progress"><ErrorBoundary><ProgressReportsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/admin" element={<PrivateRoute requiredRoles={['super_admin', 'admin', 'it_admin']}><ErrorBoundary><AdminConsolePage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/fiscal-years" element={<PrivateRoute requiredRoles={CENTRAL_ADMIN_ROLES}><ErrorBoundary><AdminConsolePage defaultTab="fiscal-year" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/fiscal-years" element={<PrivateRoute requiredRoles={CENTRAL_ADMIN_ROLES}><ErrorBoundary><AdminConsolePage defaultTab="fiscal-year" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/mdm" element={<PrivateRoute featureId="f_mdm"><ErrorBoundary><MasterDataManagement /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/e-office" element={<PrivateRoute featureId="f_eoffice"><ErrorBoundary><EOfficeManagement /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/project-lifecycle" element={<PrivateRoute featureId="f_project_lifecycle"><ErrorBoundary><ProjectLifecycle /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/sifaris" element={<PrivateRoute featureId="f_digital_sifaris"><ErrorBoundary><DigitalSifaris /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/engineers" element={<PrivateRoute featureId="f_ebps"><ErrorBoundary><EngineersDirectoryPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/ebps-admin" element={<PrivateRoute featureId="f_ebps"><ErrorBoundary><BuildingPermitPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/ebps" element={<PrivateRoute featureId="f_ebps"><ErrorBoundary><BuildingPermitPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/executive-dashboard" element={<PrivateRoute featureId="f_executive"><ErrorBoundary><ExecutiveDashboard /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/asset-twin" element={<PrivateRoute featureId="f_asset_twin"><ErrorBoundary><AssetGisTwin /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/ai-portal" element={<PrivateRoute featureId="f_ai"><ErrorBoundary><AiAssistantPortal /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/badapatra" element={<PrivateRoute featureId="f_charter"><ErrorBoundary><BadapatraPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/citizen-portal" element={<PrivateRoute featureId="f_portal"><ErrorBoundary><CitizenPortalPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/citizen-services" element={<PrivateRoute featureId="f_digital_sifaris"><ErrorBoundary><CitizenServicesPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/health" element={<PrivateRoute featureId="f_health"><ErrorBoundary><HealthPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/education" element={<PrivateRoute featureId="f_education"><ErrorBoundary><EducationPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/library" element={<PrivateRoute featureId="f_library"><ErrorBoundary><LibraryPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/museum" element={<PrivateRoute featureId="f_museum"><ErrorBoundary><MuseumPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/legal-repository" element={<PrivateRoute featureId="f_eoffice"><ErrorBoundary><LegalRepository /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/budget-tracker" element={<PrivateRoute featureId="f_planning"><ErrorBoundary><BudgetTrackerPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/action-plans" element={<PrivateRoute featureId="f_planning"><ErrorBoundary><ActionPlansPage standaloneMode="plans" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/procurement-plan" element={<PrivateRoute featureId="f_procurement"><ErrorBoundary><ActionPlansPage standaloneMode="procurement" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/branch-progress" element={<PrivateRoute featureId="f_progress"><ErrorBoundary><ActionPlansPage standaloneMode="reporting" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/open-procurement" element={<PrivateRoute featureId="f_procurement"><ErrorBoundary><OpenProcurementPortalPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/open-training" element={<PrivateRoute featureId="f_open_training"><ErrorBoundary><OpenTrainingPortalPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/notices-news" element={<PrivateRoute requiredRoles={SECTORAL_BRANCH_ROLES}><ErrorBoundary><PublicNoticesNewsPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/meetings" element={<PrivateRoute requiredRoles={CENTRAL_ADMIN_ROLES}><ErrorBoundary><MeetingDecisionPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/verify-certificate" element={<PrivateRoute featureId="f_digital_sifaris"><ErrorBoundary><CertificateVerification /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/social-inclusion" element={<PrivateRoute featureId="f_vital"><ErrorBoundary><SocialInclusionPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/open-data" element={<PrivateRoute featureId="f_master"><ErrorBoundary><OpenDataReportsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/tourism" element={<PrivateRoute featureId="f_tourism"><ErrorBoundary><TourismPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/tourism" element={<ErrorBoundary><TourismPage /></ErrorBoundary>} />
          <Route path="/app/waste-management" element={<PrivateRoute featureId="f_gis"><ErrorBoundary><WasteManagementDashboard /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/gis-map" element={<PrivateRoute featureId="f_gis"><ErrorBoundary><GisMapPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/land-classification" element={<PrivateRoute featureId="f_gis"><ErrorBoundary><LandClassificationPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/event-calendar" element={<ErrorBoundary><EventCalendarPage /></ErrorBoundary>} />
          <Route path="/app/agriculture" element={<PrivateRoute featureId="f_agriculture"><ErrorBoundary><AgriculturePage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/farmer-profile" element={<PrivateRoute featureId="f_agriculture"><ErrorBoundary><FarmerProfileAdminPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/vet-medicine" element={<PrivateRoute featureId="f_agriculture"><ErrorBoundary><VetMedicinePage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/agri-market" element={<PrivateRoute featureId="f_agriculture"><ErrorBoundary><AgriMarketAdminPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/agri-advisory" element={<PrivateRoute featureId="f_agriculture"><ErrorBoundary><AgriAdvisoryAdminPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/projects" element={<PrivateRoute featureId="f_planning"><ErrorBoundary><ProjectsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/disaster" element={<PrivateRoute featureId="f_disaster"><ErrorBoundary><DisasterPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/profile" element={<ErrorBoundary><PalikaProfileMasterPage /></ErrorBoundary>} />
          <Route path="/app/palika-profile" element={<ErrorBoundary><PalikaProfileMasterPage /></ErrorBoundary>} />
          <Route path="/app/representatives" element={<PrivateRoute featureId="f_master"><ErrorBoundary><RepresentativesPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/wards" element={<ErrorBoundary><PalikaProfileMasterPage /></ErrorBoundary>} />
          <Route path="/app/demographics" element={<Navigate to="/app/demographics/households" replace />} />
          <Route path="/app/demographics/households" element={<PrivateRoute featureId="f_master"><ErrorBoundary><DemographicsPage standaloneTab="households" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/demographics/analytics" element={<PrivateRoute featureId="f_master"><ErrorBoundary><DemographicsPage standaloneTab="analytics" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/demographics/survey" element={<PrivateRoute featureId="f_master"><ErrorBoundary><DemographicsPage standaloneTab="survey_engine" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/demographics/raw-data" element={<PrivateRoute featureId="f_master"><ErrorBoundary><DemographicsPage standaloneTab="raw_data" /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/households" element={<PrivateRoute featureId="f_master"><ErrorBoundary><HouseholdMasterPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/organizations" element={<PrivateRoute featureId="f_master"><ErrorBoundary><OrganizationsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/ai-assistant" element={<PrivateRoute featureId="f_ai"><ErrorBoundary><AiAssistantPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/camera" element={<ErrorBoundary><CameraModule /></ErrorBoundary>} />
          <Route path="/app/admin-info" element={<ErrorBoundary><AdminInfoPage /></ErrorBoundary>} />

          <Route path="/ai.html" element={<Navigate to="/app/ai-assistant" replace />} />
          <Route path="/camera.html" element={<Navigate to="/app/camera" replace />} />
          <Route path="/darta-chalani.html" element={<Navigate to="/app/darta-chalani" replace />} />
          <Route path="/admin-info.html" element={<Navigate to="/app/admin-info" replace />} />
          <Route path="/app/complaints" element={<PrivateRoute featureId="f_grievance"><ErrorBoundary><ComplaintsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/darta-chalani" element={<PrivateRoute featureId="f_darta"><ErrorBoundary><DartaChalaniPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/businesses" element={<PrivateRoute featureId="f_business"><ErrorBoundary><BusinessRegistrationPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/cooperatives" element={<PrivateRoute featureId="f_revenue"><ErrorBoundary><CooperativesPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/social-security" element={<Navigate to="/app/vital-events?tab=beneficiaries" replace />} />
          <Route path="/app/employment" element={<PrivateRoute featureId="f_employment"><ErrorBoundary><EmploymentPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/recruitment" element={<PrivateRoute featureId="f_recruitment"><ErrorBoundary><RecruitmentPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/building-permits" element={<PrivateRoute featureId="f_ebps"><ErrorBoundary><BuildingPermitPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/revenue" element={<PrivateRoute featureId="f_revenue"><ErrorBoundary><RevenueTaxPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/procurement" element={<PrivateRoute featureId="f_procurement"><ErrorBoundary><ProcurementPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/assets" element={<PrivateRoute featureId="f_assets"><ErrorBoundary><AssetsPamsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/judicial" element={<PrivateRoute featureId="f_judicial"><ErrorBoundary><JudicialCommitteePage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/vital-events" element={<PrivateRoute featureId="f_vital"><ErrorBoundary><VitalRegistrationPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/employees" element={<PrivateRoute featureId="f_hrms"><ErrorBoundary><EmployeeManagementPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/tasks" element={<PrivateRoute featureId="f_hrms"><ErrorBoundary><TaskBoardPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/my-profile" element={<ErrorBoundary><WardProfileSettingsPage /></ErrorBoundary>} />
          <Route path="/app/palika-settings" element={<PrivateRoute requiredRoles={['super_admin', 'admin', 'it_admin']}><ErrorBoundary><PalikaSettingsPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/settings" element={<Navigate to="/app/palika-settings" replace />} />
          <Route path="/app/faq-help" element={<ErrorBoundary><FaqHelpPage /></ErrorBoundary>} />
          <Route path="/app/it-branch" element={<PrivateRoute requiredRoles={['super_admin', 'admin', 'it_admin']}><ErrorBoundary><ITBranchPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/audit-logs" element={<PrivateRoute requiredRoles={CENTRAL_ADMIN_ROLES}><ErrorBoundary><SecurityAuditPage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/audit" element={<Navigate to="/app/audit-logs" replace />} />
          <Route path="/app/document-archive" element={<ErrorBoundary><DocumentArchivePage /></ErrorBoundary>} />
          <Route path="/app/documents" element={<Navigate to="/app/document-archive" replace />} />
          <Route path="/app/citizen-360" element={<PrivateRoute featureId="f_master"><ErrorBoundary><Citizen360Page /></ErrorBoundary></PrivateRoute>} />
          <Route path="/citizen-360" element={<Navigate to="/app/citizen-360" replace />} />
          <Route path="/app/c360" element={<Navigate to="/app/citizen-360" replace />} />

          {/* New Comprehensive Sectoral Modules (Admin Management) */}
          <Route path="/app/wash" element={<PrivateRoute featureId="f_gis"><ErrorBoundary><WashPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/roads" element={<PrivateRoute featureId="f_gis"><ErrorBoundary><RoadsPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/environment" element={<PrivateRoute featureId="f_agriculture"><ErrorBoundary><EnvironmentPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/market-inspection" element={<PrivateRoute featureId="f_business"><ErrorBoundary><MarketInspectionPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/cflg-sports" element={<PrivateRoute featureId="f_vital"><ErrorBoundary><CflgSportsPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/social-audit" element={<PrivateRoute featureId="f_social_audit"><ErrorBoundary><SocialAuditPage isPublic={false} /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/circulars" element={<PrivateRoute featureId="f_darta"><ErrorBoundary><CircularCorrespondencePage /></ErrorBoundary></PrivateRoute>} />
          <Route path="/app/lgoa-compliance" element={<ErrorBoundary><LgoaCompliancePage /></ErrorBoundary>} />
          <Route path="/app/gon-sync" element={<PrivateRoute requiredRoles={CENTRAL_ADMIN_ROLES}><ErrorBoundary><GonSyncHubPage /></ErrorBoundary></PrivateRoute>} />

          {/* Fallback for any other route inside admin */}
          <Route path="/app/*" element={<Navigate to="/app" replace />} />
        </Route>

        {/* Global Fallback Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </TenantProvider>
  );
};

export default App;

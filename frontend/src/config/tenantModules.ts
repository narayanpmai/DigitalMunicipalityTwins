/**
 * Multi-Tenant Module Licensing & Feature Gating Configuration.
 *
 * Tenants listed in TENANT_MODULE_PACKAGES receive ONLY the modules licensed
 * in their package across Public Portal, Admin Dashboard, Sidebar, Routes,
 * and RBAC Admin Console. All other tenants (e.g. panchpokhari) have full access.
 */

export const COMMUNICATION_GOVERNANCE_FEATURES: string[] = [
  'f_dashboard', // मुख्य ड्यासबोर्ड
  'f_ai',        // १. AI Digital Assistant (NLP)
  'f_progress',  // २. शाखागत मासिक/त्रैमासिक प्रगति तथा स्वतः प्रकाशन (RTI ऐन २०६४ दफा ५)
  'f_portal',    // ३. एकीकृत सूचना/समाचार/सेवा पोर्टल + ४. नागरिक चौतारी तथा सामाजिक संवाद
  'f_charter',   // डिजिटल नागरिक बडापत्र (सेवा प्रवाह)
  'f_grievance', // ५. नागरिक गुनासो दर्ता तथा सुनुवाइ व्यवस्थापन
  'f_darta',     // ६. परिपत्र, डिजिटल दर्ता-चलानी तथा वडा/स्वास्थ्य चौकी चिठ्ठीपत्र + Chat Box
  'f_eoffice',   // डिजिटल टिप्पणी / ई-अफिस
  'f_hrms',      // आधारभूत शाखा तथा कर्मचारी सेटअप (परिपत्र/प्रगति सञ्चालनका लागि अनिवार्य)
  'f_executive', // आधारभूत पालिका प्रोफाइल तथा वडा सेटअप
];

export const COMMUNICATION_GOVERNANCE_PUBLIC_PATHS: string[] = [
  '/',
  '/profile',
  '/ai-assistant',
  '/progress-reports',
  '/public-report',
  '/one-pager',
  '/pragati-pratiwedan',
  '/notices',
  '/news-events',
  '/badapatra',
  '/badapatra-tv',
  '/tv-board',
  '/citizen-portal',
  '/civic-feed',
  '/verified-citizens',
  '/complaints',
  '/verify-certificate',
  '/login',
  '/register',
  '/privacy-policy',
  '/faq-help',
];

export const COMMUNICATION_GOVERNANCE_ADMIN_PATHS: string[] = [
  '/app',
  '/app/dashboard',
  '/app/ai-assistant',
  '/app/ai-portal',
  '/app/branch-progress',
  '/app/progress-reports',
  '/app/notices-news',
  '/app/badapatra',
  '/app/citizen-portal',
  '/app/complaints',
  '/app/darta-chalani',
  '/app/circulars',
  '/app/e-office',
  '/app/profile',
  '/app/palika-profile',
  '/app/wards',
  '/app/my-profile',
  '/app/employees',
  '/app/tasks',
  '/app/admin',
  '/app/fiscal-years',
  '/app/palika-settings',
  '/app/settings',
  '/app/audit-logs',
  '/app/faq-help',
  '/public-report',
];

export interface TenantPackageDef {
  packageId: string;
  packageNameNp: string;
  allowedFeatures: string[];
  allowedPublicPaths: string[];
  allowedAdminPaths: string[];
}

const GAUSHALA_PACKAGE: TenantPackageDef = {
  packageId: 'communication_governance_6',
  packageNameNp: 'एकीकृत AI, RTI प्रगति, सूचना पोर्टल, नागरिक संवाद–गुनासो र परिपत्र/दर्ता–चलानी प्याकेज',
  allowedFeatures: COMMUNICATION_GOVERNANCE_FEATURES,
  allowedPublicPaths: COMMUNICATION_GOVERNANCE_PUBLIC_PATHS,
  allowedAdminPaths: COMMUNICATION_GOVERNANCE_ADMIN_PATHS,
};

export const TENANT_MODULE_PACKAGES: Record<string, TenantPackageDef> = {
  gaushala: GAUSHALA_PACKAGE,
  gaushalamun: GAUSHALA_PACKAGE,
};

export function getTenantPackage(tenantId?: string | null): TenantPackageDef | null {
  const key = String(tenantId || '').trim().toLowerCase();
  return TENANT_MODULE_PACKAGES[key] || null;
}

export function isTenantFeatureAllowed(tenantId?: string | null, featureId?: string | null): boolean {
  const pkg = getTenantPackage(tenantId);
  if (!pkg) return true; // Full-suite tenants (e.g. panchpokhari)
  if (!featureId) return true;
  return pkg.allowedFeatures.includes(featureId);
}

export function isTenantPathAllowed(tenantId?: string | null, rawPath?: string | null): boolean {
  const pkg = getTenantPackage(tenantId);
  if (!pkg) return true;
  if (!rawPath) return true;
  // Unwrap /login?redirect=/app/... links used in PublicModulesDirectory cards
  const qIdx = rawPath.indexOf('?');
  if (qIdx !== -1) {
    const basePart = rawPath.slice(0, qIdx).replace(/\/+$/, '') || '/';
    if (basePart === '/login') {
      const params = new URLSearchParams(rawPath.slice(qIdx + 1));
      const redirectTarget = params.get('redirect');
      if (redirectTarget) {
        return isTenantPathAllowed(tenantId, redirectTarget);
      }
    }
  }
  const clean = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (clean.startsWith('/app')) {
    return pkg.allowedAdminPaths.some((p) => clean === p || clean.startsWith(`${p}/`));
  }
  return pkg.allowedPublicPaths.some((p) => clean === p || (p !== '/' && clean.startsWith(`${p}/`)));
}

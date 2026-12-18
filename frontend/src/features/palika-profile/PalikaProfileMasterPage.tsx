import React, { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  Users,
  Home,
  PieChart,
  BarChart3,
  MapPin,
  Map,
  Printer,
  FileText,
  Compass,
  Layers,
  Sparkles,
  RefreshCw,
  Award,
  TrendingUp,
  Landmark,
  ShieldCheck,
  Edit3,
  X
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useAuth, isPalikaAdminRole } from '../../context/AuthContext';
import { useFiscalYear, normalizeNepaliFy } from '../../context/FiscalYearContext';
import { api } from '../../api/client';
import { municipalityApi } from '../../api/municipality';
import { demographicsApi } from '../../api/demographics';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import './palika-profile.css';

interface FiscalYearBudgetRow {
  fiscalYear: string;
  fiscalYearCode?: string;
  totalAllocated: number;
  totalReleased: number;
  totalSpent: number;
  budgetCount: number;
  internalRevenue: number;
  burnRate: number;
  isActive?: boolean;
}

const formatNprBudget = (amount: number): string => {
  const val = Number(amount || 0);
  if (val <= 0) return 'रु. ०';
  if (val >= 10_000_000) return `रु. ${toNepaliDigits((val / 10_000_000).toFixed(2))} करोड`;
  if (val >= 100_000) return `रु. ${toNepaliDigits((val / 100_000).toFixed(2))} लाख`;
  return `रु. ${toNepaliDigits(Math.round(val).toLocaleString('en-IN'))}`;
};

const PalikaOverviewTab = lazy(() =>
  import('./components/PalikaOverviewTab').then((m) => ({ default: m.PalikaOverviewTab })),
);
const WardsManagementTab = lazy(() =>
  import('./components/WardsManagementTab').then((m) => ({ default: m.WardsManagementTab })),
);
const DemographicsInfographicsTab = lazy(() =>
  import('./components/DemographicsInfographicsTab').then((m) => ({ default: m.DemographicsInfographicsTab })),
);
const SectoralInfographicsTab = lazy(() =>
  import('./components/SectoralInfographicsTab').then((m) => ({ default: m.SectoralInfographicsTab })),
);
const PalikaFactsheetModal = lazy(() =>
  import('./components/PalikaFactsheetModal').then((m) => ({ default: m.PalikaFactsheetModal })),
);
const PalikaProfileEditModal = lazy(() =>
  import('./components/PalikaProfileEditModal').then((m) => ({ default: m.PalikaProfileEditModal })),
);

export const PalikaProfileMasterPage: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const { isAuthenticated, user } = useAuth();
  const { activeFiscalYear } = useFiscalYear();
  const location = useLocation();
  const isAdmin =
    location.pathname.startsWith('/app') &&
    isAuthenticated &&
    isPalikaAdminRole(user?.role);
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<
    'overview' | 'wards' | 'demographics' | 'sectoral'
  >('overview');

  const [showFactsheetModal, setShowFactsheetModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Central Profile Query - Single Source of Truth
  const { data: profile } = useQuery({
    queryKey: ['municipality-profile', tenantId],
    queryFn: () => municipalityApi.getProfile(),
  });

  // Official NSO Nepal Census 2021 (जनगणना २०७८) Dataset — Unified Source for KPIs & Tab
  const { data: censusData } = useQuery({
    queryKey: ['census-2021', tenantId],
    queryFn: () => demographicsApi.getCensus2021().catch(() => null),
  });

  // Per-Fiscal-Year Total Budget & Internal Revenue Summary
  const { data: budgetFySummary } = useQuery<{
    activeFiscalYear?: string;
    items: FiscalYearBudgetRow[];
  }>({
    queryKey: ['budgets-by-fiscal-year', tenantId],
    queryFn: () =>
      api
        .get<{ activeFiscalYear?: string; items: FiscalYearBudgetRow[] }>('/budgets/by-fiscal-year')
        .catch(() => ({ items: [] as FiscalYearBudgetRow[] })),
    staleTime: 60 * 1000,
  });

  const fyBudgetRows = useMemo(() => {
    const raw = Array.isArray(budgetFySummary?.items) ? budgetFySummary.items : [];
    return raw.filter((row) => Number(row.totalAllocated || 0) > 0 || Number(row.internalRevenue || 0) > 0);
  }, [budgetFySummary]);

  const normalizedActiveFy = normalizeNepaliFy(activeFiscalYear || budgetFySummary?.activeFiscalYear || '');
  const [selectedBudgetFy, setSelectedBudgetFy] = useState<string>('');

  useEffect(() => {
    if (!fyBudgetRows.length) {
      setSelectedBudgetFy(normalizedActiveFy);
      return;
    }
    const activeMatch = fyBudgetRows.find((r) => normalizeNepaliFy(r.fiscalYear) === normalizedActiveFy);
    if (activeMatch) {
      setSelectedBudgetFy(activeMatch.fiscalYear);
    } else {
      const firstWithBudget = fyBudgetRows.find((r) => Number(r.totalAllocated || 0) > 0) || fyBudgetRows[0];
      setSelectedBudgetFy(firstWithBudget.fiscalYear);
    }
  }, [normalizedActiveFy, fyBudgetRows]);

  const selectedBudgetRow = useMemo(() => {
    if (!fyBudgetRows.length) return null;
    return (
      fyBudgetRows.find((r) => r.fiscalYear === selectedBudgetFy) ||
      fyBudgetRows.find((r) => normalizeNepaliFy(r.fiscalYear) === normalizedActiveFy) ||
      fyBudgetRows[0]
    );
  }, [fyBudgetRows, selectedBudgetFy, normalizedActiveFy]);

  const palikaName = profile?.nameNp || profile?.name || settings?.palika_name || 'स्थानीय तह';
  const district = profile?.district || settings?.district || '';
  const province = profile?.province || settings?.province || 'बागमती प्रदेश';
  const totalWards = profile?.totalWards || Number(settings?.total_wards || 8);
  const areaSqKm = censusData?.overview?.area_sq_km || profile?.totalAreaSqKm || 0;
  const headquarters = profile?.headquarters || settings?.headquarters || '';
  const censusOv = censusData?.overview;
  const totalPopVal = censusOv?.total_population ?? profile?.totalPopulation ?? profile?.demographics?.totalPopulation ?? 0;
  const malePopVal = censusOv?.male_population ?? profile?.demographics?.male ?? profile?.malePopulation ?? 0;
  const femalePopVal = censusOv?.female_population ?? profile?.demographics?.female ?? profile?.femalePopulation ?? 0;
  const totalHhVal = censusOv?.total_households ?? profile?.totalHouseholds ?? profile?.demographics?.households ?? 0;
  const totalPopulation = toNepaliDigits(totalPopVal);
  const malePopulation = toNepaliDigits(malePopVal);
  const femalePopulation = toNepaliDigits(femalePopVal);
  const totalHouseholds = toNepaliDigits(totalHhVal);
  const displayBudgetFy = selectedBudgetRow?.fiscalYear || normalizedActiveFy || '२०८१/०८२';
  const annualBudget =
    selectedBudgetRow && Number(selectedBudgetRow.totalAllocated || 0) > 0
      ? formatNprBudget(selectedBudgetRow.totalAllocated)
      : profile?.annualBudget || 'रु. ०';
  const internalRevenue =
    selectedBudgetRow && Number(selectedBudgetRow.internalRevenue || 0) > 0
      ? formatNprBudget(selectedBudgetRow.internalRevenue)
      : profile?.internalRevenue || '';

  // Sync tab with URL query parameter or path
  useEffect(() => {
    if (tabParam) {
      if (tabParam === 'wards') setActiveTab('wards');
      else if (tabParam === 'demographics') setActiveTab('demographics');
      else if (tabParam === 'sectoral') setActiveTab('sectoral');
      else if (tabParam === 'overview') setActiveTab('overview');
    } else {
      if (location.pathname.includes('/wards')) setActiveTab('wards');
      else if (location.pathname.includes('/demographics')) setActiveTab('demographics');
    }
  }, [tabParam, location.pathname]);

  const handleTabChange = (tab: 'overview' | 'wards' | 'demographics' | 'sectoral') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="gov-content-wrapper" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
      {/* ── COMMAND CENTER HERO BANNER ──────────────────────────────────────── */}
      <div className="palika-hero-banner">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', position: 'relative', zIndex: 2 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.55rem', flexWrap: 'wrap' }}>
              <span className="palika-telemetry-badge">
                <span className="palika-pulse-dot"></span>
                म्युनिसिपल डिजिटल ट्विन्स प्रोफाइल हब
              </span>
              <span style={{ fontSize: '0.78rem', color: '#a7f3d0', fontWeight: 600 }}>
                नेपाल सरकार • {palikaName}
              </span>
              <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.14)', color: '#ffffff' }}>
                {district}, {province}
              </span>
            </div>

            <h1 style={{ fontSize: '2.05rem', fontWeight: 900, margin: 0, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.85rem', color: '#ffffff' }}>
              <Building2 size={38} className="text-blue-300" />
              पालिका डिजिटल प्रोफाइल तथा एकीकृत तथ्याङ्क केन्द्र
            </h1>
            <p style={{ fontSize: '0.94rem', color: '#e0f2fe', margin: '0.5rem 0 0', maxWidth: '860px', lineHeight: 1.55 }}>
              पालिका चिनारी, वडा १-{totalWards} प्रोफाइल, जनसांख्यिक उमेर-पिरामिड, {totalHouseholds} घरधुरी म्याट्रिक्स र सबै विषयगत शाखाहरू (कृषि, स्वास्थ्य, शिक्षा, राजस्व, पूर्वाधार, पर्यटन) को एकीकृत इन्फोग्राफिक्स
            </p>
          </div>

          {/* Quick Action Buttons inside Hero */}
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.6rem 1.15rem',
                  borderRadius: '9px',
                  backgroundColor: '#3b82f6',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)',
                  transition: 'all 0.2s ease',
                }}
              >
                <Edit3 size={16} />
                <span>पालिका विवरण सम्पादन</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFactsheetModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1.15rem',
                borderRadius: '9px',
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
              }}
            >
              <Printer size={16} />
              <span>डिजिटल तथ्यपत्र (Factsheet)</span>
            </button>

            <Link
              to="/progress-reports"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1.15rem',
                borderRadius: '9px',
                backgroundColor: '#8b5cf6',
                color: '#ffffff',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.86rem',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(139, 92, 246, 0.4)',
              }}
            >
              <TrendingUp size={16} />
              <span>प्रगति प्रतिवेदन</span>
            </Link>

            <Link
              to="/public-report"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1.15rem',
                borderRadius: '9px',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.86rem',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)',
              }}
            >
              <FileText size={16} />
              <span>एक-पृष्ठ प्रतिवेदन</span>
            </Link>

            <Link
              to="/gis-map"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1.1rem',
                borderRadius: '9px',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                backdropFilter: 'blur(8px)',
                fontWeight: 700,
                fontSize: '0.86rem',
                textDecoration: 'none',
              }}
            >
              <Map size={16} />
              <span>GIS डिजिटल नक्सा</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── 4 EXECUTIVE GLOWING KPI CARDS ──────────────────────────────────── */}
      <div className="palika-kpi-grid">
        {/* KPI 1 */}
        <div className="palika-kpi-card" style={{ '--kpi-accent': '#0f4c81' } as any}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>कुल क्षेत्रफल तथा प्रशासनिक वडा</div>
              <div className="palika-kpi-val" style={{ marginTop: '4px', color: '#0f4c81' }}>
                {areaSqKm} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>व.कि.मि.</span>
              </div>
            </div>
            <div className="palika-kpi-icon-wrap" style={{ '--icon-bg': '#eff6ff', '--icon-color': '#0f4c81', '--icon-shadow': 'rgba(15, 76, 129, 0.2)' } as any}>
              <MapPin size={24} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '0.85rem', fontSize: '0.78rem' }}>
            <span className="agri-badge agri-badge-info">{totalWards} वटा वडाहरू</span>
            <span style={{ color: '#64748b' }}>केन्द्र: {headquarters}</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="palika-kpi-card" style={{ '--kpi-accent': '#0284c7' } as any}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>कुल जनसंख्या (जनगणना २०७८)</div>
              <div className="palika-kpi-val" style={{ marginTop: '4px', color: '#0284c7' }}>
                {totalPopulation} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>नागरिक</span>
              </div>
            </div>
            <div className="palika-kpi-icon-wrap" style={{ '--icon-bg': '#e0f2fe', '--icon-color': '#0284c7', '--icon-shadow': 'rgba(2, 132, 199, 0.2)' } as any}>
              <Users size={24} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '0.85rem', fontSize: '0.78rem' }}>
            <span style={{ color: '#64748b' }}>पुरुष: {malePopulation} | महिला: {femalePopulation}</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="palika-kpi-card" style={{ '--kpi-accent': '#10b981' } as any}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>डिजिटल घरधुरी म्याट्रिक्स</div>
              <div className="palika-kpi-val" style={{ marginTop: '4px', color: '#047857' }}>
                {totalHouseholds} <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>घरधुरी</span>
              </div>
            </div>
            <div className="palika-kpi-icon-wrap" style={{ '--icon-bg': '#ecfdf5', '--icon-color': '#047857', '--icon-shadow': 'rgba(16, 185, 129, 0.2)' } as any}>
              <Home size={24} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '0.85rem', fontSize: '0.78rem' }}>
            <span className="agri-badge agri-badge-success">८४.२% धारा पहुँच</span>
            <span style={{ color: '#64748b' }}>९६.४% विद्युत पहुँच</span>
          </div>
        </div>

        {/* KPI 4: Per-Fiscal-Year Total Budget (Compact card + विस्तृत modal) */}
        <div className="palika-kpi-card" style={{ '--kpi-accent': '#f59e0b' } as any}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>वार्षिक कुल बजेट (आ.व. अनुसार)</div>
              <div className="palika-kpi-val" style={{ marginTop: '4px', color: '#b45309' }}>
                {annualBudget}
              </div>
            </div>
            <div className="palika-kpi-icon-wrap" style={{ '--icon-bg': '#fef3c7', '--icon-color': '#d97706', '--icon-shadow': 'rgba(245, 158, 11, 0.2)' } as any}>
              <TrendingUp size={24} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '0.85rem', fontSize: '0.78rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span className="agri-badge agri-badge-warning">आ.व. {displayBudgetFy}</span>
              {internalRevenue && <span style={{ color: '#64748b' }}>आन्तरिक: {internalRevenue}</span>}
            </div>
            <button
              type="button"
              onClick={() => setShowBudgetModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                padding: '3px 9px',
                borderRadius: '999px',
                border: '1px solid #fcd34d',
                backgroundColor: '#fffbeb',
                color: '#b45309',
                fontWeight: 800,
                fontSize: '0.74rem',
                cursor: 'pointer',
              }}
            >
              विस्तृत →
            </button>
          </div>
        </div>
      </div>

      {/* ── UNIFIED 5-SUBSYSTEM TAB SWITCHER ───────────────────────────────── */}
      <div className="palika-tab-ribbon" style={{ marginBottom: '0.5rem' }}>
        {[
          { id: 'overview', label: 'संक्षिप्त चिनारी तथा प्रशासन', icon: <Building2 size={16} /> },
          { id: 'wards', label: 'वडा व्यवस्थापन तथा प्रोफाइल', badge: `वडा १-${totalWards}`, icon: <MapPin size={16} /> },
          { id: 'demographics', label: 'जनसांख्यिकी तथा उमेर-पिरामिड', badge: `${totalPopulation}`, icon: <PieChart size={16} /> },
          { id: 'sectoral', label: 'बहु-क्षेत्रीय इन्फोग्राफिक्स म्याट्रिक्स', badge: '८ शाखा', icon: <BarChart3 size={16} />, highlight: true },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id as any)}
              className={`palika-tab-pill ${isActive ? (tab.highlight ? 'active primary' : 'active primary') : ''}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && <span className="palika-tab-badge">{tab.badge}</span>}
            </button>
          );
        })}
      </div>

      {/* ── ACTIVE TAB CONTENT ──────────────────────────────────────────────── */}
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        {activeTab === 'overview' && <PalikaOverviewTab />}
        {activeTab === 'wards' && <WardsManagementTab />}
        {activeTab === 'demographics' && <DemographicsInfographicsTab profile={profile} />}
        {activeTab === 'sectoral' && <SectoralInfographicsTab />}
      </Suspense>

      {/* ── PER-FISCAL-YEAR BUDGET SUMMARY MODAL ───────────────────────────── */}
      {showBudgetModal && (
        <div
          onClick={() => setShowBudgetModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '720px',
              maxHeight: '85vh',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              boxShadow: '0 24px 50px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '1rem 1.35rem',
                background: 'linear-gradient(135deg, #92400e 0%, #d97706 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <TrendingUp size={20} />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                    आर्थिक वर्ष अनुसार कुल बजेट विवरण
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#fef3c7' }}>
                    {palikaName} • जम्मा {toNepaliDigits(fyBudgetRows.length)} आर्थिक वर्षको अभिलेख
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBudgetModal(false)}
                aria-label="बन्द गर्नुहोस्"
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  border: 'none',
                  color: '#ffffff',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1rem 1.35rem', overflowY: 'auto' }}>
              {fyBudgetRows.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
                  हाल कुनै आर्थिक वर्षको बजेट विवरण उपलब्ध छैन।
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                        <th style={{ padding: '0.65rem 0.75rem', color: '#475569', fontWeight: 700 }}>आर्थिक वर्ष</th>
                        <th style={{ padding: '0.65rem 0.75rem', color: '#475569', fontWeight: 700, textAlign: 'right' }}>कुल विनियोजित बजेट</th>
                        <th style={{ padding: '0.65rem 0.75rem', color: '#475569', fontWeight: 700, textAlign: 'right' }}>कुल खर्च</th>
                        <th style={{ padding: '0.65rem 0.75rem', color: '#475569', fontWeight: 700, textAlign: 'right' }}>आन्तरिक राजस्व</th>
                        <th style={{ padding: '0.65rem 0.75rem', color: '#475569', fontWeight: 700, textAlign: 'center' }}>शीर्षक</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fyBudgetRows.map((row) => {
                        const isSelected = row.fiscalYear === displayBudgetFy;
                        return (
                          <tr
                            key={row.fiscalYear}
                            onClick={() => {
                              setSelectedBudgetFy(row.fiscalYear);
                              setShowBudgetModal(false);
                            }}
                            style={{
                              borderBottom: '1px solid #f1f5f9',
                              backgroundColor: isSelected ? '#fffbeb' : 'transparent',
                              cursor: 'pointer',
                            }}
                          >
                            <td style={{ padding: '0.7rem 0.75rem', fontWeight: 800, color: '#0f172a' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span>आ.व. {row.fiscalYear}</span>
                                {row.isActive && (
                                  <span style={{ fontSize: '0.68rem', padding: '1px 6px', borderRadius: '999px', backgroundColor: '#dcfce7', color: '#166534', fontWeight: 700 }}>
                                    चालु
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '0.7rem 0.75rem', textAlign: 'right', fontWeight: 800, color: '#b45309' }}>
                              {formatNprBudget(row.totalAllocated)}
                            </td>
                            <td style={{ padding: '0.7rem 0.75rem', textAlign: 'right', color: '#334155', fontWeight: 600 }}>
                              {formatNprBudget(row.totalSpent)}
                              {row.burnRate > 0 && (
                                <span style={{ marginLeft: '5px', fontSize: '0.72rem', color: '#059669' }}>
                                  ({toNepaliDigits(row.burnRate)}%)
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '0.7rem 0.75rem', textAlign: 'right', color: '#0369a1', fontWeight: 600 }}>
                              {row.internalRevenue > 0 ? formatNprBudget(row.internalRevenue) : '—'}
                            </td>
                            <td style={{ padding: '0.7rem 0.75rem', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>
                              {toNepaliDigits(row.budgetCount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#64748b' }}>
                * कुनै पनि आर्थिक वर्षको हरफमा क्लिक गर्दा प्रोफाइल कार्डमा त्यही वर्षको कुल बजेट देखिन्छ।
              </div>
            </div>

            <div
              style={{
                padding: '0.85rem 1.35rem',
                borderTop: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <Link
                to="/budget-tracker"
                onClick={() => setShowBudgetModal(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: '#d97706',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  textDecoration: 'none',
                }}
              >
                पूर्ण बजेट ट्र्याकर हेर्नुहोस् →
              </Link>
              <button
                type="button"
                onClick={() => setShowBudgetModal(false)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FACTSHEET PRINT MODAL ──────────────────────────────────────────── */}
      {showFactsheetModal && (
        <Suspense fallback={null}>
          <PalikaFactsheetModal
            isOpen={showFactsheetModal}
            onClose={() => setShowFactsheetModal(false)}
          />
        </Suspense>
      )}

      {/* ── PALIKA PROFILE EDIT MODAL ──────────────────────────────────────── */}
      {isAdmin && isEditModalOpen && (
        <Suspense fallback={null}>
          <PalikaProfileEditModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            initialData={profile}
          />
        </Suspense>
      )}
    </div>
  );
};

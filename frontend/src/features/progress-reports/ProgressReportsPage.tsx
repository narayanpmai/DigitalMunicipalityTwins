import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  TrendingUp,
  Award,
  Layers,
  MapPin,
  FileText,
  Printer,
  Download,
  Plus,
  Search,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Building2,
  GraduationCap,
  HeartPulse,
  Sprout,
  Stethoscope,
  Zap,
  Droplets,
  Leaf,
  ShieldAlert,
  Users,
  PieChart,
  Landmark,
  Globe,
  Eye,
  Trash2,
  X,
  ExternalLink,
  FileSpreadsheet,
  Mountain,
  Scale,
  Store,
  Briefcase,
  Navigation,
  Recycle,
  RefreshCw,
  ArrowRight,
  Star,
} from 'lucide-react';
import { reportsApi, type ThematicRecordItem } from '../../api/reports';
import {
  THEMATIC_MODULE_SCHEMAS,
  TEN_YEAR_FISCAL_YEARS,
  LGOA_DOMAINS,
  PERIOD_TYPES,
  getLgoaDomain,
  getModuleSchema,
  resolveCanonicalModuleKey,
  type LgoaDomainId,
  type ThematicModuleDef,
} from './thematicModuleSchemas';
import { ThematicDynamicFormModal } from './components/ThematicDynamicFormModal';
import { ThematicExcelImportModal } from './components/ThematicExcelImportModal';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { municipalityApi } from '../../api/municipality';
import { getNepalTodayBs, toNepaliDigits } from '../../utils/nepaliCalendar';

type ActiveTabType = 'forms' | 'best_practices' | 'kpis' | 'generator' | 'before_after';

const MODULE_ICON_MAP: Record<number, React.FC<{ size?: number; color?: string }>> = {
  3: GraduationCap,
  4: HeartPulse,
  5: Sprout,
  6: Stethoscope,
  7: Mountain,
  8: Navigation,
  9: Droplets,
  10: Zap,
  11: Leaf,
  12: ShieldAlert,
  13: Users,
  14: Landmark,
  15: Globe,
  19: Award,
  33: Building2,
  34: Store,
  35: Briefcase,
  36: Recycle,
  37: Scale,
};

export const getModuleIcon = (key: number) => {
  const canon = resolveCanonicalModuleKey(key);
  return MODULE_ICON_MAP[canon] || FileText;
};

const CONDITION_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  excellent: { label: 'उत्कृष्ट', bg: '#DCFCE7', text: '#166534' },
  good: { label: 'राम्रो / चालु', bg: '#E0F2FE', text: '#0369A1' },
  fair: { label: 'सामान्य / प्रगतिमा', bg: '#FEF3C7', text: '#92400E' },
  needs_repair: { label: 'सुधार आवश्यक', bg: '#FEE2E2', text: '#991B1B' },
  abandoned: { label: 'निष्क्रिय', bg: '#F1F5F9', text: '#475569' },
};

const formatNprShort = (amount: number): string => {
  const val = Number(amount || 0);
  if (val <= 0) return 'रु. ०';
  if (val >= 10000000) return `रु. ${(val / 10000000).toFixed(2)} करोड`;
  if (val >= 100000) return `रु. ${(val / 100000).toFixed(2)} लाख`;
  return `रु. ${val.toLocaleString()}`;
};

export interface ProgressReportsPageProps {
  isReadOnly?: boolean;
}

export const ProgressReportsPage: React.FC<ProgressReportsPageProps> = ({ isReadOnly = false }) => {
  const location = useLocation();
  const isAdmin = !isReadOnly && location.pathname.startsWith('/app');
  const queryClient = useQueryClient();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const palikaProvince = settings?.province || '';
  const palikaDistrict = settings?.district || '';
  const palikaAddress = settings?.address || `${palikaName} कार्यपालिकाको कार्यालय`;
  const palikaLogoUrl = settings?.logo_url;
  const palikaSlogan =
    settings?.slogan || 'स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुरूप प्रमाणित प्रगति अभिलेख';
  const activeFyDefault = activeFiscalYear || currentFiscalYear?.name || '२०८१/०८२';
  const wardCount = Number(settings?.ward_count || 0);

  const { data: dbWards = [] } = useQuery({
    queryKey: ['wards', tenantId],
    queryFn: () => municipalityApi.getWards(),
  });

  const locationState = location.state as {
    selectedModuleKey?: number;
    activeTab?: ActiveTabType;
  } | null;

  const [activeTab, setActiveTab] = useState<ActiveTabType>(locationState?.activeTab || 'forms');
  const [selectedWard, setSelectedWard] = useState<number>(0);
  const [selectedDomain, setSelectedDomain] = useState<LgoaDomainId | 'all'>('all');
  const [selectedModuleKey, setSelectedModuleKey] = useState<number>(
    resolveCanonicalModuleKey(locationState?.selectedModuleKey || 5)
  );
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [selectedFiscalYear, setSelectedFiscalYear] = useState<string>('all');
  const [selectedPeriodFilter, setSelectedPeriodFilter] = useState<string>('all');

  React.useEffect(() => {
    if (locationState?.selectedModuleKey) {
      setSelectedModuleKey(resolveCanonicalModuleKey(locationState.selectedModuleKey));
    }
    if (locationState?.activeTab) {
      setActiveTab(locationState.activeTab);
    }
  }, [location.state]);

  const [reportType, setReportType] = useState<'1_year' | '5_year' | '10_year' | 'best_practice'>('5_year');
  const [reportFiscalYear, setReportFiscalYear] = useState<string>(activeFyDefault);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialPeriod, setModalInitialPeriod] = useState<string>('1_year');
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<ThematicRecordItem | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  // Live Queries (Zero hardcoded fallbacks)
  const { data: reportStats } = useQuery({
    queryKey: ['progress-stats', tenantId],
    queryFn: () => reportsApi.getStats(),
  });

  const { data: kpiData, isLoading: isKpiLoading } = useQuery({
    queryKey: ['progress-kpis', tenantId, selectedWard],
    queryFn: () => reportsApi.getDashboardKpis(selectedWard || undefined),
  });

  const { data: recordsData, isLoading: isRecordsLoading } = useQuery({
    queryKey: [
      'progress-records',
      tenantId,
      selectedModuleKey,
      selectedWard,
      selectedFiscalYear,
      selectedPeriodFilter,
      searchTerm,
      selectedCondition,
    ],
    queryFn: () =>
      reportsApi.getThematicRecords({
        moduleKey: selectedModuleKey || undefined,
        ward: selectedWard || undefined,
        fiscalYear: selectedFiscalYear !== 'all' ? selectedFiscalYear : undefined,
        periodType: selectedPeriodFilter !== 'all' ? selectedPeriodFilter : undefined,
        condition: selectedCondition !== 'all' ? selectedCondition : undefined,
        search: searchTerm || undefined,
        limit: 100,
      }),
  });

  const { data: bestPracticesData, isLoading: isBestPracticesLoading } = useQuery({
    queryKey: ['progress-best-practices', tenantId, selectedWard],
    queryFn: () =>
      reportsApi.getThematicRecords({
        bestPracticeOnly: true,
        ward: selectedWard || undefined,
        limit: 100,
      }),
    enabled: activeTab === 'best_practices',
  });

  const { data: generatedReport, isLoading: isReportLoading } = useQuery({
    queryKey: ['generated-report', tenantId, reportType, reportFiscalYear, selectedWard],
    queryFn: () =>
      reportsApi.generateReport({
        type: reportType,
        fiscalYear: reportType === '1_year' ? reportFiscalYear : undefined,
        ward: selectedWard || undefined,
      }),
    enabled: activeTab === 'generator',
  });

  const { data: beforeAfterData = [] } = useQuery({
    queryKey: ['before-after-metrics', tenantId],
    queryFn: () => reportsApi.getBeforeAfter(),
    enabled: activeTab === 'before_after',
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['progress-records'] });
    queryClient.invalidateQueries({ queryKey: ['progress-best-practices'] });
    queryClient.invalidateQueries({ queryKey: ['progress-stats'] });
    queryClient.invalidateQueries({ queryKey: ['progress-kpis'] });
    queryClient.invalidateQueries({ queryKey: ['generated-report'] });
    queryClient.invalidateQueries({ queryKey: ['before-after-metrics'] });
  };

  const createRecordMutation = useMutation({
    mutationFn: (data: any) => reportsApi.createThematicRecord(data),
    onSuccess: () => {
      invalidateAll();
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      alert('त्रुटि: ' + (err?.response?.data?.detail || err?.response?.data?.message || err.message));
    },
  });

  const deleteRecordMutation = useMutation({
    mutationFn: (id: string) => reportsApi.deleteThematicRecord(id),
    onSuccess: () => {
      invalidateAll();
      setSelectedRecordForDetail(null);
    },
    onError: (err: any) => {
      alert('हटाउन असफल: ' + (err?.response?.data?.detail || err.message));
    },
  });

  const currentModuleDef: ThematicModuleDef = getModuleSchema(selectedModuleKey);
  const currentDomain = getLgoaDomain(currentModuleDef.lgoaDomain);

  const visibleModules =
    selectedDomain === 'all'
      ? THEMATIC_MODULE_SCHEMAS
      : THEMATIC_MODULE_SCHEMAS.filter((m) => m.lgoaDomain === selectedDomain);

  const wardOptions: Array<{ wardNumber: number; label: string }> =
    dbWards.length > 0
      ? dbWards.map((w: any) => ({
          wardNumber: Number(w.wardNumber ?? w.ward_number),
          label: `वडा नं. ${toNepaliDigits(w.wardNumber ?? w.ward_number)}${w.name ? ` (${w.name})` : ''}`,
        }))
      : Array.from({ length: wardCount || 9 }, (_, idx) => ({
          wardNumber: idx + 1,
          label: `वडा नं. ${toNepaliDigits(idx + 1)}`,
        }));

  const handlePrint = () => window.print();

  const handleExportCsv = () => {
    if (!generatedReport) return;
    const headers = ['क्षेत्र (LGOA)', 'अभिलेख संख्या', 'सम्पन्न', 'यथार्थ खर्च', 'प्रगति %', 'मुख्य उपलब्धि'];
    const rows = generatedReport.sectorSummaries.map(
      (s) =>
        `"${s.title}","${s.targetCount}","${s.completedCount}","${s.expenditure}","${s.utilization}","${(s.achievementNote || '').replace(/"/g, '""')}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `LGOA_Progress_Report_${reportType}_${tenantId || 'mun'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const onePagerUrl = `${window.location.origin}/progress-reports?type=${reportType === 'best_practice' ? '5_year' : reportType}`;

  const renderConditionBadge = (cond: string) => {
    const c = CONDITION_BADGES[cond] || CONDITION_BADGES.good;
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '0.2rem 0.55rem',
          borderRadius: '999px',
          fontSize: '0.72rem',
          fontWeight: 700,
          backgroundColor: c.bg,
          color: c.text,
        }}
      >
        {c.label}
      </span>
    );
  };

  const tabItems: Array<{ id: ActiveTabType; label: string; badge?: string | number; icon: React.FC<any> }> = [
    {
      id: 'forms',
      label: `विषयगत LGOA क्षेत्र (${THEMATIC_MODULE_SCHEMAS.length})`,
      badge: reportStats?.totalIndicators ?? 0,
      icon: Layers,
    },
    {
      id: 'best_practices',
      label: '५ वर्षे गौरव र असल अभ्यास',
      badge: kpiData?.bestPracticesCount ?? reportStats?.bestPracticesCount ?? 0,
      icon: Award,
    },
    {
      id: 'kpis',
      label: 'समग्र ड्यासबोर्ड तथा सूचकाङ्क',
      icon: PieChart,
    },
    {
      id: 'generator',
      label: '१, ५ र १० वर्षे प्रतिवेदन बुकलेट',
      icon: FileText,
    },
    {
      id: 'before_after',
      label: 'तुलनात्मक प्रगति (Before vs After)',
      icon: TrendingUp,
    },
  ];

  const cardSurface: React.CSSProperties = {
    backgroundColor: '#FFFFFF',
    borderRadius: '14px',
    border: '1px solid #E2E8F0',
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.15rem',
        paddingBottom: '3rem',
        color: '#0F172A',
        fontFamily: '"Noto Sans Devanagari", Inter, sans-serif',
      }}
    >
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* HIGH-CONTRAST EXECUTIVE HERO HEADER                                    */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div
        className="no-print"
        style={{
          background: 'linear-gradient(135deg, #0A2540 0%, #0F4C81 55%, #1E3A8A 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '1.35rem 1.5rem',
          boxShadow: '0 10px 28px rgba(15, 76, 129, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ flex: '1 1 420px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
              <span
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.22)',
                  border: '1px solid rgba(16, 185, 129, 0.5)',
                  color: '#A7F3D0',
                  padding: '0.18rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                }}
              >
                स्थानीय सरकार सञ्चालन ऐन, २०७४ (दफा ११, १२, ४७)
              </span>
              <span
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  color: '#E2E8F0',
                  padding: '0.18rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                }}
              >
                चालु आ.व. {activeFyDefault} • ५ क्षेत्र, {THEMATIC_MODULE_SCHEMAS.length} विषयगत एकाइ
              </span>
            </div>

            <h1 style={{ fontSize: '1.55rem', fontWeight: 800, color: '#FFFFFF', margin: 0, lineHeight: 1.3 }}>
              प्रगति प्रतिवेदन, जनप्रतिनिधि ५ वर्षे उपलब्धि र असल अभ्यास प्रणाली
            </h1>
            <p style={{ fontSize: '0.86rem', color: '#CBD5E1', margin: '0.3rem 0 0' }}>
              {palikaName}
              {palikaProvince ? ` • ${palikaProvince}` : ''}
              {palikaDistrict ? `, ${palikaDistrict}` : ''} — {palikaSlogan}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(Number(e.target.value))}
              style={{
                padding: '0.52rem 0.85rem',
                borderRadius: '9px',
                border: '1px solid rgba(255,255,255,0.28)',
                backgroundColor: 'rgba(255,255,255,0.12)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <option value={0} style={{ color: '#0F172A' }}>
                समग्र पालिका (सबै वडा)
              </option>
              {wardOptions.map((w) => (
                <option key={w.wardNumber} value={w.wardNumber} style={{ color: '#0F172A' }}>
                  {w.label}
                </option>
              ))}
            </select>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setIsExcelModalOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.52rem 0.9rem',
                    borderRadius: '9px',
                    border: '1px solid rgba(255,255,255,0.25)',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  <FileSpreadsheet size={16} />
                  <span>Excel अपलोड</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalInitialPeriod(activeTab === 'best_practices' ? 'best_practice' : '1_year');
                    if (activeTab === 'best_practices') setSelectedModuleKey(19);
                    setIsModalOpen(true);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.52rem 1rem',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#F59E0B',
                    color: '#0F172A',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.35)',
                  }}
                >
                  <Plus size={16} />
                  <span>नयाँ प्रगति / असल अभ्यास</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Live PostgreSQL Snapshot Strip (Zero hardcoded numbers) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
            gap: '0.6rem',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            borderRadius: '12px',
            padding: '0.65rem 0.9rem',
            fontSize: '0.78rem',
          }}
        >
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>कुल जनसंख्या / घरधुरी</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FFFFFF' }}>
              {(kpiData?.totalPopulation ?? 0).toLocaleString()} जना • {(kpiData?.totalHouseholds ?? 0).toLocaleString()} घर
            </div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>योजना (सम्पन्न / चालु)</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FFFFFF' }}>
              {kpiData?.completedProjectsCount ?? 0} सम्पन्न / {kpiData?.ongoingProjectsCount ?? 0} चालु
            </div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>वित्तीय प्रगति (बजेट उपयोग)</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#6EE7B7' }}>
              {kpiData?.budgetUtilizationPercent ?? 0}% ({formatNprShort(kpiData?.spentBudgetTotal ?? 0)})
            </div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>न्यायिक मेलमिलाप / ई-सेवा</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FFFFFF' }}>
              {kpiData?.judicialCasesResolved ?? 0}/{kpiData?.judicialCasesTotal ?? 0} मुद्दा • {kpiData?.eServicesIssuedCount ?? 0} प्रमाणपत्र
            </div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>विषयगत अभिलेख / असल अभ्यास</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FDE68A' }}>
              {kpiData?.thematicRecordsCount ?? reportStats?.totalIndicators ?? 0} अभिलेख • {kpiData?.bestPracticesCount ?? 0} असल अभ्यास
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* BALANCED TWO-ROW EXECUTIVE TAB DOCK (3 + 3 GRID)                       */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div
        className="no-print"
        style={{
          ...cardSurface,
          padding: '0.75rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '0.55rem',
        }}
      >
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                padding: '0.68rem 0.85rem',
                borderRadius: '10px',
                border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0',
                backgroundColor: active ? '#0F4C81' : '#F8FAFC',
                color: active ? '#FFFFFF' : '#1E293B',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={16} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {tab.label}
              </span>
              {tab.badge !== undefined && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '0.08rem 0.45rem',
                    borderRadius: '999px',
                    backgroundColor: active ? 'rgba(255,255,255,0.22)' : '#E2E8F0',
                    color: active ? '#FFFFFF' : '#334155',
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}

        <a
          href={onePagerUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            padding: '0.68rem 0.85rem',
            borderRadius: '10px',
            border: '1px solid #FDBA74',
            backgroundColor: '#FFF7ED',
            color: '#C2410C',
            fontWeight: 700,
            fontSize: '0.82rem',
            textDecoration: 'none',
          }}
        >
          <ExternalLink size={16} />
          <span>सार्वजनिक One-Pager पोष्टर खोल्नुहोस्</span>
        </a>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: LGOA 2074 SUBJECT MODULES + LIVE RECORDS TABLE                  */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'forms' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {/* LGOA 5 Domains Filter Strip */}
          <div style={{ ...cardSurface, padding: '1.1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  स्थानीय सरकार सञ्चालन ऐन, २०७४ — ५ मुख्य क्षेत्र र {THEMATIC_MODULE_SCHEMAS.length} विषयगत एकाइ
                </h2>
                <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '0.2rem 0 0' }}>
                  पहिले क्षेत्र छनोट गरी सम्बन्धित विषयगत फाराम वा अभिलेख हेर्नुहोस् र प्रविष्ट गर्नुहोस्
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDomain('all')}
                style={{
                  padding: '0.38rem 0.85rem',
                  borderRadius: '999px',
                  border: selectedDomain === 'all' ? '1.5px solid #0F4C81' : '1px solid #CBD5E1',
                  backgroundColor: selectedDomain === 'all' ? '#0F4C81' : '#FFFFFF',
                  color: selectedDomain === 'all' ? '#FFFFFF' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                सबै क्षेत्र ({THEMATIC_MODULE_SCHEMAS.length})
              </button>
            </div>

            {/* 5 Statutory Pillars */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.6rem', marginBottom: '1rem' }}>
              {LGOA_DOMAINS.map((dom) => {
                const isSel = selectedDomain === dom.id;
                const domainCount = reportStats?.byLgoaDomain?.[dom.id] ?? 0;
                return (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => {
                      setSelectedDomain(dom.id);
                      const firstMod = THEMATIC_MODULE_SCHEMAS.find((m) => m.lgoaDomain === dom.id);
                      if (firstMod) setSelectedModuleKey(firstMod.key);
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '0.75rem 0.9rem',
                      borderRadius: '11px',
                      border: `1.5px solid ${isSel ? dom.color : dom.borderColor}`,
                      backgroundColor: isSel ? dom.color : dom.bgSoft,
                      color: isSel ? '#FFFFFF' : '#0F172A',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.2rem',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.84rem' }}>{dom.titleNp}</span>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '0.08rem 0.45rem',
                          borderRadius: '999px',
                          backgroundColor: isSel ? 'rgba(255,255,255,0.22)' : '#FFFFFF',
                          color: isSel ? '#FFFFFF' : dom.color,
                        }}
                      >
                        {domainCount}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: isSel ? 'rgba(255,255,255,0.9)' : '#475569' }}>
                      {dom.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Consolidated Thematic Modules Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))', gap: '0.65rem' }}>
              {visibleModules.map((mod) => {
                const Icon = getModuleIcon(mod.key);
                const isSelected = selectedModuleKey === mod.key;
                const recCount = reportStats?.byModuleKey?.[String(mod.key)] || 0;
                const dom = getLgoaDomain(mod.lgoaDomain);

                return (
                  <div
                    key={mod.key}
                    onClick={() => setSelectedModuleKey(mod.key)}
                    style={{
                      padding: '0.8rem 0.9rem',
                      borderRadius: '11px',
                      border: isSelected ? `2px solid ${dom.color}` : '1px solid #E2E8F0',
                      backgroundColor: isSelected ? dom.bgSoft : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.38rem',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <div
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            backgroundColor: isSelected ? dom.color : dom.bgSoft,
                            color: isSelected ? '#FFFFFF' : dom.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon size={16} />
                        </div>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: dom.color }}>
                          {mod.lgoaSectionRef}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          backgroundColor: recCount > 0 ? '#DCFCE7' : '#F1F5F9',
                          color: recCount > 0 ? '#166534' : '#64748B',
                          padding: '0.1rem 0.45rem',
                          borderRadius: '999px',
                        }}
                      >
                        {recCount} अभिलेख
                      </span>
                    </div>

                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                      {mod.title}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', lineHeight: 1.35 }}>{mod.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Module Records Table */}
          <div style={{ ...cardSurface, padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      backgroundColor: currentDomain.bgSoft,
                      color: currentDomain.color,
                      padding: '0.15rem 0.55rem',
                      borderRadius: '999px',
                    }}
                  >
                    {currentDomain.titleNp}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: '#64748B' }}>{currentModuleDef.lgoaSectionRef}</span>
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0.25rem 0 0', color: '#0F172A' }}>
                  {currentModuleDef.title} — प्रगति अभिलेख सूची ({recordsData?.total ?? 0})
                </h3>
              </div>

              {/* Filter Bar */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '9px', top: '10px', color: '#64748B' }} />
                  <input
                    type="text"
                    placeholder="योजना वा बस्ती खोज्नुहोस्..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                      padding: '0.45rem 0.7rem 0.45rem 1.85rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.8rem',
                      color: '#0F172A',
                    }}
                  />
                </div>

                <select
                  value={selectedPeriodFilter}
                  onChange={(e) => setSelectedPeriodFilter(e.target.value)}
                  style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', color: '#0F172A' }}
                >
                  <option value="all">सबै अवधि</option>
                  {PERIOD_TYPES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedFiscalYear}
                  onChange={(e) => setSelectedFiscalYear(e.target.value)}
                  style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', color: '#0F172A' }}
                >
                  <option value="all">सबै आ.व.</option>
                  {TEN_YEAR_FISCAL_YEARS.map((fy) => (
                    <option key={fy} value={fy}>
                      आ.व. {fy}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedCondition}
                  onChange={(e) => setSelectedCondition(e.target.value)}
                  style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', color: '#0F172A' }}
                >
                  <option value="all">सबै अवस्था</option>
                  <option value="excellent">उत्कृष्ट</option>
                  <option value="good">राम्रो / चालु</option>
                  <option value="fair">सामान्य</option>
                  <option value="needs_repair">मर्मत / सुधार आवश्यक</option>
                </select>
              </div>
            </div>

            {isRecordsLoading ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>डेटाबेसबाट अभिलेख लोड हुँदैछ...</div>
            ) : !recordsData?.items?.length ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '12px', border: '1px dashed #CBD5E1' }}>
                <p style={{ margin: '0 0 0.75rem', color: '#475569', fontWeight: 600 }}>
                  यस क्षेत्र ({currentModuleDef.title}) मा हालसम्म कुनै प्रगति अभिलेख प्रविष्ट गरिएको छैन।
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setModalInitialPeriod('1_year');
                      setIsModalOpen(true);
                    }}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#0F4C81',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    + पहिलो अभिलेख प्रविष्ट गर्नुहोस्
                  </button>
                )}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left', color: '#334155' }}>
                      <th style={{ padding: '0.65rem 0.75rem' }}>आयोजना / उपलब्धि र प्रकार</th>
                      <th style={{ padding: '0.65rem 0.75rem' }}>वडा / स्थान</th>
                      <th style={{ padding: '0.65rem 0.75rem' }}>आ.व. र प्रगति %</th>
                      <th style={{ padding: '0.65rem 0.75rem' }}>लागत / यथार्थ खर्च</th>
                      <th style={{ padding: '0.65rem 0.75rem' }}>अवस्था र प्रभाव</th>
                      <th style={{ padding: '0.65rem 0.75rem', textAlign: 'right' }}>कार्य</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recordsData.items.map((rec) => {
                      const isBp =
                        rec.periodType === 'best_practice' ||
                        String(rec.thematicData?.isBestPractice || '').toLowerCase() === 'yes';
                      return (
                        <tr key={rec.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            <div style={{ fontWeight: 700, color: '#0F172A' }}>{rec.assetName}</div>
                            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.68rem', color: '#64748B', fontFamily: 'monospace' }}>
                                {rec.assetUniqueId}
                              </span>
                              {rec.periodType === '5_year' && (
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#EDE9FE', color: '#6D28D9', padding: '0.06rem 0.4rem', borderRadius: '999px' }}>
                                  ५ वर्षे आवधिक
                                </span>
                              )}
                              {isBp && (
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#DCFCE7', color: '#15803D', padding: '0.06rem 0.4rem', borderRadius: '999px' }}>
                                  ★ असल अभ्यास
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            <div style={{ fontWeight: 600 }}>
                              {rec.wardNumber > 0 ? `वडा नं. ${rec.wardNumber}` : 'पालिकास्तर'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{rec.toleBasti || '-'}</div>
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            <div style={{ fontWeight: 700, color: '#0F4C81' }}>आ.व. {rec.fiscalYear}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
                              <div style={{ width: '58px', height: '6px', backgroundColor: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                                <div
                                  style={{
                                    width: `${Math.min(100, Number(rec.physicalProgressPercent || 0))}%`,
                                    height: '100%',
                                    backgroundColor: '#10B981',
                                  }}
                                />
                              </div>
                              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>{rec.physicalProgressPercent}%</span>
                            </div>
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            <div style={{ fontWeight: 700 }}>{formatNprShort(rec.expenditureAmount)}</div>
                            <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                              लक्ष्य/लागत: {formatNprShort(rec.constructionCost)}
                            </div>
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            {renderConditionBadge(rec.condition)}
                            {rec.thematicData?.achievedMilestone && (
                              <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '0.25rem', maxWidth: '220px' }}>
                                {rec.thematicData.achievedMilestone}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              onClick={() => setSelectedRecordForDetail(rec)}
                              title="विस्तृत विवरण"
                              style={{
                                padding: '0.32rem 0.6rem',
                                borderRadius: '6px',
                                border: '1px solid #CBD5E1',
                                backgroundColor: '#FFFFFF',
                                color: '#0F4C81',
                                fontWeight: 700,
                                fontSize: '0.74rem',
                                cursor: 'pointer',
                                marginRight: isAdmin ? '0.35rem' : 0,
                              }}
                            >
                              <Eye size={13} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                              हेर्नुहोस्
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`"${rec.assetName}" अभिलेख हटाउने हो?`)) {
                                    deleteRecordMutation.mutate(rec.id);
                                  }
                                }}
                                title="हटाउनुहोस्"
                                style={{
                                  padding: '0.32rem 0.5rem',
                                  borderRadius: '6px',
                                  border: '1px solid #FECACA',
                                  backgroundColor: '#FEF2F2',
                                  color: '#DC2626',
                                  cursor: 'pointer',
                                }}
                              >
                                <Trash2 size={13} style={{ verticalAlign: 'middle' }} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: FIVE-YEAR TERM & BEST PRACTICES SHOWCASE                         */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'best_practices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #065F46 0%, #0F766E 100%)',
              color: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.25rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
                <Star size={16} color="#FDE68A" />
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#A7F3D0' }}>
                  जनप्रतिनिधि कार्यकालको ५ वर्षे प्रतिबद्धता बनाम उपलब्धि र नमुना असल अभ्यास संग्रह
                </span>
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#FFFFFF' }}>
                उल्लेखनीय कार्य तथा असल अभ्यास प्रदर्शनी (Best Practices & Term Highlights)
              </h2>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setSelectedModuleKey(19);
                  setModalInitialPeriod('best_practice');
                  setIsModalOpen(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 1.05rem',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: '#FDE68A',
                  color: '#0F172A',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} />
                <span>असल अभ्यास / ५ वर्षे गौरव थप्नुहोस्</span>
              </button>
            )}
          </div>

          {isBestPracticesLoading ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              असल अभ्यास अभिलेख लोड हुँदैछ...
            </div>
          ) : !bestPracticesData?.items?.length ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#475569' }}>
              <Award size={36} color="#94A3B8" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                हालसम्म असल अभ्यास वा ५ वर्षे गौरवका कार्यहरू सूचीकृत गरिएको छैन।
              </div>
              <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 1rem' }}>
                कुनै पनि विषयगत फाराममा &ldquo;असल अभ्यास / गौरवको कार्य&rdquo; छनोट गरी सेभ गर्दा यहाँ स्वतः प्रदर्शनी कार्ड बन्नेछ।
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
              {bestPracticesData.items.map((bp) => {
                const mod = getModuleSchema(bp.moduleKey);
                const dom = getLgoaDomain(mod.lgoaDomain);
                return (
                  <div key={bp.id} style={{ ...cardSurface, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '5px', backgroundColor: dom.color }} />
                    <div style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: dom.bgSoft, color: dom.color, padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                          {dom.titleNp} • {mod.category}
                        </span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>
                          {bp.wardNumber > 0 ? `वडा ${bp.wardNumber}` : 'पालिकास्तर'} • आ.व. {bp.fiscalYear}
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0F172A' }}>{bp.assetName}</h3>

                      {(bp.thematicData?.baselineStatus || bp.thematicData?.achievedMilestone) && (
                        <div style={{ backgroundColor: '#F8FAFC', borderRadius: '8px', padding: '0.6rem 0.75rem', fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', border: '1px solid #E2E8F0' }}>
                          {bp.thematicData?.baselineStatus && (
                            <div><strong style={{ color: '#64748B' }}>पहिले:</strong> {bp.thematicData.baselineStatus}</div>
                          )}
                          {bp.thematicData?.fiveYearTarget && (
                            <div><strong style={{ color: '#0F4C81' }}>५ वर्षे लक्ष्य:</strong> {bp.thematicData.fiveYearTarget}</div>
                          )}
                          {bp.thematicData?.achievedMilestone && (
                            <div style={{ color: '#065F46' }}><strong>उपलब्धि:</strong> {bp.thematicData.achievedMilestone}</div>
                          )}
                        </div>
                      )}

                      {bp.thematicData?.narrativeHighlight && (
                        <p style={{ fontSize: '0.78rem', color: '#334155', margin: 0, lineHeight: 1.5 }}>
                          {bp.thematicData.narrativeHighlight}
                        </p>
                      )}

                      <div style={{ marginTop: 'auto', paddingTop: '0.6rem', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>
                          लाभग्राही: {(bp.beneficiaryPopulation || 0).toLocaleString()} जना • खर्च: {formatNprShort(bp.expenditureAmount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedRecordForDetail(bp)}
                          style={{ background: 'none', border: 'none', color: '#0F4C81', fontWeight: 800, cursor: 'pointer', fontSize: '0.76rem' }}
                        >
                          विवरण →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: LIVE LGOA DASHBOARD & WARD RANKINGS                             */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'kpis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {isKpiLoading ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              लाइभ PostgreSQL तथ्याङ्क संकलन हुँदैछ...
            </div>
          ) : (
            <>
              {/* Macro 4 Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #0F4C81' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>जनसाङ्ख्यिकी र भूगोल</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                    {(kpiData?.totalPopulation ?? 0).toLocaleString()} जना
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    घरधुरी: {(kpiData?.totalHouseholds ?? 0).toLocaleString()} • क्षेत्रफल: {kpiData?.areaSqKm ?? 0} वर्ग कि.मि.
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #10B981' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>वित्तीय प्रगति र आन्तरिक आय</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', marginTop: '0.35rem' }}>
                    {kpiData?.budgetUtilizationPercent ?? 0}%
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    खर्च: {formatNprShort(kpiData?.spentBudgetTotal ?? 0)} • राजस्व: {formatNprShort(kpiData?.totalRevenueCollected ?? 0)}
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #F59E0B' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>योजना सम्पन्नता र लाभग्राही</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                    {kpiData?.completedProjectsCount ?? 0} सम्पन्न
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    चालु योजना: {kpiData?.ongoingProjectsCount ?? 0} • लाभान्वित: {(kpiData?.totalBeneficiaries ?? 0).toLocaleString()} जना
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #7C3AED' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>सम्पत्ति अवस्था र GIS नक्साङ्कन</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6D28D9', marginTop: '0.35rem' }}>
                    {kpiData?.assetConditionSummary?.goodConditionPercent ?? 0}% राम्रो
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    कुल सम्पत्ति: {kpiData?.assetConditionSummary?.totalAssets ?? 0} • GIS कभरेज: {kpiData?.gisCoveragePercent ?? 0}%
                  </div>
                </div>
              </div>

              {/* Cross-Module Live LGOA Status Grid */}
              <div style={{ ...cardSurface, padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={18} color="#0F4C81" />
                  एकीकृत प्रणाली (Single Source of Truth) — प्रत्यक्ष विषयगत तथ्याङ्क
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.7rem' }}>
                  {[
                    { label: 'न्यायिक समिति (दफा ४७)', val: `${kpiData?.judicialCasesResolved ?? 0} / ${kpiData?.judicialCasesTotal ?? 0} समाधान`, color: '#6D28D9' },
                    { label: 'सहकारी र व्यवसाय दर्ता', val: `${kpiData?.cooperativesCount ?? 0} सहकारी • ${kpiData?.businessesCount ?? 0} व्यवसाय`, color: '#059669' },
                    { label: 'रोजगारी (PMEP कार्यदिन)', val: `${kpiData?.employmentPersonDays ?? 0} दिन (${kpiData?.employmentProjectsCount ?? 0} योजना)`, color: '#0D9488' },
                    { label: 'सामाजिक सुरक्षा र घटना दर्ता', val: `${kpiData?.ssaBeneficiariesCount ?? 0} भत्ता • ${kpiData?.vitalEventsCount ?? 0} घटना`, color: '#9333EA' },
                    { label: 'डिजिटल ई-सेवा र घरनक्सा', val: `${kpiData?.eServicesIssuedCount ?? 0} प्रमाणपत्र • ${kpiData?.ebpsApprovedCount ?? 0} नक्सा`, color: '#0F4C81' },
                    { label: 'स्वास्थ्य (HIMS) र पशु OPD', val: `${kpiData?.healthPatientsCount ?? 0} बिरामी • ${kpiData?.vetOpdVisitsCount ?? 0} पशु OPD`, color: '#DC2626' },
                    { label: 'शिक्षा र स्वास्थ्य संस्था', val: `${kpiData?.schoolCount ?? 0} विद्यालय • ${kpiData?.healthFacilityCount ?? 0} स्वास्थ्य केन्द्र`, color: '#2563EB' },
                    { label: 'पर्यटन गन्तव्य र सम्पदा', val: `${kpiData?.destinationsCount ?? 0} गन्तव्य • ${kpiData?.heritageSitesCount ?? 0} सम्पदा`, color: '#B45309' },
                  ].map((item, i) => (
                    <div key={i} style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: item.color, marginTop: '0.2rem' }}>{item.val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ward Rankings Table */}
              <div style={{ ...cardSurface, padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Award size={18} color="#D97706" />
                  वडा अनुसार कार्यसम्पादन तथा प्रगति विवरण ({kpiData?.wardRankings?.length ?? 0} वडा)
                </h3>
                {!kpiData?.wardRankings?.length ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
                    यस पालिकाको वडागत तथ्याङ्क प्रविष्ट भएपछि श्रेणीकरण यहाँ देखिनेछ।
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                          <th style={{ padding: '0.6rem 0.75rem' }}>श्रेणी</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>वडा नं. तथा नाम</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>जनसंख्या / घरधुरी</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>कार्यसम्पादन स्कोर</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>योजना (सम्पन्न/कुल)</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>बजेट उपयोग %</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>कार्य</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kpiData.wardRankings.map((w) => (
                          <tr key={w.wardNumber} style={{ borderBottom: '1px solid #E2E8F0' }}>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 800 }}>#{w.rank}</td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700 }}>
                              वडा नं. {w.wardNumber} ({w.wardName})
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              {(w.population || 0).toLocaleString()} जना / {(w.households || 0).toLocaleString()} घर
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 800, color: '#0F4C81' }}>{w.score}%</td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              {w.completedProjects} / {w.totalProjects ?? w.completedProjects} (अभिलेख: {w.thematicRecords ?? 0})
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700, color: '#059669' }}>{w.budgetUtil}%</td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedWard(w.wardNumber);
                                  setActiveTab('forms');
                                }}
                                style={{
                                  padding: '0.28rem 0.6rem',
                                  borderRadius: '6px',
                                  border: '1px solid #CBD5E1',
                                  backgroundColor: '#FFFFFF',
                                  color: '#0F4C81',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                }}
                              >
                                अभिलेख हेर्नुहोस्
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: PRINTABLE 1-YEAR, 5-YEAR & BEST PRACTICES REPORT BOOKLET        */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'generator' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Report Builder Toolbar */}
          <div className="no-print" style={{ ...cardSurface, padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {[
                { id: '5_year', label: '५ वर्षे जनप्रतिनिधि आवधिक पुस्तिका' },
                { id: '1_year', label: '१ वर्षे वार्षिक प्रगति प्रतिवेदन' },
                { id: 'best_practice', label: 'असल अभ्यास तथा गौरव संग्रह' },
                { id: '10_year', label: '१० वर्षे दीर्घकालीन परिदृश्य' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportType(opt.id as any)}
                  style={{
                    padding: '0.48rem 0.85rem',
                    borderRadius: '8px',
                    border: reportType === opt.id ? 'none' : '1px solid #CBD5E1',
                    backgroundColor: reportType === opt.id ? '#0F4C81' : '#F8FAFC',
                    color: reportType === opt.id ? '#FFFFFF' : '#1E293B',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {reportType === '1_year' && (
                <select
                  value={reportFiscalYear}
                  onChange={(e) => setReportFiscalYear(e.target.value)}
                  style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  {Array.from(new Set([activeFyDefault, ...TEN_YEAR_FISCAL_YEARS])).map((fy) => (
                    <option key={fy} value={fy}>
                      आ.व. {fy}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleExportCsv}
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <Download size={15} /> CSV डाउनलोड
              </button>
              <button
                type="button"
                onClick={handlePrint}
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <Printer size={15} /> प्रिन्ट / PDF
              </button>
            </div>
          </div>

          {/* Printable Official Document */}
          <div style={{ ...cardSurface, padding: '2rem', borderTop: '6px solid #0F4C81' }}>
            {isReportLoading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>प्रतिवेदन तयार हुँदैछ...</div>
            ) : !generatedReport ? null : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Official Dynamic Letterhead */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2.5px solid #0F4C81', paddingBottom: '1rem', gap: '1rem' }}>
                  <img
                    src={palikaLogoUrl || 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png'}
                    alt={palikaName}
                    style={{ width: '74px', height: '74px', objectFit: 'contain' }}
                  />
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#B91C1C' }}>स्थानीय सरकार • {palikaProvince}</div>
                    <h2 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0F4C81', margin: '0.15rem 0' }}>{palikaName}</h2>
                    <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{palikaAddress}</div>
                    <div style={{ marginTop: '0.45rem', display: 'inline-block', backgroundColor: '#EFF6FF', color: '#0F4C81', border: '1px solid #BFDBFE', padding: '0.25rem 0.9rem', borderRadius: '999px', fontWeight: 800, fontSize: '0.9rem' }}>
                      {generatedReport.metadata.title}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.76rem', color: '#475569', minWidth: '140px' }}>
                    <div><strong>आ.व.:</strong> {generatedReport.metadata.fiscalYear}</div>
                    <div><strong>वडा क्षेत्र:</strong> {selectedWard > 0 ? `वडा नं. ${selectedWard}` : 'समग्र पालिका'}</div>
                    <div><strong>मिति (वि.सं.):</strong> {getNepalTodayBs()}</div>
                  </div>
                </div>

                {/* Live Sectoral Table */}
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.65rem' }}>
                    १. LGOA २०७४ क्षेत्रगत भौतिक तथा वित्तीय प्रगति सारांश
                  </h3>
                  {!generatedReport.sectorSummaries.length ? (
                    <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '8px', color: '#64748B' }}>
                      यस अवधिमा विषयगत अभिलेखहरू प्रविष्ट गरिएपछि सारांश तालिका यहाँ स्वतः आउनेछ।
                    </div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                          <th style={{ padding: '0.6rem' }}>विषयगत क्षेत्र</th>
                          <th style={{ padding: '0.6rem', textAlign: 'center' }}>कुल अभिलेख</th>
                          <th style={{ padding: '0.6rem', textAlign: 'center' }}>सम्पन्न / सफल</th>
                          <th style={{ padding: '0.6rem', textAlign: 'right' }}>यथार्थ खर्च</th>
                          <th style={{ padding: '0.6rem', textAlign: 'center' }}>प्रगति %</th>
                          <th style={{ padding: '0.6rem' }}>मुख्य उपलब्धि</th>
                        </tr>
                      </thead>
                      <tbody>
                        {generatedReport.sectorSummaries.map((s) => (
                          <tr key={s.moduleKey} style={{ borderBottom: '1px solid #E2E8F0' }}>
                            <td style={{ padding: '0.55rem 0.6rem', fontWeight: 700 }}>{s.title}</td>
                            <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center' }}>{s.targetCount}</td>
                            <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center', fontWeight: 700, color: '#059669' }}>{s.completedCount}</td>
                            <td style={{ padding: '0.55rem 0.6rem', textAlign: 'right' }}>{s.expenditure}</td>
                            <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center', fontWeight: 700 }}>{s.utilization}</td>
                            <td style={{ padding: '0.55rem 0.6rem', color: '#475569' }}>{s.achievementNote || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Best Practices Section inside Booklet */}
                {(generatedReport.bestPractices?.length ?? 0) > 0 && (
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#065F46', marginBottom: '0.65rem' }}>
                      २. उल्लेखनीय असल अभ्यास तथा जनप्रतिनिधिको ५ वर्षे गौरवका कार्यहरू
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
                      {generatedReport.bestPractices!.map((bp) => (
                        <div key={bp.id} style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                          <div style={{ fontWeight: 800, color: '#065F46', fontSize: '0.88rem' }}>★ {bp.assetName}</div>
                          <div style={{ fontSize: '0.75rem', color: '#334155', marginTop: '0.25rem' }}>
                            {bp.thematicData?.achievedMilestone || bp.thematicData?.narrativeHighlight || `प्रगति: ${bp.physicalProgressPercent}%`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Official Signature Footer */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', paddingTop: '2rem', marginTop: '0.5rem', borderTop: '1px dashed #CBD5E1', textAlign: 'center', fontSize: '0.8rem', color: '#334155' }}>
                  <div>
                    <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.4rem', fontWeight: 700 }}>योजना / प्राविधिक शाखा प्रमुख</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>तयार गर्ने</div>
                  </div>
                  <div>
                    <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.4rem', fontWeight: 700 }}>प्रमुख प्रशासकीय अधिकृत</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>सिफारिस तथा प्रमाणित</div>
                  </div>
                  <div>
                    <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.4rem', fontWeight: 700 }}>नगर प्रमुख / गाउँपालिका अध्यक्ष</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>स्वीकृत गर्ने</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 5: BEFORE VS AFTER (LIVE DB HISTORICAL COMPARISON)                 */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'before_after' && (
        <div style={{ ...cardSurface, padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <TrendingUp size={18} color="#0F4C81" />
            ऐतिहासिक तथा कार्यकालगत तुलनात्मक सूचकाङ्क (Before vs After)
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 1rem' }}>
            आर्थिक वर्षको बजेट तथा विषयगत प्रगति अभिलेखहरूबाट स्वतः गणना गरिएको तुलनात्मक प्रगति:
          </p>

          {!beforeAfterData.length ? (
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B' }}>
              तुलनात्मक विश्लेषणका लागि विषयगत प्रगति वा बहु-आर्थिक वर्षको डेटा प्रविष्ट गर्नुहोस्।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
              {beforeAfterData.map((row, idx) => (
                <div key={idx} style={{ padding: '1rem', borderRadius: '11px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A', marginBottom: '0.5rem' }}>
                    {row.indicator}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', textAlign: 'center', backgroundColor: '#FFFFFF', padding: '0.55rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748B' }}>सुरुवात</div>
                      <div style={{ fontWeight: 700 }}>{row.baseline2074} {row.unit}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748B' }}>मध्यम</div>
                      <div style={{ fontWeight: 700 }}>{row.midline2079}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#059669' }}>हाल</div>
                      <div style={{ fontWeight: 800, color: '#059669' }}>{row.current2084} {row.unit}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.55rem', fontSize: '0.76rem' }}>
                    <span style={{ color: '#64748B' }}>{row.status}</span>
                    <span style={{ fontWeight: 800, color: row.growthPercent >= 0 ? '#059669' : '#DC2626' }}>
                      {row.growthPercent >= 0 ? `+${row.growthPercent}%` : `${row.growthPercent}%`} परिवर्तन
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* DETAIL DRAWER MODAL                                                    */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {selectedRecordForDetail && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1200,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '720px',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '1.4rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F4C81', backgroundColor: '#EFF6FF', padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                  {selectedRecordForDetail.moduleTitleNepali}
                </span>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0.35rem 0 0', color: '#0F172A' }}>
                  {selectedRecordForDetail.assetName}
                </h3>
                <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '0.15rem' }}>
                  {selectedRecordForDetail.wardNumber > 0 ? `वडा नं. ${selectedRecordForDetail.wardNumber}` : 'पालिकास्तर'} • आ.व. {selectedRecordForDetail.fiscalYear}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecordForDetail(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.7rem', backgroundColor: '#F8FAFC', padding: '0.85rem', borderRadius: '10px' }}>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>विनियोजित लागत</div><strong>{formatNprShort(selectedRecordForDetail.constructionCost)}</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>यथार्थ खर्च</div><strong style={{ color: '#059669' }}>{formatNprShort(selectedRecordForDetail.expenditureAmount)}</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>भौतिक प्रगति</div><strong>{selectedRecordForDetail.physicalProgressPercent}%</strong></div>
              <div><div style={{ fontSize: '0.7rem', color: '#64748B' }}>लाभान्वित जनसंख्या</div><strong>{(selectedRecordForDetail.beneficiaryPopulation || 0).toLocaleString()} जना</strong></div>
            </div>

            {selectedRecordForDetail.thematicData && Object.keys(selectedRecordForDetail.thematicData).length > 0 && (
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.85rem' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F4C81', marginBottom: '0.5rem' }}>विषयगत सूचक विवरण</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.55rem', fontSize: '0.78rem' }}>
                  {Object.entries(selectedRecordForDetail.thematicData)
                    .filter(([k, v]) => v !== '' && v !== null && v !== undefined && !['lgoaDomain', 'lgoaSectionRef'].includes(k))
                    .map(([k, v]) => {
                      const fieldLabel = getModuleSchema(selectedRecordForDetail.moduleKey).fields.find((f) => f.id === k)?.label || k;
                      return (
                        <div key={k} style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '6px' }}>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{fieldLabel}</div>
                          <div style={{ fontWeight: 700, color: '#0F172A' }}>{String(v)}</div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {(selectedRecordForDetail.beforePhotoUrl || selectedRecordForDetail.afterPhotoUrl) && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                {selectedRecordForDetail.beforePhotoUrl && (
                  <div onClick={() => setPreviewImage({ url: selectedRecordForDetail.beforePhotoUrl!, title: 'पहिलेको अवस्था (Before)' })} style={{ cursor: 'pointer' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>पहिलेको फोटो (Before)</div>
                    <img src={selectedRecordForDetail.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px' }} />
                  </div>
                )}
                {selectedRecordForDetail.afterPhotoUrl && (
                  <div onClick={() => setPreviewImage({ url: selectedRecordForDetail.afterPhotoUrl!, title: 'सम्पन्न पछि (After)' })} style={{ cursor: 'pointer' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#059669', marginBottom: '0.25rem' }}>पछिको फोटो (After)</div>
                    <img src={selectedRecordForDetail.afterPhotoUrl} alt="After" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px' }} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Photo Lightbox */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1400,
            padding: '1.5rem',
          }}
        >
          <img src={previewImage.url} alt={previewImage.title} style={{ maxWidth: '90%', maxHeight: '80vh', borderRadius: '10px' }} />
          <div style={{ color: '#FFFFFF', marginTop: '0.75rem', fontWeight: 700 }}>{previewImage.title}</div>
        </div>
      )}

      <ThematicDynamicFormModal
        initialModuleKey={selectedModuleKey}
        initialPeriodType={modalInitialPeriod}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={(payload) => createRecordMutation.mutate(payload)}
        isPending={createRecordMutation.isPending}
      />

      <ThematicExcelImportModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        initialModuleKey={selectedModuleKey}
        initialWard={selectedWard}
        onImportSuccess={() => invalidateAll()}
      />
    </div>
  );
};

import React, { Suspense, lazy, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import {
  TrendingUp,
  Award,
  BookOpen,
  Layers,
  FileText,
  Plus,
  Search,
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
  Edit2,
  Trash2,
  ExternalLink,
  FileSpreadsheet,
  Mountain,
  Scale,
  Store,
  Briefcase,
  Navigation,
  Recycle,
  Zap as ZapQuick,
  Check,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { reportsApi, type ThematicRecordItem } from '../../api/reports';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import {
  THEMATIC_MODULE_SCHEMAS,
  TEN_YEAR_FISCAL_YEARS,
  LGOA_DOMAINS,
  PERIOD_TYPES,
  getLgoaDomain,
  getModuleSchema,
  getTenantTenureConfig,
  resolveCanonicalModuleKey,
  type LgoaDomainId,
  type ThematicModuleDef,
} from './thematicModuleSchemas';
import {
  cardSurface,
  CONDITION_BADGES,
  formatNprShort,
  npNum,
  type ActiveTabType,
} from './progressReportsShared';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { municipalityApi } from '../../api/municipality';
import { toNepaliDigits } from '../../utils/nepaliCalendar';

const ThematicDynamicFormModal = lazy(() =>
  import('./components/ThematicDynamicFormModal').then((m) => ({
    default: m.ThematicDynamicFormModal,
  }))
);
const ThematicExcelImportModal = lazy(() =>
  import('./components/ThematicExcelImportModal').then((m) => ({
    default: m.ThematicExcelImportModal,
  }))
);
const ProgressReportsSecondaryTabs = lazy(() =>
  import('./components/ProgressReportsSecondaryTabs').then((m) => ({
    default: m.ProgressReportsSecondaryTabs,
  }))
);
const ProgressReportDetailModal = lazy(() =>
  import('./components/ProgressReportDetailModal').then((m) => ({
    default: m.ProgressReportDetailModal,
  }))
);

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

export interface ProgressReportsPageProps {
  isReadOnly?: boolean;
}

export const ProgressReportsPage: React.FC<ProgressReportsPageProps> = ({ isReadOnly = false }) => {
  const location = useLocation();
  const isAdmin = !isReadOnly && location.pathname.startsWith('/app');
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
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
  const tenureConfig = getTenantTenureConfig(tenantId, settings);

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

  const [reportType, setReportType] = useState<'1_year' | '5_year' | '10_year' | 'best_practice'>('1_year');
  const [reportFiscalYear, setReportFiscalYear] = useState<string>(activeFyDefault);
  const [userPickedReportFy, setUserPickedReportFy] = useState<boolean>(false);

  React.useEffect(() => {
    if (!userPickedReportFy && activeFyDefault) {
      setReportFiscalYear(activeFyDefault);
    }
  }, [activeFyDefault, userPickedReportFy]);

  const [showAllModuleCards, setShowAllModuleCards] = useState<boolean>(false);
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineDraft, setInlineDraft] = useState<{
    expenditureAmount: string;
    physicalProgressPercent: string;
    condition: string;
    achievedMilestone: string;
  }>({
    expenditureAmount: '',
    physicalProgressPercent: '100',
    condition: 'good',
    achievedMilestone: '',
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ThematicRecordItem | null>(null);
  const [modalInitialPeriod, setModalInitialPeriod] = useState<string>('1_year');
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<ThematicRecordItem | null>(null);

  // Live Queries (Zero hardcoded fallbacks)
  const { data: reportStats } = useQuery({
    queryKey: ['progress-stats', tenantId],
    queryFn: () => reportsApi.getStats(),
  });

  const { data: kpiData, isLoading: isKpiLoading } = useQuery({
    queryKey: ['progress-kpis', tenantId, selectedWard, activeFyDefault],
    queryFn: () => reportsApi.getDashboardKpis(selectedWard || undefined, activeFyDefault),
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

  const recordsPagination = usePagination(
    recordsData?.items || [],
    20,
    `${selectedModuleKey}-${selectedWard}-${selectedFiscalYear}-${selectedPeriodFilter}-${searchTerm}-${selectedCondition}`
  );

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
      setEditingRecord(null);
      setIsModalOpen(false);
      toast.success('प्रगति अभिलेख डेटाबेसमा सुरक्षित भयो!');
    },
    onError: (err: any) => {
      toast.error('त्रुटि: ' + (err?.response?.data?.detail || err?.response?.data?.message || err.message));
    },
  });

  const updateRecordMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reportsApi.updateThematicRecord(id, data),
    onSuccess: () => {
      invalidateAll();
      setEditingRecord(null);
      setIsModalOpen(false);
      toast.success('प्रगति अभिलेख सफलतापूर्वक अद्यावधिक भयो!');
    },
    onError: (err: any) => {
      toast.error('संशोधन असफल: ' + (err?.response?.data?.detail || err?.response?.data?.message || err.message));
    },
  });

  const quickUpdateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reportsApi.quickUpdateThematicRecord(id, data),
    onSuccess: () => {
      invalidateAll();
      setInlineEditId(null);
      toast.success('छिटो प्रगति अद्यावधिक सुरक्षित भयो!');
    },
    onError: (err: any) => {
      toast.error('अद्यावधिक असफल: ' + (err?.response?.data?.detail || err?.response?.data?.message || err.message));
    },
  });

  const deleteRecordMutation = useMutation({
    mutationFn: (id: string) => reportsApi.deleteThematicRecord(id),
    onSuccess: () => {
      invalidateAll();
      setSelectedRecordForDetail(null);
    },
    onError: (err: any) => {
      toast.error('हटाउन असफल: ' + (err?.response?.data?.detail || err.message));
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

  const onePagerUrl = `${window.location.origin}/public-report?type=${reportType === 'best_practice' ? tenureConfig.defaultPeriodType : reportType}`;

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
      id: 'generator',
      label: '१-वर्षे प्रस्तुति र प्रतिवेदन (DCC / MoFAGA)',
      icon: FileText,
    },
    {
      id: 'forms',
      label: `विषयगत प्रगति अभिलेख`,
      badge: reportStats?.totalIndicators ?? 0,
      icon: Layers,
    },
    {
      id: 'kpis',
      label: 'समग्र ड्यासबोर्ड र सूचकाङ्क',
      icon: PieChart,
    },
    {
      id: 'best_practices',
      label: 'असल अभ्यास र गौरव',
      badge: reportStats?.bestPracticesCount ?? kpiData?.bestPracticesCount ?? 0,
      icon: Award,
    },
  ];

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
              <span
                style={{
                  backgroundColor: tenureConfig.isTenYear ? 'rgba(245, 158, 11, 0.25)' : 'rgba(139, 92, 246, 0.25)',
                  border: tenureConfig.isTenYear ? '1px solid rgba(251, 191, 36, 0.55)' : '1px solid rgba(196, 181, 253, 0.5)',
                  color: tenureConfig.isTenYear ? '#FDE68A' : '#EDE9FE',
                  padding: '0.18rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                }}
              >
                {tenureConfig.termRangeLabel}
              </span>
            </div>

            <h1 style={{ fontSize: '1.55rem', fontWeight: 800, color: '#FFFFFF', margin: 0, lineHeight: 1.3 }}>
              प्रगति प्रतिवेदन, जनप्रतिनिधि {tenureConfig.tenureYears} वर्षे उपलब्धि र असल अभ्यास प्रणाली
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

            <button
              type="button"
              onClick={() => {
                setReportType('10_year');
                setActiveTab('generator');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.52rem 0.9rem',
                borderRadius: '9px',
                border: '1px solid rgba(251, 191, 36, 0.75)',
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.35), rgba(217, 119, 6, 0.45))',
                color: '#FEF3C7',
                fontWeight: 800,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <BookOpen size={15} />
              <span>१० वर्षे पुस्तक (Book)</span>
            </button>

            <a
              href={onePagerUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.52rem 0.85rem',
                borderRadius: '9px',
                border: '1px solid rgba(253, 186, 116, 0.55)',
                backgroundColor: 'rgba(255, 247, 237, 0.14)',
                color: '#FFEDD5',
                fontWeight: 700,
                fontSize: '0.8rem',
                textDecoration: 'none',
              }}
            >
              <ExternalLink size={15} />
              <span>One-Pager पोष्टर</span>
            </a>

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
                    setEditingRecord(null);
                    setModalInitialPeriod(
                      activeTab === 'best_practices' ? 'best_practice' : tenureConfig.defaultPeriodType,
                    );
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

        {/* Live PostgreSQL Snapshot Strip (Real Dynamic Numbers) */}
        {(() => {
          const fyAct = generatedReport?.currentFyActivities;
          const totalBudgetVal = fyAct?.budgets?.allocated || kpiData?.allocatedBudgetTotal || 0;
          const spentBudgetVal = fyAct?.budgets?.spent || kpiData?.spentBudgetTotal || 0;
          const burnPct = fyAct?.budgets?.burnRate ?? kpiData?.budgetUtilizationPercent ?? 0;
          const totalPrograms = fyAct?.actionPlans?.totalPrograms ?? 0;
          const totalProjects = fyAct?.projects?.total ?? ((kpiData?.completedProjectsCount ?? 0) + (kpiData?.ongoingProjectsCount ?? 0));
          const totalThematic = reportStats?.totalIndicators || kpiData?.thematicRecordsCount || 0;
          const totalBest = reportStats?.bestPracticesCount || kpiData?.bestPracticesCount || 0;
          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                gap: '0.65rem',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                borderRadius: '12px',
                padding: '0.75rem 1rem',
                fontSize: '0.8rem',
              }}
            >
              <div>
                <div style={{ color: '#CBD5E1', fontSize: '0.74rem' }}>कुल जनसंख्या / घरधुरी</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#FFFFFF', marginTop: '2px' }}>
                  {npNum(kpiData?.totalPopulation ?? 0)} जना • {npNum(kpiData?.totalHouseholds ?? 0)} घर
                </div>
              </div>
              <div>
                <div style={{ color: '#CBD5E1', fontSize: '0.74rem' }}>चालु आ.व. कुल बजेट / खर्च</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#6EE7B7', marginTop: '2px' }}>
                  {formatNprShort(totalBudgetVal)} ({npNum(burnPct)}% • {formatNprShort(spentBudgetVal)})
                </div>
              </div>
              <div>
                <div style={{ color: '#CBD5E1', fontSize: '0.74rem' }}>कार्ययोजना / विकास आयोजना</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#FFFFFF', marginTop: '2px' }}>
                  {npNum(totalPrograms)} कार्यक्रम • {npNum(totalProjects)} आयोजना
                </div>
              </div>
              <div>
                <div style={{ color: '#CBD5E1', fontSize: '0.74rem' }}>प्रगति अभिलेख / असल अभ्यास</div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#FDE68A', marginTop: '2px' }}>
                  {npNum(totalThematic)} अभिलेख • {npNum(totalBest)} असल अभ्यास
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* CLEAN SINGLE-ROW 4-TAB NAVIGATION                                      */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div
        className="no-print"
        role="tablist"
        aria-label="प्रगति प्रतिवेदन खण्डहरू"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.6rem',
        }}
      >
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`gov-tab-btn${active ? ' active' : ''}`}
              style={{
                justifyContent: 'center',
                fontSize: '0.88rem',
                padding: '0.75rem 1rem',
              }}
            >
              <Icon size={17} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="gov-tab-badge">{npNum(tab.badge)}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: LGOA 2074 SUBJECT MODULES + LIVE RECORDS TABLE                  */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'forms' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Compact Domain & Module Bar (Clean, Non-Vast Workspace) */}
          <div style={{ ...cardSurface, padding: '0.95rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setSelectedDomain('all')}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: '999px',
                    border: selectedDomain === 'all' ? 'none' : '1px solid #CBD5E1',
                    backgroundColor: selectedDomain === 'all' ? '#0F4C81' : '#F8FAFC',
                    color: selectedDomain === 'all' ? '#FFFFFF' : '#334155',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  सबै क्षेत्र ({THEMATIC_MODULE_SCHEMAS.length})
                </button>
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
                        padding: '0.4rem 0.78rem',
                        borderRadius: '999px',
                        border: `1px solid ${isSel ? dom.color : dom.borderColor}`,
                        backgroundColor: isSel ? dom.color : dom.bgSoft,
                        color: isSel ? '#FFFFFF' : '#0F172A',
                        fontSize: '0.77rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <span>{dom.titleNp.replace(' क्षेत्र', '').replace(' तथा विपद् व्यवस्थापन', '').replace(', न्यायिक र ५ वर्षे असल अभ्यास', '')}</span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          padding: '0.05rem 0.4rem',
                          borderRadius: '999px',
                          backgroundColor: isSel ? 'rgba(255,255,255,0.24)' : '#FFFFFF',
                          color: isSel ? '#FFFFFF' : dom.color,
                        }}
                      >
                        {domainCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowAllModuleCards((prev) => !prev)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.38rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: '#0F4C81',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>{showAllModuleCards ? 'कार्ड सूची संकुचन गर्नुहोस्' : `सबै ${visibleModules.length} विषयगत कार्ड हेर्नुहोस्`}</span>
                {showAllModuleCards ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>

            {/* Direct Module Switcher + Quick FY Toggle */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem', paddingTop: '0.55rem', borderTop: '1px solid #F1F5F9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: '1 1 320px' }}>
                <label htmlFor="module-quick-select" style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                  विषयगत एकाइ:
                </label>
                <select
                  id="module-quick-select"
                  value={selectedModuleKey}
                  onChange={(e) => setSelectedModuleKey(Number(e.target.value))}
                  style={{
                    flex: 1,
                    maxWidth: '460px',
                    padding: '0.48rem 0.75rem',
                    borderRadius: '8px',
                    border: `1.5px solid ${currentDomain.color}`,
                    backgroundColor: currentDomain.bgSoft,
                    color: '#0F172A',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {visibleModules.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.title} ({reportStats?.byModuleKey?.[String(m.key)] || 0} अभिलेख)
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFiscalYear((prev) => (prev === activeFyDefault ? 'all' : activeFyDefault))
                  }
                  style={{
                    padding: '0.42rem 0.8rem',
                    borderRadius: '8px',
                    border: selectedFiscalYear === activeFyDefault ? 'none' : '1px solid #BFDBFE',
                    backgroundColor: selectedFiscalYear === activeFyDefault ? '#0F4C81' : '#EFF6FF',
                    color: selectedFiscalYear === activeFyDefault ? '#FFFFFF' : '#0F4C81',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {selectedFiscalYear === activeFyDefault
                    ? `✓ चालु आ.व. (${activeFyDefault}) मात्र`
                    : `चालु आ.व. (${activeFyDefault}) फिल्टर गर्नुहोस्`}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRecord(null);
                      setModalInitialPeriod('1_year');
                      setIsModalOpen(true);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.44rem 0.9rem',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#059669',
                      color: '#FFFFFF',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={14} /> यसै क्षेत्रमा नयाँ थप्नुहोस्
                  </button>
                )}
              </div>
            </div>

            {showAllModuleCards && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))', gap: '0.6rem', paddingTop: '0.5rem' }}>
                {visibleModules.map((mod) => {
                  const Icon = getModuleIcon(mod.key);
                  const isSelected = selectedModuleKey === mod.key;
                  const recCount = reportStats?.byModuleKey?.[String(mod.key)] || 0;
                  const dom = getLgoaDomain(mod.lgoaDomain);

                  return (
                    <div
                      key={mod.key}
                      onClick={() => {
                        setSelectedModuleKey(mod.key);
                        setShowAllModuleCards(false);
                      }}
                      style={{
                        padding: '0.7rem 0.85rem',
                        borderRadius: '10px',
                        border: isSelected ? `2px solid ${dom.color}` : '1px solid #E2E8F0',
                        backgroundColor: isSelected ? dom.bgSoft : '#FFFFFF',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.32rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Icon size={15} color={dom.color} />
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: dom.color }}>
                            {mod.lgoaSectionRef}
                          </span>
                        </div>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            backgroundColor: recCount > 0 ? '#DCFCE7' : '#F1F5F9',
                            color: recCount > 0 ? '#166534' : '#64748B',
                            padding: '0.08rem 0.42rem',
                            borderRadius: '999px',
                          }}
                        >
                          {recCount}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                        {mod.title}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
                      setEditingRecord(null);
                      setModalInitialPeriod(tenureConfig.defaultPeriodType);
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
                    {recordsPagination.paginatedItems.map((rec) => {
                      const isBp =
                        rec.periodType === 'best_practice' ||
                        String(rec.thematicData?.isBestPractice || '').toLowerCase() === 'yes';
                      const isInlineEditing = inlineEditId === rec.id;
                      return (
                        <tr key={rec.id} style={{ borderBottom: '1px solid #E2E8F0', backgroundColor: isInlineEditing ? '#EFF6FF' : undefined }}>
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
                              {rec.periodType === '10_year' && (
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#FEF3C7', color: '#B45309', padding: '0.06rem 0.4rem', borderRadius: '999px' }}>
                                  १० वर्षे निरन्तर कार्यकाल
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
                            {isInlineEditing ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '0.2rem' }}>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={inlineDraft.physicalProgressPercent}
                                  onChange={(e) =>
                                    setInlineDraft((d) => ({ ...d, physicalProgressPercent: e.target.value }))
                                  }
                                  style={{ width: '64px', padding: '0.2rem 0.35rem', borderRadius: '6px', border: '1px solid #0F4C81', fontSize: '0.76rem', fontWeight: 700 }}
                                />
                                <span style={{ fontSize: '0.74rem', fontWeight: 700 }}>%</span>
                              </div>
                            ) : (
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
                            )}
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            {isInlineEditing ? (
                              <input
                                type="number"
                                min={0}
                                value={inlineDraft.expenditureAmount}
                                onChange={(e) =>
                                  setInlineDraft((d) => ({ ...d, expenditureAmount: e.target.value }))
                                }
                                style={{ width: '110px', padding: '0.22rem 0.4rem', borderRadius: '6px', border: '1px solid #0F4C81', fontSize: '0.76rem', fontWeight: 700 }}
                              />
                            ) : (
                              <>
                                <div style={{ fontWeight: 700 }}>{formatNprShort(rec.expenditureAmount)}</div>
                                <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                                  लक्ष्य/लागत: {formatNprShort(rec.constructionCost)}
                                </div>
                              </>
                            )}
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem' }}>
                            {isInlineEditing ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <select
                                  value={inlineDraft.condition}
                                  onChange={(e) =>
                                    setInlineDraft((d) => ({ ...d, condition: e.target.value }))
                                  }
                                  style={{ padding: '0.2rem 0.35rem', borderRadius: '6px', border: '1px solid #0F4C81', fontSize: '0.74rem', fontWeight: 700 }}
                                >
                                  <option value="excellent">उत्कृष्ट</option>
                                  <option value="good">राम्रो / चालु</option>
                                  <option value="fair">सामान्य</option>
                                  <option value="needs_repair">मर्मत आवश्यक</option>
                                </select>
                                <input
                                  type="text"
                                  placeholder="मुख्य उपलब्धि..."
                                  value={inlineDraft.achievedMilestone}
                                  onChange={(e) =>
                                    setInlineDraft((d) => ({ ...d, achievedMilestone: e.target.value }))
                                  }
                                  style={{ padding: '0.22rem 0.4rem', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '0.74rem', width: '180px' }}
                                />
                              </div>
                            ) : (
                              <>
                                {renderConditionBadge(rec.condition)}
                                {rec.thematicData?.achievedMilestone && (
                                  <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '0.25rem', maxWidth: '220px' }}>
                                    {rec.thematicData.achievedMilestone}
                                  </div>
                                )}
                              </>
                            )}
                          </td>
                          <td style={{ padding: '0.65rem 0.75rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {isInlineEditing ? (
                              <>
                                <button
                                  type="button"
                                  disabled={quickUpdateMutation.isPending}
                                  onClick={() =>
                                    quickUpdateMutation.mutate({
                                      id: rec.id,
                                      data: {
                                        expenditureAmount: Number(inlineDraft.expenditureAmount || 0),
                                        physicalProgressPercent: Number(inlineDraft.physicalProgressPercent || 0),
                                        condition: inlineDraft.condition,
                                        achievedMilestone: inlineDraft.achievedMilestone,
                                      },
                                    })
                                  }
                                  style={{
                                    padding: '0.32rem 0.6rem',
                                    borderRadius: '6px',
                                    border: 'none',
                                    backgroundColor: '#059669',
                                    color: '#FFFFFF',
                                    fontWeight: 800,
                                    fontSize: '0.74rem',
                                    cursor: 'pointer',
                                    marginRight: '0.3rem',
                                  }}
                                >
                                  <Check size={13} style={{ verticalAlign: 'middle', marginRight: '2px' }} />
                                  सेभ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInlineEditId(null)}
                                  style={{
                                    padding: '0.32rem 0.5rem',
                                    borderRadius: '6px',
                                    border: '1px solid #CBD5E1',
                                    backgroundColor: '#FFFFFF',
                                    color: '#475569',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <X size={13} style={{ verticalAlign: 'middle' }} />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setSelectedRecordForDetail(rec)}
                                  title="विस्तृत विवरण"
                                  style={{
                                    padding: '0.32rem 0.55rem',
                                    borderRadius: '6px',
                                    border: '1px solid #CBD5E1',
                                    backgroundColor: '#FFFFFF',
                                    color: '#0F4C81',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    cursor: 'pointer',
                                    marginRight: isAdmin ? '0.3rem' : 0,
                                  }}
                                >
                                  <Eye size={13} style={{ verticalAlign: 'middle', marginRight: '2px' }} />
                                  हेर्नुहोस्
                                </button>
                                {isAdmin && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setInlineEditId(rec.id);
                                        setInlineDraft({
                                          expenditureAmount: String(rec.expenditureAmount ?? 0),
                                          physicalProgressPercent: String(rec.physicalProgressPercent ?? 100),
                                          condition: rec.condition || 'good',
                                          achievedMilestone: String(rec.thematicData?.achievedMilestone || ''),
                                        });
                                      }}
                                      title="तालिकामै प्रगति % / खर्च छिटो अपडेट गर्नुहोस्"
                                      style={{
                                        padding: '0.32rem 0.55rem',
                                        borderRadius: '6px',
                                        border: '1px solid #A7F3D0',
                                        backgroundColor: '#ECFDF5',
                                        color: '#065F46',
                                        fontWeight: 800,
                                        fontSize: '0.74rem',
                                        cursor: 'pointer',
                                        marginRight: '0.3rem',
                                      }}
                                    >
                                      <ZapQuick size={12} style={{ verticalAlign: 'middle', marginRight: '2px' }} />
                                      छिटो
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingRecord(rec);
                                        setIsModalOpen(true);
                                      }}
                                      title="पूर्ण फाराममा सम्पादन गर्नुहोस्"
                                      style={{
                                        padding: '0.32rem 0.55rem',
                                        borderRadius: '6px',
                                        border: '1px solid #BFDBFE',
                                        backgroundColor: '#EFF6FF',
                                        color: '#0F4C81',
                                        fontWeight: 700,
                                        fontSize: '0.74rem',
                                        cursor: 'pointer',
                                        marginRight: '0.3rem',
                                      }}
                                    >
                                      <Edit2 size={13} style={{ verticalAlign: 'middle', marginRight: '2px' }} />
                                      सम्पादन
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (await confirm({ title: 'अभिलेख हटाउने पुष्टि', message: `"${rec.assetName}" अभिलेख हटाउने हो?`, tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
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
                                  </>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <Pagination
                  currentPage={recordsPagination.currentPage}
                  totalPages={recordsPagination.totalPages}
                  totalItems={recordsPagination.totalItems}
                  pageSize={recordsPagination.pageSize}
                  startIndex={recordsPagination.startIndex}
                  endIndex={recordsPagination.endIndex}
                  onPageChange={recordsPagination.setCurrentPage}
                  onPageSizeChange={recordsPagination.setPageSize}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: FIVE-YEAR TERM & BEST PRACTICES SHOWCASE                         */}
      {/* ══════════════════════════════════════════════════════════════════════ */}

      {(activeTab === 'best_practices' ||
        activeTab === 'kpis' ||
        activeTab === 'generator' ||
        activeTab === 'before_after') && (
        <Suspense fallback={null}>
          <ProgressReportsSecondaryTabs
            activeTab={activeTab}
            isAdmin={isAdmin}
            selectedWard={selectedWard}
            setSelectedWard={setSelectedWard}
            activeFyDefault={activeFyDefault}
            bestPracticesData={bestPracticesData}
            isBestPracticesLoading={isBestPracticesLoading}
            kpiData={kpiData}
            isKpiLoading={isKpiLoading}
            generatedReport={generatedReport}
            isReportLoading={isReportLoading}
            beforeAfterData={beforeAfterData}
            reportType={reportType}
            setReportType={setReportType}
            reportFiscalYear={reportFiscalYear}
            setReportFiscalYear={(val) => {
              setUserPickedReportFy(true);
              setReportFiscalYear(val);
            }}
            handleExportCsv={handleExportCsv}
            isTenYearTenure={tenureConfig.isTenYear}
            termRangeLabel={tenureConfig.termRangeLabel}
            setModalInitialPeriod={setModalInitialPeriod}
            setSelectedModuleKey={setSelectedModuleKey}
            setIsModalOpen={(open) => {
              if (typeof open === 'boolean' && open) setEditingRecord(null);
              setIsModalOpen(open);
            }}
            setActiveTab={setActiveTab}
            setSelectedRecordForDetail={setSelectedRecordForDetail}
            onEditRecord={(rec) => {
              setEditingRecord(rec);
              setIsModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {selectedRecordForDetail && (
        <Suspense fallback={null}>
          <ProgressReportDetailModal
            selectedRecordForDetail={selectedRecordForDetail}
            onClose={() => setSelectedRecordForDetail(null)}
            isAdmin={isAdmin}
            onEdit={(rec) => {
              setEditingRecord(rec);
              setIsModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {isModalOpen && (
        <Suspense fallback={null}>
          <ThematicDynamicFormModal
            initialModuleKey={selectedModuleKey}
            initialPeriodType={modalInitialPeriod}
            recordToEdit={editingRecord}
            isOpen={isModalOpen}
            onClose={() => {
              setEditingRecord(null);
              setIsModalOpen(false);
            }}
            onSubmit={(payload) => {
              if (editingRecord?.id) {
                updateRecordMutation.mutate({ id: editingRecord.id, data: payload });
              } else {
                createRecordMutation.mutate(payload);
              }
            }}
            isPending={createRecordMutation.isPending || updateRecordMutation.isPending}
          />
        </Suspense>
      )}

      {isExcelModalOpen && (
        <Suspense fallback={null}>
          <ThematicExcelImportModal
            isOpen={isExcelModalOpen}
            onClose={() => setIsExcelModalOpen(false)}
            initialModuleKey={selectedModuleKey}
            initialWard={selectedWard}
            onImportSuccess={() => invalidateAll()}
          />
        </Suspense>
      )}
      {confirmModal}
    </div>
  );
};

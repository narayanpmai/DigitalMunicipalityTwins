import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  ClipboardList,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Download,
  Upload,
  Send,
  Printer,
  FileSpreadsheet,
  Search,
  ShoppingCart,
  Clock,
  Trash2,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  actionPlansApi,
  type ActionPlanItem,
  type BranchMonthlyReportItem,
  type ParseBudgetExcelResponse,
  type ParsedBudgetExcelRow,
} from '../../api/actionPlans';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useAuth } from '../../context/AuthContext';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';

type ActiveTab = 'plans' | 'procurement' | 'monthly' | 'quarterly';

const NEPALI_MONTHS = [
  'साउन',
  'भदौ',
  'असोज',
  'कार्तिक',
  'मंसिर',
  'पुष',
  'माघ',
  'फागुन',
  'चैत',
  'बैशाख',
  'जेठ',
  'असार',
];

const PROCUREMENT_METHOD_LABELS: Record<string, string> = {
  ncb: 'खुला बोलपत्र (NCB)',
  sq: 'सिलबन्दी दरभाउपत्र (SQ)',
  direct: 'सोझै खरिद (Direct)',
  users_committee: 'उपभोक्ता समिति',
  consulting: 'परामर्श सेवा (EOI/RFP)',
};

const cardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.84rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.76rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

const formatNpr = (amt: number): string => {
  const v = Number(amt || 0);
  if (v >= 10000000) return `रु. ${(v / 10000000).toFixed(2)} करोड`;
  if (v >= 100000) return `रु. ${(v / 100000).toFixed(2)} लाख`;
  return `रु. ${v.toLocaleString()}`;
};

type StandaloneMode = 'plans' | 'procurement' | 'reporting' | 'all';

const MODE_TITLES: Record<StandaloneMode, { title: string; subtitle: string; badge: string }> = {
  plans: {
    title: 'वार्षिक कार्ययोजना (Red Book लिङ्क र क्षेत्रगत बजेट)',
    subtitle: 'आ.व. अनुसार Red Book / SuTRA Excel आयात, क्षेत्र/शाखा विभाजन, नतिजामुखी एकाइ र Q1–Q4 लक्ष्य',
    badge: 'Red Book + क्षेत्रगत कार्ययोजना',
  },
  procurement: {
    title: 'वार्षिक खरिद योजना (Procurement Plan — साउन–पुस लक्ष्य)',
    subtitle: 'पुस मसान्तभित्र सम्झौता, Budget Freeze Risk नियन्त्रण र ई-बोलपत्र (/app/procurement) पठाउने प्रणाली',
    badge: 'साउन–पुस खरिद कार्यतालिका',
  },
  reporting: {
    title: 'शाखागत मासिक (७-दिने SLA) र त्रैमासिक प्रगति प्रतिवेदन',
    subtitle: 'शाखाहरूको मासिक ७-दिने म्याद अनुगमन, CAO स्वीकृति समीक्षा र त्रैमासिक/चौमासिक Rollup प्रिन्ट',
    badge: '७-दिने CAO SLA + त्रैमासिक Rollup',
  },
  all: {
    title: 'वार्षिक कार्ययोजना, खरिद योजना तथा मासिक / त्रैमासिक प्रगति प्रणाली',
    subtitle: 'बजेट फ्रिज नियन्त्रण (Q1–Q2 सम्झौता), नतिजामुखी लक्ष्य र प्रमुख प्रशासकीय अधिकृत (CAO) समीक्षा चक्र',
    badge: 'Red Book + साउन–पुस खरिद कार्यतालिका + ७-दिने मासिक SLA',
  },
};

export const ActionPlansPage: React.FC<{ standaloneMode?: StandaloneMode }> = ({ standaloneMode = 'all' }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear, fiscalYears } = useFiscalYear();
  const { user } = useAuth();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const palikaProvince = settings?.province || '';
  const palikaAddress = settings?.address || `${palikaName} कार्यपालिकाको कार्यालय`;
  const logoUrl =
    settings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png';
  const defaultFy = activeFiscalYear || currentFiscalYear?.name || '२०८३/०८४';
  const isCaoOrAdmin = ['super_admin', 'admin', 'cao', 'planning_officer'].includes(
    String(user?.role || '').toLowerCase()
  );

  const initialTab: ActiveTab =
    standaloneMode === 'procurement' ? 'procurement' : standaloneMode === 'reporting' ? 'monthly' : 'plans';
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  useEffect(() => {
    if (standaloneMode === 'plans') setActiveTab('plans');
    else if (standaloneMode === 'procurement') setActiveTab('procurement');
    else if (standaloneMode === 'reporting') {
      setActiveTab((prev) => (prev === 'quarterly' ? 'quarterly' : 'monthly'));
    }
  }, [standaloneMode]);
  const [selectedFY, setSelectedFY] = useState<string>(defaultFy);
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [planDisplayLimit, setPlanDisplayLimit] = useState<number>(80);
  const [freezeRiskOnly, setFreezeRiskOnly] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedQuarter, setSelectedQuarter] = useState<string>('all');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRedBookModal, setShowRedBookModal] = useState(false);
  const [showMonthlyModal, setShowMonthlyModal] = useState(false);
  const [showExcelPreviewModal, setShowExcelPreviewModal] = useState(false);
  const [excelFileObj, setExcelFileObj] = useState<File | null>(null);
  const [excelAmountUnit, setExcelAmountUnit] = useState<'npr' | 'thousand' | 'lakh'>('npr');
  const [excelQuarterSplit, setExcelQuarterSplit] = useState<'balanced' | 'equal'>('balanced');
  const [excelSyncRedBook, setExcelSyncRedBook] = useState<boolean>(true);
  const [excelDefaultContractBs, setExcelDefaultContractBs] = useState<string>('२०८३-०८-२५');
  const [excelParseResult, setExcelParseResult] = useState<ParseBudgetExcelResponse | null>(null);
  const [excelColumnMap, setExcelColumnMap] = useState<Record<string, number | null>>({});
  const [excelPreviewRows, setExcelPreviewRows] = useState<ParsedBudgetExcelRow[]>([]);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const excelInputRef = useRef<HTMLInputElement>(null);

  // Manual Plan Form State
  const [planForm, setPlanForm] = useState({
    branchName: 'पूर्वाधार विकास तथा इन्जिनियरिङ शाखा',
    subHeadNo: '',
    programTitle: '',
    sector: 'पूर्वाधार विकास',
    wardNumber: 1,
    measurableUnit: 'कि.मि.',
    annualPhysicalTarget: 1,
    annualBudgetNpr: 1000000,
    q1FinancialTarget: 150000,
    q2FinancialTarget: 350000,
    q3FinancialTarget: 350000,
    q4FinancialTarget: 150000,
    procurementMethod: 'users_committee',
    estimateTargetDateBs: '२०८१-०५-१५',
    tenderPublishDateBs: '२०८१-०६-१५',
    contractTargetDateBs: '२०८१-०८-२०',
    completionTargetDateBs: '२०८२-०२-३०',
    quarterFocus: 'Q2',
  });

  // Red Book Link Selection
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<string[]>([]);
  const [redBookBranch, setRedBookBranch] = useState('पूर्वाधार विकास तथा इन्जिनियरिङ शाखा');
  const [redBookContractBs, setRedBookContractBs] = useState('२०८१-०८-२५');
  const [redBookQuarterFocus, setRedBookQuarterFocus] = useState('Q2');
  const [redBookMethod, setRedBookMethod] = useState('users_committee');

  // Monthly Report Form State
  const [monthlyForm, setMonthlyForm] = useState({
    actionPlanId: '',
    branchName: 'पूर्वाधार विकास तथा इन्जिनियरिङ शाखा',
    monthNepali: 'मंसिर',
    physicalAchievedQty: 0,
    physicalProgressPercent: 25,
    monthlyExpenditureNpr: 0,
    cumulativeExpenditureNpr: 0,
    challengesFaced: '',
    correctiveActions: '',
    nextMonthPlan: '',
    submitImmediately: true,
  });

  // Executive Quarterly Decision Note
  const [execDecision, setExecDecision] = useState('');

  const { data: plansData, isLoading: isPlansLoading } = useQuery({
    queryKey: ['action-plans', tenantId, selectedFY, selectedBranch, freezeRiskOnly, searchTerm],
    queryFn: () =>
      actionPlansApi.listPlans({
        fiscalYear: selectedFY,
        branchName: selectedBranch !== 'all' ? selectedBranch : undefined,
        freezeRiskOnly,
        search: searchTerm || undefined,
      }),
  });

  const { data: unlinkedData } = useQuery({
    queryKey: ['action-plans-unlinked', tenantId, selectedFY],
    queryFn: () => actionPlansApi.getUnlinkedBudgets(selectedFY),
    enabled: showRedBookModal,
  });

  const { data: monthlyData, isLoading: isMonthlyLoading } = useQuery({
    queryKey: ['branch-monthly-reports', tenantId, selectedFY, selectedBranch, selectedQuarter],
    queryFn: () =>
      actionPlansApi.listMonthlyReports({
        fiscalYear: selectedFY,
        branchName: selectedBranch !== 'all' ? selectedBranch : undefined,
        quarter: selectedQuarter !== 'all' ? selectedQuarter : undefined,
      }),
  });

  const { data: rollupData, isLoading: isRollupLoading } = useQuery({
    queryKey: ['quarterly-rollup', tenantId, selectedFY, selectedQuarter, selectedBranch],
    queryFn: () =>
      actionPlansApi.getQuarterlyRollup({
        fiscalYear: selectedFY,
        quarter: selectedQuarter,
        branchName: selectedBranch !== 'all' ? selectedBranch : undefined,
      }),
    enabled: activeTab === 'quarterly',
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['action-plans'] });
    queryClient.invalidateQueries({ queryKey: ['action-plans-unlinked'] });
    queryClient.invalidateQueries({ queryKey: ['branch-monthly-reports'] });
    queryClient.invalidateQueries({ queryKey: ['quarterly-rollup'] });
  };

  const createPlanMutation = useMutation({
    mutationFn: (payload: Partial<ActionPlanItem>) => actionPlansApi.createPlan(payload),
    onSuccess: () => {
      invalidateAll();
      setShowCreateModal(false);
      setNotice({ type: 'success', text: 'नयाँ वार्षिक कार्ययोजना सफलतापूर्वक सुरक्षित गरियो।' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const fromBudgetMutation = useMutation({
    mutationFn: () =>
      actionPlansApi.createFromBudgets({
        budgetIds: selectedBudgetIds,
        branchName: redBookBranch,
        fiscalYear: selectedFY,
        quarterFocus: redBookQuarterFocus,
        contractTargetDateBs: redBookContractBs,
        procurementMethod: redBookMethod,
      }),
    onSuccess: (res) => {
      invalidateAll();
      setShowRedBookModal(false);
      setSelectedBudgetIds([]);
      setNotice({ type: 'success', text: `Red Book बाट ${res.createdCount} वटा कार्ययोजना सिर्जना गरियो।` });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const pushProcMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.pushToProcurement(id),
    onSuccess: (res) => {
      invalidateAll();
      setNotice({
        type: 'success',
        text: res.alreadyPushed
          ? 'यो खरिद योजना पहिले नै ई-बोलपत्र प्रणालीमा पठाइसकिएको छ।'
          : `ई-बोलपत्र (Procurement) मा सफलतापूर्वक पठाइयो (${res.procurementNo || ''})।`,
      });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const createMonthlyMutation = useMutation({
    mutationFn: () => actionPlansApi.createMonthlyReport({ ...monthlyForm, fiscalYear: selectedFY }),
    onSuccess: () => {
      invalidateAll();
      setShowMonthlyModal(false);
      setNotice({ type: 'success', text: 'शाखाको मासिक प्रगति प्रतिवेदन सुरक्षित गरियो।' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const submitMonthlyMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.submitMonthlyReport(id),
    onSuccess: () => {
      invalidateAll();
      setNotice({ type: 'success', text: 'प्रतिवेदन प्रमुख प्रशासकीय अधिकृत (CAO) समक्ष पेश गरियो।' });
    },
  });

  const caoReviewMutation = useMutation({
    mutationFn: ({ id, decision, caoRemarks }: { id: string; decision: 'approved' | 'revision_requested'; caoRemarks: string }) =>
      actionPlansApi.reviewMonthlyReportByCao(id, { decision, caoRemarks }),
    onSuccess: () => {
      invalidateAll();
      setNotice({ type: 'success', text: 'CAO समीक्षा निर्णय अद्यावधिक गरियो।' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const handleDownloadTemplate = () => {
    const headers = [
      'branchName',
      'subHeadNo',
      'programTitle',
      'sector',
      'wardNumber',
      'measurableUnit',
      'annualPhysicalTarget',
      'annualBudgetNpr',
      'procurementMethod',
      'estimateTargetDateBs',
      'tenderPublishDateBs',
      'contractTargetDateBs',
      'completionTargetDateBs',
      'quarterFocus',
    ];
    const sample = [
      selectedBranch !== 'all' ? selectedBranch : 'स्वास्थ्य शाखा',
      '22522-1',
      'सामुदायिक स्वास्थ्य शिविर तथा पोषण कार्यक्रम',
      'सामाजिक विकास',
      1,
      'पटक',
      12,
      600000,
      'direct',
      '२०८१-०५-१०',
      '२०८१-०५-२५',
      '२०८१-०६-१५',
      '२०८२-०२-१५',
      'Q1',
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ActionPlan_Template');
    XLSX.writeFile(wb, `ActionPlan_Branch_Template_${selectedFY.replace('/', '-')}.xlsx`);
  };

  const runExcelParse = async (
    file: File,
    unit: 'npr' | 'thousand' | 'lakh',
    colMap?: Record<string, number | null>
  ) => {
    setIsParsingExcel(true);
    try {
      const res = await actionPlansApi.parseBudgetExcel(file, unit, colMap);
      if (res.detectedFiscalYear) {
        setSelectedFY(res.detectedFiscalYear);
      }
      setExcelParseResult(res);
      setExcelColumnMap(res.suggestedMapping || {});
      setExcelPreviewRows(res.parsedItems || []);
      setShowExcelPreviewModal(true);
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.response?.data?.detail || err.message });
    } finally {
      setIsParsingExcel(false);
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setExcelFileObj(file);
    await runExcelParse(file, excelAmountUnit);
  };

  const importExcelRowsMutation = useMutation({
    mutationFn: () =>
      actionPlansApi.importBudgetRows({
        fiscalYear: selectedFY,
        quarterSplitMode: excelQuarterSplit,
        syncRedBook: excelSyncRedBook,
        defaultContractDateBs: excelDefaultContractBs,
        rows: excelPreviewRows,
      }),
    onSuccess: (res) => {
      invalidateAll();
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setShowExcelPreviewModal(false);
      setNotice({
        type: 'success',
        text: `आ.व. ${res.fiscalYear}: ${res.createdCount} नयाँ र ${res.updatedCount} अद्यावधिक कार्ययोजना (Red Book: ${res.budgetsCreated} नयाँ / ${res.budgetsUpdated} अद्यावधिक) सफलतापूर्वक सुरक्षित गरियो।`,
      });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const handleExportQuarterlyExcel = () => {
    if (!rollupData) return;
    const ws = XLSX.utils.json_to_sheet(rollupData.branches);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Quarterly_Progress');
    XLSX.writeFile(wb, `Quarterly_Report_${selectedFY.replace('/', '-')}_${selectedQuarter}.xlsx`);
  };

  const rawPlans = plansData?.items || [];
  const sectorOptions = Array.from(new Set(rawPlans.map((p) => p.sector).filter(Boolean)));
  const plans = selectedSector === 'all' ? rawPlans : rawPlans.filter((p) => p.sector === selectedSector);
  const visiblePlans = plans.slice(0, planDisplayLimit);
  const branches = plansData?.branches || [];
  const summary = plansData?.summary;
  const monthlyReports = monthlyData?.items || [];
  const sla = monthlyData?.slaSummary;
  const fyOptions = Array.from(new Set([defaultFy, ...(fiscalYears || []).map((f) => f.name)]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', paddingBottom: '3rem', color: '#0F172A' }}>
      {/* Hero Banner */}
      <div
        className="no-print"
        style={{
          background: 'linear-gradient(135deg, #0A2540 0%, #0F4C81 55%, #1E40AF 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '1.35rem 1.5rem',
          boxShadow: '0 10px 26px rgba(15, 76, 129, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
              <span style={{ backgroundColor: 'rgba(16, 185, 129, 0.22)', border: '1px solid rgba(16,185,129,0.5)', color: '#A7F3D0', padding: '0.16rem 0.6rem', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 800 }}>
                {MODE_TITLES[standaloneMode].badge}
              </span>
              <span style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#E2E8F0', padding: '0.16rem 0.6rem', borderRadius: '999px', fontSize: '0.73rem' }}>
                {palikaName}
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF' }}>
              {MODE_TITLES[standaloneMode].title}
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#CBD5E1' }}>
              {MODE_TITLES[standaloneMode].subtitle}
            </p>
            {standaloneMode !== 'all' && (
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                <button type="button" onClick={() => navigate('/app/action-plans')} style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.3)', backgroundColor: standaloneMode === 'plans' ? '#FFFFFF' : 'rgba(255,255,255,0.12)', color: standaloneMode === 'plans' ? '#0F4C81' : '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                  वार्षिक कार्ययोजना
                </button>
                <button type="button" onClick={() => navigate('/app/procurement-plan')} style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.3)', backgroundColor: standaloneMode === 'procurement' ? '#FFFFFF' : 'rgba(255,255,255,0.12)', color: standaloneMode === 'procurement' ? '#0F4C81' : '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                  वार्षिक खरिद योजना
                </button>
                <button type="button" onClick={() => navigate('/app/branch-progress')} style={{ padding: '0.3rem 0.7rem', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.3)', backgroundColor: standaloneMode === 'reporting' ? '#FFFFFF' : 'rgba(255,255,255,0.12)', color: standaloneMode === 'reporting' ? '#0F4C81' : '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}>
                  मासिक / त्रैमासिक प्रगति
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={selectedFY}
              onChange={(e) => setSelectedFY(e.target.value)}
              style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.12)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem' }}
            >
              {fyOptions.map((fy) => (
                <option key={fy} value={fy} style={{ color: '#0F172A' }}>आ.व. {fy}</option>
              ))}
            </select>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.12)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', maxWidth: '220px' }}
            >
              <option value="all" style={{ color: '#0F172A' }}>सबै शाखाहरू</option>
              {branches.map((b) => (
                <option key={b} value={b} style={{ color: '#0F172A' }}>{b}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Snapshot Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.6rem', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', padding: '0.65rem 0.9rem', fontSize: '0.78rem' }}>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.68rem' }}>कुल कार्ययोजना र बजेट</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{summary?.totalPlans ?? 0} वटा • {formatNpr(summary?.totalBudgetNpr ?? 0)}</div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.68rem' }}>साउन–पुस (Q1/Q2) समयबद्ध</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#6EE7B7' }}>{summary?.q1Q2TimelyCount ?? 0} कार्यक्रम</div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.68rem' }}>बजेट फ्रिज जोखिम Alert</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: (summary?.freezeRiskCount ?? 0) > 0 ? '#FCA5A5' : '#A7F3D0' }}>
              {summary?.freezeRiskCount ?? 0} कार्यक्रम
            </div>
          </div>
          <div>
            <div style={{ color: '#CBD5E1', fontSize: '0.68rem' }}>मासिक ७-दिने SLA (On-Time)</div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FDE68A' }}>
              {sla?.onTimeCount ?? 0} / {sla?.totalReports ?? 0} (CAO बाँकी: {sla?.pendingCaoReviewCount ?? 0})
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className="no-print"
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            border: `1px solid ${notice.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
            backgroundColor: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            color: notice.type === 'success' ? '#166534' : '#991B1B',
            fontWeight: 700,
            fontSize: '0.84rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}><X size={16} /></button>
        </div>
      )}

      {/* Balanced Tab Dock (All mode shows 2x2; Reporting standalone shows Monthly + Quarterly 2-tab switch) */}
      {(standaloneMode === 'all' || standaloneMode === 'reporting') && (
      <div className="no-print" style={{ ...cardStyle, padding: '0.65rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
        {(standaloneMode === 'reporting'
          ? [
              { id: 'monthly' as ActiveTab, label: '१. शाखा मासिक प्रतिवेदन (७-दिने म्याद र CAO समीक्षा)', icon: Clock },
              { id: 'quarterly' as ActiveTab, label: '२. त्रैमासिक / चौमासिक प्रतिवेदन (Rollup र Print)', icon: Printer },
            ]
          : [
              { id: 'plans' as ActiveTab, label: '१. Red Book वार्षिक कार्ययोजना (Q1–Q4 र नतिजा लक्ष्य)', icon: ClipboardList },
              { id: 'procurement' as ActiveTab, label: '२. वार्षिक खरिद योजना (साउन–पुस टाइमलाइन र टेन्डर)', icon: ShoppingCart },
              { id: 'monthly' as ActiveTab, label: '३. शाखा मासिक प्रतिवेदन (७-दिने म्याद र CAO समीक्षा)', icon: Clock },
              { id: 'quarterly' as ActiveTab, label: '४. त्रैमासिक / चौमासिक प्रतिवेदन (Rollup र Print)', icon: Printer },
            ]
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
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
              }}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
      )}

      {/* TAB 1: RED BOOK ANNUAL ACTION PLAN */}
      {activeTab === 'plans' && (
        <div style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '9px', top: '10px', color: '#64748B' }} />
                <input
                  type="text"
                  placeholder="कार्यक्रम वा उपशीर्षक खोज्नुहोस्..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '1.85rem', width: '230px' }}
                />
              </div>
              <select
                value={selectedSector}
                onChange={(e) => {
                  setSelectedSector(e.target.value);
                  setPlanDisplayLimit(80);
                }}
                style={{ ...inputStyle, width: '215px' }}
              >
                <option value="all">सबै क्षेत्रहरू ({rawPlans.length})</option>
                {sectorOptions.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, color: '#B91C1C', cursor: 'pointer' }}>
                <input type="checkbox" checked={freezeRiskOnly} onChange={(e) => setFreezeRiskOnly(e.target.checked)} />
                फ्रिज जोखिम मात्र
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" onClick={handleDownloadTemplate} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                <Download size={14} /> Excel टेम्प्लेट
              </button>
              <button type="button" onClick={() => excelInputRef.current?.click()} disabled={isParsingExcel} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.8rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                <Upload size={14} /> {isParsingExcel ? 'पढिँदैछ...' : 'Red Book / SuTRA (.xls/.xlsx) अपलोड'}
              </button>
              <input ref={excelInputRef} type="file" accept=".xlsx,.xlsm,.xls,.csv,.htm,.html" onChange={handleExcelUpload} style={{ display: 'none' }} />
              <button type="button" onClick={() => setShowRedBookModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                <RefreshCw size={14} /> Red Book बाट तान्नुहोस्
              </button>
              <button type="button" onClick={() => setShowCreateModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                <Plus size={15} /> नयाँ कार्ययोजना
              </button>
            </div>
          </div>

          {isPlansLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>कार्ययोजना लोड हुँदैछ...</div>
          ) : plans.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
              यस आ.व. का लागि कार्ययोजना प्रविष्ट गरिएको छैन। &ldquo;Red Book बाट तान्नुहोस्&rdquo; वा &ldquo;नयाँ कार्ययोजना&rdquo; बाट सुरु गर्नुहोस्।
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem' }}>कार्यक्रम र शाखा</th>
                    <th style={{ padding: '0.6rem' }}>नतिजा लक्ष्य (Measurable)</th>
                    <th style={{ padding: '0.6rem', textAlign: 'right' }}>Red Book बजेट</th>
                    <th style={{ padding: '0.6rem' }}>त्रैमासिक लक्ष (Q1–Q4)</th>
                    <th style={{ padding: '0.6rem' }}>समयसीमा / जोखिम</th>
                    <th style={{ padding: '0.6rem', textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePlans.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.6rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{p.programTitle}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                          {p.branchName} • क्षेत्र: {p.sector} • कोड: {p.subHeadNo || '-'} {p.wardNumber > 0 ? `• वडा ${p.wardNumber}` : ''}
                        </div>
                        {p.remarks && (
                          <div style={{ fontSize: '0.66rem', color: '#64748B', marginTop: '0.1rem' }}>
                            {p.remarks}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem', fontWeight: 700, color: '#0F4C81' }}>
                        {p.annualPhysicalTarget} {p.measurableUnit}
                      </td>
                      <td style={{ padding: '0.6rem', textAlign: 'right', fontWeight: 700 }}>
                        {formatNpr(p.annualBudgetNpr)}
                      </td>
                      <td style={{ padding: '0.6rem', fontSize: '0.7rem', color: '#475569' }}>
                        <div>भौतिक: Q1 {p.q1PhysicalTarget} • Q2 {p.q2PhysicalTarget} • Q3 {p.q3PhysicalTarget} • Q4 {p.q4PhysicalTarget}</div>
                        <div style={{ color: '#0F4C81', marginTop: '0.12rem' }}>
                          वित्तीय: Q1 {formatNpr(p.q1FinancialTarget)} • Q2 {formatNpr(p.q2FinancialTarget)} • Q3 {formatNpr(p.q3FinancialTarget)} • Q4 {formatNpr(p.q4FinancialTarget)}
                        </div>
                      </td>
                      <td style={{ padding: '0.6rem' }}>
                        {p.freezeRiskFlag ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.16rem 0.5rem', borderRadius: '999px', backgroundColor: '#FEE2E2', color: '#991B1B', fontWeight: 800, fontSize: '0.7rem' }}>
                            <AlertTriangle size={12} /> फ्रिज जोखिम ({p.quarterFocus})
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.16rem 0.5rem', borderRadius: '999px', backgroundColor: '#DCFCE7', color: '#166534', fontWeight: 800, fontSize: '0.7rem' }}>
                            <CheckCircle2 size={12} /> समयबद्ध ({p.quarterFocus})
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={async () => {
                            await actionPlansApi.deletePlan(p.id);
                            invalidateAll();
                          }}
                          style={{ padding: '0.28rem 0.45rem', borderRadius: '6px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {plans.length > visiblePlans.length && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', padding: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ fontSize: '0.78rem', color: '#64748B', alignSelf: 'center' }}>
                    {visiblePlans.length} / {plans.length} कार्यक्रम देखाइएको
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlanDisplayLimit((n) => n + 150)}
                    style={{ padding: '0.4rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    थप १५० देखाउनुहोस्
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanDisplayLimit(plans.length)}
                    style={{ padding: '0.4rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    सबै ({plans.length}) देखाउनुहोस्
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ANNUAL PROCUREMENT PLAN */}
      {activeTab === 'procurement' && (
        <div style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
              वार्षिक खरिद योजना (Annual Procurement Plan — साउन–पुस लक्ष्य)
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#64748B' }}>
              पुस मसान्तभित्रै लागत अनुमान, बोलपत्र/दरभाउपत्र र सम्झौता सम्पन्न गर्ने कार्यतालिका तथा ई-बोलपत्र सिङ्क:
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.65rem' }}>
              <input
                type="text"
                placeholder="खरिद कार्यक्रम खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, width: '220px' }}
              />
              <select
                value={selectedSector}
                onChange={(e) => {
                  setSelectedSector(e.target.value);
                  setPlanDisplayLimit(80);
                }}
                style={{ ...inputStyle, width: '215px' }}
              >
                <option value="all">सबै क्षेत्रहरू ({rawPlans.length})</option>
                {sectorOptions.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 700, color: '#B91C1C', cursor: 'pointer' }}>
                <input type="checkbox" checked={freezeRiskOnly} onChange={(e) => setFreezeRiskOnly(e.target.checked)} />
                फ्रिज जोखिम मात्र
              </label>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem' }}>कार्यक्रम / योजना</th>
                  <th style={{ padding: '0.6rem' }}>खरिद विधि</th>
                  <th style={{ padding: '0.6rem' }}>अनुमान / सूचना मिति</th>
                  <th style={{ padding: '0.6rem' }}>सम्झौता लक्ष्य (वि.सं.)</th>
                  <th style={{ padding: '0.6rem' }}>बजेट फ्रिज जाँच</th>
                  <th style={{ padding: '0.6rem', textAlign: 'right' }}>ई-बोलपत्र सिङ्क</th>
                </tr>
              </thead>
              <tbody>
                {visiblePlans.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>कुनै खरिद योजना प्रविष्ट छैन।</td></tr>
                ) : (
                  visiblePlans.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.6rem' }}>
                        <div style={{ fontWeight: 700 }}>{p.programTitle}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{p.branchName} • {formatNpr(p.annualBudgetNpr)}</div>
                      </td>
                      <td style={{ padding: '0.6rem', fontWeight: 600 }}>
                        {PROCUREMENT_METHOD_LABELS[p.procurementMethod] || p.procurementMethod}
                      </td>
                      <td style={{ padding: '0.6rem', fontSize: '0.74rem' }}>
                        अनुमान: {p.estimateTargetDateBs || '-'} <br /> सूचना: {p.tenderPublishDateBs || '-'}
                      </td>
                      <td style={{ padding: '0.6rem', fontWeight: 700 }}>
                        {p.contractTargetDateBs || '-'} <br />
                        <span style={{ fontSize: '0.7rem', color: '#64748B' }}>सम्पन्न: {p.completionTargetDateBs || '-'}</span>
                      </td>
                      <td style={{ padding: '0.6rem' }}>
                        {p.freezeRiskFlag ? (
                          <span style={{ color: '#DC2626', fontWeight: 800, fontSize: '0.74rem' }}>पुसपछि (फ्रिज जोखिम)</span>
                        ) : (
                          <span style={{ color: '#059669', fontWeight: 800, fontSize: '0.74rem' }}>साउन–पुस लक्ष्य (सुरक्षित)</span>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem', textAlign: 'right' }}>
                        {p.pushedProcurementId ? (
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, backgroundColor: '#DCFCE7', color: '#166534', padding: '0.22rem 0.55rem', borderRadius: '999px' }}>
                            ✓ टेन्डर सिङ्क भएको
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={pushProcMutation.isPending}
                            onClick={() => pushProcMutation.mutate(p.id)}
                            style={{ padding: '0.35rem 0.7rem', borderRadius: '7px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}
                          >
                            खरिदमा पठाउनुहोस्
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {plans.length > visiblePlans.length && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', padding: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '0.78rem', color: '#64748B', alignSelf: 'center' }}>
                  {visiblePlans.length} / {plans.length} देखाइएको
                </span>
                <button type="button" onClick={() => setPlanDisplayLimit((n) => n + 150)} style={{ padding: '0.4rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}>
                  थप १५० देखाउनुहोस्
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BRANCH MONTHLY PROGRESS REPORTS (7-DAY SLA & CAO REVIEW) */}
      {activeTab === 'monthly' && (
        <div style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                शाखागत मासिक प्रगति प्रतिवेदन (महिना सकिएको ७ दिनभित्र CAO समक्ष पेश)
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                समयमै पेश: {sla?.onTimeCount ?? 0} • म्याद नाघेको: {sla?.overdueCount ?? 0} • स्वीकृत: {sla?.approvedCount ?? 0}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMonthlyModal(true)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.52rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
            >
              <Plus size={16} /> मासिक प्रगति पेश गर्नुहोस्
            </button>
          </div>

          {isMonthlyLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>मासिक प्रतिवेदन लोड हुँदैछ...</div>
          ) : monthlyReports.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B' }}>
              यस अवधिमा मासिक प्रगति प्रतिवेदन दर्ता भएको छैन।
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem' }}>शाखा / महिना (त्रैमास)</th>
                    <th style={{ padding: '0.6rem' }}>भौतिक प्रगति</th>
                    <th style={{ padding: '0.6rem', textAlign: 'right' }}>मासिक खर्च</th>
                    <th style={{ padding: '0.6rem' }}>७-दिने SLA म्याद</th>
                    <th style={{ padding: '0.6rem' }}>CAO समीक्षा अवस्था</th>
                    <th style={{ padding: '0.6rem', textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyReports.map((r: BranchMonthlyReportItem) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.6rem' }}>
                        <div style={{ fontWeight: 700 }}>{r.branchName}</div>
                        <div style={{ fontSize: '0.72rem', color: '#0F4C81', fontWeight: 700 }}>
                          {r.monthNepali} ({r.quarter}) • आ.व. {r.fiscalYear}
                        </div>
                      </td>
                      <td style={{ padding: '0.6rem' }}>
                        <strong>{r.physicalProgressPercent}%</strong> ({r.physicalAchievedQty} उपलब्धि)
                        {r.challengesFaced && <div style={{ fontSize: '0.7rem', color: '#64748B' }}>समस्या: {r.challengesFaced}</div>}
                      </td>
                      <td style={{ padding: '0.6rem', textAlign: 'right', fontWeight: 700 }}>{formatNpr(r.monthlyExpenditureNpr)}</td>
                      <td style={{ padding: '0.6rem' }}>
                        {r.isOnTime === true ? (
                          <span style={{ padding: '0.15rem 0.5rem', borderRadius: '999px', backgroundColor: '#DCFCE7', color: '#166534', fontWeight: 800, fontSize: '0.7rem' }}>
                            समयमै (७ दिनभित्र)
                          </span>
                        ) : r.isOnTime === false ? (
                          <span style={{ padding: '0.15rem 0.5rem', borderRadius: '999px', backgroundColor: '#FEE2E2', color: '#991B1B', fontWeight: 800, fontSize: '0.7rem' }}>
                            म्याद नाघेको (Overdue)
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: '#64748B' }}>ड्राफ्ट</span>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.75rem', color: r.caoReviewStatus === 'approved' ? '#059669' : r.caoReviewStatus === 'revision_requested' ? '#DC2626' : '#D97706' }}>
                          {r.caoReviewStatus === 'approved' ? '✓ CAO स्वीकृत' : r.caoReviewStatus === 'revision_requested' ? '↩ सुधारका लागि फिर्ता' : r.caoReviewStatus === 'submitted' ? '⏳ CAO समीक्षामा' : 'ड्राफ्ट'}
                        </span>
                        {r.caoRemarks && <div style={{ fontSize: '0.7rem', color: '#475569' }}>{r.caoRemarks}</div>}
                      </td>
                      <td style={{ padding: '0.6rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {r.caoReviewStatus === 'draft' && (
                          <button
                            type="button"
                            onClick={() => submitMonthlyMutation.mutate(r.id)}
                            style={{ padding: '0.3rem 0.6rem', borderRadius: '6px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}
                          >
                            <Send size={12} style={{ verticalAlign: 'middle' }} /> पेश गर्नुहोस्
                          </button>
                        )}
                        {isCaoOrAdmin && r.caoReviewStatus === 'submitted' && (
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => caoReviewMutation.mutate({ id: r.id, decision: 'approved', caoRemarks: 'प्रमुख प्रशासकीय अधिकृतद्वारा स्वीकृत' })}
                              style={{ padding: '0.28rem 0.55rem', borderRadius: '6px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer' }}
                            >
                              स्वीकृत
                            </button>
                            <button
                              type="button"
                              onClick={() => caoReviewMutation.mutate({ id: r.id, decision: 'revision_requested', caoRemarks: 'थप विवरण सहित पुनः पेश गर्नुहोस्' })}
                              style={{ padding: '0.28rem 0.55rem', borderRadius: '6px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer' }}
                            >
                              फिर्ता
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {plans.length > visiblePlans.length && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', padding: '0.85rem', borderTop: '1px solid #E2E8F0' }}>
                  <span style={{ fontSize: '0.78rem', color: '#64748B', alignSelf: 'center' }}>
                    {visiblePlans.length} / {plans.length} कार्यक्रम देखाइएको
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlanDisplayLimit((n) => n + 150)}
                    style={{ padding: '0.4rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    थप १५० देखाउनुहोस्
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanDisplayLimit(plans.length)}
                    style={{ padding: '0.4rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    सबै ({plans.length}) देखाउनुहोस्
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: QUARTERLY / TRIMESTER EXECUTIVE ROLLUP & PRINT */}
      {activeTab === 'quarterly' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="no-print" style={{ ...cardStyle, padding: '1rem 1.2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'समग्र वार्षिक' },
                { id: 'Q1', label: 'प्रथम त्रैमास (साउन–असोज)' },
                { id: 'Q2', label: 'दोस्रो त्रैमास (कार्तिक–पुस)' },
                { id: 'Q3', label: 'तेस्रो त्रैमास (माघ–चैत)' },
                { id: 'Q4', label: 'चौथो त्रैमास (बैशाख–असार)' },
              ].map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuarter(q.id)}
                  style={{
                    padding: '0.45rem 0.8rem',
                    borderRadius: '8px',
                    border: selectedQuarter === q.id ? 'none' : '1px solid #CBD5E1',
                    backgroundColor: selectedQuarter === q.id ? '#0F4C81' : '#F8FAFC',
                    color: selectedQuarter === q.id ? '#FFFFFF' : '#1E293B',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  {q.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={handleExportQuarterlyExcel} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <FileSpreadsheet size={15} /> Excel डाउनलोड
              </button>
              <button type="button" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <Printer size={15} /> प्रिन्ट / PDF
              </button>
            </div>
          </div>

          <div style={{ ...cardStyle, padding: '1.8rem', borderTop: '6px solid #0F4C81' }}>
            {isRollupLoading || !rollupData ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>त्रैमासिक प्रगति संश्लेषण हुँदैछ...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Dynamic Letterhead */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2.5px solid #0F4C81', paddingBottom: '0.9rem', gap: '1rem' }}>
                  <img src={logoUrl} alt={palikaName} style={{ width: '68px', height: '68px', objectFit: 'contain' }} />
                  <div style={{ textAlign: 'center', flex: 1 }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#B91C1C' }}>स्थानीय सरकार • {palikaProvince}</div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0F4C81', margin: '0.1rem 0' }}>{palikaName}</h2>
                    <div style={{ fontSize: '0.78rem', color: '#475569' }}>{palikaAddress}</div>
                    <div style={{ marginTop: '0.4rem', display: 'inline-block', backgroundColor: '#EFF6FF', color: '#0F4C81', padding: '0.22rem 0.85rem', borderRadius: '999px', fontWeight: 800, fontSize: '0.84rem' }}>
                      {rollupData.quarter === 'all' ? 'वार्षिक' : rollupData.quarter} शाखागत प्रगति तथा वित्तीय समीक्षा प्रतिवेदन (आ.व. {rollupData.fiscalYear})
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#475569' }}>
                    <div><strong>मिति (वि.सं.):</strong> {getNepalTodayBs()}</div>
                    <div><strong>स्वीकृत मासिक:</strong> {rollupData.totals.approvedReportsCount}</div>
                  </div>
                </div>

                {/* Branch Rollup Table */}
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem' }}>शाखा नाम</th>
                      <th style={{ padding: '0.55rem', textAlign: 'center' }}>योजना संख्या</th>
                      <th style={{ padding: '0.55rem', textAlign: 'right' }}>त्रैमासिक लक्ष्य (रु.)</th>
                      <th style={{ padding: '0.55rem', textAlign: 'right' }}>यथार्थ खर्च (रु.)</th>
                      <th style={{ padding: '0.55rem', textAlign: 'center' }}>वित्तीय %</th>
                      <th style={{ padding: '0.55rem', textAlign: 'center' }}>औसत भौतिक %</th>
                      <th style={{ padding: '0.55rem', textAlign: 'center' }}>७-दिने समयबद्ध</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rollupData.branches.length === 0 ? (
                      <tr><td colSpan={7} style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B' }}>यस त्रैमासको शाखागत विवरण उपलब्ध छैन।</td></tr>
                    ) : (
                      rollupData.branches.map((b) => (
                        <tr key={b.branchName} style={{ borderBottom: '1px solid #E2E8F0' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 700 }}>{b.branchName}</td>
                          <td style={{ padding: '0.55rem', textAlign: 'center' }}>{b.planCount}</td>
                          <td style={{ padding: '0.55rem', textAlign: 'right' }}>{b.quarterlyTargetNpr.toLocaleString()}</td>
                          <td style={{ padding: '0.55rem', textAlign: 'right', fontWeight: 700, color: '#059669' }}>{b.reportedExpenditureNpr.toLocaleString()}</td>
                          <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 700 }}>{b.financialProgressPercent}%</td>
                          <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 700, color: '#0F4C81' }}>{b.avgPhysicalProgressPercent}%</td>
                          <td style={{ padding: '0.55rem', textAlign: 'center' }}>{b.onTimeReportsCount} / {b.monthlyReportsCount}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {isCaoOrAdmin && (
                  <div className="no-print" style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', backgroundColor: '#F8FAFC', padding: '0.85rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <input
                      type="text"
                      placeholder="कार्यपालिका वा मन्त्रालय पठाउने निर्णय/टिप्पणी लेख्नुहोस्..."
                      value={execDecision}
                      onChange={(e) => setExecDecision(e.target.value)}
                      style={{ ...inputStyle, flex: 1 }}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await actionPlansApi.saveQuarterlyExecutiveReport({
                          fiscalYear: selectedFY,
                          quarter: selectedQuarter,
                          executiveDecision: execDecision,
                        });
                        setExecDecision('');
                        setNotice({ type: 'success', text: 'त्रैमासिक कार्यपालिका प्रतिवेदन अभिलेख सुरक्षित गरियो।' });
                      }}
                      style={{ padding: '0.52rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      कार्यपालिका प्रतिवेदन अभिलेख सेभ
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CREATE ACTION PLAN */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '680px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>नयाँ नतिजामुखी कार्ययोजना तथा खरिद तालिका</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>कार्यक्रम / योजनाको नाम*</label>
                <input type="text" value={planForm.programTitle} onChange={(e) => setPlanForm({ ...planForm, programTitle: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा*</label>
                <select value={planForm.branchName} onChange={(e) => setPlanForm({ ...planForm, branchName: e.target.value })} style={inputStyle}>
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Red Book उपशीर्षक कोड</label>
                <input type="text" value={planForm.subHeadNo} onChange={(e) => setPlanForm({ ...planForm, subHeadNo: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>नतिजा एकाइ (उदा: कि.मि./जना)*</label>
                <input type="text" value={planForm.measurableUnit} onChange={(e) => setPlanForm({ ...planForm, measurableUnit: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>वार्षिक भौतिक लक्ष्य*</label>
                <input type="number" value={planForm.annualPhysicalTarget} onChange={(e) => setPlanForm({ ...planForm, annualPhysicalTarget: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>वार्षिक बजेट (रु.)*</label>
                <input type="number" value={planForm.annualBudgetNpr} onChange={(e) => setPlanForm({ ...planForm, annualBudgetNpr: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>खरिद विधि</label>
                <select value={planForm.procurementMethod} onChange={(e) => setPlanForm({ ...planForm, procurementMethod: e.target.value })} style={inputStyle}>
                  {Object.entries(PROCUREMENT_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>सम्झौता लक्ष्य मिति (वि.सं. — पुसभित्र उत्तम)</label>
                <input type="text" value={planForm.contractTargetDateBs} onChange={(e) => setPlanForm({ ...planForm, contractTargetDateBs: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>लक्षित खरिद त्रैमास</label>
                <select value={planForm.quarterFocus} onChange={(e) => setPlanForm({ ...planForm, quarterFocus: e.target.value })} style={inputStyle}>
                  <option value="Q1">Q1 (साउन–असोज)</option>
                  <option value="Q2">Q2 (कार्तिक–पुस)</option>
                  <option value="Q3">Q3 (माघ–चैत)</option>
                  <option value="Q4">Q4 (बैशाख–असार)</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>रद्द</button>
              <button
                type="button"
                disabled={createPlanMutation.isPending}
                onClick={() => createPlanMutation.mutate({ ...planForm, fiscalYear: selectedFY })}
                style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PULL FROM RED BOOK BUDGET */}
      {showRedBookModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '720px', padding: '1.35rem', maxHeight: '88vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>Red Book (SuTRA बजेट) बाट कार्ययोजनामा तान्नुहोस् ({unlinkedData?.totalUnlinked ?? 0})</h3>
              <button type="button" onClick={() => setShowRedBookModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा</label>
                <select value={redBookBranch} onChange={(e) => setRedBookBranch(e.target.value)} style={inputStyle}>
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>खरिद विधि</label>
                <select value={redBookMethod} onChange={(e) => setRedBookMethod(e.target.value)} style={inputStyle}>
                  {Object.entries(PROCUREMENT_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>सम्झौता मिति (वि.सं.)</label>
                <input type="text" value={redBookContractBs} onChange={(e) => setRedBookContractBs(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>त्रैमास</label>
                <select value={redBookQuarterFocus} onChange={(e) => setRedBookQuarterFocus(e.target.value)} style={inputStyle}>
                  <option value="Q1">Q1 (साउन–असोज)</option>
                  <option value="Q2">Q2 (कार्तिक–पुस)</option>
                  <option value="Q3">Q3 (माघ–चैत)</option>
                  <option value="Q4">Q4 (बैशाख–असार)</option>
                </select>
              </div>
            </div>
            <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
              {!(unlinkedData?.items?.length) ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B' }}>यस आ.व. मा लिङ्क गर्न बाँकी बजेट शीर्षक भेटिएन।</div>
              ) : (
                unlinkedData.items.map((b: any) => (
                  <label key={b.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.55rem 0.75rem', borderBottom: '1px solid #F1F5F9', cursor: 'pointer', fontSize: '0.8rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedBudgetIds.includes(String(b.id))}
                        onChange={(e) => {
                          const id = String(b.id);
                          setSelectedBudgetIds((prev) => (e.target.checked ? [...prev, id] : prev.filter((x) => x !== id)));
                        }}
                      />
                      <strong>{b.title}</strong> ({b.subHeadNo || '-'})
                    </span>
                    <span style={{ fontWeight: 700, color: '#059669' }}>{formatNpr(b.allocatedAmount)}</span>
                  </label>
                ))
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowRedBookModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>बन्द गर्नुहोस्</button>
              <button
                type="button"
                disabled={selectedBudgetIds.length === 0 || fromBudgetMutation.isPending}
                onClick={() => fromBudgetMutation.mutate()}
                style={{ padding: '0.5rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                चयन गरिएका ({selectedBudgetIds.length}) तान्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUBMIT MONTHLY BRANCH REPORT */}
      {showMonthlyModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '620px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>शाखा मासिक प्रगति प्रतिवेदन (CAO समक्ष ७-दिने म्याद)</h3>
              <button type="button" onClick={() => setShowMonthlyModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा*</label>
                <select value={monthlyForm.branchName} onChange={(e) => setMonthlyForm({ ...monthlyForm, branchName: e.target.value })} style={inputStyle}>
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>महिना*</label>
                <select value={monthlyForm.monthNepali} onChange={(e) => setMonthlyForm({ ...monthlyForm, monthNepali: e.target.value })} style={inputStyle}>
                  {NEPALI_MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>सम्बन्धित कार्ययोजना (ऐच्छिक)</label>
                <select value={monthlyForm.actionPlanId} onChange={(e) => setMonthlyForm({ ...monthlyForm, actionPlanId: e.target.value })} style={inputStyle}>
                  <option value="">समग्र शाखा प्रगति / कुनै विशेष योजना</option>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.programTitle}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>भौतिक उपलब्धि परिमाण</label>
                <input type="number" step="any" value={monthlyForm.physicalAchievedQty} onChange={(e) => setMonthlyForm({ ...monthlyForm, physicalAchievedQty: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>भौतिक प्रगति (%)*</label>
                <input type="number" min="0" max="100" value={monthlyForm.physicalProgressPercent} onChange={(e) => setMonthlyForm({ ...monthlyForm, physicalProgressPercent: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>यस महिनाको वित्तीय खर्च (रु.)</label>
                <input type="number" min="0" value={monthlyForm.monthlyExpenditureNpr} onChange={(e) => setMonthlyForm({ ...monthlyForm, monthlyExpenditureNpr: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>समस्या तथा अवरोधहरू</label>
                <textarea rows={2} value={monthlyForm.challengesFaced} onChange={(e) => setMonthlyForm({ ...monthlyForm, challengesFaced: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>समाधानका उपाय / आगामी योजना</label>
                <textarea rows={2} value={monthlyForm.correctiveActions} onChange={(e) => setMonthlyForm({ ...monthlyForm, correctiveActions: e.target.value })} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowMonthlyModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>रद्द</button>
              <button
                type="button"
                disabled={createMonthlyMutation.isPending}
                onClick={() => createMonthlyMutation.mutate()}
                style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                CAO समक्ष पेश गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SMART RED BOOK / SUTRA EXCEL PREVIEW & COLUMN MAPPER */}
      {showExcelPreviewModal && excelParseResult && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1350, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '1020px', padding: '1.35rem', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
                  Red Book / क्षेत्रगत बजेट Excel प्रिभ्यु र स्तम्भ म्यापिङ (आ.व. {selectedFY})
                </h3>
                <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                  फाइल: <strong>{excelParseResult.fileName}</strong> • ढाँचा: <code>{excelParseResult.detectedFormat}</code> • कुल हरफ: {excelParseResult.totalRawRows} • भेटिएका कार्यक्रम: <strong>{excelPreviewRows.length}</strong>
                </div>
              </div>
              <button type="button" onClick={() => setShowExcelPreviewModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {excelParseResult.warnings.length > 0 && (
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: '10px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', fontSize: '0.82rem', fontWeight: 700 }}>
                {excelParseResult.warnings.map((w, idx) => (
                  <div key={idx}>{w}</div>
                ))}
                {excelParseResult.detectedBannerText && (
                  <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: '#7F1D1D', fontWeight: 600 }}>
                    फाइलभित्र देखिएको शीर्षक: {excelParseResult.detectedBannerText}
                  </div>
                )}
              </div>
            )}

            {/* Column Mapper & Import Options */}
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F4C81' }}>
                १. फाइलका स्तम्भ (Columns) र आयात विकल्प मिलाउनुहोस्:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.55rem' }}>
                {[
                  { key: 'programCol', label: 'कार्यक्रम / योजनाको नाम*' },
                  { key: 'budgetCol', label: 'विनियोजित बजेट (रकम)*' },
                  { key: 'sectorCol', label: 'क्षेत्र (Sector)' },
                  { key: 'subHeadCol', label: 'उपशीर्षक / कोड नं.' },
                  { key: 'branchCol', label: 'शाखा' },
                  { key: 'wardCol', label: 'वडा नं.' },
                  { key: 'unitCol', label: 'मापन एकाइ' },
                  { key: 'targetCol', label: 'वार्षिक लक्ष्य परिमाण' },
                ].map((f) => (
                  <div key={f.key}>
                    <label style={labelStyle}>{f.label}</label>
                    <select
                      value={excelColumnMap[f.key] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : Number(e.target.value);
                        const nextMap = { ...excelColumnMap, [f.key]: val };
                        setExcelColumnMap(nextMap);
                        if (excelFileObj) {
                          runExcelParse(excelFileObj, excelAmountUnit, nextMap);
                        }
                      }}
                      style={inputStyle}
                    >
                      <option value="">-- स्वचालित / नछानिएको --</option>
                      {excelParseResult.columns.map((c) => (
                        <option key={c.index} value={c.index}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'center', paddingTop: '0.35rem', borderTop: '1px solid #E2E8F0' }}>
                <div>
                  <label style={labelStyle}>रकम एकाइ</label>
                  <select
                    value={excelAmountUnit}
                    onChange={(e) => {
                      const u = e.target.value as 'npr' | 'thousand' | 'lakh';
                      setExcelAmountUnit(u);
                      if (excelFileObj) runExcelParse(excelFileObj, u, excelColumnMap);
                    }}
                    style={{ ...inputStyle, width: '165px' }}
                  >
                    <option value="npr">रु. (Exact NPR)</option>
                    <option value="thousand">हजार रु. (x १,०००)</option>
                    <option value="lakh">लाख रु. (x १,००,०००)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>त्रैमासिक बाँडफाँट (Q1–Q4)</label>
                  <select value={excelQuarterSplit} onChange={(e) => setExcelQuarterSplit(e.target.value as 'balanced' | 'equal')} style={{ ...inputStyle, width: '215px' }}>
                    <option value="balanced">साउन–पुस केन्द्रित (15/35/35/15%)</option>
                    <option value="equal">समान त्रैमासिक (25/25/25/25%)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>लक्ष्य सम्झौता मिति (BS)</label>
                  <input type="text" value={excelDefaultContractBs} onChange={(e) => setExcelDefaultContractBs(e.target.value)} style={{ ...inputStyle, width: '140px' }} />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#065F46', marginTop: '1rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={excelSyncRedBook} onChange={(e) => setExcelSyncRedBook(e.target.checked)} />
                  Red Book बजेट तालिकामा पनि स्वतः सिङ्क गर्नुहोस्
                </label>
              </div>
            </div>

            {/* Preview Table */}
            {excelPreviewRows.length > 0 && (
              <div style={{ overflowX: 'auto', maxHeight: '300px', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                  <thead style={{ position: 'sticky', top: 0, backgroundColor: '#F1F5F9' }}>
                    <tr>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>क्र.सं./कोड</th>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>कार्यक्रम / योजना</th>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>क्षेत्र र शाखा / स्रोत</th>
                      <th style={{ padding: '0.45rem', textAlign: 'left' }}>Q1–Q4 / जोखिम</th>
                      <th style={{ padding: '0.45rem', textAlign: 'right' }}>बजेट (रु.)</th>
                      <th style={{ padding: '0.45rem', textAlign: 'center' }}>हटाउनुहोस्</th>
                    </tr>
                  </thead>
                  <tbody>
                    {excelPreviewRows.slice(0, 150).map((r, idx) => (
                      <tr key={idx} style={{ borderTop: '1px solid #E2E8F0' }}>
                        <td style={{ padding: '0.4rem' }}>{r.serialNo ? `#${r.serialNo} ` : ''}{r.subHeadNo || '-'}</td>
                        <td style={{ padding: '0.4rem', fontWeight: 700 }}>{r.programTitle}</td>
                        <td style={{ padding: '0.4rem' }}>
                          <div>{r.sector} • {r.branchName}</div>
                          {r.sourceOfFund && <div style={{ fontSize: '0.68rem', color: '#64748B' }}>{r.sourceOfFund}</div>}
                        </td>
                        <td style={{ padding: '0.4rem', fontSize: '0.69rem' }}>
                          {r.q1FinancialTarget != null ? (
                            <div>Q1: {formatNpr(r.q1FinancialTarget || 0)} • Q4: {formatNpr(r.q4FinancialTarget || 0)}</div>
                          ) : (
                            <span>स्वतः विभाजन ({r.quarterFocus})</span>
                          )}
                          {r.freezeRiskFlag && (
                            <span style={{ display: 'inline-block', marginTop: '0.15rem', padding: '0.08rem 0.35rem', borderRadius: '999px', backgroundColor: '#FEE2E2', color: '#991B1B', fontWeight: 800 }}>
                              फ्रिज जोखिम ({r.quarterFocus})
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.4rem', textAlign: 'right', fontWeight: 700 }}>{formatNpr(r.annualBudgetNpr)}</td>
                        <td style={{ padding: '0.4rem', textAlign: 'center' }}>
                          <button type="button" onClick={() => setExcelPreviewRows((prev) => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" onClick={() => setShowExcelPreviewModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>बन्द गर्नुहोस्</button>
              <button
                type="button"
                disabled={excelPreviewRows.length === 0 || importExcelRowsMutation.isPending}
                onClick={() => importExcelRowsMutation.mutate()}
                style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', cursor: excelPreviewRows.length === 0 ? 'not-allowed' : 'pointer', fontWeight: 700, opacity: excelPreviewRows.length === 0 ? 0.5 : 1 }}
              >
                {importExcelRowsMutation.isPending ? 'आयात हुँदैछ...' : `आ.व. ${selectedFY} मा (${excelPreviewRows.length} वटा) कार्ययोजना सिर्जना गर्नुहोस्`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

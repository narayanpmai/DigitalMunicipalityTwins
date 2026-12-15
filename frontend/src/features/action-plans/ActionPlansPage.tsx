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
  Pencil,
  Landmark,
  Coins,
  Check,
  Layers,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import {
  actionPlansApi,
  type ActionPlanItem,
  type BranchMonthlyReportItem,
  type BudgetCascadeSummary,
  type ParseBudgetExcelResponse,
  type ParsedBudgetExcelRow,
} from '../../api/actionPlans';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useAuth } from '../../context/AuthContext';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import { AnnualProcurementPlanWorkspace } from './AnnualProcurementPlanWorkspace';
import { QuarterlyProactiveDisclosureWorkspace } from './QuarterlyProactiveDisclosureWorkspace';

type ActiveTab =
  | 'plans'
  | 'source_budget'
  | 'procurement'
  | 'monthly'
  | 'branch_quarterly'
  | 'proactive_disclosure'
  | 'quarterly';

const NEPALI_MONTHS = [
  'साउन',
  'भदौ',
  'असोज',
  'कात्तिक',
  'मङ्सिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
  'वैशाख',
  'जेठ',
  'असार',
];

const FISCAL_MONTHS_OFFICIAL = [
  { num: 1, label: 'श्रावण' },
  { num: 2, label: 'भदौ' },
  { num: 3, label: 'आश्विन' },
  { num: 4, label: 'कार्तिक' },
  { num: 5, label: 'मंसिर' },
  { num: 6, label: 'पौष' },
  { num: 7, label: 'माघ' },
  { num: 8, label: 'फागुन' },
  { num: 9, label: 'चैत' },
  { num: 10, label: 'वैशाख' },
  { num: 11, label: 'जेष्ठ' },
  { num: 12, label: 'आषाढ' },
];

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliNum = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

const ROLE_BRANCH_KEYWORDS: Record<string, string[]> = {
  education_officer: ['शिक्षा', 'education'],
  health_officer: ['स्वास्थ्य', 'health'],
  agriculture_officer: ['कृषि', 'पशु', 'agriculture'],
  revenue_officer: ['राजस्व', 'revenue'],
  accountant: ['आर्थिक', 'लेखा', 'finance', 'account'],
  engineer: ['पूर्वाधार', 'प्राविधिक', 'इन्जिनियरिङ', 'infrastructure'],
  disaster_officer: ['विपद्', 'वातावरण', 'disaster'],
  tourism_officer: ['पर्यटन', 'संस्कृति', 'tourism'],
  planning_officer: ['योजना', 'planning'],
};

const getEffectiveScheduleMonths = (p: ActionPlanItem): number[] => {
  if (p.isHeading) return [];
  if (Array.isArray(p.scheduleMonths) && p.scheduleMonths.length > 0) {
    return p.scheduleMonths;
  }
  const derived: number[] = [];
  if (Number(p.q1FinancialTarget || 0) > 0 || Number(p.q1PhysicalTarget || 0) > 0) derived.push(1, 2, 3);
  if (Number(p.q2FinancialTarget || 0) > 0 || Number(p.q2PhysicalTarget || 0) > 0) derived.push(4, 5, 6);
  if (Number(p.q3FinancialTarget || 0) > 0 || Number(p.q3PhysicalTarget || 0) > 0) derived.push(7, 8, 9);
  if (Number(p.q4FinancialTarget || 0) > 0 || Number(p.q4PhysicalTarget || 0) > 0) derived.push(10, 11, 12);
  if (derived.length > 0 && derived.length < 12) return derived;
  const qf = (p.quarterFocus || '').toUpperCase();
  if (qf === 'Q1') return [1, 2, 3];
  if (qf === 'Q2') return [4, 5, 6];
  if (qf === 'Q3') return [7, 8, 9];
  if (qf === 'Q4') return [10, 11, 12];
  return [];
};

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

const formatBudgetAmt = (amt: number): string => {
  const v = Number(amt || 0);
  if (!v) return '-';
  return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

type StandaloneMode = 'plans' | 'procurement' | 'reporting' | 'all';

const MODE_TITLES: Record<StandaloneMode, { title: string; subtitle: string; badge: string }> = {
  plans: {
    title: 'शाखागत वार्षिक कार्ययोजना (१२ महिने समय तालिका)',
    subtitle: 'शाखा अनुसारको बजेट, क्रियाकलाप, लक्ष्य, श्रावण–आषाढ समय तालिका र आधिकारिक A4 प्रिन्ट / PDF',
    badge: 'नेपाल सरकार • स्थानीय तह वार्षिक कार्ययोजना',
  },
  procurement: {
    title: 'वार्षिक खरिद योजना (Annual Procurement Plan — PPR २०६४ नियम ८(१) + e-GP)',
    subtitle: 'दश लाख (> रु. १०,००,०००) भन्दा बढी रकम वा विद्युत्तीय खरिद प्रणाली (e-GP) मार्फत हुने सबै खरिद, प्याकेजिङ, सम्पादन तथा A4 PDF / ४-पाना Excel',
    badge: 'सार्वजनिक खरिद नियमावली, २०६४ • नियम ८(१) + e-GP',
  },
  reporting: {
    title: 'शाखागत मासिक / त्रैमासिक प्रगति तथा स्वतः प्रकाशन (RTI ऐन २०६४ दफा ५)',
    subtitle: 'प्रत्येक ३ महिनामा (Q1–Q4) शाखागत प्रगति प्रतिवेदन पेशी, CAO समीक्षा तथा एकीकृत स्वतः प्रकाशन (Proactive Disclosure)',
    badge: '७-दिने SLA • ४ त्रैमासिक प्रतिवेदन • स्वतः प्रकाशन (दफा ५)',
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
  const { branchNames: officialBranchNames, defaultBranchName } = useOfficialBranches();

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
    standaloneMode === 'procurement'
      ? 'procurement'
      : standaloneMode === 'reporting'
        ? 'branch_quarterly'
        : 'plans';
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  useEffect(() => {
    if (standaloneMode === 'plans') {
      setActiveTab((prev) => (prev === 'source_budget' ? 'source_budget' : 'plans'));
    } else if (standaloneMode === 'procurement') setActiveTab('procurement');
    else if (standaloneMode === 'reporting') {
      setActiveTab((prev) =>
        prev === 'quarterly' || prev === 'branch_quarterly' || prev === 'proactive_disclosure'
          ? prev
          : 'branch_quarterly'
      );
    }
  }, [standaloneMode]);
  const [selectedFY, setSelectedFY] = useState<string>(defaultFy);
  const [userPickedFy, setUserPickedFy] = useState<boolean>(false);
  const prevDefaultFyRef = React.useRef<string>(defaultFy);

  useEffect(() => {
    if (!defaultFy) return;
    if (defaultFy !== prevDefaultFyRef.current) {
      prevDefaultFyRef.current = defaultFy;
      setUserPickedFy(false);
      setSelectedFY(defaultFy);
    } else if (!userPickedFy && selectedFY !== defaultFy) {
      setSelectedFY(defaultFy);
    }
  }, [defaultFy, userPickedFy, selectedFY]);
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [selectedSubSector, setSelectedSubSector] = useState<string>('all');
  const [showSourceSummary, setShowSourceSummary] = useState<boolean>(false);
  const [showQuarterColsInPlan, setShowQuarterColsInPlan] = useState<boolean>(false);
  const [editingSourceRowId, setEditingSourceRowId] = useState<string | null>(null);
  const [sourceRowDraft, setSourceRowDraft] = useState({
    subHeadNo: '',
    subSector: '',
    sourceOfFund: '',
    q1: 0,
    q2: 0,
    q3: 0,
    q4: 0,
    syncSchedule: true,
  });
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
  const [excelSyncWorksToProjects, setExcelSyncWorksToProjects] = useState<boolean>(true);
  const [excelDefaultContractBs, setExcelDefaultContractBs] = useState<string>('२०८३-०८-२५');
  const [cascadeSummaryResult, setCascadeSummaryResult] = useState<BudgetCascadeSummary | null>(null);
  const [excelParseResult, setExcelParseResult] = useState<ParseBudgetExcelResponse | null>(null);
  const [excelColumnMap, setExcelColumnMap] = useState<Record<string, number | null>>({});
  const [excelPreviewRows, setExcelPreviewRows] = useState<ParsedBudgetExcelRow[]>([]);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const excelInputRef = useRef<HTMLInputElement>(null);

  // Manual Plan Form State (Official Work Plan Format)
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planForm, setPlanForm] = useState({
    branchName: '',
    activityCode: '',
    subHeadNo: '',
    subSector: '',
    sourceOfFund: '',
    isHeading: false,
    programTitle: '',
    measurableUnit: 'जना',
    annualPhysicalTarget: 0,
    annualBudgetNpr: 0,
    scheduleMonths: [] as number[],
    responsiblePerson: '',
    remarks: '',
    sortOrder: 0,
  });
  const branchAutoSelectedRef = useRef(false);

  // Red Book Link Selection
  const [selectedBudgetIds, setSelectedBudgetIds] = useState<string[]>([]);
  const [redBookBranch, setRedBookBranch] = useState('');
  const [redBookContractBs, setRedBookContractBs] = useState('२०८१-०८-२५');
  const [redBookQuarterFocus, setRedBookQuarterFocus] = useState('Q2');
  const [redBookMethod, setRedBookMethod] = useState('users_committee');

  // Monthly Report Form State
  const [monthlyForm, setMonthlyForm] = useState({
    actionPlanId: '',
    branchName: '',
    monthNepali: 'मङ्सिर',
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
    mutationFn: (payload: Partial<ActionPlanItem>) =>
      editingPlanId ? actionPlansApi.updatePlan(editingPlanId, payload) : actionPlansApi.createPlan(payload),
    onSuccess: () => {
      invalidateAll();
      setShowCreateModal(false);
      setEditingPlanId(null);
      setNotice({
        type: 'success',
        text: editingPlanId ? 'वार्षिक कार्ययोजना अद्यावधिक गरियो।' : 'नयाँ क्रियाकलाप सफलतापूर्वक थप गरियो।',
      });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const quickScheduleMutation = useMutation({
    mutationFn: ({ id, scheduleMonths }: { id: string; scheduleMonths: number[] }) =>
      actionPlansApi.updatePlan(id, { scheduleMonths, syncQuartersFromSchedule: true }),
    onSuccess: () => {
      invalidateAll();
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const saveQuarterlySourceMutation = useMutation({
    mutationFn: ({
      id,
      subHeadNo,
      subSector,
      sourceOfFund,
      q1,
      q2,
      q3,
      q4,
      syncSchedule,
    }: {
      id: string;
      subHeadNo: string;
      subSector: string;
      sourceOfFund: string;
      q1: number;
      q2: number;
      q3: number;
      q4: number;
      syncSchedule: boolean;
    }) =>
      actionPlansApi.updatePlan(id, {
        subHeadNo,
        subSector,
        sourceOfFund,
        q1FinancialTarget: q1,
        q2FinancialTarget: q2,
        q3FinancialTarget: q3,
        q4FinancialTarget: q4,
        syncQuarterlyTotal: true,
        syncScheduleFromQuarters: syncSchedule,
      }),
    onSuccess: () => {
      invalidateAll();
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setEditingSourceRowId(null);
      setNotice({
        type: 'success',
        text: 'त्रैमासिक बजेट स्रोत विवरण अद्यावधिक भयो र वार्षिक कार्ययोजना (१२ महिने तालिका) सँग स्वतः सिङ्क गरियो।',
      });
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
        setUserPickedFy(true);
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
        syncWorksToProjects: excelSyncWorksToProjects,
        defaultContractDateBs: excelDefaultContractBs,
        rows: excelPreviewRows,
      }),
    onSuccess: (res) => {
      invalidateAll();
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['budget-sources'] });
      queryClient.invalidateQueries({ queryKey: ['budget-sub-heads'] });
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      queryClient.invalidateQueries({ queryKey: ['works-sync-candidates'] });
      queryClient.invalidateQueries({ queryKey: ['public-budgets'] });
      queryClient.invalidateQueries({ queryKey: ['public-projects'] });
      queryClient.invalidateQueries({ queryKey: ['progress-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['progress-stats'] });
      setShowExcelPreviewModal(false);
      if (res.cascadeSummary) {
        setCascadeSummaryResult(res.cascadeSummary);
      }
      setNotice({
        type: 'success',
        text: `आ.व. ${res.fiscalYear} बजेटबुक सिङ्क सम्पन्न: ${res.budgetsCreated} नयाँ / ${res.budgetsUpdated} अद्यावधिक बजेट, ${res.createdCount} नयाँ / ${res.updatedCount} अद्यावधिक कार्ययोजना${
          (res.projectsCreated || 0) + (res.projectsUpdated || 0) > 0
            ? `, ${res.projectsCreated || 0} नयाँ / ${res.projectsUpdated || 0} अद्यावधिक निर्माण आयोजना`
            : ''
        }।`,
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
  const sourceOptions = plansData?.sources || Array.from(new Set(rawPlans.map((p) => p.sourceOfFund || '').filter(Boolean))).sort();
  const subSectorOptions = plansData?.subSectors || Array.from(new Set(rawPlans.map((p) => p.subSector || '').filter(Boolean))).sort();
  const plans = selectedSector === 'all' ? rawPlans : rawPlans.filter((p) => p.sector === selectedSector);
  const sourceBudgetRows = rawPlans.filter((p) => {
    if (p.isHeading) return false;
    if (selectedSource !== 'all' && (p.sourceOfFund || '') !== selectedSource) return false;
    if (selectedSubSector !== 'all' && (p.subSector || '') !== selectedSubSector) return false;
    return true;
  });
  const sourceTotals = sourceBudgetRows.reduce(
    (acc, r) => {
      acc.q1 += Number(r.q1FinancialTarget || 0);
      acc.q2 += Number(r.q2FinancialTarget || 0);
      acc.q3 += Number(r.q3FinancialTarget || 0);
      acc.q4 += Number(r.q4FinancialTarget || 0);
      acc.total += Number(r.annualBudgetNpr || 0);
      return acc;
    },
    { q1: 0, q2: 0, q3: 0, q4: 0, total: 0 }
  );
  const filteredSourceSummary = (() => {
    const map = new Map<string, { sourceOfFund: string; planCount: number; q1Total: number; q2Total: number; q3Total: number; q4Total: number; totalBudgetNpr: number }>();
    for (const r of sourceBudgetRows) {
      const key = (r.sourceOfFund || 'स्रोत नखुलेको').trim() || 'स्रोत नखुलेको';
      const cur = map.get(key) || { sourceOfFund: key, planCount: 0, q1Total: 0, q2Total: 0, q3Total: 0, q4Total: 0, totalBudgetNpr: 0 };
      cur.planCount += 1;
      cur.q1Total += Number(r.q1FinancialTarget || 0);
      cur.q2Total += Number(r.q2FinancialTarget || 0);
      cur.q3Total += Number(r.q3FinancialTarget || 0);
      cur.q4Total += Number(r.q4FinancialTarget || 0);
      cur.totalBudgetNpr += Number(r.annualBudgetNpr || 0);
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.totalBudgetNpr - a.totalBudgetNpr);
  })();
  const branches = Array.from(new Set([...officialBranchNames, ...(plansData?.branches || [])]));
  const summary = plansData?.summary;

  useEffect(() => {
    if (!defaultBranchName) return;
    setRedBookBranch((prev) => prev || defaultBranchName);
    setMonthlyForm((prev) => (prev.branchName ? prev : { ...prev, branchName: defaultBranchName }));
  }, [defaultBranchName]);
  const monthlyReports = monthlyData?.items || [];
  const sla = monthlyData?.slaSummary;
  const fyOptions = Array.from(new Set([defaultFy, ...(fiscalYears || []).map((f) => f.name)]));

  // Auto-select branch for branch-specific officers so they see their own branch immediately
  useEffect(() => {
    if (branchAutoSelectedRef.current || branches.length === 0) return;
    const r = String(user?.role || '').toLowerCase();
    const keywords = ROLE_BRANCH_KEYWORDS[r];
    if (keywords && selectedBranch === 'all') {
      const matched = branches.find((b) => keywords.some((kw) => b.toLowerCase().includes(kw.toLowerCase())));
      if (matched) {
        setSelectedBranch(matched);
      }
    }
    branchAutoSelectedRef.current = true;
  }, [branches, user?.role, selectedBranch]);

  const plansPagination = usePagination(plans, 20, `${selectedFY}-${selectedBranch}-${selectedSector}-${searchTerm}-${freezeRiskOnly}-${activeTab}`);
  const sourceBudgetPagination = usePagination(sourceBudgetRows, 20, `${selectedFY}-${selectedBranch}-${selectedSource}-${selectedSubSector}-${searchTerm}-${activeTab}`);
  const monthlyPagination = usePagination(monthlyReports, 20, `${selectedFY}-${selectedBranch}-${selectedQuarter}`);

  const openCreatePlanModal = () => {
    const defaultBranch = selectedBranch !== 'all' ? selectedBranch : (branches[0] || 'सामान्य प्रशासन शाखा');
    setEditingPlanId(null);
    setPlanForm({
      branchName: defaultBranch,
      activityCode: '',
      subHeadNo: '',
      subSector: '',
      sourceOfFund: '',
      isHeading: false,
      programTitle: '',
      measurableUnit: 'जना',
      annualPhysicalTarget: 0,
      annualBudgetNpr: 0,
      scheduleMonths: [],
      responsiblePerson: '',
      remarks: '',
      sortOrder: plans.length + 1,
    });
    setShowCreateModal(true);
  };

  const openEditPlanModal = (p: ActionPlanItem) => {
    setEditingPlanId(p.id);
    setPlanForm({
      branchName: p.branchName || branches[0] || '',
      activityCode: p.activityCode || '',
      subHeadNo: p.subHeadNo || '',
      subSector: p.subSector || '',
      sourceOfFund: p.sourceOfFund || '',
      isHeading: Boolean(p.isHeading),
      programTitle: p.programTitle || '',
      measurableUnit: p.measurableUnit || 'जना',
      annualPhysicalTarget: Number(p.annualPhysicalTarget || 0),
      annualBudgetNpr: Number(p.annualBudgetNpr || 0),
      scheduleMonths: getEffectiveScheduleMonths(p),
      responsiblePerson: p.branchName || '',
      remarks: p.remarks || '',
      sortOrder: Number(p.sortOrder || 0),
    });
    setShowCreateModal(true);
  };

  const startEditSourceRow = (p: ActionPlanItem) => {
    setEditingSourceRowId(p.id);
    setSourceRowDraft({
      subHeadNo: p.subHeadNo || '',
      subSector: p.subSector || '',
      sourceOfFund: p.sourceOfFund || '',
      q1: Number(p.q1FinancialTarget || 0),
      q2: Number(p.q2FinancialTarget || 0),
      q3: Number(p.q3FinancialTarget || 0),
      q4: Number(p.q4FinancialTarget || 0),
      syncSchedule: true,
    });
  };

  const handleExportThreeSheetExcel = () => {
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू';
    const wb = XLSX.utils.book_new();

    // Sheet 1: वार्षिक कार्ययोजना (24 columns matching Google Sheet)
    const sheet1Rows: any[][] = [
      [palikaName],
      [palikaAddress],
      [`वार्षिक कार्ययोजना तथा समय तालिका — आर्थिक वर्ष ${selectedFY} (${branchLabel})`],
      ['नोट: त्रैमासिक बजेट विनियोजन भएको अवधिका तीनै महिनामा ✓ स्वतः देखिन्छ। जिम्मेवार शाखा/पदाधिकारी र कैफियत सम्बन्धित शाखाले भर्नुहोस्।'],
      [],
      [
        'क्र.सं.',
        'क्रियाकलाप / कार्यक्रम',
        'उप क्षेत्र',
        'इकाइ',
        'लक्ष्य',
        'कुल बजेट (रु.)',
        ...FISCAL_MONTHS_OFFICIAL.map((m) => m.label),
        'जिम्मेवारी (कसले गर्ने?)',
        'कैफियत',
        'पहिलो त्रैमासिक',
        'दोस्रो त्रैमासिक',
        'तेस्रो त्रैमासिक',
        'चौथो त्रैमासिक',
      ],
      ...plans.map((p, idx) => {
        const months = getEffectiveScheduleMonths(p);
        return [
          p.activityCode || toNepaliNum(idx + 1),
          p.programTitle,
          p.subSector || p.sector || '',
          p.isHeading ? '' : (p.measurableUnit || ''),
          p.isHeading ? '' : Number(p.annualPhysicalTarget || 0),
          p.isHeading ? '' : Number(p.annualBudgetNpr || 0),
          ...FISCAL_MONTHS_OFFICIAL.map((m) => (!p.isHeading && months.includes(m.num) ? '✓' : '')),
          p.isHeading ? '' : (p.branchName || ''),
          p.remarks || '',
          Number(p.q1FinancialTarget || 0),
          Number(p.q2FinancialTarget || 0),
          Number(p.q3FinancialTarget || 0),
          Number(p.q4FinancialTarget || 0),
        ];
      }),
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
    XLSX.utils.book_append_sheet(wb, ws1, 'वार्षिक कार्ययोजना');

    // Sheet 2: बजेट स्रोत विवरण (12 columns matching Google Sheet)
    const sheet2Rows: any[][] = [
      [`${palikaName} | आ.व. ${selectedFY} को बजेट स्रोत विवरण (${branchLabel})`],
      ['मूल बजेट Excel बाट आयात गरिएको स्रोतगत विवरण।'],
      [],
      [
        'क्र.सं.',
        'कार्यक्रम/आयोजनाको नाम',
        'उप क्षेत्र',
        'खर्च शीर्षक',
        'स्रोत',
        'लक्ष्य',
        'इकाइ',
        'पहिलो त्रैमासिक',
        'दोस्रो त्रैमासिक',
        'तेस्रो त्रैमासिक',
        'चौथो त्रैमासिक',
        'जम्मा बजेट',
      ],
      ...sourceBudgetRows.map((p, idx) => [
        p.activityCode || toNepaliNum(idx + 1),
        p.programTitle,
        p.subSector || p.sector || '',
        p.subHeadNo || '',
        p.sourceOfFund || '',
        Number(p.annualPhysicalTarget || 0),
        p.measurableUnit || '',
        Number(p.q1FinancialTarget || 0),
        Number(p.q2FinancialTarget || 0),
        Number(p.q3FinancialTarget || 0),
        Number(p.q4FinancialTarget || 0),
        Number(p.annualBudgetNpr || 0),
      ]),
      [
        '',
        'कुल जम्मा',
        '',
        '',
        '',
        '',
        '',
        sourceTotals.q1,
        sourceTotals.q2,
        sourceTotals.q3,
        sourceTotals.q4,
        sourceTotals.total,
      ],
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
    XLSX.utils.book_append_sheet(wb, ws2, 'बजेट स्रोत विवरण');

    // Sheet 3: सारांश (Matching Google Sheet Summary + Source breakdown)
    const sheet3Rows: any[][] = [
      [`${palikaName} — वार्षिक कार्ययोजना बजेट सारांश (आ.व. ${selectedFY})`],
      [],
      ['विवरण', 'परिमाण'],
      ['शाखा / क्षेत्र', branchLabel],
      ['कुल क्रियाकलाप संख्या', sourceBudgetRows.length],
      ['कुल बजेट विनियोजन (रु.)', sourceTotals.total],
      ['पहिलो त्रैमासिक (रु.)', sourceTotals.q1],
      ['दोस्रो त्रैमासिक (रु.)', sourceTotals.q2],
      ['तेस्रो त्रैमासिक (रु.)', sourceTotals.q3],
      ['चौथो त्रैमासिक (रु.)', sourceTotals.q4],
      [],
      ['स्रोतगत सारांश', 'कार्यक्रम संख्या', 'पहिलो त्रैमासिक', 'दोस्रो त्रैमासिक', 'तेस्रो त्रैमासिक', 'चौथो त्रैमासिक', 'जम्मा बजेट'],
      ...filteredSourceSummary.map((s) => [
        s.sourceOfFund,
        s.planCount,
        s.q1Total,
        s.q2Total,
        s.q3Total,
        s.q4Total,
        s.totalBudgetNpr,
      ]),
    ];
    const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
    XLSX.utils.book_append_sheet(wb, ws3, 'सारांश');

    XLSX.writeFile(wb, `Annual_WorkPlan_SourceBudget_${selectedFY.replace('/', '-')}.xlsx`);
  };

  const handlePrintSourceBudget = () => {
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू (एकीकृत)';
    const sourceFilterLabel = selectedSource !== 'all' ? ` • स्रोत: ${selectedSource}` : '';
    const subSectorFilterLabel = selectedSubSector !== 'all' ? ` • उप क्षेत्र: ${selectedSubSector}` : '';
    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = sourceBudgetRows
      .map((p, idx) => {
        const code = p.activityCode ? esc(p.activityCode) : toNepaliNum(idx + 1);
        return `
          <tr>
            <td class="c-center c-bold">${code}</td>
            <td class="c-title">${esc(p.programTitle)}</td>
            <td class="c-left">${esc(p.subSector || p.sector || '')}</td>
            <td class="c-center">${esc(p.subHeadNo || '')}</td>
            <td class="c-left">${esc(p.sourceOfFund || '')}</td>
            <td class="c-center">${Number(p.annualPhysicalTarget || 0) > 0 ? toNepaliNum(Number(p.annualPhysicalTarget)) : ''}</td>
            <td class="c-center">${esc(p.measurableUnit || '')}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q1FinancialTarget || 0))}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q2FinancialTarget || 0))}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q3FinancialTarget || 0))}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q4FinancialTarget || 0))}</td>
            <td class="c-num c-bold">${formatBudgetAmt(Number(p.annualBudgetNpr || 0))}</td>
          </tr>
        `;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>बजेट स्रोत विवरण — ${esc(branchLabel)} (${esc(selectedFY)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 landscape; margin: 8mm 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif; color: #0F172A; margin: 0; padding: 0; font-size: 8.5pt; line-height: 1.28; }
    .doc-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1E293B; padding-bottom: 5px; margin-bottom: 6px; }
    .doc-header img { width: 48px; height: 48px; object-fit: contain; }
    .doc-header-center { text-align: center; flex: 1; }
    .doc-header-center .prov { font-size: 8pt; font-weight: 700; color: #B91C1C; }
    .doc-header-center .palika { font-size: 12.5pt; font-weight: 800; color: #0F172A; margin: 1px 0; }
    .doc-header-center .addr { font-size: 8pt; color: #334155; }
    .doc-title { text-align: center; font-weight: 800; font-size: 10pt; margin: 4px 0 2px; }
    .doc-sub { text-align: center; font-size: 8pt; color: #475569; margin-bottom: 6px; }
    .doc-meta { display: flex; justify-content: space-between; font-size: 8pt; font-weight: 700; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #334155; padding: 2.5px 4px; vertical-align: middle; word-wrap: break-word; }
    thead th { background: #E2E8F0; font-weight: 800; text-align: center; font-size: 7.8pt; }
    .c-center { text-align: center; }
    .c-left { text-align: left; font-size: 7.6pt; }
    .c-title { text-align: left; font-size: 8pt; font-weight: 600; }
    .c-num { text-align: right; font-variant-numeric: tabular-nums; font-size: 7.7pt; }
    .c-bold { font-weight: 800; }
    .summary-row td { background: #F1F5F9; font-weight: 800; font-size: 8pt; }
    .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; margin-top: 22px; text-align: center; font-size: 8.5pt; font-weight: 700; }
    .sig-line { border-top: 1px solid #0F172A; padding-top: 4px; margin-top: 26px; }
  </style>
</head>
<body>
  <div class="doc-header">
    <img src="${esc(logoUrl)}" alt="Logo" />
    <div class="doc-header-center">
      ${palikaProvince ? `<div class="prov">${esc(palikaProvince)}</div>` : ''}
      <div class="palika">${esc(palikaName)}</div>
      <div class="addr">${esc(palikaAddress)}</div>
    </div>
    <div style="width:48px;"></div>
  </div>
  <div class="doc-title">आर्थिक वर्ष ${esc(selectedFY)} को बजेट स्रोत विवरण (त्रैमासिक विभाजन)</div>
  <div class="doc-sub">मूल बजेट Excel बाट आयात गरिएको स्रोतगत विवरण • शाखा: ${esc(branchLabel)}${esc(sourceFilterLabel)}${esc(subSectorFilterLabel)}</div>
  <div class="doc-meta">
    <span>कुल कार्यक्रम: ${toNepaliNum(sourceBudgetRows.length)} वटा</span>
    <span>कुल बजेट: रु. ${formatBudgetAmt(sourceTotals.total)}</span>
    <span>मिति: ${esc(getNepalTodayBs())}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:32px;">क्र.सं.</th>
        <th style="width:22%;">कार्यक्रम/आयोजनाको नाम</th>
        <th style="width:11%;">उप क्षेत्र</th>
        <th style="width:46px;">खर्च शीर्षक</th>
        <th style="width:15%;">स्रोत</th>
        <th style="width:34px;">लक्ष्य</th>
        <th style="width:36px;">इकाइ</th>
        <th style="width:72px;">पहिलो त्रैमासिक</th>
        <th style="width:72px;">दोस्रो त्रैमासिक</th>
        <th style="width:72px;">तेस्रो त्रैमासिक</th>
        <th style="width:72px;">चौथो त्रैमासिक</th>
        <th style="width:78px;">जम्मा बजेट</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="12" class="c-center" style="padding:16px;">विवरण फेला परेन।</td></tr>'}
      <tr class="summary-row">
        <td colspan="7" style="text-align:right;">कुल जम्मा (रु.)</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q1)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q2)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q3)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q4)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.total)}</td>
      </tr>
    </tbody>
  </table>
  <div class="sig-grid">
    <div><div class="sig-line">तयार गर्ने</div></div>
    <div><div class="sig-line">पेश गर्ने (शाखा प्रमुख)</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)</div></div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 350); };</script>
</body>
</html>`;
    const win = window.open('', '_blank', 'width=1200,height=800');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const handleToggleMonthCell = (p: ActionPlanItem, monthNum: number) => {
    if (p.isHeading) return;
    const current = getEffectiveScheduleMonths(p);
    const next = current.includes(monthNum)
      ? current.filter((m) => m !== monthNum)
      : [...current, monthNum].sort((a, b) => a - b);
    quickScheduleMutation.mutate({ id: p.id, scheduleMonths: next });
  };

  const handlePrintOfficialWorkPlan = () => {
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू (एकीकृत)';
    const totalBudgetSum = plans.reduce((acc, item) => acc + Number(item.annualBudgetNpr || 0), 0);
    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = plans
      .map((p, idx) => {
        const isHead = Boolean(p.isHeading);
        const code = p.activityCode ? esc(p.activityCode) : toNepaliNum(idx + 1);
        const months = getEffectiveScheduleMonths(p);
        const unit = isHead ? '' : esc(p.measurableUnit || '');
        const target = isHead
          ? ''
          : Number(p.annualPhysicalTarget || 0) > 0
            ? toNepaliNum(Number(p.annualPhysicalTarget))
            : '';
        const budgetText =
          !isHead && Number(p.annualBudgetNpr || 0) > 0
            ? `<div class="budget-sub">बजेट: रु. ${toNepaliNum(Number(p.annualBudgetNpr).toLocaleString('en-IN'))}</div>`
            : '';
        const resp = isHead ? '' : esc(p.branchName || '');
        const rem = esc(p.remarks || '');
        const monthCells = FISCAL_MONTHS_OFFICIAL.map((m) => {
          const active = !isHead && months.includes(m.num);
          return `<td class="m-cell ${active ? 'm-active' : ''}"></td>`;
        }).join('');

        return `
          <tr class="${isHead ? 'heading-row' : ''}">
            <td class="c-center c-bold">${code}</td>
            <td class="c-title">${esc(p.programTitle)}${budgetText}</td>
            <td class="c-center">${unit}</td>
            <td class="c-center">${target}</td>
            ${monthCells}
            <td class="c-center c-resp">${resp}</td>
            <td class="c-rem">${rem}</td>
          </tr>
        `;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>वार्षिक कार्ययोजना — ${esc(branchLabel)} (${esc(selectedFY)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 9mm 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif;
      color: #0F172A;
      margin: 0;
      padding: 0;
      font-size: 9.5pt;
      line-height: 1.3;
    }
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #1E293B;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .doc-header img { width: 52px; height: 52px; object-fit: contain; }
    .doc-header-center { text-align: center; flex: 1; }
    .doc-header-center .prov { font-size: 8.5pt; font-weight: 700; color: #B91C1C; }
    .doc-header-center .palika { font-size: 13pt; font-weight: 800; color: #0F172A; margin: 1px 0; }
    .doc-header-center .addr { font-size: 8.5pt; color: #334155; }
    .doc-title-bar {
      text-align: center;
      margin: 6px 0 8px;
      font-weight: 800;
      font-size: 10.5pt;
    }
    .doc-meta {
      display: flex;
      justify-content: space-between;
      font-size: 8.8pt;
      margin-bottom: 6px;
      font-weight: 700;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    th, td {
      border: 1px solid #1E293B;
      padding: 3px 4px;
      vertical-align: middle;
      word-wrap: break-word;
    }
    thead th {
      background: #F1F5F9;
      font-weight: 800;
      text-align: center;
      font-size: 8.2pt;
    }
    .month-th {
      width: 19px;
      height: 54px;
      padding: 2px 1px;
      vertical-align: bottom;
    }
    .month-th span {
      display: inline-block;
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      font-size: 7.5pt;
      font-weight: 700;
      white-space: nowrap;
    }
    .m-cell { width: 19px; padding: 0; }
    .m-active { background: #64748B !important; }
    .heading-row td { background: #E2E8F0 !important; font-weight: 800; }
    .c-center { text-align: center; }
    .c-bold { font-weight: 700; }
    .c-title { text-align: left; font-size: 8.5pt; }
    .c-resp { font-size: 7.8pt; }
    .c-rem { font-size: 7.8pt; }
    .budget-sub { font-size: 7.2pt; color: #334155; font-weight: 600; margin-top: 1px; }
    .summary-row td { background: #F8FAFC; font-weight: 800; font-size: 8.5pt; }
    .sig-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      margin-top: 28px;
      font-size: 8.5pt;
      text-align: center;
      page-break-inside: avoid;
    }
    .sig-line { border-top: 1px dotted #1E293B; padding-top: 4px; margin-top: 28px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="doc-header">
    <img src="${esc(logoUrl)}" alt="" />
    <div class="doc-header-center">
      <div class="prov">${esc(palikaProvince || 'स्थानीय सरकार')}</div>
      <div class="palika">${esc(palikaName)}</div>
      <div class="addr">${esc(palikaAddress)}</div>
    </div>
    <div style="width:52px;"></div>
  </div>
  <div class="doc-title-bar">आर्थिक वर्ष ${esc(selectedFY)} — वार्षिक कार्ययोजना तथा समय तालिका</div>
  <div class="doc-meta">
    <span>शाखा / इकाइ: ${esc(branchLabel)}</span>
    <span>कुल क्रियाकलाप: ${toNepaliNum(plans.length)} • कुल बजेट: रु. ${toNepaliNum(totalBudgetSum.toLocaleString('en-IN'))}</span>
    <span>मिति: ${esc(getNepalTodayBs())}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th rowspan="2" style="width: 34px;">क्र.सं.</th>
        <th rowspan="2">क्रियाकलाप</th>
        <th rowspan="2" style="width: 38px;">इकाइ</th>
        <th rowspan="2" style="width: 40px;">लक्ष्य</th>
        <th colspan="12">समय तालिका</th>
        <th rowspan="2" style="width: 78px;">जिम्मेवारी (कसले गर्ने ?)</th>
        <th rowspan="2" style="width: 58px;">कैफियत</th>
      </tr>
      <tr>
        ${FISCAL_MONTHS_OFFICIAL.map((m) => `<th class="month-th"><span>${m.label}</span></th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="18" class="c-center" style="padding:18px;">यस शाखामा कार्ययोजना प्रविष्ट गरिएको छैन।</td></tr>'}
      ${totalBudgetSum > 0 ? `<tr class="summary-row"><td colspan="2" style="text-align:right;">जम्मा विनियोजित बजेट</td><td colspan="16">रु. ${toNepaliNum(totalBudgetSum.toLocaleString('en-IN'))}</td></tr>` : ''}
    </tbody>
  </table>
  <div class="sig-grid">
    <div><div class="sig-line">तयार गर्ने</div></div>
    <div><div class="sig-line">पेश गर्ने (शाखा प्रमुख)</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)</div></div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 350);
    };
  </script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1000,height=800');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        paddingBottom: '3rem',
        color: '#0F172A',
        fontFamily: "'Noto Sans Devanagari', 'Mukta', 'Kalimati', sans-serif",
      }}
    >
      {/* Official Nepal Gov Clean Header */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          borderTop: '4px solid #2460B9',
          padding: '16px 20px',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 360px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                borderBottom: '3px solid #DC143C',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                flexShrink: 0,
              }}
            >
              <Landmark size={22} />
            </div>
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#DC143C' }}>
                {MODE_TITLES[standaloneMode].badge} • {palikaName}
              </div>
              <h1 style={{ margin: '1px 0 2px', fontSize: '19px', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                {MODE_TITLES[standaloneMode].title}
              </h1>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#475569' }}>
                {MODE_TITLES[standaloneMode].subtitle}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              value={selectedFY}
              onChange={(e) => {
                setUserPickedFy(true);
                setSelectedFY(e.target.value);
              }}
              style={{ ...inputStyle, width: 'auto', minWidth: '130px', fontWeight: 700, borderColor: '#2460B9', backgroundColor: '#EFF6FF', color: '#19478C' }}
            >
              {fyOptions.map((fy) => (
                <option key={fy} value={fy}>आ.व. {fy}</option>
              ))}
            </select>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              style={{ ...inputStyle, width: 'auto', minWidth: '220px', maxWidth: '280px', fontWeight: 700, borderColor: selectedBranch !== 'all' ? '#2460B9' : '#CBD5E1' }}
            >
              <option value="all">सबै शाखाहरू ({branches.length})</option>
              {branches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Concise Context Summary Bar (Only relevant metrics for active mode) */}
        {activeTab === 'plans' || activeTab === 'source_budget' ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingTop: '10px', borderTop: '1px solid #F1F5F9', fontSize: '13px' }}>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span>
                शाखा: <strong style={{ color: '#19478C' }}>{selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू'}</strong>
              </span>
              <span>
                कुल क्रियाकलाप: <strong style={{ color: '#0F172A' }}>{toNepaliNum(activeTab === 'source_budget' ? sourceBudgetRows.length : plans.length)} वटा</strong>
              </span>
              <span>
                कुल वार्षिक बजेट: <strong style={{ color: '#047857' }}>{formatNpr(activeTab === 'source_budget' ? sourceTotals.total : plans.reduce((acc, p) => acc + Number(p.annualBudgetNpr || 0), 0))}</strong>
              </span>
              {sourceOptions.length > 0 && (
                <span>
                  बजेट स्रोत: <strong style={{ color: '#19478C' }}>{toNepaliNum(filteredSourceSummary.length)} वटा</strong>
                </span>
              )}
            </div>
            <div style={{ fontSize: '12px', color: '#64748B' }}>
              {activeTab === 'source_budget'
                ? 'टिप: त्रैमासिक रकम सम्पादन गर्दा जम्मा बजेट र १२-महिने कार्यतालिका स्वतः अद्यावधिक हुन्छ।'
                : 'टिप: समय तालिकाको महिना कोठामा क्लिक गर्दा सम्बन्धित त्रैमासिक बजेट (Q1–Q4) र प्रतिवेदन स्वतः अद्यावधिक हुन्छ।'}
            </div>
          </div>
        ) : activeTab === 'procurement' ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingTop: '10px', borderTop: '1px solid #F1F5F9', fontSize: '13px' }}>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
              <span>
                शाखा: <strong style={{ color: '#19478C' }}>{selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू'}</strong>
              </span>
              <span>
                वार्षिक खरिद योजनामा समावेश: <strong style={{ color: '#047857' }}>{toNepaliNum(plansData?.procurementSummary?.includedCount ?? 0)} कार्यक्रम</strong> ({formatNpr(plansData?.procurementSummary?.includedBudgetNpr ?? 0)})
              </span>
              <span>
                नियम ८(१) (&gt; रु. १० लाख): <strong style={{ color: '#1D4ED8' }}>{toNepaliNum(plansData?.procurementSummary?.mandatoryOver10LakhCount ?? 0)} वटा</strong>
              </span>
              <span>
                e-GP (≤ रु. १० लाख): <strong style={{ color: '#7C3AED' }}>{toNepaliNum(plansData?.procurementSummary?.mandatoryEgpUnder10LakhCount ?? 0)} वटा</strong>
              </span>
              <span>
                पुष्टि बाँकी: <strong style={{ color: '#B45309' }}>{toNepaliNum(plansData?.procurementSummary?.pendingReviewCount ?? 0)} वटा</strong>
              </span>
            </div>
            <div style={{ fontSize: '12px', color: '#64748B' }}>
              नियम ८(१): रु. १० लाखभन्दा बढी वा e-GP बाट खरिद हुने जुनसुकै रकमको कार्यक्रम अनिवार्य रूपमा वार्षिक खरिद योजनामा समावेश गर्नुपर्दछ।
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.6rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.6rem 0.9rem', fontSize: '0.78rem' }}>
            <div>
              <div style={{ color: '#64748B', fontSize: '0.7rem' }}>कुल योजना र बजेट</div>
              <div style={{ fontWeight: 800, color: '#0F172A' }}>{toNepaliNum(summary?.totalPlans ?? 0)} वटा • {formatNpr(summary?.totalBudgetNpr ?? 0)}</div>
            </div>
            <div>
              <div style={{ color: '#64748B', fontSize: '0.7rem' }}>साउन–पुस (Q1/Q2) समयबद्ध</div>
              <div style={{ fontWeight: 800, color: '#047857' }}>{toNepaliNum(summary?.q1Q2TimelyCount ?? 0)} कार्यक्रम</div>
            </div>
            <div>
              <div style={{ color: '#64748B', fontSize: '0.7rem' }}>बजेट फ्रिज जोखिम</div>
              <div style={{ fontWeight: 800, color: (summary?.freezeRiskCount ?? 0) > 0 ? '#DC2626' : '#047857' }}>
                {toNepaliNum(summary?.freezeRiskCount ?? 0)} कार्यक्रम
              </div>
            </div>
            <div>
              <div style={{ color: '#64748B', fontSize: '0.7rem' }}>मासिक ७-दिने SLA (On-Time)</div>
              <div style={{ fontWeight: 800, color: '#19478C' }}>
                {toNepaliNum(sla?.onTimeCount ?? 0)} / {toNepaliNum(sla?.totalReports ?? 0)} (CAO बाँकी: {toNepaliNum(sla?.pendingCaoReviewCount ?? 0)})
              </div>
            </div>
          </div>
        )}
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

      {/* Balanced Tab Dock (Plans standalone shows 2-tab switch: 12-Month Work Plan + Quarterly Source Budget; Reporting shows 2-tab; All shows all) */}
      {(standaloneMode === 'plans' || standaloneMode === 'all' || standaloneMode === 'reporting') && (
      <div
        className="no-print"
        style={{
          ...cardStyle,
          padding: '0.6rem',
          display: 'grid',
          gridTemplateColumns:
            standaloneMode === 'plans'
              ? 'repeat(2, minmax(0, 1fr))'
              : 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.5rem',
        }}
      >
        {(standaloneMode === 'plans'
          ? [
              { id: 'plans' as ActiveTab, label: `१. वार्षिक कार्ययोजना (१२ महिने समय तालिका • ${toNepaliNum(plans.length)})`, icon: ClipboardList },
              { id: 'source_budget' as ActiveTab, label: `२. बजेट स्रोत विवरण (त्रैमासिक विभाजन Q1–Q4 • ${toNepaliNum(sourceBudgetRows.length)})`, icon: Coins },
            ]
          : standaloneMode === 'reporting'
          ? [
              { id: 'branch_quarterly' as ActiveTab, label: '१. शाखागत त्रैमासिक प्रतिवेदन (Q1–Q4)', icon: BookOpen },
              { id: 'proactive_disclosure' as ActiveTab, label: '२. स्वतः प्रकाशन (RTI ऐन २०६४ दफा ५)', icon: ShieldCheck },
              { id: 'monthly' as ActiveTab, label: '३. मासिक प्रगति (७-दिने SLA र CAO समीक्षा)', icon: Clock },
              { id: 'quarterly' as ActiveTab, label: '४. त्रैमासिक वित्तीय Rollup र Excel', icon: Printer },
            ]
          : [
              { id: 'plans' as ActiveTab, label: '१. वार्षिक कार्ययोजना (१२ महिने तालिका)', icon: ClipboardList },
              { id: 'source_budget' as ActiveTab, label: '२. बजेट स्रोत विवरण (त्रैमासिक Q1–Q4)', icon: Coins },
              { id: 'procurement' as ActiveTab, label: '३. वार्षिक खरिद योजना (साउन–पुस)', icon: ShoppingCart },
              { id: 'monthly' as ActiveTab, label: '४. शाखा मासिक प्रतिवेदन (७-दिने SLA)', icon: Clock },
              { id: 'branch_quarterly' as ActiveTab, label: '५. त्रैमासिक शाखा प्रगति (Q1–Q4)', icon: BookOpen },
              { id: 'proactive_disclosure' as ActiveTab, label: '६. स्वतः प्रकाशन (RTI दफा ५)', icon: ShieldCheck },
              { id: 'quarterly' as ActiveTab, label: '७. त्रैमासिक वित्तीय Rollup', icon: Printer },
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
                padding: '0.72rem 0.9rem',
                borderRadius: '10px',
                border: active ? '1.5px solid #19478C' : '1px solid #CBD5E1',
                borderBottom: active ? '3px solid #DC143C' : '1px solid #CBD5E1',
                backgroundColor: active ? '#19478C' : '#F8FAFC',
                color: active ? '#FFFFFF' : '#1E293B',
                fontWeight: 700,
                fontSize: '0.84rem',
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

      <input
        ref={excelInputRef}
        type="file"
        accept=".xlsx,.xlsm,.xls,.csv,.htm,.html"
        onChange={handleExcelUpload}
        style={{ display: 'none' }}
      />

      {/* TAB 1: OFFICIAL 12-MONTH ANNUAL WORK PLAN (शाखागत वार्षिक कार्ययोजना — आधिकारिक ढाँचा) */}
      {activeTab === 'plans' && (
        <div style={{ ...cardStyle, padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {/* Clean Action Toolbar */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                type="text"
                placeholder="क्रियाकलाप वा क्र.सं. खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '2rem', height: '38px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#334155',
                  padding: '0.42rem 0.7rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: showQuarterColsInPlan ? '#EFF6FF' : '#F8FAFC',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={showQuarterColsInPlan}
                  onChange={(e) => setShowQuarterColsInPlan(e.target.checked)}
                />
                Q1–Q4 रकम देखाउनुहोस्
              </label>
              <button
                type="button"
                onClick={handleExportThreeSheetExcel}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                title="वार्षिक कार्ययोजना + बजेट स्रोत विवरण + सारांश (३ पानाको Excel)"
              >
                <FileSpreadsheet size={14} /> ३-पाना Excel
              </button>
              <button
                type="button"
                onClick={handlePrintOfficialWorkPlan}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                title="आधिकारिक A4 ढाँचामा प्रिन्ट वा PDF डाउनलोड गर्नुहोस्"
              >
                <Printer size={15} /> प्रिन्ट / PDF डाउनलोड
              </button>
              <button
                type="button"
                onClick={() => setShowRedBookModal(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#19478C', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <RefreshCw size={14} /> Red Book तान्नुहोस्
              </button>
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                disabled={isParsingExcel}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#1E293B', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <Upload size={14} /> {isParsingExcel ? 'पढिँदैछ...' : 'Excel अपलोड'}
              </button>
              <button
                type="button"
                onClick={openCreatePlanModal}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <Plus size={15} /> क्रियाकलाप थप्नुहोस्
              </button>
            </div>
          </div>

          {/* Official Format Title Strip with Direct Link to Quarterly Source Budget */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', padding: '0.4rem 0.25rem', borderBottom: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>
              आर्थिक वर्ष {selectedFY} — {selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू'} को वार्षिक कार्ययोजना
            </div>
            <button
              type="button"
              className="no-print"
              onClick={() => setActiveTab('source_budget')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.32rem 0.72rem',
                borderRadius: '999px',
                border: '1px solid #BFDBFE',
                backgroundColor: '#EFF6FF',
                color: '#19478C',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Coins size={13} /> मूल बजेट स्रोतगत त्रैमासिक विवरण हेर्नुहोस् →
            </button>
          </div>

          {isPlansLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>कार्ययोजना लोड हुँदैछ...</div>
          ) : plans.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#475569' }}>
              यस शाखा र आर्थिक वर्षमा कार्ययोजना प्रविष्ट गरिएको छैन। &ldquo;क्रियाकलाप थप्नुहोस्&rdquo; वा &ldquo;Red Book तान्नुहोस्&rdquo; बाट सुरु गर्नुहोस्।
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', border: '1.5px solid #475569' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A' }}>
                    <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '50px', textAlign: 'center', fontWeight: 800 }}>क्र.सं.</th>
                    <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 8px', minWidth: '220px', textAlign: 'left', fontWeight: 800 }}>क्रियाकलाप</th>
                    {showQuarterColsInPlan && (
                      <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', minWidth: '105px', textAlign: 'left', fontWeight: 800 }}>उप क्षेत्र</th>
                    )}
                    <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '56px', textAlign: 'center', fontWeight: 800 }}>इकाइ</th>
                    <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '56px', textAlign: 'center', fontWeight: 800 }}>लक्ष्य</th>
                    <th colSpan={12} style={{ border: '1px solid #64748B', padding: '5px 4px', textAlign: 'center', fontWeight: 800 }}>समय तालिका</th>
                    <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 6px', width: '115px', textAlign: 'center', fontWeight: 800 }}>जिम्मेवारी (कसले गर्ने ?)</th>
                    <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 6px', width: '90px', textAlign: 'center', fontWeight: 800 }}>कैफियत</th>
                    {showQuarterColsInPlan && (
                      <>
                        <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '88px', textAlign: 'right', fontWeight: 800 }}>पहिलो त्रैमासिक</th>
                        <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '88px', textAlign: 'right', fontWeight: 800 }}>दोस्रो त्रैमासिक</th>
                        <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '88px', textAlign: 'right', fontWeight: 800 }}>तेस्रो त्रैमासिक</th>
                        <th rowSpan={2} style={{ border: '1px solid #64748B', padding: '6px 5px', width: '88px', textAlign: 'right', fontWeight: 800 }}>चौथो त्रैमासिक</th>
                      </>
                    )}
                    <th rowSpan={2} className="no-print" style={{ border: '1px solid #64748B', padding: '6px 4px', width: '68px', textAlign: 'center', fontWeight: 800 }}>कार्य</th>
                  </tr>
                  <tr style={{ backgroundColor: '#F8FAFC', color: '#1E293B' }}>
                    {FISCAL_MONTHS_OFFICIAL.map((m) => (
                      <th
                        key={m.num}
                        style={{
                          border: '1px solid #64748B',
                          width: '28px',
                          height: '66px',
                          padding: '3px 1px',
                          verticalAlign: 'bottom',
                          textAlign: 'center',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-block',
                            writingMode: 'vertical-rl',
                            transform: 'rotate(180deg)',
                            fontSize: '0.73rem',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {m.label}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plansPagination.paginatedItems.map((p, idx) => {
                    const isHead = Boolean(p.isHeading);
                    const months = getEffectiveScheduleMonths(p);
                    const codeLabel = p.activityCode || toNepaliNum(plansPagination.startIndex + idx + 1);
                    return (
                      <tr
                        key={p.id}
                        style={{
                          backgroundColor: isHead ? '#E2E8F0' : '#FFFFFF',
                          fontWeight: isHead ? 800 : 400,
                        }}
                      >
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'center', fontWeight: 700 }}>
                          {codeLabel}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 8px' }}>
                          <div style={{ fontWeight: isHead ? 800 : 600, color: '#0F172A' }}>{p.programTitle}</div>
                          {!isHead && Number(p.annualBudgetNpr || 0) > 0 && (
                            <div style={{ fontSize: '0.71rem', color: '#047857', fontWeight: 700, marginTop: '2px' }}>
                              बजेट: रु. {toNepaliNum(Number(p.annualBudgetNpr).toLocaleString('en-IN'))}
                              {p.sourceOfFund ? <span style={{ color: '#19478C', fontWeight: 600 }}> • {p.sourceOfFund}</span> : null}
                            </div>
                          )}
                          {selectedBranch === 'all' && !isHead && (
                            <div style={{ fontSize: '0.68rem', color: '#64748B' }}>{p.branchName}</div>
                          )}
                        </td>
                        {showQuarterColsInPlan && (
                          <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', fontSize: '0.74rem', color: '#334155' }}>
                            {isHead ? '' : (p.subSector || p.sector || '')}
                          </td>
                        )}
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 4px', textAlign: 'center' }}>
                          {isHead ? '' : p.measurableUnit}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 4px', textAlign: 'center', fontWeight: 700 }}>
                          {isHead ? '' : Number(p.annualPhysicalTarget || 0) > 0 ? toNepaliNum(Number(p.annualPhysicalTarget)) : ''}
                        </td>
                        {FISCAL_MONTHS_OFFICIAL.map((m) => {
                          const active = !isHead && months.includes(m.num);
                          return (
                            <td
                              key={m.num}
                              onClick={() => handleToggleMonthCell(p, m.num)}
                              title={isHead ? '' : `${m.label}: ${active ? 'हटाउन क्लिक गर्नुहोस्' : 'तोक्न क्लिक गर्नुहोस्'}`}
                              style={{
                                border: '1px solid #94A3B8',
                                padding: 0,
                                cursor: isHead ? 'default' : 'pointer',
                                backgroundColor: active ? '#475569' : isHead ? '#E2E8F0' : '#FFFFFF',
                                transition: 'background-color 0.12s ease',
                              }}
                            />
                          );
                        })}
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 6px', textAlign: 'center', fontSize: '0.75rem', color: '#1E293B' }}>
                          {isHead ? '' : p.branchName}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 6px', fontSize: '0.75rem', color: '#475569' }}>
                          {p.remarks || ''}
                        </td>
                        {showQuarterColsInPlan && (
                          <>
                            <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: '0.74rem' }}>
                              {isHead ? '' : formatBudgetAmt(Number(p.q1FinancialTarget || 0))}
                            </td>
                            <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: '0.74rem' }}>
                              {isHead ? '' : formatBudgetAmt(Number(p.q2FinancialTarget || 0))}
                            </td>
                            <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: '0.74rem' }}>
                              {isHead ? '' : formatBudgetAmt(Number(p.q3FinancialTarget || 0))}
                            </td>
                            <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: '0.74rem' }}>
                              {isHead ? '' : formatBudgetAmt(Number(p.q4FinancialTarget || 0))}
                            </td>
                          </>
                        )}
                        <td className="no-print" style={{ border: '1px solid #94A3B8', padding: '4px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => openEditPlanModal(p)}
                              title="सम्पादन गर्नुहोस्"
                              style={{ padding: '4px 6px', borderRadius: '5px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#19478C', cursor: 'pointer' }}
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm('यो क्रियाकलाप हटाउन निश्चित हुनुहुन्छ?')) return;
                                await actionPlansApi.deletePlan(p.id);
                                invalidateAll();
                              }}
                              title="हटाउनुहोस्"
                              style={{ padding: '4px 6px', borderRadius: '5px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Pagination
                currentPage={plansPagination.currentPage}
                totalPages={plansPagination.totalPages}
                totalItems={plansPagination.totalItems}
                pageSize={plansPagination.pageSize}
                startIndex={plansPagination.startIndex}
                endIndex={plansPagination.endIndex}
                onPageChange={plansPagination.setCurrentPage}
                onPageSizeChange={plansPagination.setPageSize}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SOURCE-WISE QUARTERLY BUDGET BREAKDOWN (मूल बजेट Excel बाट आयात गरिएको स्रोतगत विवरण — Q1–Q4) */}
      {activeTab === 'source_budget' && (
        <div style={{ ...cardStyle, padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          {/* Official Sheet Header + Cross-Link to Annual Work Plan */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingBottom: '0.65rem', borderBottom: '2px solid #E2E8F0' }}>
            <div>
              <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0F172A' }}>
                {palikaName} | आ.व. {selectedFY} को बजेट स्रोत विवरण ({selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू'})
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '2px' }}>
                मूल बजेट Excel बाट आयात गरिएको स्रोतगत विवरण — आ.व. {selectedFY} को वार्षिक कार्ययोजनासँग प्रत्यक्ष लिङ्क गरिएको।
              </div>
            </div>
            <button
              type="button"
              className="no-print"
              onClick={() => setActiveTab('plans')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.4rem 0.8rem',
                borderRadius: '999px',
                border: '1px solid #BFDBFE',
                backgroundColor: '#EFF6FF',
                color: '#19478C',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ← वार्षिक कार्ययोजना (१२ महिने तालिका) हेर्नुहोस्
            </button>
          </div>

          {/* Sheet 3 (सारांश) KPI Summary Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.65rem' }}>
            <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderLeft: '4px solid #19478C', borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1E40AF' }}>कुल क्रियाकलाप र बजेट विनियोजन</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                रु. {formatBudgetAmt(sourceTotals.total)}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#334155', marginTop: '2px' }}>
                {toNepaliNum(sourceBudgetRows.length)} क्रियाकलाप • {toNepaliNum(filteredSourceSummary.length)} बजेट स्रोत
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderLeft: '4px solid #0284C7', borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0369A1' }}>पहिलो त्रैमासिक (श्रावण–आश्विन)</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                रु. {formatBudgetAmt(sourceTotals.q1)}
              </div>
              <div style={{ fontSize: '0.71rem', color: '#64748B', marginTop: '2px' }}>
                {sourceTotals.total > 0 ? `${toNepaliNum(((sourceTotals.q1 / sourceTotals.total) * 100).toFixed(1))}%` : '०%'}
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderLeft: '4px solid #059669', borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857' }}>दोस्रो त्रैमासिक (कार्तिक–पौष)</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                रु. {formatBudgetAmt(sourceTotals.q2)}
              </div>
              <div style={{ fontSize: '0.71rem', color: '#64748B', marginTop: '2px' }}>
                {sourceTotals.total > 0 ? `${toNepaliNum(((sourceTotals.q2 / sourceTotals.total) * 100).toFixed(1))}%` : '०%'}
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderLeft: '4px solid #D97706', borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B45309' }}>तेस्रो त्रैमासिक (माघ–चैत्र)</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                रु. {formatBudgetAmt(sourceTotals.q3)}
              </div>
              <div style={{ fontSize: '0.71rem', color: '#64748B', marginTop: '2px' }}>
                {sourceTotals.total > 0 ? `${toNepaliNum(((sourceTotals.q3 / sourceTotals.total) * 100).toFixed(1))}%` : '०%'}
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderLeft: '4px solid #DC143C', borderRadius: '10px', padding: '0.75rem 0.9rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B91C1C' }}>चौथो त्रैमासिक (वैशाख–आषाढ)</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                रु. {formatBudgetAmt(sourceTotals.q4)}
              </div>
              <div style={{ fontSize: '0.71rem', color: '#64748B', marginTop: '2px' }}>
                {sourceTotals.total > 0 ? `${toNepaliNum(((sourceTotals.q4 / sourceTotals.total) * 100).toFixed(1))}%` : '०%'}
              </div>
            </div>
          </div>

          {/* Filter & Action Toolbar */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 420px' }}>
              <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '280px' }}>
                <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  type="text"
                  placeholder="कार्यक्रम, शीर्षक, स्रोत खोज्नुहोस्..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '2rem', height: '38px' }}
                />
              </div>
              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                style={{ ...inputStyle, width: 'auto', minWidth: '185px', maxWidth: '250px', height: '38px', fontWeight: 600 }}
              >
                <option value="all">सबै बजेट स्रोत ({toNepaliNum(sourceOptions.length)})</option>
                {sourceOptions.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
              <select
                value={selectedSubSector}
                onChange={(e) => setSelectedSubSector(e.target.value)}
                style={{ ...inputStyle, width: 'auto', minWidth: '155px', maxWidth: '210px', height: '38px', fontWeight: 600 }}
              >
                <option value="all">सबै उप क्षेत्र ({toNepaliNum(subSectorOptions.length)})</option>
                {subSectorOptions.map((ss) => (
                  <option key={ss} value={ss}>{ss}</option>
                ))}
              </select>
              {(selectedSource !== 'all' || selectedSubSector !== 'all' || searchTerm) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSource('all');
                    setSelectedSubSector('all');
                    setSearchTerm('');
                  }}
                  style={{ padding: '0.42rem 0.7rem', borderRadius: '8px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#B91C1C', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  फिल्टर हटाउनुहोस्
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShowSourceSummary((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.48rem 0.85rem',
                  borderRadius: '8px',
                  border: showSourceSummary ? '1.5px solid #19478C' : '1px solid #BFDBFE',
                  backgroundColor: showSourceSummary ? '#19478C' : '#EFF6FF',
                  color: showSourceSummary ? '#FFFFFF' : '#19478C',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                <Layers size={14} /> स्रोतगत सारांश ({toNepaliNum(filteredSourceSummary.length)})
              </button>
              <button
                type="button"
                onClick={handleExportThreeSheetExcel}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <FileSpreadsheet size={14} /> ३-पाना Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={handlePrintSourceBudget}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <Printer size={14} /> प्रिन्ट / PDF (A4 Landscape)
              </button>
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                disabled={isParsingExcel}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#1E293B', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <Upload size={14} /> {isParsingExcel ? 'पढिँदैछ...' : 'Excel अपलोड'}
              </button>
            </div>
          </div>

          {/* Collapsible Source-Wise Quarterly Summary Table */}
          {showSourceSummary && filteredSourceSummary.length > 0 && (
            <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '10px', padding: '0.85rem', overflowX: 'auto' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#19478C', marginBottom: '0.5rem' }}>
                स्रोतगत संक्षिप्त त्रैमासिक सारांश (कुनै स्रोतमा क्लिक गरी तलको तालिका फिल्टर गर्न सकिन्छ)
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', backgroundColor: '#FFFFFF' }}>
                <thead>
                  <tr style={{ backgroundColor: '#E2E8F0', color: '#0F172A' }}>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 8px', textAlign: 'left' }}>बजेट स्रोत</th>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'center', width: '72px' }}>कार्यक्रम</th>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 8px', textAlign: 'right' }}>पहिलो त्रैमासिक</th>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 8px', textAlign: 'right' }}>दोस्रो त्रैमासिक</th>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 8px', textAlign: 'right' }}>तेस्रो त्रैमासिक</th>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 8px', textAlign: 'right' }}>चौथो त्रैमासिक</th>
                    <th style={{ border: '1px solid #94A3B8', padding: '5px 8px', textAlign: 'right' }}>जम्मा बजेट (रु.)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSourceSummary.map((s) => (
                    <tr
                      key={s.sourceOfFund}
                      onClick={() => setSelectedSource((prev) => (prev === s.sourceOfFund ? 'all' : s.sourceOfFund))}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: selectedSource === s.sourceOfFund ? '#EFF6FF' : '#FFFFFF',
                      }}
                    >
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 8px', fontWeight: 700, color: '#0F172A' }}>{s.sourceOfFund}</td>
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 6px', textAlign: 'center', fontWeight: 700 }}>{toNepaliNum(s.planCount)}</td>
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(s.q1Total)}</td>
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(s.q2Total)}</td>
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(s.q3Total)}</td>
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 8px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(s.q4Total)}</td>
                      <td style={{ border: '1px solid #CBD5E1', padding: '5px 8px', textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(s.totalBudgetNpr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 12-Column Official Source-Wise Quarterly Budget Table */}
          {isPlansLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>बजेट स्रोत विवरण लोड हुँदैछ...</div>
          ) : sourceBudgetRows.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#475569' }}>
              छानिएको फिल्टरमा बजेट स्रोत विवरण फेला परेन।
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.79rem', border: '1.5px solid #475569' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A' }}>
                    <th style={{ border: '1px solid #64748B', padding: '7px 5px', width: '48px', textAlign: 'center', fontWeight: 800 }}>क्र.सं.</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 8px', minWidth: '220px', textAlign: 'left', fontWeight: 800 }}>कार्यक्रम/आयोजनाको नाम</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', minWidth: '125px', textAlign: 'left', fontWeight: 800 }}>उप क्षेत्र</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 5px', width: '68px', textAlign: 'center', fontWeight: 800 }}>खर्च शीर्षक</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', minWidth: '165px', textAlign: 'left', fontWeight: 800 }}>स्रोत</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 5px', width: '50px', textAlign: 'center', fontWeight: 800 }}>लक्ष्य</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 5px', width: '54px', textAlign: 'center', fontWeight: 800 }}>इकाइ</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', width: '98px', textAlign: 'right', fontWeight: 800 }}>पहिलो त्रैमासिक</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', width: '98px', textAlign: 'right', fontWeight: 800 }}>दोस्रो त्रैमासिक</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', width: '98px', textAlign: 'right', fontWeight: 800 }}>तेस्रो त्रैमासिक</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', width: '98px', textAlign: 'right', fontWeight: 800 }}>चौथो त्रैमासिक</th>
                    <th style={{ border: '1px solid #64748B', padding: '7px 6px', width: '108px', textAlign: 'right', fontWeight: 800, backgroundColor: '#E2E8F0' }}>जम्मा बजेट</th>
                    <th className="no-print" style={{ border: '1px solid #64748B', padding: '7px 4px', width: '68px', textAlign: 'center', fontWeight: 800 }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceBudgetPagination.paginatedItems.map((p, idx) => {
                    const isEditing = editingSourceRowId === p.id;
                    const codeLabel = p.activityCode || toNepaliNum(sourceBudgetPagination.startIndex + idx + 1);
                    const draftTotal = sourceRowDraft.q1 + sourceRowDraft.q2 + sourceRowDraft.q3 + sourceRowDraft.q4;
                    return (
                      <tr key={p.id} style={{ backgroundColor: isEditing ? '#FEFCE8' : idx % 2 === 0 ? '#FFFFFF' : '#FAFCFF' }}>
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'center', fontWeight: 700 }}>{codeLabel}</td>
                        <td style={{ border: '1px solid #94A3B8', padding: '6px 8px' }}>
                          <div style={{ fontWeight: 600, color: '#0F172A' }}>{p.programTitle}</div>
                          {selectedBranch === 'all' && (
                            <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '1px' }}>{p.branchName}</div>
                          )}
                          {isEditing && (
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#19478C', fontWeight: 700, marginTop: '4px', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={sourceRowDraft.syncSchedule}
                                onChange={(e) => setSourceRowDraft((d) => ({ ...d, syncSchedule: e.target.checked }))}
                              />
                              १२-महिने कार्यतालिका (✓) स्वतः सिङ्क गर्ने
                            </label>
                          )}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', fontSize: '0.75rem', color: '#334155' }}>
                          {isEditing ? (
                            <input
                              type="text"
                              value={sourceRowDraft.subSector}
                              onChange={(e) => setSourceRowDraft((d) => ({ ...d, subSector: e.target.value }))}
                              style={{ ...inputStyle, padding: '3px 5px', fontSize: '0.75rem' }}
                            />
                          ) : (
                            p.subSector || p.sector || '-'
                          )}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '5px 5px', textAlign: 'center', fontWeight: 700, color: '#1E293B' }}>
                          {isEditing ? (
                            <input
                              type="text"
                              value={sourceRowDraft.subHeadNo}
                              onChange={(e) => setSourceRowDraft((d) => ({ ...d, subHeadNo: e.target.value }))}
                              style={{ ...inputStyle, padding: '3px 4px', fontSize: '0.75rem', textAlign: 'center' }}
                            />
                          ) : (
                            p.subHeadNo || '-'
                          )}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', fontSize: '0.74rem', color: '#1E3A8A', fontWeight: 600 }}>
                          {isEditing ? (
                            <input
                              type="text"
                              list="budget-source-suggestions"
                              value={sourceRowDraft.sourceOfFund}
                              onChange={(e) => setSourceRowDraft((d) => ({ ...d, sourceOfFund: e.target.value }))}
                              style={{ ...inputStyle, padding: '3px 5px', fontSize: '0.74rem' }}
                            />
                          ) : (
                            p.sourceOfFund || '-'
                          )}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center', fontWeight: 700 }}>
                          {Number(p.annualPhysicalTarget || 0) > 0 ? toNepaliNum(Number(p.annualPhysicalTarget)) : '-'}
                        </td>
                        <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center', color: '#475569' }}>
                          {p.measurableUnit || 'N/A'}
                        </td>
                        {(['q1', 'q2', 'q3', 'q4'] as const).map((qk, qIdx) => {
                          const fieldVal =
                            qIdx === 0
                              ? Number(p.q1FinancialTarget || 0)
                              : qIdx === 1
                                ? Number(p.q2FinancialTarget || 0)
                                : qIdx === 2
                                  ? Number(p.q3FinancialTarget || 0)
                                  : Number(p.q4FinancialTarget || 0);
                          return (
                            <td key={qk} style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: fieldVal > 0 ? '#0F172A' : '#94A3B8' }}>
                              {isEditing ? (
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={sourceRowDraft[qk]}
                                  onChange={(e) => setSourceRowDraft((d) => ({ ...d, [qk]: Number(e.target.value || 0) }))}
                                  style={{ ...inputStyle, padding: '3px 4px', fontSize: '0.75rem', textAlign: 'right' }}
                                />
                              ) : (
                                formatBudgetAmt(fieldVal)
                              )}
                            </td>
                          );
                        })}
                        <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontWeight: 800, color: '#047857', backgroundColor: isEditing ? '#FEF9C3' : '#F8FAFC', fontVariantNumeric: 'tabular-nums' }}>
                          {formatBudgetAmt(isEditing ? draftTotal : Number(p.annualBudgetNpr || 0))}
                        </td>
                        <td className="no-print" style={{ border: '1px solid #94A3B8', padding: '4px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {isEditing ? (
                            <div style={{ display: 'inline-flex', gap: '4px' }}>
                              <button
                                type="button"
                                disabled={saveQuarterlySourceMutation.isPending}
                                onClick={() =>
                                  saveQuarterlySourceMutation.mutate({
                                    id: p.id,
                                    ...sourceRowDraft,
                                  })
                                }
                                title="सुरक्षित गर्नुहोस्"
                                style={{ padding: '4px 6px', borderRadius: '5px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', cursor: 'pointer' }}
                              >
                                <Check size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingSourceRowId(null)}
                                title="रद्द गर्नुहोस्"
                                style={{ padding: '4px 6px', borderRadius: '5px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#475569', cursor: 'pointer' }}
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEditSourceRow(p)}
                              title="त्रैमासिक रकम / स्रोत सम्पादन गर्नुहोस्"
                              style={{ padding: '4px 6px', borderRadius: '5px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#19478C', cursor: 'pointer' }}
                            >
                              <Pencil size={12} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: '#E2E8F0', fontWeight: 800, color: '#0F172A' }}>
                    <td colSpan={7} style={{ border: '1px solid #64748B', padding: '7px 10px', textAlign: 'right' }}>
                      कुल जम्मा ({toNepaliNum(sourceBudgetRows.length)} कार्यक्रम — रु.)
                    </td>
                    <td style={{ border: '1px solid #64748B', padding: '7px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(sourceTotals.q1)}</td>
                    <td style={{ border: '1px solid #64748B', padding: '7px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(sourceTotals.q2)}</td>
                    <td style={{ border: '1px solid #64748B', padding: '7px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(sourceTotals.q3)}</td>
                    <td style={{ border: '1px solid #64748B', padding: '7px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(sourceTotals.q4)}</td>
                    <td style={{ border: '1px solid #64748B', padding: '7px 6px', textAlign: 'right', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(sourceTotals.total)}</td>
                    <td className="no-print" style={{ border: '1px solid #64748B' }} />
                  </tr>
                </tfoot>
              </table>
              <datalist id="budget-source-suggestions">
                {sourceOptions.map((src) => (
                  <option key={src} value={src} />
                ))}
              </datalist>
              <Pagination
                currentPage={sourceBudgetPagination.currentPage}
                totalPages={sourceBudgetPagination.totalPages}
                totalItems={sourceBudgetPagination.totalItems}
                pageSize={sourceBudgetPagination.pageSize}
                startIndex={sourceBudgetPagination.startIndex}
                endIndex={sourceBudgetPagination.endIndex}
                onPageChange={sourceBudgetPagination.setCurrentPage}
                onPageSizeChange={sourceBudgetPagination.setPageSize}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ANNUAL PROCUREMENT PLAN (PPR 2064 Rule 8(1) + e-GP — Dynamic Multi-Municipality 4-Sheet Workspace) */}
      {activeTab === 'procurement' && (
        <AnnualProcurementPlanWorkspace
          palikaName={palikaName}
          palikaProvince={palikaProvince}
          palikaAddress={palikaAddress}
          logoUrl={logoUrl}
          selectedFY={selectedFY}
          selectedBranch={selectedBranch}
          branches={branches}
          sourceOptions={sourceOptions}
          rawPlans={rawPlans}
          procurementSummary={plansData?.procurementSummary}
          multiSourceGroups={plansData?.multiSourceGroups}
          onRefresh={invalidateAll}
          onNotify={setNotice}
          onPushToProcurement={(planId) => pushProcMutation.mutate(planId)}
          onNavigateToProcurement={() => navigate('/app/procurement')}
          onNavigateToProjects={() => navigate('/app/projects')}
          isPushing={pushProcMutation.isPending}
        />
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
              onClick={() => {
                setMonthlyForm((prev) => ({
                  ...prev,
                  branchName:
                    selectedBranch !== 'all'
                      ? selectedBranch
                      : prev.branchName || defaultBranchName || branches[0] || '',
                }));
                setShowMonthlyModal(true);
              }}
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
                  {monthlyPagination.paginatedItems.map((r: BranchMonthlyReportItem) => (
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
              <Pagination
                currentPage={monthlyPagination.currentPage}
                totalPages={monthlyPagination.totalPages}
                totalItems={monthlyPagination.totalItems}
                pageSize={monthlyPagination.pageSize}
                startIndex={monthlyPagination.startIndex}
                endIndex={monthlyPagination.endIndex}
                onPageChange={monthlyPagination.setCurrentPage}
                onPageSizeChange={monthlyPagination.setPageSize}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB: BRANCH QUARTERLY PROGRESS (Q1-Q4) & PROACTIVE DISCLOSURE (RTI ACT 2064 SECTION 5) */}
      {(activeTab === 'branch_quarterly' || activeTab === 'proactive_disclosure') && (
        <QuarterlyProactiveDisclosureWorkspace
          mode={activeTab}
          tenantId={tenantId}
          fiscalYear={selectedFY}
          selectedBranch={selectedBranch}
          branches={branches}
          isCaoOrAdmin={isCaoOrAdmin}
          palikaName={palikaName}
          palikaProvince={palikaProvince}
          palikaAddress={palikaAddress}
          logoUrl={logoUrl}
          onNotify={setNotice}
        />
      )}

      {/* TAB 4: QUARTERLY / TRIMESTER EXECUTIVE ROLLUP & PRINT */}
      {activeTab === 'quarterly' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="no-print" style={{ ...cardStyle, padding: '1rem 1.2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'समग्र वार्षिक' },
                { id: 'Q1', label: 'प्रथम त्रैमासिक (साउन, भदौ र असोज)' },
                { id: 'Q2', label: 'दोस्रो त्रैमासिक (कात्तिक, मङ्सिर र पुस)' },
                { id: 'Q3', label: 'तेस्रो त्रैमासिक (माघ, फागुन र चैत)' },
                { id: 'Q4', label: 'चौथो त्रैमासिक (वैशाख, जेठ र असार)' },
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

      {/* MODAL: CREATE / EDIT ACTION PLAN (Official 12-Month Work Plan Format) */}
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '660px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem', borderTop: '4px solid #2460B9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
                {editingPlanId ? 'वार्षिक कार्ययोजना क्रियाकलाप सम्पादन' : 'नयाँ क्रियाकलाप / शीर्षक थप्नुहोस्'}
              </h3>
              <button type="button" onClick={() => { setShowCreateModal(false); setEditingPlanId(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label style={labelStyle}>जिम्मेवार शाखा / जिम्मेवारी (कसले गर्ने ?) *</label>
                <select
                  value={planForm.branchName}
                  onChange={(e) => setPlanForm({ ...planForm, branchName: e.target.value, responsiblePerson: e.target.value })}
                  style={inputStyle}
                >
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>क्र.सं. (उदा: (क), १, १.१, २.१)</label>
                <input type="text" placeholder="उदा: १.१" value={planForm.activityCode} onChange={(e) => setPlanForm({ ...planForm, activityCode: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '6px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700, color: '#19478C', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={planForm.isHeading}
                    onChange={(e) => setPlanForm({ ...planForm, isHeading: e.target.checked })}
                  />
                  मुख्य शीर्षक / समूह हरफ हो
                </label>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>क्रियाकलाप / कार्यक्रमको नाम *</label>
                <input
                  type="text"
                  placeholder="उदा: उद्यम विकास समिति बैठक, घरधुरी सर्वेक्षण (फारम ए)..."
                  value={planForm.programTitle}
                  onChange={(e) => setPlanForm({ ...planForm, programTitle: e.target.value })}
                  style={inputStyle}
                />
              </div>

              {!planForm.isHeading && (
                <>
                  <div>
                    <label style={labelStyle}>इकाइ (उदा: जना, वटा, पटक)</label>
                    <input
                      type="text"
                      list="action-plan-units"
                      value={planForm.measurableUnit}
                      onChange={(e) => setPlanForm({ ...planForm, measurableUnit: e.target.value })}
                      style={inputStyle}
                    />
                    <datalist id="action-plan-units">
                      <option value="जना" />
                      <option value="वटा" />
                      <option value="पटक" />
                      <option value="समूह" />
                      <option value="थान" />
                      <option value="कि.मि." />
                      <option value="प्रतिवेदन" />
                    </datalist>
                  </div>
                  <div>
                    <label style={labelStyle}>लक्ष्य (परिमाण)</label>
                    <input type="number" min="0" value={planForm.annualPhysicalTarget} onChange={(e) => setPlanForm({ ...planForm, annualPhysicalTarget: Number(e.target.value) })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>विनियोजित बजेट (रु.)</label>
                    <input type="number" min="0" value={planForm.annualBudgetNpr} onChange={(e) => setPlanForm({ ...planForm, annualBudgetNpr: Number(e.target.value) })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>खर्च शीर्षक नं.</label>
                    <input type="text" placeholder="उदा: ३११५१, २२५२२" value={planForm.subHeadNo} onChange={(e) => setPlanForm({ ...planForm, subHeadNo: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>उप क्षेत्र</label>
                    <input type="text" placeholder="उदा: यातयात पूर्वाधार, स्वास्थ्य" value={planForm.subSector} onChange={(e) => setPlanForm({ ...planForm, subSector: e.target.value })} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>बजेट स्रोत</label>
                    <input type="text" list="budget-source-suggestions" placeholder="उदा: नेपाल सरकार - समानिकरण अनुदान" value={planForm.sourceOfFund} onChange={(e) => setPlanForm({ ...planForm, sourceOfFund: e.target.value })} style={inputStyle} />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>समय तालिका (१२ महिना — सम्पन्न हुने महिनाहरूमा क्लिक गर्नुहोस्)</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '6px' }}>
                      {FISCAL_MONTHS_OFFICIAL.map((m) => {
                        const selected = planForm.scheduleMonths.includes(m.num);
                        return (
                          <button
                            key={m.num}
                            type="button"
                            onClick={() =>
                              setPlanForm((prev) => ({
                                ...prev,
                                scheduleMonths: prev.scheduleMonths.includes(m.num)
                                  ? prev.scheduleMonths.filter((x) => x !== m.num)
                                  : [...prev.scheduleMonths, m.num].sort((a, b) => a - b),
                              }))
                            }
                            style={{
                              padding: '6px 4px',
                              borderRadius: '7px',
                              border: selected ? '1.5px solid #19478C' : '1px solid #CBD5E1',
                              backgroundColor: selected ? '#2460B9' : '#F8FAFC',
                              color: selected ? '#FFFFFF' : '#334155',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>कैफियत</label>
                    <input
                      type="text"
                      placeholder="ऐच्छिक टिप्पणी..."
                      value={planForm.remarks}
                      onChange={(e) => setPlanForm({ ...planForm, remarks: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.4rem', borderTop: '1px solid #F1F5F9' }}>
              <button type="button" onClick={() => { setShowCreateModal(false); setEditingPlanId(null); }} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}>रद्द</button>
              <button
                type="button"
                disabled={createPlanMutation.isPending || !planForm.programTitle.trim()}
                onClick={() =>
                  createPlanMutation.mutate({
                    ...planForm,
                    responsiblePerson: planForm.branchName,
                    fiscalYear: selectedFY,
                    ...(!planForm.isHeading && planForm.scheduleMonths.length > 0
                      ? { syncQuartersFromSchedule: true }
                      : {}),
                  } as Partial<ActionPlanItem>)
                }
                style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#2460B9', color: '#FFFFFF', cursor: 'pointer', fontWeight: 700 }}
              >
                {editingPlanId ? 'अद्यावधिक गर्नुहोस्' : 'सुरक्षित गर्नुहोस्'}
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
                  Red Book बजेट तालिका र स्रोतमा स्वतः सिङ्क गर्नुहोस्
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: '#0F4C81', marginTop: '1rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={excelSyncWorksToProjects} onChange={(e) => setExcelSyncWorksToProjects(e.target.checked)} />
                  निर्माण कार्य (Works) योजनाहरू /app/projects मा पनि स्वतः जोड्नुहोस्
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
                {importExcelRowsMutation.isPending ? 'आयात हुँदैछ...' : `आ.व. ${selectedFY} मा (${excelPreviewRows.length} वटा) एकीकृत बजेटबुक सिङ्क गर्नुहोस्`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BUDGET BOOK CASCADE IMPACT SUMMARY (बजेटबुक सिङ्क प्रभाव सारांश) */}
      {cascadeSummaryResult && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1400, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', width: '100%', maxWidth: '720px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.28)' }}>
            <div style={{ background: 'linear-gradient(135deg, #065F46 0%, #0F4C81 100%)', color: '#FFFFFF', padding: '1.15rem 1.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <CheckCircle2 size={24} color="#6EE7B7" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                    बजेटबुक सिङ्क प्रभाव सारांश (Cascade Summary)
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#D1FAE5', marginTop: '2px' }}>
                    {palikaName} • आर्थिक वर्ष {cascadeSummaryResult.fiscalYear} — सम्पूर्ण पालिका प्रणालीमा स्वतः प्रतिबिम्बित
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setCascadeSummaryResult(null)} style={{ background: 'rgba(255,255,255,0.16)', border: 'none', borderRadius: '8px', color: '#FFFFFF', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1.25rem 1.4rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.7rem' }}>
                <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderLeft: '4px solid #1D4ED8', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1E40AF' }}>१. मूल बजेट शीर्षक</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.totalBudgetsAffected)} वटा
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    नयाँ: {toNepaliNum(cascadeSummaryResult.budgetsCreated)} • अपडेट: {toNepaliNum(cascadeSummaryResult.budgetsUpdated)} • स्रोत: +{toNepaliNum(cascadeSummaryResult.budgetSourcesCreated)}
                  </div>
                </div>

                <div style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderLeft: '4px solid #059669', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#065F46' }}>२. वार्षिक कार्ययोजना</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.totalActionPlansAffected)} वटा
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    नयाँ: {toNepaliNum(cascadeSummaryResult.actionPlansCreated)} • अपडेट: {toNepaliNum(cascadeSummaryResult.actionPlansUpdated)}
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderLeft: '4px solid #D97706', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#92400E' }}>३. वार्षिक खरिद योजना</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.procurementIncludedCount)} समावेश
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    निर्माण: {toNepaliNum(cascadeSummaryResult.procurementWorksCount)} • मालसामान: {toNepaliNum(cascadeSummaryResult.procurementGoodsCount)} • सेवा: {toNepaliNum(cascadeSummaryResult.procurementServicesCount)}
                  </div>
                </div>

                <div style={{ backgroundColor: '#F5F3FF', border: '1px solid #DDD6FE', borderLeft: '4px solid #7C3AED', borderRadius: '10px', padding: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5B21B6' }}>४. निर्माण आयोजना</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {toNepaliNum(cascadeSummaryResult.totalProjectsAffected)} वटा
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                    नयाँ: {toNepaliNum(cascadeSummaryResult.projectsCreated)} • अपडेट: {toNepaliNum(cascadeSummaryResult.projectsUpdated)}
                  </div>
                </div>
              </div>

              <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ fontSize: '0.82rem', color: '#334155', fontWeight: 700 }}>
                  आ.व. {cascadeSummaryResult.fiscalYear} को कुल विनियोजित बजेट (SSOT):
                </div>
                <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#047857' }}>
                  रु. {formatBudgetAmt(cascadeSummaryResult.totalAllocatedBudgetNpr)}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.35rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => { setCascadeSummaryResult(null); navigate('/app/projects'); }} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #C4B5FD', backgroundColor: '#F5F3FF', color: '#5B21B6', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                    योजना सम्झौता हेर्नुहोस् →
                  </button>
                  <button type="button" onClick={() => { setCascadeSummaryResult(null); navigate('/app'); }} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#1E40AF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                    ड्यासबोर्ड हेर्नुहोस् →
                  </button>
                  <button type="button" onClick={() => { setCascadeSummaryResult(null); navigate('/budget'); }} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                    सार्वजनिक बजेट ट्र्याकर →
                  </button>
                </div>
                <button type="button" onClick={() => setCascadeSummaryResult(null)} style={{ padding: '0.48rem 1.15rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                  ठीक छ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

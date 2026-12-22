import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Plus,
  Upload,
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
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import {
  FISCAL_MONTHS_OFFICIAL,
  NEPALI_MONTHS,
  PROCUREMENT_METHOD_LABELS,
  cardStyle,
  formatBudgetAmt,
  formatNpr,
  getEffectiveScheduleMonths,
  inputStyle,
  labelStyle,
  toNepaliNum,
} from './actionPlanConstants';

const AnnualProcurementPlanWorkspace = lazy(() =>
  import('./AnnualProcurementPlanWorkspace').then((m) => ({ default: m.AnnualProcurementPlanWorkspace })),
);
const QuarterlyProactiveDisclosureWorkspace = lazy(() =>
  import('./QuarterlyProactiveDisclosureWorkspace').then((m) => ({ default: m.QuarterlyProactiveDisclosureWorkspace })),
);
import type { ActionPlanMonthlyFormState } from './components/ActionPlanModals';
import { IMPLEMENTATION_STAGE_META } from './components/BranchProgramProgressTable';

const ActionPlanModals = lazy(() =>
  import('./components/ActionPlanModals').then((m) => ({ default: m.ActionPlanModals })),
);
const ActionPlanSecondaryTabs = lazy(() =>
  import('./components/ActionPlanSecondaryTabs').then((m) => ({ default: m.ActionPlanSecondaryTabs })),
);

type ActiveTab =
  | 'plans'
  | 'source_budget'
  | 'procurement'
  | 'monthly'
  | 'branch_quarterly'
  | 'proactive_disclosure'
  | 'quarterly';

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
  const { confirm, confirmModal } = useConfirm();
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
        prev === 'quarterly' || prev === 'branch_quarterly' || prev === 'proactive_disclosure' || prev === 'monthly'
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
  const [showQuarterColsInPlan, setShowQuarterColsInPlan] = useState<boolean>(false);
  const [freezeRiskOnly, setFreezeRiskOnly] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedQuarter, setSelectedQuarter] = useState<string>('all');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRedBookModal, setShowRedBookModal] = useState(false);
  const [showMonthlyModal, setShowMonthlyModal] = useState(false);
  const [editingMonthlyReport, setEditingMonthlyReport] = useState<BranchMonthlyReportItem | null>(null);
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
  const [monthlyForm, setMonthlyForm] = useState<ActionPlanMonthlyFormState>({
    actionPlanId: '',
    branchName: '',
    monthNepali: 'मङ्सिर',
    physicalAchievedQty: 0,
    physicalProgressPercent: 0,
    monthlyExpenditureNpr: 0,
    cumulativeExpenditureNpr: 0,
    challengesFaced: '',
    correctiveActions: '',
    nextMonthPlan: '',
    submitImmediately: true,
    unitType: 'branch',
    programUpdates: [],
    unitIndicators: {},
  });

  // Executive Quarterly Decision Note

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



  const handleDownloadTemplate = async () => {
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
    const XLSX = await import('xlsx');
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

  const handleExportThreeSheetExcel = async () => {
    const { exportThreeSheetExcel } = await import('./actionPlanPrintExport');
    await exportThreeSheetExcel({
      palikaName,
      palikaAddress,
      selectedFY,
      selectedBranch,
      plans,
      sourceBudgetRows,
      sourceTotals,
      filteredSourceSummary,
    });
  };

  const handlePrintSourceBudget = async () => {
    const { printSourceBudget } = await import('./actionPlanPrintExport');
    printSourceBudget({
      palikaName,
      palikaProvince,
      palikaAddress,
      logoUrl,
      selectedFY,
      selectedBranch,
      selectedSource,
      selectedSubSector,
      sourceBudgetRows,
      sourceTotals,
    });
  };

  const handleToggleMonthCell = (p: ActionPlanItem, monthNum: number) => {
    if (p.isHeading) return;
    const current = getEffectiveScheduleMonths(p);
    const next = current.includes(monthNum)
      ? current.filter((m) => m !== monthNum)
      : [...current, monthNum].sort((a, b) => a - b);
    quickScheduleMutation.mutate({ id: p.id, scheduleMonths: next });
  };

  const handlePrintOfficialWorkPlan = async () => {
    const { printOfficialWorkPlan } = await import('./actionPlanPrintExport');
    printOfficialWorkPlan({
      palikaName,
      palikaProvince,
      palikaAddress,
      logoUrl,
      selectedFY,
      selectedBranch,
      plans,
    });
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
      {/* Official Nepal Gov Clean Header (Compact in reporting mode inside hub) */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          borderTop: '3px solid #264F8B',
          padding: standaloneMode === 'reporting' ? '12px 16px' : '16px 20px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: standaloneMode === 'reporting' ? '0.6rem' : '0.85rem',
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
                e-GP (≤ रु. १० लाख): <strong style={{ color: '#19478C' }}>{toNepaliNum(plansData?.procurementSummary?.mandatoryEgpUnder10LakhCount ?? 0)} वटा</strong>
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

      {/* Balanced Tab Dock — Compact pill strip when embedded in /app/branch-progress reporting hub */}
      {standaloneMode === 'reporting' ? (
        <div
          className="no-print"
          role="tablist"
          aria-label="शाखा प्रगति खण्डहरू"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            backgroundColor: '#F1F5F9',
            border: '1px solid #CBD5E1',
            borderRadius: '10px',
            padding: '0.3rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', flex: '1 1 360px' }}>
            {[
              { id: 'branch_quarterly' as ActiveTab, label: 'शाखा / वडा प्रगति', icon: BookOpen },
              { id: 'proactive_disclosure' as ActiveTab, label: 'स्वतः प्रकाशन (RTI)', icon: ShieldCheck },
              { id: 'quarterly' as ActiveTab, label: 'वित्तीय Rollup र Excel', icon: Printer },
            ].map((t) => {
              const Icon = t.icon;
              const active =
                activeTab === t.id ||
                (t.id === 'branch_quarterly' && activeTab === 'monthly');
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  style={{
                    flex: '1 1 150px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                    padding: '0.46rem 0.75rem',
                    borderRadius: '7px',
                    border: active ? '1px solid #CBD5E1' : '1px solid transparent',
                    backgroundColor: active ? '#FFFFFF' : 'transparent',
                    color: active ? '#264F8B' : '#475569',
                    fontWeight: active ? 800 : 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    boxShadow: active ? '0 1px 3px rgba(15, 23, 42, 0.08)' : 'none',
                  }}
                >
                  <Icon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {(activeTab === 'branch_quarterly' || activeTab === 'monthly') && (
            <div style={{ display: 'inline-flex', backgroundColor: '#E2E8F0', padding: '2px', borderRadius: '7px', gap: '2px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('branch_quarterly')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '0.32rem 0.7rem',
                  borderRadius: '5px',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  backgroundColor: activeTab === 'branch_quarterly' ? '#059669' : 'transparent',
                  color: activeTab === 'branch_quarterly' ? '#FFFFFF' : '#334155',
                }}
              >
                <BookOpen size={12} /> त्रैमासिक (Q1–Q4)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('monthly')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '0.32rem 0.7rem',
                  borderRadius: '5px',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  backgroundColor: activeTab === 'monthly' ? '#264F8B' : 'transparent',
                  color: activeTab === 'monthly' ? '#FFFFFF' : '#334155',
                }}
              >
                <Clock size={12} /> मासिक (७-दिने SLA)
              </button>
            </div>
          )}
        </div>
      ) : (standaloneMode === 'plans' || standaloneMode === 'all') && (
      <div
        className={`no-print gov-tab-dock ${standaloneMode === 'plans' ? 'gov-tab-dock--2' : 'gov-tab-dock--3'}`}
        role="tablist"
        aria-label="वार्षिक कार्ययोजना खण्डहरू"
      >
        {(standaloneMode === 'plans'
          ? [
              { id: 'plans' as ActiveTab, label: `१. वार्षिक कार्ययोजना (१२ महिने समय तालिका • ${toNepaliNum(plans.length)})`, icon: ClipboardList },
              { id: 'source_budget' as ActiveTab, label: `२. बजेट स्रोत विवरण (त्रैमासिक विभाजन Q1–Q4 • ${toNepaliNum(sourceBudgetRows.length)})`, icon: Coins },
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
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`gov-tab-btn${active ? ' active' : ''}`}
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
                            <div style={{ fontSize: '0.71rem', color: '#047857', fontWeight: 700, marginTop: '2px', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                              <span>
                                बजेट: रु. {toNepaliNum(Number(p.annualBudgetNpr).toLocaleString('en-IN'))}
                                {p.sourceOfFund ? <span style={{ color: '#19478C', fontWeight: 600 }}> • {p.sourceOfFund}</span> : null}
                              </span>
                              {(() => {
                                const stKey = (p.implementationStage || 'not_started') as keyof typeof IMPLEMENTATION_STAGE_META;
                                const meta = IMPLEMENTATION_STAGE_META[stKey] || IMPLEMENTATION_STAGE_META.not_started;
                                const pct = Number(p.physicalProgressPercent || 0);
                                return (
                                  <span style={{ fontSize: '0.66rem', fontWeight: 800, padding: '1px 6px', borderRadius: '999px', backgroundColor: meta.bg, color: meta.color, border: `1px solid ${meta.border}` }}>
                                    {meta.label}{pct > 0 ? ` (${toNepaliNum(pct)}%)` : ''}
                                  </span>
                                );
                              })()}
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
                                if (!(await confirm({ title: 'क्रियाकलाप हटाउने पुष्टि', message: 'यो क्रियाकलाप हटाउन निश्चित हुनुहुन्छ?', tone: 'danger', confirmText: 'हटाउनुहोस्' }))) return;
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

      {(activeTab === 'source_budget' || activeTab === 'monthly' || activeTab === 'quarterly') && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>लोड हुँदैछ...</div>}>
          <ActionPlanSecondaryTabs
            activeTab={activeTab}
            tenantId={tenantId}
            palikaName={palikaName}
            palikaProvince={palikaProvince}
            palikaAddress={palikaAddress}
            logoUrl={logoUrl}
            selectedFY={selectedFY}
            selectedBranch={selectedBranch}
            selectedSource={selectedSource}
            setSelectedSource={setSelectedSource}
            selectedSubSector={selectedSubSector}
            setSelectedSubSector={setSelectedSubSector}
            sourceOptions={sourceOptions}
            subSectorOptions={subSectorOptions}
            sourceBudgetRows={sourceBudgetRows}
            sourceTotals={sourceTotals}
            filteredSourceSummary={filteredSourceSummary}
            plans={plans}
            isPlansLoading={isPlansLoading}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedQuarter={selectedQuarter}
            setSelectedQuarter={setSelectedQuarter}
            monthlyReports={monthlyReports}
            isMonthlyLoading={isMonthlyLoading}
            accessProfile={monthlyData?.accessProfile}
            sla={sla}
            isCaoOrAdmin={isCaoOrAdmin}
            setNotice={setNotice}
            invalidateAll={invalidateAll}
            invalidateBudgets={() => queryClient.invalidateQueries({ queryKey: ['budgets'] })}
            onOpenMonthlyModal={() => {
              setEditingMonthlyReport(null);
              setMonthlyForm((prev) => ({
                ...prev,
                branchName:
                  selectedBranch !== 'all'
                    ? selectedBranch
                    : prev.branchName || defaultBranchName || branches[0] || '',
              }));
              setShowMonthlyModal(true);
            }}
            onEditMonthlyReport={(report) => {
              setEditingMonthlyReport(report);
              setShowMonthlyModal(true);
            }}
            onSwitchToPlans={() => setActiveTab('plans')}
            handleExportThreeSheetExcel={handleExportThreeSheetExcel}
            handlePrintSourceBudget={handlePrintSourceBudget}
            onTriggerExcelUpload={() => excelInputRef.current?.click()}
            isParsingExcel={isParsingExcel}
          />
        </Suspense>
      )}

      {/* TAB 2: ANNUAL PROCUREMENT PLAN (PPR 2064 Rule 8(1) + e-GP — Dynamic Multi-Municipality 4-Sheet Workspace) */}
      {activeTab === 'procurement' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>लोड हुँदैछ...</div>}>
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
        </Suspense>
      )}

      {/* TAB: BRANCH QUARTERLY PROGRESS (Q1-Q4) & PROACTIVE DISCLOSURE (RTI ACT 2064 SECTION 5) */}
      {(activeTab === 'branch_quarterly' || activeTab === 'proactive_disclosure') && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>लोड हुँदैछ...</div>}>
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
        </Suspense>
      )}

      {(showCreateModal || showRedBookModal || showMonthlyModal || showExcelPreviewModal || Boolean(cascadeSummaryResult)) && (
        <Suspense fallback={null}>
          <ActionPlanModals
            palikaName={palikaName}
            selectedFY={selectedFY}
            branches={branches}
            plans={plans}
            navigate={navigate}
            showCreateModal={showCreateModal}
            setShowCreateModal={setShowCreateModal}
            editingPlanId={editingPlanId}
            setEditingPlanId={setEditingPlanId}
            planForm={planForm}
            setPlanForm={setPlanForm}
            createPlanMutation={createPlanMutation}
            showRedBookModal={showRedBookModal}
            setShowRedBookModal={setShowRedBookModal}
            unlinkedData={unlinkedData}
            redBookBranch={redBookBranch}
            setRedBookBranch={setRedBookBranch}
            redBookMethod={redBookMethod}
            setRedBookMethod={setRedBookMethod}
            redBookContractBs={redBookContractBs}
            setRedBookContractBs={setRedBookContractBs}
            redBookQuarterFocus={redBookQuarterFocus}
            setRedBookQuarterFocus={setRedBookQuarterFocus}
            selectedBudgetIds={selectedBudgetIds}
            setSelectedBudgetIds={setSelectedBudgetIds}
            fromBudgetMutation={fromBudgetMutation}
            showMonthlyModal={showMonthlyModal}
            setShowMonthlyModal={setShowMonthlyModal}
            editingMonthlyReport={editingMonthlyReport}
            setEditingMonthlyReport={setEditingMonthlyReport}
            monthlyForm={monthlyForm}
            setMonthlyForm={setMonthlyForm}
            createMonthlyMutation={createMonthlyMutation}
            onNotify={setNotice}
            showExcelPreviewModal={showExcelPreviewModal}
            setShowExcelPreviewModal={setShowExcelPreviewModal}
            excelParseResult={excelParseResult}
            excelPreviewRows={excelPreviewRows}
            setExcelPreviewRows={setExcelPreviewRows}
            excelColumnMap={excelColumnMap}
            setExcelColumnMap={setExcelColumnMap}
            excelFileObj={excelFileObj}
            excelAmountUnit={excelAmountUnit}
            setExcelAmountUnit={setExcelAmountUnit}
            excelQuarterSplit={excelQuarterSplit}
            setExcelQuarterSplit={setExcelQuarterSplit}
            excelDefaultContractBs={excelDefaultContractBs}
            setExcelDefaultContractBs={setExcelDefaultContractBs}
            excelSyncRedBook={excelSyncRedBook}
            setExcelSyncRedBook={setExcelSyncRedBook}
            excelSyncWorksToProjects={excelSyncWorksToProjects}
            setExcelSyncWorksToProjects={setExcelSyncWorksToProjects}
            runExcelParse={runExcelParse}
            importExcelRowsMutation={importExcelRowsMutation}
            cascadeSummaryResult={cascadeSummaryResult}
            setCascadeSummaryResult={setCascadeSummaryResult}
          />
        </Suspense>
      )}
      {confirmModal}
    </div>
  );
};

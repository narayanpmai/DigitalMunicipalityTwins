import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FolderGit2,
  Globe,
  Layers,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  actionPlansApi,
  type ActionPlanItem,
  type MultiSourceGroupItem,
  type ProcurementSummaryStats,
} from '../../api/actionPlans';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';

type ProcSubTab = 'app' | 'screening' | 'summary' | 'source_register';

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliNum = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

const formatBudgetAmt = (amt: number): string => {
  const v = Number(amt || 0);
  if (!v) return '-';
  return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const CATEGORY_LABELS: Record<string, string> = {
  works: 'निर्माण कार्य / पूँजीगत खरिद',
  goods: 'मालसामान खरिद',
  services: 'सेवा / परामर्श खरिद',
  program_review: 'कार्यक्रम / छनोट आवश्यक',
  non_procurement: 'गैर-खरिद (तलब/भत्ता/अनुदान)',
};

const INCLUSION_LABELS: Record<string, { label: string; bg: string; fg: string; border: string }> = {
  included: { label: 'खरिद योजनामा समावेश', bg: '#ECFDF5', fg: '#065F46', border: '#A7F3D0' },
  pending_review: { label: 'पुष्टि गर्न बाँकी', bg: '#FFFBEB', fg: '#92400E', border: '#FDE68A' },
  excluded: { label: 'गैर-खरिद / हटाइएको', bg: '#F1F5F9', fg: '#475569', border: '#CBD5E1' },
};

const METHOD_LABELS: Record<string, string> = {
  ncb: 'खुला बोलपत्र (NCB)',
  sq: 'सिलबन्दी दरभाउपत्र (SQ)',
  direct: 'सोझै खरिद / कोटेसन',
  users_committee: 'उपभोक्ता समिति',
  consulting: 'परामर्श सेवा (EOI/RFP)',
};

const QUARTER_LABELS: Record<string, string> = {
  Q1: 'पहिलो त्रैमासिक',
  Q2: 'दोस्रो त्रैमासिक',
  Q3: 'तेस्रो त्रैमासिक',
  Q4: 'चौथो त्रैमासिक',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.48rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.82rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

interface Props {
  palikaName: string;
  palikaProvince: string;
  palikaAddress: string;
  logoUrl: string;
  selectedFY: string;
  selectedBranch: string;
  branches: string[];
  sourceOptions: string[];
  rawPlans: ActionPlanItem[];
  procurementSummary?: ProcurementSummaryStats;
  multiSourceGroups?: MultiSourceGroupItem[];
  onRefresh: () => void;
  onNotify: (n: { type: 'success' | 'error'; text: string }) => void;
  onPushToProcurement: (planId: string) => void;
  onNavigateToProcurement: () => void;
  onNavigateToProjects?: () => void;
  isPushing: boolean;
}

interface DisplayAppRow {
  rowKey: string;
  isMergedPackage: boolean;
  primaryItem: ActionPlanItem;
  memberItems: ActionPlanItem[];
  packageNo: string;
  programTitle: string;
  costCenterOrBranch: string;
  subHeadNo: string;
  category: string;
  sourceLabel: string;
  estimatedCost: number;
  method: string;
  isEgp: boolean;
  quarterFocus: string;
  estimateDate: string;
  tenderDate: string;
  contractDate: string;
  completionDate: string;
  location: string;
  branchName: string;
  decisionNote: string;
  freezeRisk: boolean;
}

export const AnnualProcurementPlanWorkspace: React.FC<Props> = ({
  palikaName,
  palikaProvince,
  palikaAddress,
  logoUrl,
  selectedFY,
  selectedBranch,
  branches,
  sourceOptions,
  rawPlans,
  procurementSummary,
  multiSourceGroups = [],
  onRefresh,
  onNotify,
  onPushToProcurement,
  onNavigateToProcurement,
  onNavigateToProjects,
  isPushing,
}) => {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState<ProcSubTab>('app');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [inclusionFilter, setInclusionFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [egpOnly, setEgpOnly] = useState(false);
  const [freezeRiskOnly, setFreezeRiskOnly] = useState(false);
  const [groupByPackage, setGroupByPackage] = useState(true);
  const [appScope, setAppScope] = useState<'included_only' | 'included_and_pending'>('included_only');
  const [selectedForMerge, setSelectedForMerge] = useState<string[]>([]);
  const [customPackageNo, setCustomPackageNo] = useState('');

  // Add/Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    branchName: '',
    costCenter: '',
    programTitle: '',
    subHeadNo: '31151',
    subSector: '',
    sourceOfFund: '',
    annualBudgetNpr: 0,
    procurementCategory: 'works',
    procurementInclusion: 'included',
    isEgp: true,
    procurementMethod: 'ncb',
    packageNo: '',
    quarterFocus: 'Q1',
    estimateTargetDateBs: '',
    tenderPublishDateBs: '',
    contractTargetDateBs: '',
    completionTargetDateBs: '',
    implementationLocation: '',
    procurementDecisionNote: '',
  });

  const nonHeadingPlans = useMemo(() => rawPlans.filter((p) => !p.isHeading), [rawPlans]);

  // Dynamic live stats (always accurate even when filtered by branch)
  const liveStats = useMemo(() => {
    const threshold = procurementSummary?.rule8ThresholdNpr ?? 1_000_000;
    let includedCount = 0;
    let mandatoryOver10Lakh = 0;
    let mandatoryEgpUnder10Lakh = 0;
    let pendingCount = 0;
    let excludedCount = 0;
    let worksCount = 0;
    let goodsCount = 0;
    let servicesCount = 0;
    let programReviewCount = 0;
    let nonProcCount = 0;
    let totalBudget = 0;
    let includedBudget = 0;

    for (const p of nonHeadingPlans) {
      const amt = Number(p.annualBudgetNpr || 0);
      totalBudget += amt;
      const cat = p.procurementCategory || 'program_review';
      const inc = p.procurementInclusion || (amt > threshold || p.isEgp ? 'included' : 'pending_review');
      if (cat === 'works') worksCount++;
      else if (cat === 'goods') goodsCount++;
      else if (cat === 'services') servicesCount++;
      else if (cat === 'program_review') programReviewCount++;
      else nonProcCount++;

      if (inc === 'included') {
        includedCount++;
        includedBudget += amt;
        if (amt > threshold) mandatoryOver10Lakh++;
        else if (p.isEgp) mandatoryEgpUnder10Lakh++;
      } else if (inc === 'pending_review') {
        pendingCount++;
      } else {
        excludedCount++;
      }
    }
    return {
      threshold,
      totalRows: nonHeadingPlans.length,
      includedCount,
      mandatoryOver10Lakh,
      mandatoryEgpUnder10Lakh,
      pendingCount,
      excludedCount,
      worksCount,
      goodsCount,
      servicesCount,
      programReviewCount,
      nonProcCount,
      totalBudget,
      includedBudget,
    };
  }, [nonHeadingPlans, procurementSummary]);

  const matchesSearch = (p: ActionPlanItem) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.trim().toLowerCase();
    return (
      (p.programTitle || '').toLowerCase().includes(q) ||
      (p.subHeadNo || '').toLowerCase().includes(q) ||
      (p.packageNo || '').toLowerCase().includes(q) ||
      (p.sourceOfFund || '').toLowerCase().includes(q) ||
      (p.branchName || '').toLowerCase().includes(q) ||
      (p.costCenter || '').toLowerCase().includes(q) ||
      (p.implementationLocation || '').toLowerCase().includes(q)
    );
  };

  // Filtered APP items (Official Procurement Plan)
  const appSourceItems = useMemo(() => {
    return nonHeadingPlans.filter((p) => {
      const inc = p.procurementInclusion || 'pending_review';
      if (appScope === 'included_only' && inc !== 'included') return false;
      if (appScope === 'included_and_pending' && inc === 'excluded') return false;
      if (categoryFilter !== 'all' && (p.procurementCategory || '') !== categoryFilter) return false;
      if (methodFilter !== 'all' && (p.procurementMethod || '') !== methodFilter) return false;
      if (egpOnly && !p.isEgp) return false;
      if (freezeRiskOnly && !p.freezeRiskFlag) return false;
      return matchesSearch(p);
    });
  }, [nonHeadingPlans, appScope, categoryFilter, methodFilter, egpOnly, freezeRiskOnly, searchTerm]);

  // Package-grouped or row-wise display rows for Official APP
  const appDisplayRows: DisplayAppRow[] = useMemo(() => {
    if (!groupByPackage) {
      return appSourceItems.map((p) => ({
        rowKey: p.id,
        isMergedPackage: false,
        primaryItem: p,
        memberItems: [p],
        packageNo: p.packageNo || '',
        programTitle: p.programTitle,
        costCenterOrBranch: p.costCenter || p.branchName,
        subHeadNo: p.subHeadNo || '',
        category: p.procurementCategory || 'works',
        sourceLabel: p.sourceOfFund || '-',
        estimatedCost: Number(p.annualBudgetNpr || 0),
        method: p.procurementMethod || 'ncb',
        isEgp: Boolean(p.isEgp),
        quarterFocus: p.quarterFocus || 'Q1',
        estimateDate: p.estimateTargetDateBs || '',
        tenderDate: p.tenderPublishDateBs || '',
        contractDate: p.contractTargetDateBs || '',
        completionDate: p.completionTargetDateBs || '',
        location: p.implementationLocation || (p.wardNumber ? `वडा नं. ${p.wardNumber}` : ''),
        branchName: p.branchName,
        decisionNote: p.procurementDecisionNote || '',
        freezeRisk: Boolean(p.freezeRiskFlag),
      }));
    }

    const pkgMap = new Map<string, ActionPlanItem[]>();
    const result: DisplayAppRow[] = [];
    const seenPkg = new Set<string>();

    for (const p of appSourceItems) {
      if (p.packageNo && p.packageNo.trim()) {
        const k = p.packageNo.trim();
        const arr = pkgMap.get(k) || [];
        arr.push(p);
        pkgMap.set(k, arr);
      }
    }

    for (const p of appSourceItems) {
      const k = (p.packageNo || '').trim();
      if (k && (pkgMap.get(k)?.length || 0) > 1) {
        if (seenPkg.has(k)) continue;
        seenPkg.add(k);
        const members = pkgMap.get(k)!;
        const primary = members[0];
        const totalCost = members.reduce((s, x) => s + Number(x.annualBudgetNpr || 0), 0);
        const sources = Array.from(new Set(members.map((x) => x.sourceOfFund).filter(Boolean))).join(' + ');
        result.push({
          rowKey: `pkg-${k}`,
          isMergedPackage: true,
          primaryItem: primary,
          memberItems: members,
          packageNo: k,
          programTitle: primary.programTitle,
          costCenterOrBranch: primary.costCenter || primary.branchName,
          subHeadNo: primary.subHeadNo || '',
          category: primary.procurementCategory || 'works',
          sourceLabel: sources || '-',
          estimatedCost: totalCost,
          method: primary.procurementMethod || 'ncb',
          isEgp: members.some((x) => Boolean(x.isEgp)),
          quarterFocus: primary.quarterFocus || 'Q1',
          estimateDate: primary.estimateTargetDateBs || '',
          tenderDate: primary.tenderPublishDateBs || '',
          contractDate: primary.contractTargetDateBs || '',
          completionDate: primary.completionTargetDateBs || '',
          location: primary.implementationLocation || (primary.wardNumber ? `वडा नं. ${primary.wardNumber}` : ''),
          branchName: primary.branchName,
          decisionNote: primary.procurementDecisionNote || `${toNepaliNum(members.length)} स्रोत एकीकृत प्याकेज`,
          freezeRisk: members.some((x) => Boolean(x.freezeRiskFlag)),
        });
      } else {
        result.push({
          rowKey: p.id,
          isMergedPackage: false,
          primaryItem: p,
          memberItems: [p],
          packageNo: k,
          programTitle: p.programTitle,
          costCenterOrBranch: p.costCenter || p.branchName,
          subHeadNo: p.subHeadNo || '',
          category: p.procurementCategory || 'works',
          sourceLabel: p.sourceOfFund || '-',
          estimatedCost: Number(p.annualBudgetNpr || 0),
          method: p.procurementMethod || 'ncb',
          isEgp: Boolean(p.isEgp),
          quarterFocus: p.quarterFocus || 'Q1',
          estimateDate: p.estimateTargetDateBs || '',
          tenderDate: p.tenderPublishDateBs || '',
          contractDate: p.contractTargetDateBs || '',
          completionDate: p.completionTargetDateBs || '',
          location: p.implementationLocation || (p.wardNumber ? `वडा नं. ${p.wardNumber}` : ''),
          branchName: p.branchName,
          decisionNote: p.procurementDecisionNote || '',
          freezeRisk: Boolean(p.freezeRiskFlag),
        });
      }
    }
    return result;
  }, [appSourceItems, groupByPackage]);

  const appTotalCost = useMemo(() => appDisplayRows.reduce((s, r) => s + r.estimatedCost, 0), [appDisplayRows]);

  // Screening filtered rows
  const screeningRows = useMemo(() => {
    return nonHeadingPlans.filter((p) => {
      if (categoryFilter !== 'all' && (p.procurementCategory || '') !== categoryFilter) return false;
      if (inclusionFilter !== 'all' && (p.procurementInclusion || 'pending_review') !== inclusionFilter) return false;
      if (egpOnly && !p.isEgp) return false;
      return matchesSearch(p);
    });
  }, [nonHeadingPlans, categoryFilter, inclusionFilter, egpOnly, searchTerm]);

  const sourceRegisterRows = useMemo(
    () => nonHeadingPlans.filter((p) => matchesSearch(p)),
    [nonHeadingPlans, searchTerm]
  );

  const appPagination = usePagination(appDisplayRows, 20, `${selectedFY}-${selectedBranch}-${appScope}-${categoryFilter}-${methodFilter}-${egpOnly}-${freezeRiskOnly}-${groupByPackage}-${searchTerm}`);
  const screeningPagination = usePagination(screeningRows, 20, `${selectedFY}-${selectedBranch}-${categoryFilter}-${inclusionFilter}-${egpOnly}-${searchTerm}`);
  const registerPagination = usePagination(sourceRegisterRows, 20, `${selectedFY}-${selectedBranch}-${searchTerm}`);

  // Mutations
  const quickUpdateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ActionPlanItem> }) =>
      actionPlansApi.updatePlan(id, payload),
    onSuccess: () => {
      onRefresh();
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const saveModalMutation = useMutation({
    mutationFn: () => {
      const payload: Partial<ActionPlanItem> = {
        fiscalYear: selectedFY,
        branchName: form.branchName || branches[0] || 'पूर्वाधार विकास शाखा',
        costCenter: form.costCenter || undefined,
        programTitle: form.programTitle.trim(),
        subHeadNo: form.subHeadNo.trim() || undefined,
        subSector: form.subSector.trim() || undefined,
        sourceOfFund: form.sourceOfFund.trim() || undefined,
        annualBudgetNpr: Number(form.annualBudgetNpr || 0),
        procurementCategory: form.procurementCategory,
        procurementInclusion: form.isEgp && form.procurementInclusion === 'pending_review' ? 'included' : form.procurementInclusion,
        isEgp: form.isEgp,
        procurementMethod: form.procurementMethod,
        packageNo: form.packageNo.trim() || undefined,
        quarterFocus: form.quarterFocus,
        estimateTargetDateBs: form.estimateTargetDateBs.trim() || undefined,
        tenderPublishDateBs: form.tenderPublishDateBs.trim() || undefined,
        contractTargetDateBs: form.contractTargetDateBs.trim() || undefined,
        completionTargetDateBs: form.completionTargetDateBs.trim() || undefined,
        implementationLocation: form.implementationLocation.trim() || undefined,
        procurementDecisionNote: form.procurementDecisionNote.trim() || undefined,
      };
      return editingId ? actionPlansApi.updatePlan(editingId, payload) : actionPlansApi.createPlan(payload);
    },
    onSuccess: () => {
      onRefresh();
      setShowModal(false);
      setEditingId(null);
      onNotify({
        type: 'success',
        text: editingId ? 'वार्षिक खरिद योजना अद्यावधिक गरियो।' : 'नयाँ वार्षिक खरिद योजना थप गरियो।',
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const autoClassifyMutation = useMutation({
    mutationFn: (opts: { overwriteExisting: boolean; autoMergeMultiSource: boolean }) =>
      actionPlansApi.autoClassifyProcurement({ fiscalYear: selectedFY, ...opts }),
    onSuccess: (res) => {
      onRefresh();
      onNotify({
        type: 'success',
        text: `नियम ८(१) + e-GP वर्गीकरण सम्पन्न: समावेश ${toNepaliNum(res.includedCount)}, पुष्टि बाँकी ${toNepaliNum(res.pendingReviewCount)}, गैर-खरिद ${toNepaliNum(res.excludedCount)}${res.mergedPackages ? `, एकीकृत प्याकेज ${toNepaliNum(res.mergedPackages)}` : ''}।`,
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const mergePackageMutation = useMutation({
    mutationFn: (payload: { planIds: string[]; packageNo?: string; unmerge?: boolean }) =>
      actionPlansApi.mergeProcurementPackage(payload),
    onSuccess: (res) => {
      onRefresh();
      setSelectedForMerge([]);
      setCustomPackageNo('');
      onNotify({
        type: 'success',
        text: res.unmergedCount
          ? `${toNepaliNum(res.unmergedCount)} पङ्क्ति प्याकेजबाट अलग गरियो।`
          : `एकीकृत प्याकेज (${res.packageNo}) सफलतापूर्वक तयार गरियो (जम्मा रु. ${formatBudgetAmt(res.combinedBudgetNpr || 0)})।`,
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const syncToProjectsMutation = useMutation({
    mutationFn: (payload: { planIds?: string[]; syncAll?: boolean; includeScope?: 'all_works' | 'included_only' | 'pending_only' }) =>
      actionPlansApi.syncWorksToProjects({ ...payload, fiscalYear: selectedFY }),
    onSuccess: (res) => {
      onRefresh();
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      queryClient.invalidateQueries({ queryKey: ['works-sync-candidates'] });
      queryClient.invalidateQueries({ queryKey: ['public-projects'] });
      onNotify({
        type: 'success',
        text:
          res.createdCount > 0
            ? `${toNepaliNum(res.createdCount)} वटा निर्माण कार्य योजना सम्झौता प्रणाली (/app/projects) मा पठाइयो${
                res.skippedCount > 0 ? ` (${toNepaliNum(res.skippedCount)} पहिले नै जोडिएका थिए)` : ''
              }।`
            : `छानिएका सबै निर्माण कार्य (${toNepaliNum(res.skippedCount)} वटा) पहिले नै योजना सम्झौता प्रणालीमा जोडिएका छन्।`,
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const pendingWorksForProjectsCount = useMemo(
    () =>
      nonHeadingPlans.filter((p) => {
        const isWorks = (p.procurementCategory || '') === 'works';
        const inc = p.procurementInclusion || 'pending_review';
        const inScope =
          appScope === 'included_and_pending'
            ? inc !== 'excluded'
            : inc === 'included';
        return isWorks && inScope && !p.linkedProjectId;
      }).length,
    [nonHeadingPlans, appScope]
  );

  const syncedWorksForProjectsCount = useMemo(
    () =>
      nonHeadingPlans.filter((p) => {
        const isWorks = (p.procurementCategory || '') === 'works';
        const inc = p.procurementInclusion || 'pending_review';
        const inScope =
          appScope === 'included_and_pending'
            ? inc !== 'excluded'
            : inc === 'included';
        return isWorks && inScope && Boolean(p.linkedProjectId);
      }).length,
    [nonHeadingPlans, appScope]
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      branchName: selectedBranch !== 'all' ? selectedBranch : (branches[0] || ''),
      costCenter: '',
      programTitle: '',
      subHeadNo: '31151',
      subSector: '',
      sourceOfFund: sourceOptions[0] || 'आन्तरिक श्रोत - नगद',
      annualBudgetNpr: 1500000,
      procurementCategory: 'works',
      procurementInclusion: 'included',
      isEgp: true,
      procurementMethod: 'ncb',
      packageNo: '',
      quarterFocus: 'Q1',
      estimateTargetDateBs: '',
      tenderPublishDateBs: '',
      contractTargetDateBs: '',
      completionTargetDateBs: '',
      implementationLocation: '',
      procurementDecisionNote: 'नियम ८(१) / e-GP बमोजिम वार्षिक खरिद योजनामा समावेश',
    });
    setShowModal(true);
  };

  const openEditModal = (p: ActionPlanItem) => {
    setEditingId(p.id);
    setForm({
      branchName: p.branchName || branches[0] || '',
      costCenter: p.costCenter || '',
      programTitle: p.programTitle || '',
      subHeadNo: p.subHeadNo || '',
      subSector: p.subSector || p.sector || '',
      sourceOfFund: p.sourceOfFund || '',
      annualBudgetNpr: Number(p.annualBudgetNpr || 0),
      procurementCategory: p.procurementCategory || 'works',
      procurementInclusion: p.procurementInclusion || 'included',
      isEgp: Boolean(p.isEgp),
      procurementMethod: p.procurementMethod || 'ncb',
      packageNo: p.packageNo || '',
      quarterFocus: p.quarterFocus || 'Q1',
      estimateTargetDateBs: p.estimateTargetDateBs || '',
      tenderPublishDateBs: p.tenderPublishDateBs || '',
      contractTargetDateBs: p.contractTargetDateBs || '',
      completionTargetDateBs: p.completionTargetDateBs || '',
      implementationLocation: p.implementationLocation || (p.wardNumber ? `वडा नं. ${p.wardNumber}` : ''),
      procurementDecisionNote: p.procurementDecisionNote || '',
    });
    setShowModal(true);
  };

  // Official 4-Sheet Excel Export matching user's exact workbook structure (100% dynamic per tenant!)
  const handleExportFourSheetExcel = async () => {
    const XLSX = await import('xlsx');
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू';
    const wb = XLSX.utils.book_new();

    // Sheet 1: सारांश तथा निर्देशन
    const ws1Data: any[][] = [
      [palikaName],
      [`वार्षिक खरिद योजना (Annual Procurement Plan) — आ.व. ${selectedFY} (${branchLabel})`],
      [],
      ['नेपाल सरकारको सार्वजनिक खरिद नियमावली, २०६४ को नियम ८(१) (> रु. १० लाख अनिवार्य) तथा e-GP प्रणाली (जतिसुकै रकम भए पनि अनिवार्य) निर्देशनअनुसार तयार गरिएको।'],
      [],
      ['बजेट कार्यक्रम तथा खरिद सारांश', 'परिमाण', '', 'प्रयोग गर्दा ध्यान दिनुपर्ने कानुनी बुँदा'],
      ['कुल बजेट पङ्क्ति', liveStats.totalRows, '', '१. सार्वजनिक खरिद नियमावली २०६४ नियम ८(१) अनुसार रु. १० लाखभन्दा बढी रकमको खरिदमा वार्षिक खरिद योजना अनिवार्य छ।'],
      ['कुल विनियोजन (रु.)', liveStats.totalBudget, '', '२. विद्युतीय खरिद प्रणाली (e-GP) बाट खरिद गर्दा जतिसुकै रकम भए पनि वार्षिक खरिद योजना अनिवार्य बनाउनुपर्दछ।'],
      ['खरिद योजनामा समावेश (कुल)', liveStats.includedCount, '', '३. ३११… निर्माण/पूँजीगत, २२३… मालसामान र २२४… सेवा खरिदका मुख्य शीर्षक हुन्।'],
      ['  — रु. १० लाखभन्दा बढी (अनिवार्य)', liveStats.mandatoryOver10Lakh, '', '४. २२५… कार्यक्रम खर्च वास्तविक खरिद हो/होइन भनी शाखाले छनोट गर्नुपर्दछ।'],
      ['  — रु. १० लाख मुनि e-GP अनिवार्य', liveStats.mandatoryEgpUnder10Lakh, '', '५. तलब, भत्ता, भ्रमण, अनुदान र सामाजिक सुरक्षालाई गैर-खरिद (Excluded) मा राखिएको छ।'],
      ['समावेश खरिदको कुल लागत (रु.)', liveStats.includedBudget, '', '६. एउटै कार्यक्रमका बहु-स्रोत बजेट पङ्क्तिलाई एउटै प्याकेजमा गाभेर प्रतिस्पर्धा सीमित नहुने गरी खरिद गर्नुपर्दछ।'],
      ['निर्माण कार्य/पूँजीगत (३११…)', liveStats.worksCount, '', ''],
      ['मालसामान खरिद (२२३…)', liveStats.goodsCount, '', ''],
      ['सेवा/परामर्श खरिद (२२४…)', liveStats.servicesCount, '', ''],
      ['छनोट बाँकी (पुष्टि आवश्यक)', liveStats.pendingCount, '', ''],
      ['गैर-खरिद (हटाइएका)', liveStats.excludedCount, '', ''],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws1Data), 'सारांश तथा निर्देशन');

    // Sheet 2: वार्षिक खरिद योजना (Official Rule 8(1)+8(2)+e-GP columns)
    const ws2Data: any[][] = [
      [`${palikaName} — वार्षिक खरिद योजना ${selectedFY} (${branchLabel})`],
      [],
      [
        'क्र.सं.',
        'बजेट उपशीर्षक / शाखा',
        'खरिद/कार्यको नाम तथा विवरण',
        'खर्च शीर्षक',
        'खरिदको प्रकार',
        'बजेट स्रोत',
        'अनुमानित लागत (रु.)',
        'माध्यम (e-GP / Offline)',
        'खरिद विधि',
        'प्याकेज नं.',
        'खरिद प्रक्रिया सुरु हुने त्रैमासिक',
        'लागत अनुमान मिति',
        'सूचना प्रकाशन मिति',
        'सम्झौता मिति',
        'कार्य सम्पन्न मिति',
        'कार्यान्वयन स्थान/वडा',
        'जिम्मेवार शाखा/इकाई',
        'कैफियत/निर्णय',
      ],
      ...appDisplayRows.map((r, idx) => [
        idx + 1,
        r.costCenterOrBranch,
        r.programTitle,
        r.subHeadNo,
        CATEGORY_LABELS[r.category] || r.category,
        r.sourceLabel,
        r.estimatedCost,
        r.isEgp ? 'e-GP (bolpatra.gov.np)' : 'अफलाइन / उपभोक्ता समिति',
        METHOD_LABELS[r.method] || r.method,
        r.packageNo,
        QUARTER_LABELS[r.quarterFocus] || r.quarterFocus,
        r.estimateDate,
        r.tenderDate,
        r.contractDate,
        r.completionDate,
        r.location,
        r.branchName,
        r.decisionNote,
      ]),
      ['', 'कुल जम्मा', '', '', '', '', appTotalCost, '', '', '', '', '', '', '', '', '', '', ''],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws2Data), 'वार्षिक खरिद योजना');

    // Sheet 3: बजेट कार्यक्रम स्रोत
    const ws3Data: any[][] = [
      [`${palikaName} — आ.व. ${selectedFY} मूल बजेट कार्यक्रम तथा विनियोजन (स्रोत रजिस्टर)`],
      [],
      [
        'क्र.सं.',
        'बजेट उपशीर्षक/कार्यालय',
        'कार्यक्रम/आयोजना/क्रियाकलाप',
        'उप क्षेत्र',
        'खर्च शीर्षक',
        'स्रोत',
        'लक्ष्य',
        'एकाइ',
        'खरिद/कार्यको प्रकृति',
        'प्रारम्भिक छनोट',
        'पहिलो त्रैमासिक',
        'दोस्रो त्रैमासिक',
        'तेस्रो त्रैमासिक',
        'चौथो त्रैमासिक',
        'कुल विनियोजन',
      ],
      ...nonHeadingPlans.map((p, idx) => [
        p.activityCode || idx + 1,
        p.costCenter || p.branchName,
        p.programTitle,
        p.subSector || p.sector || '',
        p.subHeadNo || '',
        p.sourceOfFund || '',
        Number(p.annualPhysicalTarget || 0),
        p.measurableUnit || '',
        CATEGORY_LABELS[p.procurementCategory || ''] || '',
        INCLUSION_LABELS[p.procurementInclusion || 'pending_review']?.label || '',
        Number(p.q1FinancialTarget || 0),
        Number(p.q2FinancialTarget || 0),
        Number(p.q3FinancialTarget || 0),
        Number(p.q4FinancialTarget || 0),
        Number(p.annualBudgetNpr || 0),
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws3Data), 'बजेट कार्यक्रम स्रोत');

    // Sheet 4: छनोट तथा प्याकेजिङ
    const ws4Data: any[][] = [
      ['खरिदमा समावेश गर्ने/नगर्ने छनोट तथा प्याकेजिङ जाँच सूची'],
      [],
      [
        'क्र.सं.',
        'बजेट उपशीर्षक / शाखा',
        'कार्यक्रम/आयोजना',
        'खर्च शीर्षक',
        'कुल विनियोजन (रु.)',
        'प्रारम्भिक प्रकृति',
        'e-GP बाट खरिद?',
        'खरिद योजनामा समावेश गर्ने?',
        'प्याकेज नं.',
        'निर्णय/आधार',
      ],
      ...nonHeadingPlans.map((p, idx) => [
        idx + 1,
        p.costCenter || p.branchName,
        p.programTitle,
        p.subHeadNo || '',
        Number(p.annualBudgetNpr || 0),
        CATEGORY_LABELS[p.procurementCategory || ''] || '',
        p.isEgp ? 'हो (e-GP अनिवार्य)' : 'होइन',
        INCLUSION_LABELS[p.procurementInclusion || 'pending_review']?.label || 'पुष्टि गर्न बाँकी',
        p.packageNo || '',
        p.procurementDecisionNote || '',
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ws4Data), 'छनोट तथा प्याकेजिङ');

    XLSX.writeFile(wb, `Annual_Procurement_Plan_${selectedFY.replace('/', '-')}.xlsx`);
  };

  // Official A4 Landscape Print / PDF Generator (100% dynamic municipality letterhead!)
  const handlePrintOfficialAPP = () => {
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू (एकीकृत)';
    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = appDisplayRows
      .map(
        (r, idx) => `
      <tr>
        <td class="c-center c-bold">${toNepaliNum(idx + 1)}</td>
        <td class="c-title">
          ${esc(r.programTitle)}
          ${r.isMergedPackage ? `<div class="sub-tag">एकीकृत प्याकेज (${toNepaliNum(r.memberItems.length)} स्रोत)</div>` : ''}
        </td>
        <td class="c-center">${esc(r.subHeadNo)}</td>
        <td class="c-left">${esc(CATEGORY_LABELS[r.category] || r.category)}</td>
        <td class="c-left">${esc(r.sourceLabel)}</td>
        <td class="c-num c-bold">${formatBudgetAmt(r.estimatedCost)}</td>
        <td class="c-center">${esc(METHOD_LABELS[r.method] || r.method)}${r.isEgp ? '<div class="egp-tag">e-GP</div>' : ''}</td>
        <td class="c-center">${esc(r.packageNo || '-')}</td>
        <td class="c-center">${esc(QUARTER_LABELS[r.quarterFocus] || r.quarterFocus)}</td>
        <td class="c-left">${r.estimateDate ? `अनुमान: ${esc(r.estimateDate)}<br/>` : ''}${r.tenderDate ? `सूचना: ${esc(r.tenderDate)}<br/>` : ''}${r.contractDate ? `सम्झौता: ${esc(r.contractDate)}` : '-'}</td>
        <td class="c-center">${esc(r.location || '-')}</td>
        <td class="c-left">${esc(r.branchName)}</td>
        <td class="c-left">${esc(r.decisionNote || '-')}</td>
      </tr>
    `
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>वार्षिक खरिद योजना — ${esc(palikaName)} (${esc(selectedFY)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 landscape; margin: 8mm 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif; color: #0F172A; margin: 0; padding: 0; font-size: 8pt; line-height: 1.25; }
    .doc-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1E293B; padding-bottom: 5px; margin-bottom: 6px; }
    .doc-header img { width: 48px; height: 48px; object-fit: contain; }
    .doc-header-center { text-align: center; flex: 1; }
    .doc-header-center .prov { font-size: 8pt; font-weight: 700; color: #B91C1C; }
    .doc-header-center .palika { font-size: 12.5pt; font-weight: 800; color: #0F172A; margin: 1px 0; }
    .doc-header-center .addr { font-size: 8pt; color: #334155; }
    .doc-title { text-align: center; font-weight: 800; font-size: 10pt; margin: 4px 0 2px; }
    .doc-law { text-align: center; font-size: 7.4pt; color: #334155; margin-bottom: 6px; }
    .doc-meta { display: flex; justify-content: space-between; font-size: 8pt; font-weight: 700; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #334155; padding: 3px 3.5px; vertical-align: middle; word-wrap: break-word; }
    thead th { background: #E2E8F0; font-weight: 800; text-align: center; font-size: 7.4pt; }
    .c-center { text-align: center; font-size: 7.3pt; }
    .c-left { text-align: left; font-size: 7.2pt; }
    .c-title { text-align: left; font-size: 7.7pt; font-weight: 700; }
    .c-num { text-align: right; font-variant-numeric: tabular-nums; font-size: 7.5pt; }
    .c-bold { font-weight: 800; }
    .sub-tag { font-size: 6.7pt; color: #19478C; font-weight: 700; margin-top: 1px; }
    .egp-tag { display: inline-block; background: #DBEAFE; color: #1E40AF; border: 1px solid #93C5FD; padding: 0 3px; border-radius: 3px; font-size: 6.5pt; font-weight: 800; margin-top: 2px; }
    .summary-row td { background: #F1F5F9; font-weight: 800; font-size: 7.8pt; }
    .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; margin-top: 22px; text-align: center; font-size: 8.2pt; font-weight: 700; }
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
  <div class="doc-title">वार्षिक खरिद योजना (Annual Procurement Plan) — आर्थिक वर्ष ${esc(selectedFY)}</div>
  <div class="doc-law">(सार्वजनिक खरिद नियमावली, २०६४ को नियम ८ उपनियम (१) बमोजिम रु. १० लाखभन्दा बढी तथा विद्युतीय खरिद प्रणाली e-GP बाट गरिने खरिदहरूको एकीकृत योजना)</div>
  <div class="doc-meta">
    <span>शाखा / कार्यक्षेत्र: ${esc(branchLabel)}</span>
    <span>कुल खरिद प्याकेज/कार्यक्रम: ${toNepaliNum(appDisplayRows.length)} वटा • अनुमानित जम्मा लागत: रु. ${formatBudgetAmt(appTotalCost)}</span>
    <span>मिति: ${esc(getNepalTodayBs())}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:26px;">क्र.सं.</th>
        <th style="width:17%;">खरिद/कार्यको नाम तथा विवरण</th>
        <th style="width:40px;">खर्च शीर्षक</th>
        <th style="width:8%;">खरिद प्रकार</th>
        <th style="width:11%;">बजेट स्रोत</th>
        <th style="width:68px;">अनुमानित लागत (रु.)</th>
        <th style="width:68px;">खरिद विधि / e-GP</th>
        <th style="width:64px;">प्याकेज नं.</th>
        <th style="width:52px;">सुरु त्रैमासिक</th>
        <th style="width:74px;">चरणबद्ध मिति</th>
        <th style="width:50px;">स्थान/वडा</th>
        <th style="width:9%;">जिम्मेवार शाखा</th>
        <th style="width:10%;">कैफियत/निर्णय</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="13" class="c-center" style="padding:18px;">वार्षिक खरिद योजनामा समावेश गरिएका कार्यक्रम फेला परेनन्।</td></tr>'}
      <tr class="summary-row">
        <td colspan="5" style="text-align:right;">कुल अनुमानित खरिद लागत (रु.)</td>
        <td class="c-num">${formatBudgetAmt(appTotalCost)}</td>
        <td colspan="7"></td>
      </tr>
    </tbody>
  </table>
  <div class="sig-grid">
    <div><div class="sig-line">तयार गर्ने (खरिद इकाइ / शाखा)</div></div>
    <div><div class="sig-line">पेश गर्ने (योजना / शाखा प्रमुख)</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)</div></div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 350); };</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1240,height=820');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
      {/* Statutory Legal Banner (PPR 2064 Rule 8(1) + e-GP Mandate) */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#EFF6FF',
          border: '1px solid #BFDBFE',
          borderLeft: '4px solid #19478C',
          borderRadius: '10px',
          padding: '0.75rem 1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ flex: '1 1 420px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#19478C', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={16} /> सार्वजनिक खरिद नियमावली, २०६४ — नियम ८(१) तथा विद्युतीय खरिद प्रणाली (e-GP) मापदण्ड
          </div>
          <div style={{ fontSize: '0.75rem', color: '#334155', marginTop: '2px', lineHeight: 1.45 }}>
            दश लाख रुपैयाँभन्दा बढी रकमको खरिदमा वार्षिक खरिद योजना अनिवार्य छ। <strong>विद्युतीय खरिद प्रणाली (e-GP)</strong> बाट खरिद गर्दा <strong>जतिसुकै रकम भए पनि</strong> वार्षिक खरिद योजनामा अनिवार्य समावेश गर्नुपर्दछ।
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={autoClassifyMutation.isPending}
            onClick={() => autoClassifyMutation.mutate({ overwriteExisting: true, autoMergeMultiSource: false })}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.8rem', borderRadius: '8px', border: '1px solid #19478C', backgroundColor: '#FFFFFF', color: '#19478C', fontWeight: 700, fontSize: '0.77rem', cursor: 'pointer' }}
            title="सबै बजेट पङ्क्तिलाई नियम ८(१) र e-GP अनुसार स्वतः वर्गीकरण गर्नुहोस्"
          >
            <RefreshCw size={13} /> {autoClassifyMutation.isPending ? 'वर्गीकरण हुँदैछ...' : 'नियम ८(१) स्वतः वर्गीकरण'}
          </button>
          <button
            type="button"
            onClick={openAddModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.85rem', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
          >
            <Plus size={14} /> नयाँ खरिद योजना थप्नुहोस्
          </button>
        </div>
      </div>

      {/* 4 Sub-Tab Switcher (Matches the 4 Excel Workbook Sheets!) */}
      <div
        className="no-print"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '0.45rem',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '0.5rem',
        }}
      >
        {[
          { id: 'app' as ProcSubTab, label: `१. वार्षिक खरिद योजना (${toNepaliNum(liveStats.includedCount)})`, icon: ClipboardCheck },
          { id: 'screening' as ProcSubTab, label: `२. छनोट तथा प्याकेजिङ (${toNepaliNum(liveStats.pendingCount)} बाँकी)`, icon: Layers },
          { id: 'summary' as ProcSubTab, label: '३. सारांश तथा निर्देशन', icon: ShieldCheck },
          { id: 'source_register' as ProcSubTab, label: `४. बजेट कार्यक्रम स्रोत (${toNepaliNum(liveStats.totalRows)})`, icon: FileSpreadsheet },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '0.62rem 0.75rem',
                borderRadius: '9px',
                border: active ? '1.5px solid #19478C' : '1px solid #CBD5E1',
                borderBottom: active ? '3px solid #DC143C' : '1px solid #CBD5E1',
                backgroundColor: active ? '#19478C' : '#F8FAFC',
                color: active ? '#FFFFFF' : '#1E293B',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <Icon size={15} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: OFFICIAL ANNUAL PROCUREMENT PLAN (APP — Rule 8(1) + e-GP) */}
      {subTab === 'app' && (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {/* Compact KPI Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.6rem' }}>
            <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderLeft: '4px solid #19478C', borderRadius: '10px', padding: '0.65rem 0.85rem' }}>
              <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#1E40AF' }}>वार्षिक खरिद योजनामा समावेश</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>{toNepaliNum(appDisplayRows.length)} प्याकेज • रु. {formatBudgetAmt(appTotalCost)}</div>
            </div>
            <div style={{ backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', borderLeft: '4px solid #059669', borderRadius: '10px', padding: '0.65rem 0.85rem' }}>
              <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#065F46' }}>नियम ८(१) अनिवार्य (&gt; रु. १० लाख)</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>{toNepaliNum(liveStats.mandatoryOver10Lakh)} कार्यक्रम</div>
            </div>
            <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', borderLeft: '4px solid #0284C7', borderRadius: '10px', padding: '0.65rem 0.85rem' }}>
              <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#0369A1' }}>e-GP अनिवार्य (≤ रु. १० लाख)</div>
              <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>{toNepaliNum(liveStats.mandatoryEgpUnder10Lakh)} कार्यक्रम</div>
            </div>
            <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderLeft: '4px solid #D97706', borderRadius: '10px', padding: '0.65rem 0.85rem' }}>
              <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#92400E' }}>छनोट बाँकी / बहु-स्रोत प्याकेज</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>{toNepaliNum(liveStats.pendingCount)} बाँकी • {toNepaliNum(multiSourceGroups.length)} बहु-स्रोत</div>
            </div>
          </div>

          {/* Filter + Print/PDF/Excel Toolbar */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.55rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 440px' }}>
              <div style={{ position: 'relative', flex: '1 1 190px', maxWidth: '260px' }}>
                <Search size={14} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
                <input
                  type="text"
                  placeholder="कार्यक्रम, प्याकेज, खर्च शीर्षक..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '1.9rem', height: '36px' }}
                />
              </div>
              <select value={appScope} onChange={(e) => setAppScope(e.target.value as any)} style={{ ...inputStyle, width: 'auto', height: '36px', fontWeight: 700 }}>
                <option value="included_only">आधिकारिक समावेश मात्र (नियम ८ + e-GP)</option>
                <option value="included_and_pending">समावेश + पुष्टि बाँकी सबै</option>
              </select>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', height: '36px' }}>
                <option value="all">सबै खरिद प्रकार</option>
                <option value="works">निर्माण कार्य / पूँजीगत</option>
                <option value="goods">मालसामान खरिद</option>
                <option value="services">सेवा / परामर्श</option>
                <option value="program_review">कार्यक्रम (२२५…)</option>
              </select>
              <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', height: '36px' }}>
                <option value="all">सबै खरिद विधि</option>
                {Object.entries(METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 700, color: '#19478C', cursor: 'pointer' }}>
                <input type="checkbox" checked={groupByPackage} onChange={(e) => setGroupByPackage(e.target.checked)} />
                प्याकेज एकीकृत
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 700, color: '#0369A1', cursor: 'pointer' }}>
                <input type="checkbox" checked={egpOnly} onChange={(e) => setEgpOnly(e.target.checked)} />
                e-GP मात्र
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 700, color: '#B91C1C', cursor: 'pointer' }}>
                <input type="checkbox" checked={freezeRiskOnly} onChange={(e) => setFreezeRiskOnly(e.target.checked)} />
                फ्रिज जोखिम
              </label>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={syncToProjectsMutation.isPending}
                onClick={() =>
                  syncToProjectsMutation.mutate({
                    syncAll: true,
                    includeScope: appScope === 'included_and_pending' ? 'all_works' : 'included_only',
                  })
                }
                title="निर्माण कार्य (Works) योजनालाई /app/projects मा सिङ्क गर्नुहोस्"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '0.45rem 0.85rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.79rem',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(5, 150, 105, 0.28)',
                }}
              >
                <FolderGit2 size={14} />
                {syncToProjectsMutation.isPending
                  ? 'पठाइँदैछ...'
                  : pendingWorksForProjectsCount > 0
                  ? `सबै निर्माण योजना सम्झौतामा पठाउनुहोस् (${toNepaliNum(pendingWorksForProjectsCount)})`
                  : `सबै निर्माण योजना सम्झौतामा पठाउनुहोस् (${toNepaliNum(syncedWorksForProjectsCount)} जोडिएको ✓)`}
              </button>
              <button
                type="button"
                onClick={handleExportFourSheetExcel}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.79rem', cursor: 'pointer' }}
              >
                <FileSpreadsheet size={14} /> ४-पाना Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={handlePrintOfficialAPP}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.45rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, fontSize: '0.79rem', cursor: 'pointer' }}
              >
                <Printer size={14} /> प्रिन्ट / PDF डाउनलोड
              </button>
            </div>
          </div>

          {/* Official APP Table */}
          {appDisplayRows.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#475569' }}>
              यस फिल्टरमा वार्षिक खरिद योजनाका कार्यक्रम फेला परेनन्। &ldquo;नियम ८(१) स्वतः वर्गीकरण&rdquo; वा &ldquo;छनोट तथा प्याकेजिङ&rdquo; Tab बाट कार्यक्रम समावेश गर्नुहोस् वा &ldquo;+ नयाँ खरिद योजना थप्नुहोस्&rdquo; क्लिक गर्नुहोस्।
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', border: '1.5px solid #475569' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A' }}>
                    <th style={{ border: '1px solid #64748B', padding: '6px 4px', width: '42px', textAlign: 'center', fontWeight: 800 }}>क्र.सं.</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 8px', minWidth: '210px', textAlign: 'left', fontWeight: 800 }}>खरिद/कार्यको नाम तथा विवरण</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 5px', width: '62px', textAlign: 'center', fontWeight: 800 }}>खर्च शीर्षक</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 6px', minWidth: '115px', textAlign: 'left', fontWeight: 800 }}>खरिद प्रकार</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 6px', minWidth: '140px', textAlign: 'left', fontWeight: 800 }}>बजेट स्रोत</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 6px', width: '105px', textAlign: 'right', fontWeight: 800 }}>अनुमानित लागत (रु.)</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 6px', minWidth: '125px', textAlign: 'center', fontWeight: 800 }}>खरिद विधि / e-GP</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 6px', width: '108px', textAlign: 'center', fontWeight: 800 }}>प्याकेज नं.</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 5px', width: '88px', textAlign: 'center', fontWeight: 800 }}>सुरु त्रैमासिक</th>
                    <th style={{ border: '1px solid #64748B', padding: '6px 6px', minWidth: '115px', textAlign: 'left', fontWeight: 800 }}>स्थान / जिम्मेवार शाखा</th>
                    <th className="no-print" style={{ border: '1px solid #64748B', padding: '6px 6px', width: '125px', textAlign: 'center', fontWeight: 800 }}>कार्य / ई-बोलपत्र</th>
                  </tr>
                </thead>
                <tbody>
                  {appPagination.paginatedItems.map((r, idx) => (
                    <tr key={r.rowKey} style={{ backgroundColor: r.isMergedPackage ? '#F0F9FF' : idx % 2 === 0 ? '#FFFFFF' : '#FAFCFF' }}>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 4px', textAlign: 'center', fontWeight: 700 }}>
                        {toNepaliNum(appPagination.startIndex + idx + 1)}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 8px' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.programTitle}</div>
                        <div style={{ fontSize: '0.69rem', color: '#64748B', marginTop: '2px' }}>{r.costCenterOrBranch}</div>
                        {r.isMergedPackage && (
                          <span style={{ display: 'inline-block', marginTop: '3px', padding: '1px 6px', borderRadius: '999px', backgroundColor: '#DBEAFE', color: '#1E40AF', fontSize: '0.68rem', fontWeight: 700 }}>
                            एकीकृत प्याकेज ({toNepaliNum(r.memberItems.length)} स्रोत गाभिएको)
                          </span>
                        )}
                        {r.decisionNote && (
                          <div style={{ fontSize: '0.69rem', color: '#475569', marginTop: '2px' }}>{r.decisionNote}</div>
                        )}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 4px', textAlign: 'center', fontWeight: 700 }}>{r.subHeadNo || '-'}</td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 6px', fontSize: '0.74rem' }}>
                        {CATEGORY_LABELS[r.category] || r.category}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 6px', fontSize: '0.73rem', color: '#1E3A8A' }}>
                        {r.sourceLabel}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 6px', textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                        {formatBudgetAmt(r.estimatedCost)}
                        {r.estimatedCost <= liveStats.threshold && r.isEgp && (
                          <div style={{ fontSize: '0.65rem', color: '#0369A1', fontWeight: 700 }}>≤ १० लाख (e-GP अनिवार्य)</div>
                        )}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.73rem' }}>{METHOD_LABELS[r.method] || r.method}</div>
                        {r.isEgp ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', marginTop: '2px', padding: '1px 6px', borderRadius: '999px', backgroundColor: '#DBEAFE', color: '#1E40AF', border: '1px solid #93C5FD', fontSize: '0.67rem', fontWeight: 800 }}>
                            <Globe size={10} /> e-GP
                          </span>
                        ) : (
                          <span style={{ display: 'inline-block', marginTop: '2px', fontSize: '0.67rem', color: '#64748B' }}>अफलाइन</span>
                        )}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'center', fontSize: '0.72rem', fontWeight: 700, color: '#19478C' }}>
                        {r.packageNo || '-'}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 5px', textAlign: 'center', fontSize: '0.73rem' }}>
                        <div>{QUARTER_LABELS[r.quarterFocus] || r.quarterFocus}</div>
                        {r.contractDate && <div style={{ fontSize: '0.67rem', color: '#475569' }}>सम्झौता: {r.contractDate}</div>}
                        {r.freezeRisk && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#DC2626', fontSize: '0.66rem', fontWeight: 800, marginTop: '2px' }}>
                            <AlertTriangle size={10} /> फ्रिज जोखिम
                          </span>
                        )}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '6px 6px', fontSize: '0.72rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.branchName}</div>
                        {r.location && <div style={{ color: '#475569' }}>{r.location}</div>}
                      </td>
                      <td className="no-print" style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => openEditModal(r.primaryItem)}
                              title="सम्पादन गर्नुहोस्"
                              style={{ padding: '4px 6px', borderRadius: '5px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#19478C', cursor: 'pointer' }}
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                quickUpdateMutation.mutate({
                                  id: r.primaryItem.id,
                                  payload: { procurementInclusion: 'excluded', isEgp: false },
                                });
                              }}
                              title="खरिद योजनाबाट हटाउनुहोस् (गैर-खरिद)"
                              style={{ padding: '4px 6px', borderRadius: '5px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          {r.category === 'works' && (() => {
                            const linkedMember = r.memberItems.find((m) => m.linkedProjectId);
                            if (linkedMember?.linkedProjectId) {
                              return (
                                <button
                                  type="button"
                                  onClick={() => onNavigateToProjects?.()}
                                  title={
                                    linkedMember.linkedProjectCode
                                      ? `योजना कोड: ${linkedMember.linkedProjectCode} — /app/projects खोल्न क्लिक गर्नुहोस्`
                                      : '/app/projects खोल्न क्लिक गर्नुहोस्'
                                  }
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    padding: '3px 7px',
                                    borderRadius: '6px',
                                    border: '1px solid #86EFAC',
                                    backgroundColor: '#DCFCE7',
                                    color: '#166534',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                  }}
                                >
                                  <CheckCircle2 size={11} /> योजनामा जोडिएको ✓
                                </button>
                              );
                            }
                            return (
                              <button
                                type="button"
                                disabled={syncToProjectsMutation.isPending}
                                onClick={() =>
                                  syncToProjectsMutation.mutate({
                                    planIds: r.memberItems.map((m) => m.id),
                                  })
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  padding: '3px 7px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  backgroundColor: '#059669',
                                  color: '#FFFFFF',
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <FolderGit2 size={10} /> योजना सम्झौतामा पठाउनुहोस् <ArrowRight size={10} />
                              </button>
                            );
                          })()}
                          {r.primaryItem.pushedProcurementId ? (
                            <button
                              type="button"
                              onClick={onNavigateToProcurement}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '3px 7px', borderRadius: '6px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              <CheckCircle2 size={11} /> ई-बोलपत्रमा छ
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isPushing}
                              onClick={() => onPushToProcurement(r.primaryItem.id)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '3px 7px', borderRadius: '6px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              <Send size={10} /> ई-बोलपत्र पठाउनुहोस्
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: '#E2E8F0', fontWeight: 800 }}>
                    <td colSpan={5} style={{ border: '1px solid #64748B', padding: '7px 10px', textAlign: 'right' }}>
                      कुल अनुमानित खरिद लागत ({toNepaliNum(appDisplayRows.length)} प्याकेज/कार्यक्रम — रु.)
                    </td>
                    <td style={{ border: '1px solid #64748B', padding: '7px 6px', textAlign: 'right', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                      {formatBudgetAmt(appTotalCost)}
                    </td>
                    <td colSpan={5} style={{ border: '1px solid #64748B' }} />
                  </tr>
                </tfoot>
              </table>
              <Pagination
                currentPage={appPagination.currentPage}
                totalPages={appPagination.totalPages}
                totalItems={appPagination.totalItems}
                pageSize={appPagination.pageSize}
                startIndex={appPagination.startIndex}
                endIndex={appPagination.endIndex}
                onPageChange={appPagination.setCurrentPage}
                onPageSizeChange={appPagination.setPageSize}
              />
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: SCREENING & ANTI-SPLITTING PACKAGE MERGE (छनोट तथा प्याकेजिङ) */}
      {subTab === 'screening' && (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {/* Auto-Detected Multi-Source Anti-Splitting Panel */}
          {multiSourceGroups.length > 0 && (
            <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderLeft: '4px solid #D97706', borderRadius: '10px', padding: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '0.55rem' }}>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#92400E' }}>
                    एउटै योजनाका बहु-स्रोत पङ्क्तिहरू फेला परे ({toNepaliNum(multiSourceGroups.length)} समूह) — Anti-Splitting जाँच
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#78350F' }}>
                    फरक बजेट स्रोतका कारण टुक्रिएका एउटै कामका पङ्क्तिहरूलाई एकै प्याकेजमा गाभेर कुल लागतअनुसार सही खरिद विधि तय गर्नुहोस्।
                  </div>
                </div>
                <button
                  type="button"
                  disabled={autoClassifyMutation.isPending}
                  onClick={() => autoClassifyMutation.mutate({ overwriteExisting: false, autoMergeMultiSource: true })}
                  style={{ padding: '0.42rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#B45309', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  सबै बहु-स्रोत स्वतः गाभ्नुहोस्
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '0.5rem', maxHeight: '210px', overflowY: 'auto' }}>
                {multiSourceGroups.slice(0, 12).map((g) => (
                  <div key={`${g.programTitle}-${g.subHeadNo}`} style={{ backgroundColor: '#FFFFFF', border: '1px solid #FDE68A', borderRadius: '8px', padding: '0.55rem 0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={g.programTitle}>
                        {g.programTitle}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                        {toNepaliNum(g.rowCount)} स्रोत • जम्मा: <strong style={{ color: '#047857' }}>रु. {formatBudgetAmt(g.combinedBudgetNpr)}</strong>
                        {g.packageNo ? ` • ${g.packageNo}` : ''}
                      </div>
                    </div>
                    {g.alreadyMerged ? (
                      <button
                        type="button"
                        onClick={() => mergePackageMutation.mutate({ planIds: g.planIds, unmerge: true })}
                        style={{ padding: '3px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', color: '#475569', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                      >
                        अलग गर्नुहोस्
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={mergePackageMutation.isPending}
                        onClick={() => mergePackageMutation.mutate({ planIds: g.planIds })}
                        style={{ padding: '4px 9px', borderRadius: '6px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontSize: '0.71rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}
                      >
                        १ प्याकेजमा गाभ्नुहोस्
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Manual Multi-Select Merge Toolbar */}
          {selectedForMerge.length >= 2 && (
            <div style={{ backgroundColor: '#EFF6FF', border: '1.5px solid #2460B9', borderRadius: '10px', padding: '0.65rem 0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#19478C' }}>
                {toNepaliNum(selectedForMerge.length)} वटा कार्यक्रम एकीकृत प्याकेजका लागि छानिएका छन्
              </div>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="प्याकेज नं. (खाली छाडे स्वतः बन्छ)"
                  value={customPackageNo}
                  onChange={(e) => setCustomPackageNo(e.target.value)}
                  style={{ ...inputStyle, width: '210px', height: '34px' }}
                />
                <button
                  type="button"
                  disabled={mergePackageMutation.isPending}
                  onClick={() => mergePackageMutation.mutate({ planIds: selectedForMerge, packageNo: customPackageNo || undefined })}
                  style={{ padding: '0.42rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  एउटै प्याकेजमा गाभ्नुहोस्
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedForMerge([])}
                  style={{ padding: '0.42rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  रद्द
                </button>
              </div>
            </div>
          )}

          {/* Screening Filter Bar */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '280px' }}>
              <Search size={14} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                type="text"
                placeholder="खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '1.9rem', height: '36px' }}
              />
            </div>
            <select value={inclusionFilter} onChange={(e) => setInclusionFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', height: '36px', fontWeight: 700 }}>
              <option value="all">सबै छनोट स्थिति ({toNepaliNum(liveStats.totalRows)})</option>
              <option value="included">समावेश गरिएका ({toNepaliNum(liveStats.includedCount)})</option>
              <option value="pending_review">पुष्टि गर्न बाँकी ({toNepaliNum(liveStats.pendingCount)})</option>
              <option value="excluded">गैर-खरिद / हटाइएका ({toNepaliNum(liveStats.excludedCount)})</option>
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', height: '36px' }}>
              <option value="all">सबै प्रकृति</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.77rem', fontWeight: 700, color: '#0369A1', cursor: 'pointer' }}>
              <input type="checkbox" checked={egpOnly} onChange={(e) => setEgpOnly(e.target.checked)} />
              e-GP मात्र
            </label>
          </div>

          {/* Screening Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', border: '1.5px solid #475569' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A' }}>
                  <th style={{ border: '1px solid #64748B', padding: '6px 4px', width: '34px', textAlign: 'center' }}>चयन</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 4px', width: '44px', textAlign: 'center', fontWeight: 800 }}>क्र.सं.</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 8px', minWidth: '220px', textAlign: 'left', fontWeight: 800 }}>कार्यक्रम / आयोजना</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 5px', width: '62px', textAlign: 'center', fontWeight: 800 }}>खर्च शीर्षक</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', width: '100px', textAlign: 'right', fontWeight: 800 }}>कुल विनियोजन</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', width: '145px', textAlign: 'left', fontWeight: 800 }}>प्रारम्भिक प्रकृति</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 5px', width: '76px', textAlign: 'center', fontWeight: 800 }}>e-GP?</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', width: '165px', textAlign: 'center', fontWeight: 800 }}>खरिद योजनामा समावेश?</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', width: '110px', textAlign: 'center', fontWeight: 800 }}>प्याकेज नं.</th>
                </tr>
              </thead>
              <tbody>
                {screeningPagination.paginatedItems.map((p, idx) => {
                  const inc = p.procurementInclusion || 'pending_review';
                  const badge = INCLUSION_LABELS[inc] || INCLUSION_LABELS.pending_review;
                  const checked = selectedForMerge.includes(p.id);
                  return (
                    <tr key={p.id} style={{ backgroundColor: checked ? '#EFF6FF' : inc === 'excluded' ? '#F8FAFC' : '#FFFFFF' }}>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedForMerge((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)
                            )
                          }
                        />
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center', fontWeight: 700 }}>
                        {p.activityCode || toNepaliNum(screeningPagination.startIndex + idx + 1)}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 8px' }}>
                        <div style={{ fontWeight: 600, color: inc === 'excluded' ? '#64748B' : '#0F172A' }}>{p.programTitle}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748B' }}>{p.branchName} • {p.sourceOfFund || '-'}</div>
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center', fontWeight: 700 }}>{p.subHeadNo || '-'}</td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                        {formatBudgetAmt(Number(p.annualBudgetNpr || 0))}
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 6px' }}>
                        <select
                          value={p.procurementCategory || 'program_review'}
                          onChange={(e) =>
                            quickUpdateMutation.mutate({ id: p.id, payload: { procurementCategory: e.target.value } })
                          }
                          style={{ ...inputStyle, padding: '3px 5px', fontSize: '0.73rem' }}
                        >
                          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, color: p.isEgp ? '#1D4ED8' : '#64748B' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(p.isEgp)}
                            onChange={(e) =>
                              quickUpdateMutation.mutate({
                                id: p.id,
                                payload: {
                                  isEgp: e.target.checked,
                                  ...(e.target.checked ? { procurementInclusion: 'included' } : {}),
                                },
                              })
                            }
                          />
                          e-GP
                        </label>
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'center' }}>
                        <select
                          value={inc}
                          onChange={(e) =>
                            quickUpdateMutation.mutate({ id: p.id, payload: { procurementInclusion: e.target.value } })
                          }
                          style={{
                            ...inputStyle,
                            padding: '3px 6px',
                            fontSize: '0.73rem',
                            fontWeight: 700,
                            backgroundColor: badge.bg,
                            color: badge.fg,
                            borderColor: badge.border,
                          }}
                        >
                          <option value="included">समावेश (Include)</option>
                          <option value="pending_review">पुष्टि बाँकी</option>
                          <option value="excluded">गैर-खरिद (Exclude)</option>
                        </select>
                      </td>
                      <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'center', fontSize: '0.72rem', fontWeight: 700, color: '#19478C' }}>
                        {p.packageNo || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination
              currentPage={screeningPagination.currentPage}
              totalPages={screeningPagination.totalPages}
              totalItems={screeningPagination.totalItems}
              pageSize={screeningPagination.pageSize}
              startIndex={screeningPagination.startIndex}
              endIndex={screeningPagination.endIndex}
              onPageChange={screeningPagination.setCurrentPage}
              onPageSizeChange={screeningPagination.setPageSize}
            />
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SUMMARY & LEGAL GUIDANCE (सारांश तथा निर्देशन) */}
      {subTab === 'summary' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.15rem' }}>
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.96rem', fontWeight: 800, color: '#19478C' }}>
              {palikaName} — आ.व. {selectedFY} खरिद योजना सारांश
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <tbody>
                {[
                  ['स्रोत बजेटका कुल कार्यक्रम पङ्क्ति', `${toNepaliNum(liveStats.totalRows)} वटा`],
                  ['कुल बजेट विनियोजन (रु.)', `रु. ${formatBudgetAmt(liveStats.totalBudget)}`],
                  ['वार्षिक खरिद योजनामा समावेश (नियम ८ + e-GP)', `${toNepaliNum(liveStats.includedCount)} कार्यक्रम (रु. ${formatBudgetAmt(liveStats.includedBudget)})`],
                  ['  • रु. १० लाखभन्दा बढी अनिवार्य (नियम ८(१))', `${toNepaliNum(liveStats.mandatoryOver10Lakh)} कार्यक्रम`],
                  ['  • रु. १० लाख मुनि तर e-GP अनिवार्य', `${toNepaliNum(liveStats.mandatoryEgpUnder10Lakh)} कार्यक्रम`],
                  ['निर्माण कार्य / पूँजीगत (३११…)', `${toNepaliNum(liveStats.worksCount)} पङ्क्ति`],
                  ['मालसामान खरिद (२२३…)', `${toNepaliNum(liveStats.goodsCount)} पङ्क्ति`],
                  ['सेवा / परामर्श खरिद (२२४…)', `${toNepaliNum(liveStats.servicesCount)} पङ्क्ति`],
                  ['छनोट बाँकी कार्यक्रम (पुष्टि आवश्यक)', `${toNepaliNum(liveStats.pendingCount)} पङ्क्ति`],
                  ['गैर-खरिद खर्च (तलब/भत्ता/अनुदान — हटाइएका)', `${toNepaliNum(liveStats.excludedCount)} पङ्क्ति`],
                  ['बहु-स्रोत दोहोरिएका कार्यक्रम समूह', `${toNepaliNum(multiSourceGroups.length)} समूह`],
                ].map(([label, val], i) => (
                  <tr key={i} style={{ backgroundColor: i % 2 === 0 ? '#F8FAFC' : '#FFFFFF' }}>
                    <td style={{ border: '1px solid #CBD5E1', padding: '7px 10px', fontWeight: 600 }}>{label}</td>
                    <td style={{ border: '1px solid #CBD5E1', padding: '7px 10px', textAlign: 'right', fontWeight: 800, color: '#0F172A' }}>{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#B91C1C' }}>
              सार्वजनिक खरिद नियमावली, २०६४ — प्रयोग निर्देशन
            </h3>
            <ol style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.82rem', color: '#1E293B', lineHeight: 1.65 }}>
              <li><strong>नियम ८ उपनियम (१):</strong> रु. १० लाखभन्दा बढी रकमको खरिद गर्नुपर्ने भएमा आगामी आ.व. को वार्षिक कार्यक्रम तथा बजेट तयार गर्दा नै वार्षिक खरिद योजना तयार गरी स्वीकृत गराउनुपर्दछ।</li>
              <li><strong>विद्युतीय खरिद प्रणाली (e-GP):</strong> बोलपत्र/दरभाउपत्र e-GP प्रणाली (bolpatra.gov.np) बाट खरिद गर्दा <strong>जतिसुकै सानो रकम भए पनि</strong> वार्षिक खरिद योजनामा अनिवार्य समावेश गर्नुपर्दछ।</li>
              <li><strong>गैर-खरिद खर्च बहिष्करण:</strong> तलब, भत्ता, भ्रमण, नगद अनुदान, छात्रवृत्ति तथा सामाजिक सुरक्षा खर्चलाई खरिद प्याकेज नबनाई गैर-खरिद (Excluded) मा राख्नुपर्दछ।</li>
              <li><strong>प्याकेजिङ तथा टुक्र्याउन निषेध (Anti-Splitting):</strong> एउटै योजनामा फरक बजेट स्रोतबाट रकम विनियोजन भएमा &ldquo;छनोट तथा प्याकेजिङ&rdquo; Tab बाट एकै प्याकेजमा गाभेर कुल लागतअनुसार खरिद विधि (NCB/SQ) तोक्नुपर्दछ।</li>
              <li><strong>बहु-पालिका गतिशीलता:</strong> यो प्रणाली हरेक स्थानीय तहको आफ्नै बजेट, शाखा, लेटरहेड र आर्थिक वर्षअनुसार स्वतः चल्छ; कुनै विवरण हार्डकोड गरिएको छैन।</li>
            </ol>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: SOURCE BUDGET REGISTER (बजेट कार्यक्रम स्रोत) */}
      {subTab === 'source_register' && (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
              आ.व. {selectedFY} — मूल बजेट कार्यक्रम स्रोत रजिस्टर (वार्षिक कार्ययोजनासँग प्रत्यक्ष लिङ्क)
            </div>
            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={14} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                type="text"
                placeholder="कार्यक्रम वा स्रोत खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '1.9rem', height: '35px' }}
              />
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem', border: '1.5px solid #475569' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9' }}>
                  <th style={{ border: '1px solid #64748B', padding: '6px 4px', width: '44px', textAlign: 'center' }}>क्र.सं.</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 7px', minWidth: '200px', textAlign: 'left' }}>कार्यक्रम / आयोजना</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'left' }}>उप क्षेत्र</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 5px', textAlign: 'center' }}>खर्च शीर्षक</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'left' }}>स्रोत</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'left' }}>खरिद प्रकृति</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'right' }}>Q1</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'right' }}>Q2</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'right' }}>Q3</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'right' }}>Q4</th>
                  <th style={{ border: '1px solid #64748B', padding: '6px 6px', textAlign: 'right' }}>कुल विनियोजन</th>
                </tr>
              </thead>
              <tbody>
                {registerPagination.paginatedItems.map((p, idx) => (
                  <tr key={p.id} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAFCFF' }}>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 4px', textAlign: 'center', fontWeight: 700 }}>{p.activityCode || toNepaliNum(registerPagination.startIndex + idx + 1)}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 7px', fontWeight: 600 }}>{p.programTitle}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px' }}>{p.subSector || p.sector || '-'}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 5px', textAlign: 'center', fontWeight: 700 }}>{p.subHeadNo || '-'}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', color: '#1E3A8A' }}>{p.sourceOfFund || '-'}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px' }}>{CATEGORY_LABELS[p.procurementCategory || ''] || '-'}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(Number(p.q1FinancialTarget || 0))}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(Number(p.q2FinancialTarget || 0))}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(Number(p.q3FinancialTarget || 0))}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(Number(p.q4FinancialTarget || 0))}</td>
                    <td style={{ border: '1px solid #94A3B8', padding: '5px 6px', textAlign: 'right', fontWeight: 800, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>{formatBudgetAmt(Number(p.annualBudgetNpr || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              currentPage={registerPagination.currentPage}
              totalPages={registerPagination.totalPages}
              totalItems={registerPagination.totalItems}
              pageSize={registerPagination.pageSize}
              startIndex={registerPagination.startIndex}
              endIndex={registerPagination.endIndex}
              onPageChange={registerPagination.setCurrentPage}
              onPageSizeChange={registerPagination.setPageSize}
            />
          </div>
        </div>
      )}

      {/* ADD / EDIT PROCUREMENT PLAN MODAL (Rule 8(1) + 8(2) + e-GP) */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.58)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1350, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '760px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.6rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, color: '#19478C' }}>
                {editingId ? 'वार्षिक खरिद योजना सम्पादन गर्नुहोस्' : 'नयाँ वार्षिक खरिद योजना थप्नुहोस्'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.7rem' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>खरिद / कार्यको नाम तथा विवरण *</label>
                <input type="text" value={form.programTitle} onChange={(e) => setForm({ ...form, programTitle: e.target.value })} style={inputStyle} placeholder="उदा: सडक कालोपत्रे / औषधि खरिद / स्मार्ट बोर्ड जडान..." />
              </div>

              <div>
                <label style={labelStyle}>जिम्मेवार शाखा / इकाई *</label>
                <select value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} style={inputStyle}>
                  {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>खर्च शीर्षक नं.</label>
                <input type="text" value={form.subHeadNo} onChange={(e) => setForm({ ...form, subHeadNo: e.target.value })} style={inputStyle} placeholder="उदा: 31151, 22311, 22411" />
              </div>
              <div>
                <label style={labelStyle}>खरिदको प्रकार</label>
                <select value={form.procurementCategory} onChange={(e) => setForm({ ...form, procurementCategory: e.target.value })} style={inputStyle}>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>

              <div>
                <label style={labelStyle}>अनुमानित लागत (रु.) *</label>
                <input type="number" min="0" value={form.annualBudgetNpr} onChange={(e) => setForm({ ...form, annualBudgetNpr: Number(e.target.value || 0) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>खरिद विधि (PPR 2064)</label>
                <select value={form.procurementMethod} onChange={(e) => setForm({ ...form, procurementMethod: e.target.value })} style={inputStyle}>
                  {Object.entries(METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>प्याकेज नं. (Contract ID)</label>
                <input type="text" value={form.packageNo} onChange={(e) => setForm({ ...form, packageNo: e.target.value })} style={inputStyle} placeholder="उदा: MUN/W/NCB/2083-84/01" />
              </div>

              <div style={{ gridColumn: '1 / -1', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '0.6rem 0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.8rem', fontWeight: 800, color: '#1E40AF', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isEgp}
                    onChange={(e) => setForm({ ...form, isEgp: e.target.checked, ...(e.target.checked ? { procurementInclusion: 'included' } : {}) })}
                  />
                  विद्युतीय खरिद प्रणाली (e-GP / bolpatra.gov.np) बाट खरिद गरिने (जतिसुकै रकम भए पनि APP मा अनिवार्य समावेश)
                </label>
                <select value={form.procurementInclusion} onChange={(e) => setForm({ ...form, procurementInclusion: e.target.value })} style={{ ...inputStyle, width: 'auto', fontWeight: 700 }}>
                  <option value="included">खरिद योजनामा समावेश (Include)</option>
                  <option value="pending_review">पुष्टि बाँकी</option>
                  <option value="excluded">गैर-खरिद (Exclude)</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>बजेट स्रोत</label>
                <input type="text" list="app-source-list" value={form.sourceOfFund} onChange={(e) => setForm({ ...form, sourceOfFund: e.target.value })} style={inputStyle} />
                <datalist id="app-source-list">
                  {sourceOptions.map((s) => <option key={s} value={s} />)}
                </datalist>
              </div>
              <div>
                <label style={labelStyle}>प्रक्रिया सुरु हुने त्रैमासिक</label>
                <select value={form.quarterFocus} onChange={(e) => setForm({ ...form, quarterFocus: e.target.value })} style={inputStyle}>
                  <option value="Q1">पहिलो त्रैमासिक (साउन–असोज)</option>
                  <option value="Q2">दोस्रो त्रैमासिक (कार्तिक–पुस)</option>
                  <option value="Q3">तेस्रो त्रैमासिक (माघ–चैत्र)</option>
                  <option value="Q4">चौथो त्रैमासिक (वैशाख–असार)</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>कार्यान्वयन स्थान / वडा</label>
                <input type="text" value={form.implementationLocation} onChange={(e) => setForm({ ...form, implementationLocation: e.target.value })} style={inputStyle} placeholder="उदा: वडा नं. ४ / पालिका केन्द्र" />
              </div>

              <div>
                <label style={labelStyle}>लागत अनुमान स्वीकृति मिति (वि.सं.)</label>
                <input type="text" value={form.estimateTargetDateBs} onChange={(e) => setForm({ ...form, estimateTargetDateBs: e.target.value })} style={inputStyle} placeholder="२०८३-०५-१५" />
              </div>
              <div>
                <label style={labelStyle}>बोलपत्र सूचना प्रकाशन मिति (वि.सं.)</label>
                <input type="text" value={form.tenderPublishDateBs} onChange={(e) => setForm({ ...form, tenderPublishDateBs: e.target.value })} style={inputStyle} placeholder="२०८३-०६-१०" />
              </div>
              <div>
                <label style={labelStyle}>सम्झौता लक्ष्य मिति (वि.सं.)</label>
                <input type="text" value={form.contractTargetDateBs} onChange={(e) => setForm({ ...form, contractTargetDateBs: e.target.value })} style={inputStyle} placeholder="२०८३-०८-२५" />
              </div>
              <div>
                <label style={labelStyle}>कार्य सम्पन्न मिति (वि.सं.)</label>
                <input type="text" value={form.completionTargetDateBs} onChange={(e) => setForm({ ...form, completionTargetDateBs: e.target.value })} style={inputStyle} placeholder="२०८४-०२-३०" />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>कैफियत / कानुनी निर्णय आधार</label>
                <input type="text" value={form.procurementDecisionNote} onChange={(e) => setForm({ ...form, procurementDecisionNote: e.target.value })} style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', borderTop: '1px solid #E2E8F0', paddingTop: '0.7rem' }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
              <button
                type="button"
                disabled={saveModalMutation.isPending || !form.programTitle.trim()}
                onClick={() => saveModalMutation.mutate()}
                style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#19478C', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
              >
                {editingId ? 'अद्यावधिक गर्नुहोस्' : 'सुरक्षित गर्नुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '../../components/common/ConfirmDialog';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Eye,
  FileCheck2,
  Globe,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  actionPlansApi,
  type BranchQuarterlyReportItem,
  type ProactiveDisclosureItem,
  type ProactiveDisclosureSectionItem,
} from '../../api/actionPlans';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';
import {
  NEPAL_QUARTERS,
  formatNprNepali,
  printBranchQuarterlyReportPdf,
  printProactiveDisclosurePdf,
  toNepaliDigits,
} from './proactiveDisclosurePrint';

interface Props {
  mode: 'branch_quarterly' | 'proactive_disclosure';
  tenantId?: string | null;
  fiscalYear: string;
  selectedBranch: string;
  branches: string[];
  isCaoOrAdmin: boolean;
  palikaName: string;
  palikaProvince?: string;
  palikaAddress?: string;
  logoUrl?: string;
  onNotify: (n: { type: 'success' | 'error'; text: string }) => void;
}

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

export const QuarterlyProactiveDisclosureWorkspace: React.FC<Props> = ({
  mode,
  tenantId,
  fiscalYear,
  selectedBranch,
  branches,
  isCaoOrAdmin,
  palikaName,
  palikaProvince,
  palikaAddress,
  logoUrl,
  onNotify,
}) => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const [activeQuarter, setActiveQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>('Q1');
  const [showQuarterModal, setShowQuarterModal] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [isPrefilling, setIsPrefilling] = useState(false);

  const [qForm, setQForm] = useState({
    branchName: '',
    quarter: 'Q1' as 'Q1' | 'Q2' | 'Q3' | 'Q4',
    branchHeadName: '',
    allocatedBudgetNpr: 0,
    expenditureNpr: 0,
    physicalProgressPercent: 0,
    completedProgramsCount: 0,
    ongoingProgramsCount: 0,
    beneficiariesCount: 0,
    majorActivitiesSummary: '',
    servicesDeliveredSummary: '',
    procurementContractsSummary: '',
    decisionsAndPoliciesSummary: '',
    challengesFaced: '',
    nextQuarterPlan: '',
    includeInProactiveDisclosure: true,
    submitImmediately: true,
  });

  // Proactive Disclosure Editor state
  const [alsoPublishNotice, setAlsoPublishNotice] = useState(true);
  const [showInTicker, setShowInTicker] = useState(false);
  const [includeSubmittedInCompile, setIncludeSubmittedInCompile] = useState(true);
  const [editDisclosure, setEditDisclosure] = useState<{
    id: string;
    title: string;
    legalBasis: string;
    executiveSummary: string;
    publishedDateBs: string;
    informationOfficerName: string;
    informationOfficerDesignation: string;
    informationOfficerPhone: string;
    informationOfficerEmail: string;
    caoName: string;
    disclosureItems: ProactiveDisclosureSectionItem[];
  } | null>(null);

  const letterhead = { palikaName, palikaProvince, palikaAddress, logoUrl };

  const { data: quarterlyData, isLoading: isQuarterlyLoading } = useQuery({
    queryKey: ['branch-quarterly-reports', tenantId, fiscalYear, activeQuarter, selectedBranch],
    queryFn: () =>
      actionPlansApi.listBranchQuarterlyReports({
        fiscalYear,
        quarter: activeQuarter,
        branchName: selectedBranch !== 'all' ? selectedBranch : undefined,
      }),
    enabled: mode === 'branch_quarterly',
  });

  const { data: disclosuresData, isLoading: isDisclosuresLoading } = useQuery({
    queryKey: ['proactive-disclosures', tenantId, fiscalYear],
    queryFn: () => actionPlansApi.listProactiveDisclosures({ fiscalYear }),
    enabled: mode === 'proactive_disclosure',
  });

  const activeDisclosure: ProactiveDisclosureItem | undefined = (disclosuresData?.items || []).find(
    (d) => d.quarter === activeQuarter
  );

  useEffect(() => {
    if (!activeDisclosure) {
      setEditDisclosure(null);
      return;
    }
    setEditDisclosure({
      id: activeDisclosure.id,
      title: activeDisclosure.title || '',
      legalBasis: activeDisclosure.legalBasis || '',
      executiveSummary: activeDisclosure.executiveSummary || '',
      publishedDateBs: activeDisclosure.publishedDateBs || getNepalTodayBs(),
      informationOfficerName: activeDisclosure.informationOfficerName || '',
      informationOfficerDesignation: activeDisclosure.informationOfficerDesignation || '',
      informationOfficerPhone: activeDisclosure.informationOfficerPhone || '',
      informationOfficerEmail: activeDisclosure.informationOfficerEmail || '',
      caoName: activeDisclosure.caoName || '',
      disclosureItems: Array.isArray(activeDisclosure.disclosureItems)
        ? activeDisclosure.disclosureItems.map((it) => ({ ...it }))
        : [],
    });
  }, [activeDisclosure?.id, activeDisclosure?.updatedAt]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['branch-quarterly-reports'] });
    queryClient.invalidateQueries({ queryKey: ['proactive-disclosures'] });
    queryClient.invalidateQueries({ queryKey: ['public-proactive-disclosures'] });
    queryClient.invalidateQueries({ queryKey: ['public-notices'] });
  };

  // ── Branch Quarterly Mutations ───────────────────────────────────────
  const saveQuarterlyMutation = useMutation({
    mutationFn: () =>
      editingReportId
        ? actionPlansApi.updateBranchQuarterlyReport(editingReportId, { ...qForm, fiscalYear })
        : actionPlansApi.saveBranchQuarterlyReport({ ...qForm, fiscalYear }),
    onSuccess: () => {
      invalidate();
      setShowQuarterModal(false);
      setEditingReportId(null);
      onNotify({ type: 'success', text: 'शाखागत त्रैमासिक प्रगति प्रतिवेदन सफलतापूर्वक सुरक्षित गरियो।' });
    },
    onError: (e: any) =>
      onNotify({ type: 'error', text: e?.response?.data?.detail || e.message || 'सुरक्षित गर्न सकिएन।' }),
  });

  const submitQuarterlyMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.submitBranchQuarterlyReport(id),
    onSuccess: () => {
      invalidate();
      onNotify({ type: 'success', text: 'त्रैमासिक प्रतिवेदन समीक्षाका लागि पेश गरियो।' });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const reviewQuarterlyMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      reviewRemarks,
    }: {
      id: string;
      decision: 'approved' | 'revision_requested';
      reviewRemarks: string;
    }) => actionPlansApi.reviewBranchQuarterlyReport(id, { decision, reviewRemarks }),
    onSuccess: (_, vars) => {
      invalidate();
      onNotify({
        type: 'success',
        text:
          vars.decision === 'approved'
            ? 'त्रैमासिक प्रतिवेदन स्वीकृत गरियो (स्वतः प्रकाशनका लागि तयार)।'
            : 'त्रैमासिक प्रतिवेदन सुधारका लागि फिर्ता पठाइयो।',
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const deleteQuarterlyMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.deleteBranchQuarterlyReport(id),
    onSuccess: () => {
      invalidate();
      onNotify({ type: 'success', text: 'त्रैमासिक प्रतिवेदन हटाइयो।' });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  // ── Proactive Disclosure Mutations ───────────────────────────────────
  const compileMutation = useMutation({
    mutationFn: (quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4') =>
      actionPlansApi.compileProactiveDisclosure({
        fiscalYear,
        quarter,
        includeSubmitted: includeSubmittedInCompile,
        preserveCustomEdits: false,
      }),
    onSuccess: (res) => {
      invalidate();
      setActiveQuarter(res.quarter);
      onNotify({
        type: 'success',
        text: `${res.periodLabelNp} को स्वतः प्रकाशन (२० बुँदे + शाखागत प्रगति) सफलतापूर्वक संकलन गरियो।`,
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const updateDisclosureMutation = useMutation({
    mutationFn: () => {
      if (!editDisclosure) throw new Error('मस्यौदा चयन भएको छैन');
      return actionPlansApi.updateProactiveDisclosure(editDisclosure.id, editDisclosure);
    },
    onSuccess: () => {
      invalidate();
      onNotify({ type: 'success', text: 'स्वतः प्रकाशन विवरण अद्यावधिक गरियो।' });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const publishDisclosureMutation = useMutation({
    mutationFn: async () => {
      if (!editDisclosure) throw new Error('मस्यौदा चयन भएको छैन');
      // Save any unsaved edits first, then publish
      await actionPlansApi.updateProactiveDisclosure(editDisclosure.id, editDisclosure);
      return actionPlansApi.publishProactiveDisclosure(editDisclosure.id, {
        publishedDateBs: editDisclosure.publishedDateBs || getNepalTodayBs(),
        alsoPublishNotice,
        showInTicker,
      });
    },
    onSuccess: () => {
      invalidate();
      onNotify({
        type: 'success',
        text: alsoPublishNotice
          ? 'स्वतः प्रकाशन सार्वजनिक पोर्टल र सार्वजनिक सूचना पाटीमा सफलतापूर्वक प्रकाशित गरियो!'
          : 'स्वतः प्रकाशन सार्वजनिक पोर्टलमा सफलतापूर्वक प्रकाशित गरियो!',
      });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const unpublishDisclosureMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.unpublishProactiveDisclosure(id),
    onSuccess: () => {
      invalidate();
      onNotify({ type: 'success', text: 'स्वतः प्रकाशनलाई मस्यौदा (Draft) अवस्थामा सारियो।' });
    },
    onError: (e: any) => onNotify({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  // ── Helpers ──────────────────────────────────────────────────────────
  const openNewQuarterModal = (presetBranch?: string) => {
    const chosenBranch =
      presetBranch || (selectedBranch !== 'all' ? selectedBranch : branches[0] || 'सामान्य प्रशासन तथा सुशासन शाखा');
    setEditingReportId(null);
    setQForm({
      branchName: chosenBranch,
      quarter: activeQuarter,
      branchHeadName: '',
      allocatedBudgetNpr: 0,
      expenditureNpr: 0,
      physicalProgressPercent: 0,
      completedProgramsCount: 0,
      ongoingProgramsCount: 0,
      beneficiariesCount: 0,
      majorActivitiesSummary: '',
      servicesDeliveredSummary: '',
      procurementContractsSummary: '',
      decisionsAndPoliciesSummary: '',
      challengesFaced: '',
      nextQuarterPlan: '',
      includeInProactiveDisclosure: true,
      submitImmediately: true,
    });
    setShowQuarterModal(true);
  };

  const openEditQuarterModal = (r: BranchQuarterlyReportItem) => {
    setEditingReportId(r.id);
    setQForm({
      branchName: r.branchName,
      quarter: r.quarter,
      branchHeadName: r.branchHeadName || '',
      allocatedBudgetNpr: Number(r.allocatedBudgetNpr || 0),
      expenditureNpr: Number(r.expenditureNpr || 0),
      physicalProgressPercent: Number(r.physicalProgressPercent || 0),
      completedProgramsCount: Number(r.completedProgramsCount || 0),
      ongoingProgramsCount: Number(r.ongoingProgramsCount || 0),
      beneficiariesCount: Number(r.beneficiariesCount || 0),
      majorActivitiesSummary: r.majorActivitiesSummary || '',
      servicesDeliveredSummary: r.servicesDeliveredSummary || '',
      procurementContractsSummary: r.procurementContractsSummary || '',
      decisionsAndPoliciesSummary: r.decisionsAndPoliciesSummary || '',
      challengesFaced: r.challengesFaced || '',
      nextQuarterPlan: r.nextQuarterPlan || '',
      includeInProactiveDisclosure: r.includeInProactiveDisclosure !== false,
      submitImmediately: r.reviewStatus === 'submitted' || r.reviewStatus === 'approved',
    });
    setShowQuarterModal(true);
  };

  const handlePrefill = async () => {
    if (!qForm.branchName) return;
    setIsPrefilling(true);
    try {
      const pre = await actionPlansApi.prefillBranchQuarterlyReport({
        fiscalYear,
        quarter: qForm.quarter,
        branchName: qForm.branchName,
      });
      setQForm((prev) => ({
        ...prev,
        branchHeadName: pre.branchHeadName || prev.branchHeadName,
        allocatedBudgetNpr: Number(pre.allocatedBudgetNpr || prev.allocatedBudgetNpr || 0),
        expenditureNpr: Number(pre.expenditureNpr || prev.expenditureNpr || 0),
        physicalProgressPercent: Number(pre.physicalProgressPercent || prev.physicalProgressPercent || 0),
        completedProgramsCount: Number(pre.completedProgramsCount || prev.completedProgramsCount || 0),
        ongoingProgramsCount: Number(pre.ongoingProgramsCount || prev.ongoingProgramsCount || 0),
        majorActivitiesSummary: pre.majorActivitiesSummary || prev.majorActivitiesSummary,
        procurementContractsSummary: pre.procurementContractsSummary || prev.procurementContractsSummary,
        challengesFaced: pre.challengesFaced || prev.challengesFaced,
        nextQuarterPlan: pre.nextQuarterPlan || prev.nextQuarterPlan,
      }));
      onNotify({
        type: 'success',
        text: `कार्ययोजना तथा ${toNepaliDigits(pre.monthlyReportsCount || 0)} मासिक प्रतिवेदनबाट तथ्याङ्क स्वतः भरियो।`,
      });
    } catch (e: any) {
      onNotify({ type: 'error', text: e?.response?.data?.detail || e.message || 'स्वतः भर्न सकिएन।' });
    } finally {
      setIsPrefilling(false);
    }
  };

  // =====================================================================
  // MODE 1: BRANCH QUARTERLY PROGRESS REPORTS (4 QUARTERS: Q1-Q4)
  // =====================================================================
  if (mode === 'branch_quarterly') {
    const tracker = quarterlyData?.quarterTracker || [];
    const activeTracker = tracker.find((t) => t.code === activeQuarter);
    const items = quarterlyData?.items || [];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* 4-Quarter Fiscal Calendar Selector Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
          {NEPAL_QUARTERS.map((q) => {
            const stat = tracker.find((t) => t.code === q.code);
            const selected = activeQuarter === q.code;
            const totalB = stat?.totalBranches || branches.length || 1;
            const subCnt = stat?.submittedCount || 0;
            const appCnt = stat?.approvedCount || 0;
            const pct = Math.min(100, Math.round((subCnt / Math.max(1, totalB)) * 100));
            return (
              <button
                key={q.code}
                type="button"
                onClick={() => setActiveQuarter(q.code)}
                style={{
                  textAlign: 'left',
                  padding: '0.9rem 1rem',
                  borderRadius: '12px',
                  border: selected ? '2px solid #0F4C81' : '1px solid #E2E8F0',
                  backgroundColor: selected ? '#EFF6FF' : '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                  boxShadow: selected ? '0 4px 12px rgba(15, 76, 129, 0.12)' : '0 1px 4px rgba(15,23,42,0.03)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: selected ? '#0F4C81' : '#0F172A' }}>
                    {q.titleNp} ({q.code})
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: appCnt > 0 ? '#DCFCE7' : '#F1F5F9',
                      color: appCnt > 0 ? '#166534' : '#475569',
                    }}
                  >
                    {toNepaliDigits(subCnt)}/{toNepaliDigits(totalB)} शाखा
                  </span>
                </div>
                <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>{q.monthsNp}</div>
                <div style={{ height: '6px', backgroundColor: '#E2E8F0', borderRadius: '999px', overflow: 'hidden', marginTop: '2px' }}>
                  <div style={{ width: `${pct}%`, height: '100%', backgroundColor: appCnt === totalB ? '#059669' : '#2460B9' }} />
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                  <span>स्वीकृत: {toNepaliDigits(appCnt)}</span>
                  <span>खर्च: {formatNprNepali(stat?.totalExpenditureNpr || 0)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Action Bar + Missing Branches Tracker */}
        <div style={{ ...cardStyle, padding: '1.1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0F172A' }}>
                {NEPAL_QUARTERS.find((q) => q.code === activeQuarter)?.labelNp} — शाखागत त्रैमासिक प्रगति प्रतिवेदन (आ.व. {fiscalYear})
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#475569' }}>
                हरेक ३ महिनामा शाखाहरूले पेश गरेका यी प्रतिवेदनहरू एकीकृत भई सूचनाको हक ऐन, २०६४ (दफा ५) बमोजिम स्वतः प्रकाशनमा समावेश हुन्छन्।
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewQuarterModal()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 1rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#059669',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <Plus size={16} /> त्रैमासिक प्रतिवेदन पेश गर्नुहोस्
            </button>
          </div>

          {activeTracker && activeTracker.missingBranches.length > 0 && selectedBranch === 'all' && (
            <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '0.7rem 0.9rem' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#92400E', marginBottom: '0.4rem' }}>
                {activeTracker.titleNp} प्रतिवेदन पेश गर्न बाँकी शाखाहरू ({toNepaliDigits(activeTracker.missingBranches.length)}) — क्लिक गरी तुरुन्त दर्ता गर्नुहोस्:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {activeTracker.missingBranches.map((bname) => (
                  <button
                    key={bname}
                    type="button"
                    onClick={() => openNewQuarterModal(bname)}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      padding: '0.25rem 0.6rem',
                      borderRadius: '999px',
                      border: '1px solid #F59E0B',
                      backgroundColor: '#FFFFFF',
                      color: '#B45309',
                      cursor: 'pointer',
                    }}
                  >
                    + {bname}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isQuarterlyLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>त्रैमासिक शाखा प्रतिवेदन लोड हुँदैछ...</div>
          ) : items.length === 0 ? (
            <div style={{ padding: '2.2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B' }}>
              यस त्रैमास ({NEPAL_QUARTERS.find((q) => q.code === activeQuarter)?.labelNp}) मा शाखागत प्रगति प्रतिवेदन दर्ता भएको छैन। माथिको बटनबाट पेश गर्नुहोस्।
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '0.6rem' }}>शाखा र प्रमुख</th>
                    <th style={{ padding: '0.6rem' }}>प्रमुख काम र सेवा प्रवाह सारांश</th>
                    <th style={{ padding: '0.6rem', textAlign: 'right' }}>लक्ष्य / यथार्थ खर्च</th>
                    <th style={{ padding: '0.6rem', textAlign: 'center' }}>भौतिक % / लाभग्राही</th>
                    <th style={{ padding: '0.6rem' }}>अवस्था</th>
                    <th style={{ padding: '0.6rem', textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #E2E8F0', verticalAlign: 'top' }}>
                      <td style={{ padding: '0.65rem', minWidth: '170px' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A' }}>{r.branchName}</div>
                        {r.branchHeadName && <div style={{ fontSize: '0.72rem', color: '#475569' }}>प्रमुख: {r.branchHeadName}</div>}
                        <div style={{ fontSize: '0.7rem', color: '#0F4C81', fontWeight: 700, marginTop: '2px' }}>
                          {r.quarter} • आ.व. {r.fiscalYear}
                        </div>
                      </td>
                      <td style={{ padding: '0.65rem', maxWidth: '340px' }}>
                        <div style={{ color: '#1E293B', lineHeight: 1.45 }}>
                          {r.majorActivitiesSummary || <span style={{ color: '#94A3B8' }}>विवरण लेखिएको छैन</span>}
                        </div>
                        {r.servicesDeliveredSummary && (
                          <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '3px' }}>
                            <strong>सेवा:</strong> {r.servicesDeliveredSummary}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.65rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>लक्ष्य: {formatNprNepali(r.allocatedBudgetNpr)}</div>
                        <div style={{ fontWeight: 800, color: '#059669' }}>खर्च: {formatNprNepali(r.expenditureNpr)}</div>
                        <div style={{ fontSize: '0.7rem', color: '#0F4C81', fontWeight: 700 }}>
                          वित्तीय: {toNepaliDigits(r.financialProgressPercent)}%
                        </div>
                      </td>
                      <td style={{ padding: '0.65rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 800, color: '#0F4C81', fontSize: '0.88rem' }}>
                          {toNepaliDigits(r.physicalProgressPercent)}%
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                          लाभग्राही: {toNepaliDigits(r.beneficiariesCount)} जना
                        </div>
                      </td>
                      <td style={{ padding: '0.65rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            padding: '0.2rem 0.55rem',
                            borderRadius: '999px',
                            fontWeight: 800,
                            fontSize: '0.72rem',
                            backgroundColor:
                              r.reviewStatus === 'approved'
                                ? '#DCFCE7'
                                : r.reviewStatus === 'submitted'
                                  ? '#DBEAFE'
                                  : r.reviewStatus === 'revision_requested'
                                    ? '#FEE2E2'
                                    : '#F1F5F9',
                            color:
                              r.reviewStatus === 'approved'
                                ? '#166534'
                                : r.reviewStatus === 'submitted'
                                  ? '#1D4ED8'
                                  : r.reviewStatus === 'revision_requested'
                                    ? '#991B1B'
                                    : '#475569',
                          }}
                        >
                          {r.reviewStatus === 'approved'
                            ? '✓ स्वीकृत'
                            : r.reviewStatus === 'submitted'
                              ? '⏳ समीक्षामा'
                              : r.reviewStatus === 'revision_requested'
                                ? '↩ फिर्ता'
                                : 'मस्यौदा'}
                        </span>
                        {r.reviewRemarks && (
                          <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '3px', whiteSpace: 'normal', maxWidth: '150px' }}>
                            {r.reviewRemarks}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.65rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => openEditQuarterModal(r)}
                            title="सम्पादन गर्नुहोस्"
                            style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#1E293B', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                          >
                            <Edit3 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => printBranchQuarterlyReportPdf(r, letterhead)}
                            title="प्रिन्ट / PDF"
                            style={{ padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#1D4ED8', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                          >
                            <Printer size={12} />
                          </button>
                          {(r.reviewStatus === 'draft' || r.reviewStatus === 'revision_requested') && (
                            <button
                              type="button"
                              onClick={() => submitQuarterlyMutation.mutate(r.id)}
                              style={{ padding: '0.3rem 0.55rem', borderRadius: '6px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                            >
                              <Send size={11} style={{ verticalAlign: 'middle' }} /> पेश
                            </button>
                          )}
                          {isCaoOrAdmin && r.reviewStatus === 'submitted' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  reviewQuarterlyMutation.mutate({
                                    id: r.id,
                                    decision: 'approved',
                                    reviewRemarks: 'स्वतः प्रकाशनका लागि स्वीकृत',
                                  })
                                }
                                style={{ padding: '0.3rem 0.55rem', borderRadius: '6px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                              >
                                स्वीकृत
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  reviewQuarterlyMutation.mutate({
                                    id: r.id,
                                    decision: 'revision_requested',
                                    reviewRemarks: 'थप विवरण सहित पुनः पेश गर्नुहोस्',
                                  })
                                }
                                style={{ padding: '0.3rem 0.55rem', borderRadius: '6px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                              >
                                फिर्ता
                              </button>
                            </>
                          )}
                          {r.reviewStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (await confirm({ title: 'प्रतिवेदन हटाउने पुष्टि', message: 'यो त्रैमासिक प्रतिवेदन हटाउने हो?', tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
                                  deleteQuarterlyMutation.mutate(r.id);
                                }
                              }}
                              title="हटाउनुहोस्"
                              style={{ padding: '0.3rem 0.45rem', borderRadius: '6px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* MODAL: CREATE / EDIT BRANCH QUARTERLY REPORT */}
        {showQuarterModal && (
          <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1350, padding: '1rem' }}>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '760px', padding: '1.35rem', maxHeight: '92vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem', borderTop: '4px solid #059669' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontWeight: 800, color: '#0F172A' }}>
                    {editingReportId ? 'शाखागत त्रैमासिक प्रगति प्रतिवेदन सम्पादन' : 'शाखागत त्रैमासिक प्रगति प्रतिवेदन पेशी (स्वतः प्रकाशनका लागि)'}
                  </h3>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>आर्थिक वर्ष {fiscalYear} • प्रत्येक ३ महिनामा एक पटक पेश गरिने</div>
                </div>
                <button type="button" onClick={() => setShowQuarterModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}>
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.7rem' }}>
                <div>
                  <label style={labelStyle}>शाखा *</label>
                  <select
                    value={qForm.branchName}
                    disabled={Boolean(editingReportId)}
                    onChange={(e) => setQForm({ ...qForm, branchName: e.target.value })}
                    style={inputStyle}
                  >
                    {branches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>त्रैमासिक अवधि (आर्थिक वर्ष अनुसार) *</label>
                  <select
                    value={qForm.quarter}
                    disabled={Boolean(editingReportId)}
                    onChange={(e) => setQForm({ ...qForm, quarter: e.target.value as 'Q1' | 'Q2' | 'Q3' | 'Q4' })}
                    style={inputStyle}
                  >
                    {NEPAL_QUARTERS.map((q) => (
                      <option key={q.code} value={q.code}>
                        {q.labelNp}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button
                    type="button"
                    disabled={isPrefilling || !qForm.branchName}
                    onClick={handlePrefill}
                    style={{
                      width: '100%',
                      padding: '0.52rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #0284C7',
                      backgroundColor: '#F0F9FF',
                      color: '#0369A1',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Sparkles size={14} /> {isPrefilling ? 'भर्दैछ...' : 'कार्ययोजना/मासिकबाट स्वतः भर्नुहोस्'}
                  </button>
                </div>

                <div>
                  <label style={labelStyle}>शाखा प्रमुखको नाम</label>
                  <input type="text" placeholder="उदा: जनस्वास्थ्य निरीक्षक / शाखा प्रमुख" value={qForm.branchHeadName} onChange={(e) => setQForm({ ...qForm, branchHeadName: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>त्रैमासिक लक्ष्य बजेट (रु.)</label>
                  <input type="number" min="0" value={qForm.allocatedBudgetNpr} onChange={(e) => setQForm({ ...qForm, allocatedBudgetNpr: Number(e.target.value || 0) })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>यस त्रैमासको यथार्थ खर्च (रु.)</label>
                  <input type="number" min="0" value={qForm.expenditureNpr} onChange={(e) => setQForm({ ...qForm, expenditureNpr: Number(e.target.value || 0) })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>औसत भौतिक प्रगति (%)</label>
                  <input type="number" min="0" max="100" step="0.5" value={qForm.physicalProgressPercent} onChange={(e) => setQForm({ ...qForm, physicalProgressPercent: Number(e.target.value || 0) })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>सम्पन्न / सञ्चालनमा कार्यक्रम</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                    <input type="number" min="0" placeholder="सम्पन्न" value={qForm.completedProgramsCount} onChange={(e) => setQForm({ ...qForm, completedProgramsCount: Number(e.target.value || 0) })} style={inputStyle} />
                    <input type="number" min="0" placeholder="सञ्चालन" value={qForm.ongoingProgramsCount} onChange={(e) => setQForm({ ...qForm, ongoingProgramsCount: Number(e.target.value || 0) })} style={inputStyle} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>प्रत्यक्ष लाभग्राही / सेवाग्राही संख्या</label>
                  <input type="number" min="0" value={qForm.beneficiariesCount} onChange={(e) => setQForm({ ...qForm, beneficiariesCount: Number(e.target.value || 0) })} style={inputStyle} />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>यस त्रैमासमा सम्पादित प्रमुख काम तथा कारबाहीहरू *</label>
                  <textarea rows={3} placeholder="शाखाबाट यस त्रैमासमा सम्पन्न गरिएका मुख्य काम, योजना तथा कार्यक्रमको विवरण..." value={qForm.majorActivitiesSummary} onChange={(e) => setQForm({ ...qForm, majorActivitiesSummary: e.target.value })} style={inputStyle} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>सेवा प्रवाहको विवरण (सिफारिस, दर्ता, शिविर, तालिम, अनुदान आदि)</label>
                  <textarea rows={2} placeholder="नागरिकलाई प्रदान गरिएका प्रमुख सेवा र उपलब्धि..." value={qForm.servicesDeliveredSummary} onChange={(e) => setQForm({ ...qForm, servicesDeliveredSummary: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>सार्वजनिक खरिद तथा ठेक्का/सम्झौता विवरण</label>
                  <textarea rows={2} placeholder="सम्झौता भएका खरिद वा उपभोक्ता समिति विवरण..." value={qForm.procurementContractsSummary} onChange={(e) => setQForm({ ...qForm, procurementContractsSummary: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>प्रमुख निर्णय, कार्यविधि वा निर्देशनहरू</label>
                  <textarea rows={2} placeholder="शाखागत वा समितिबाट भएका प्रमुख निर्णयहरू..." value={qForm.decisionsAndPoliciesSummary} onChange={(e) => setQForm({ ...qForm, decisionsAndPoliciesSummary: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>प्रमुख समस्या तथा चुनौतीहरू</label>
                  <textarea rows={2} value={qForm.challengesFaced} onChange={(e) => setQForm({ ...qForm, challengesFaced: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>आगामी त्रैमासको कार्ययोजना</label>
                  <textarea rows={2} value={qForm.nextQuarterPlan} onChange={(e) => setQForm({ ...qForm, nextQuarterPlan: e.target.value })} style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                    <input type="checkbox" checked={qForm.includeInProactiveDisclosure} onChange={(e) => setQForm({ ...qForm, includeInProactiveDisclosure: e.target.checked })} />
                    स्वतः प्रकाशन (RTI दफा ५) मा समावेश गर्नुहोस्
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                    <input type="checkbox" checked={qForm.submitImmediately} onChange={(e) => setQForm({ ...qForm, submitImmediately: e.target.checked })} />
                    सुरक्षित गरेलगत्तै CAO समक्ष पेश गर्नुहोस्
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setShowQuarterModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                    रद्द
                  </button>
                  <button
                    type="button"
                    disabled={saveQuarterlyMutation.isPending || !qForm.majorActivitiesSummary.trim()}
                    onClick={() => saveQuarterlyMutation.mutate()}
                    style={{ padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {saveQuarterlyMutation.isPending ? 'सुरक्षित हुँदैछ...' : editingReportId ? 'अद्यावधिक गर्नुहोस्' : 'प्रतिवेदन सुरक्षित गर्नुहोस्'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =====================================================================
  // MODE 2: RTI ACT 2064 (SECTION 5) PROACTIVE DISCLOSURE PUBLISHER
  // =====================================================================
  const quarterCards = disclosuresData?.quarterCards || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Statutory Legal Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #1E3A5F 100%)',
          borderRadius: '14px',
          padding: '1.25rem 1.5rem',
          color: '#FFFFFF',
          borderBottom: '4px solid #DC143C',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ maxWidth: '780px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(56, 189, 248, 0.2)', color: '#7DD3FC', padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 800, marginBottom: '0.45rem' }}>
              <ShieldCheck size={14} /> नेपालको सूचनाको हकसम्बन्धी ऐन, २०६४ (दफा ५) • त्रैमासिक स्वतः प्रकाशन
            </div>
            <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.2rem', fontWeight: 800, color: '#FFFFFF' }}>
              स्वतः प्रकाशन (Proactive Disclosure) संकलन तथा सार्वजनिक प्रकाशन — आ.व. {fiscalYear}
            </h2>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#CBD5E1', lineHeight: 1.55 }}>
              नागरिकले नमागे पनि प्रत्येक ३ महिनामा (प्रथम: साउन–असोज, दोस्रो: कात्तिक–पुस, तेस्रो: माघ–चैत, चौथो: वैशाख–असार)
              सबै शाखाका प्रगति प्रतिवेदन, बजेट, योजना, खरिद र सेवा प्रवाहको विवरण एकीकृत गरी सार्वजनिक पोर्टल र सूचना पाटीमा प्रकाशन गर्नुहोस्।
            </p>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', color: '#E2E8F0', backgroundColor: 'rgba(255,255,255,0.08)', padding: '0.45rem 0.75rem', borderRadius: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeSubmittedInCompile}
              onChange={(e) => setIncludeSubmittedInCompile(e.target.checked)}
            />
            पेश गरिएका (Submitted) र स्वीकृत दुवै शाखा प्रतिवेदन समेट्नुहोस्
          </label>
        </div>
      </div>

      {/* 4-Quarter Proactive Disclosure Status Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.75rem' }}>
        {NEPAL_QUARTERS.map((q) => {
          const card = quarterCards.find((c) => c.code === q.code);
          const isSelected = activeQuarter === q.code;
          const status = card?.publishStatus || 'not_compiled';
          return (
            <div
              key={q.code}
              onClick={() => setActiveQuarter(q.code)}
              style={{
                ...cardStyle,
                padding: '0.95rem 1rem',
                border: isSelected ? '2px solid #0F4C81' : '1px solid #E2E8F0',
                backgroundColor: isSelected ? '#F0F9FF' : '#FFFFFF',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0F172A' }}>
                  {q.titleNp} ({q.code})
                </span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: status === 'published' ? '#DCFCE7' : status === 'draft' ? '#FEF3C7' : '#F1F5F9',
                    color: status === 'published' ? '#166534' : status === 'draft' ? '#92400E' : '#475569',
                  }}
                >
                  {status === 'published' ? '✓ प्रकाशित' : status === 'draft' ? 'मस्यौदा तयार' : 'संकलन बाँकी'}
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>{q.monthsNp}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                <span>शाखा प्रतिवेदन: {toNepaliDigits(card?.branchReportsSubmitted || 0)}/{toNepaliDigits(card?.totalBranches || branches.length)}</span>
                {status === 'published' && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#0369A1', fontWeight: 700 }}>
                    <Eye size={12} /> {toNepaliDigits(card?.viewCount || 0)}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={compileMutation.isPending}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveQuarter(q.code);
                  compileMutation.mutate(q.code);
                }}
                style={{
                  marginTop: '0.2rem',
                  padding: '0.4rem 0.65rem',
                  borderRadius: '7px',
                  border: '1px solid #0F4C81',
                  backgroundColor: status === 'not_compiled' ? '#0F4C81' : '#FFFFFF',
                  color: status === 'not_compiled' ? '#FFFFFF' : '#0F4C81',
                  fontWeight: 700,
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                }}
              >
                <RefreshCw size={12} />
                {status === 'not_compiled' ? 'शाखा प्रतिवेदनबाट संकलन गर्नुहोस्' : 'नयाँ तथ्याङ्क पुनः संकलन'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Selected Quarter Disclosure Editor & Publisher */}
      <div style={{ ...cardStyle, padding: '1.35rem', borderTop: '4px solid #0F4C81' }}>
        {isDisclosuresLoading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>स्वतः प्रकाशन विवरण लोड हुँदैछ...</div>
        ) : !activeDisclosure || !editDisclosure ? (
          <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.8rem' }}>
            <BookOpen size={36} color="#0F4C81" />
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
              {NEPAL_QUARTERS.find((q) => q.code === activeQuarter)?.labelNp} को स्वतः प्रकाशन अझै संकलन गरिएको छैन।
            </div>
            <p style={{ margin: 0, maxWidth: '560px', fontSize: '0.82rem', color: '#64748B' }}>
              तलको बटन क्लिक गर्दा सबै शाखाहरूले पेश गरेका त्रैमासिक प्रतिवेदन, बजेट/खर्च, खरिद, नागरिक बडापत्र र सूचनाको हक (दफा ५) का २० बुँदाहरू स्वतः संकलन भई प्रकाशनका लागि तयार हुनेछन्।
            </p>
            <button
              type="button"
              disabled={compileMutation.isPending}
              onClick={() => compileMutation.mutate(activeQuarter)}
              style={{
                padding: '0.62rem 1.25rem',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: '#0F4C81',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <Sparkles size={16} />
              {compileMutation.isPending ? 'संकलन हुँदैछ...' : `${NEPAL_QUARTERS.find((q) => q.code === activeQuarter)?.titleNp} स्वतः प्रकाशन संकलन गर्नुहोस्`}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Top Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingBottom: '0.85rem', borderBottom: '1px solid #E2E8F0' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontWeight: 800,
                      fontSize: '0.74rem',
                      backgroundColor: activeDisclosure.publishStatus === 'published' ? '#DCFCE7' : '#FEF3C7',
                      color: activeDisclosure.publishStatus === 'published' ? '#166534' : '#92400E',
                    }}
                  >
                    {activeDisclosure.publishStatus === 'published' ? '✓ सार्वजनिक पोर्टलमा प्रकाशित' : 'मस्यौदा (प्रकाशित हुन बाँकी)'}
                  </span>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F4C81' }}>
                    {activeDisclosure.periodLabelNp} • आ.व. {activeDisclosure.fiscalYear}
                  </span>
                </div>
                <h3 style={{ margin: '0.35rem 0 0', fontSize: '1.08rem', fontWeight: 800, color: '#0F172A' }}>
                  {activeDisclosure.title}
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() =>
                    printProactiveDisclosurePdf(
                      { ...activeDisclosure, ...editDisclosure },
                      letterhead
                    )
                  }
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #0F4C81', backgroundColor: '#EFF6FF', color: '#0F4C81', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  <Printer size={15} /> आधिकारिक PDF / प्रिन्ट
                </button>
                <button
                  type="button"
                  disabled={updateDisclosureMutation.isPending}
                  onClick={() => updateDisclosureMutation.mutate()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  <Save size={15} /> मस्यौदा सेभ
                </button>
                {isCaoOrAdmin && activeDisclosure.publishStatus === 'published' && (
                  <button
                    type="button"
                    disabled={unpublishDisclosureMutation.isPending}
                    onClick={() => unpublishDisclosureMutation.mutate(activeDisclosure.id)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#B91C1C', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    <Undo2 size={14} /> मस्यौदामा सार्नुहोस्
                  </button>
                )}
              </div>
            </div>

            {/* Live Financial & Governance KPI Strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.6rem' }}>
              {[
                {
                  label: 'शाखा प्रतिवेदन संलग्न',
                  value: `${toNepaliDigits(activeDisclosure.financialSummary?.reportingBranchesCount || 0)} / ${toNepaliDigits(activeDisclosure.financialSummary?.totalBranchesCount || branches.length)}`,
                  color: '#0F4C81',
                },
                {
                  label: 'त्रैमासिक लक्ष्य बजेट',
                  value: formatNprNepali(activeDisclosure.financialSummary?.quarterlyTargetNpr || 0),
                  color: '#334155',
                },
                {
                  label: 'त्रैमासिक यथार्थ खर्च',
                  value: `${formatNprNepali(activeDisclosure.financialSummary?.quarterlyExpenditureNpr || 0)} (${toNepaliDigits(activeDisclosure.financialSummary?.financialProgressPercent || 0)}%)`,
                  color: '#059669',
                },
                {
                  label: 'औसत भौतिक प्रगति',
                  value: `${toNepaliDigits(activeDisclosure.financialSummary?.avgPhysicalProgressPercent || 0)}%`,
                  color: '#0284C7',
                },
                {
                  label: 'प्रत्यक्ष लाभग्राही',
                  value: `${toNepaliDigits(activeDisclosure.financialSummary?.totalBeneficiaries || 0)} जना`,
                  color: '#7C3AED',
                },
              ].map((k) => (
                <div key={k.label} style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '0.65rem 0.8rem' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>{k.label}</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 800, color: k.color, marginTop: '2px' }}>{k.value}</div>
                </div>
              ))}
            </div>

            {/* Editable Metadata & Officer Info */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem', backgroundColor: '#F8FAFC', padding: '0.9rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>प्रकाशन शीर्षक</label>
                <input type="text" value={editDisclosure.title} onChange={(e) => setEditDisclosure({ ...editDisclosure, title: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>त्रैमासिक कार्यकारी सारांश</label>
                <textarea rows={2} value={editDisclosure.executiveSummary} onChange={(e) => setEditDisclosure({ ...editDisclosure, executiveSummary: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सूचना अधिकारीको नाम</label>
                <input type="text" value={editDisclosure.informationOfficerName} onChange={(e) => setEditDisclosure({ ...editDisclosure, informationOfficerName: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सूचना अधिकारीको पद</label>
                <input type="text" value={editDisclosure.informationOfficerDesignation} onChange={(e) => setEditDisclosure({ ...editDisclosure, informationOfficerDesignation: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सूचना अधिकारी फोन / इमेल</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                  <input type="text" placeholder="फोन" value={editDisclosure.informationOfficerPhone} onChange={(e) => setEditDisclosure({ ...editDisclosure, informationOfficerPhone: e.target.value })} style={inputStyle} />
                  <input type="text" placeholder="इमेल" value={editDisclosure.informationOfficerEmail} onChange={(e) => setEditDisclosure({ ...editDisclosure, informationOfficerEmail: e.target.value })} style={inputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>कार्यालय प्रमुख (प्रमुख प्रशासकीय अधिकृत)</label>
                <input type="text" value={editDisclosure.caoName} onChange={(e) => setEditDisclosure({ ...editDisclosure, caoName: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>प्रकाशन मिति (वि.सं.)</label>
                <input type="text" value={editDisclosure.publishedDateBs} onChange={(e) => setEditDisclosure({ ...editDisclosure, publishedDateBs: e.target.value })} style={inputStyle} />
              </div>
            </div>

            {/* Compiled Branch Reports Section */}
            <div>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.92rem', fontWeight: 800, color: '#0F4C81', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ClipboardCheck size={16} /> १. संकलित शाखागत त्रैमासिक प्रगति विवरण ({toNepaliDigits(activeDisclosure.branchReports.length)} शाखा)
              </h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '0.5rem' }}>शाखा</th>
                      <th style={{ padding: '0.5rem' }}>सम्पादित मुख्य काम, सेवा र खरिद विवरण</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>लक्ष्य बजेट</th>
                      <th style={{ padding: '0.5rem', textAlign: 'right' }}>यथार्थ खर्च</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>भौतिक %</th>
                      <th style={{ padding: '0.5rem', textAlign: 'center' }}>स्रोत</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeDisclosure.branchReports.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '1rem', textAlign: 'center', color: '#64748B' }}>
                          अझै कुनै शाखाको त्रैमासिक प्रतिवेदन पेश भएको छैन। पहिले &quot;२. त्रैमासिक शाखा प्रगति (Q1–Q4)&quot; ट्याबबाट शाखा प्रतिवेदन दर्ता गरी पुनः संकलन गर्नुहोस्।
                        </td>
                      </tr>
                    ) : (
                      activeDisclosure.branchReports.map((b, i) => (
                        <tr key={`${b.branchName}-${i}`} style={{ borderBottom: '1px solid #E2E8F0', verticalAlign: 'top' }}>
                          <td style={{ padding: '0.5rem', fontWeight: 700, minWidth: '150px' }}>
                            {b.branchName}
                            {b.branchHeadName && <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 500 }}>{b.branchHeadName}</div>}
                          </td>
                          <td style={{ padding: '0.5rem' }}>
                            <div>{b.majorActivitiesSummary || '—'}</div>
                            {b.servicesDeliveredSummary && (
                              <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                                <strong>सेवा:</strong> {b.servicesDeliveredSummary}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.5rem', textAlign: 'right', whiteSpace: 'nowrap' }}>{formatNprNepali(b.allocatedBudgetNpr)}</td>
                          <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 700, color: '#059669', whiteSpace: 'nowrap' }}>
                            {formatNprNepali(b.expenditureNpr)}
                          </td>
                          <td style={{ padding: '0.5rem', textAlign: 'center', fontWeight: 700, color: '#0F4C81' }}>
                            {toNepaliDigits(b.physicalProgressPercent)}%
                          </td>
                          <td style={{ padding: '0.5rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '999px',
                                backgroundColor: b.hasQuarterlySubmission ? '#DCFCE7' : '#F1F5F9',
                                color: b.hasQuarterlySubmission ? '#166534' : '#475569',
                              }}
                            >
                              {b.hasQuarterlySubmission ? 'शाखा प्रतिवेदन' : 'कार्ययोजना Rollup'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Editable 20-Point RTI Act 2064 Section 5 Checklist */}
            <div>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.92rem', fontWeight: 800, color: '#0F4C81', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <FileCheck2 size={16} /> २. सूचनाको हकसम्बन्धी ऐन, २०६४ (दफा ५) बमोजिम २० बुँदे स्वतः प्रकाशन विवरण (सम्पादन योग्य)
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '0.6rem' }}>
                {editDisclosure.disclosureItems.map((it, idx) => (
                  <div key={it.no} style={{ border: '1px solid #E2E8F0', borderRadius: '9px', padding: '0.6rem 0.75rem', backgroundColor: '#F8FAFC' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F172A' }}>
                        {toNepaliDigits(it.no)}. {it.title}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#16A34A', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        <CheckCircle2 size={12} /> {it.status || 'प्रकाशित'}
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={it.summary}
                      onChange={(e) => {
                        const next = [...editDisclosure.disclosureItems];
                        next[idx] = { ...next[idx], summary: e.target.value };
                        setEditDisclosure({ ...editDisclosure, disclosureItems: next });
                      }}
                      style={{ ...inputStyle, fontSize: '0.76rem', padding: '0.4rem 0.55rem' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Publish Footer Bar */}
            {isCaoOrAdmin && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '0.9rem 1rem' }}>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 700, color: '#065F46', cursor: 'pointer' }}>
                    <input type="checkbox" checked={alsoPublishNotice} onChange={(e) => setAlsoPublishNotice(e.target.checked)} />
                    सार्वजनिक सूचना पाटी (Public Notices) मा पनि स्वतः प्रकाशित गर्नुहोस्
                  </label>
                  {alsoPublishNotice && (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 600, color: '#065F46', cursor: 'pointer' }}>
                      <input type="checkbox" checked={showInTicker} onChange={(e) => setShowInTicker(e.target.checked)} />
                      होमपेज टिकर (Breaking Ticker) मा देखाउनुहोस्
                    </label>
                  )}
                </div>
                <button
                  type="button"
                  disabled={publishDisclosureMutation.isPending}
                  onClick={() => publishDisclosureMutation.mutate()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.58rem 1.2rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <Globe size={16} />
                  {publishDisclosureMutation.isPending
                    ? 'प्रकाशित हुँदैछ...'
                    : activeDisclosure.publishStatus === 'published'
                      ? 'अद्यावधिक गरी पुनः प्रकाशित गर्नुहोस्'
                      : 'सार्वजनिक पोर्टलमा स्वतः प्रकाशन गर्नुहोस् (Publish)'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {confirmModal}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, FileCheck2, X } from 'lucide-react';
import {
  actionPlansApi,
  type ActionPlanItem,
  type BranchMonthlyReportItem,
  type BranchQuarterlyReportItem,
  type ProgramProgressRow,
  type ReportingUnitType,
} from '../../../api/actionPlans';
import { inputStyle, labelStyle, NEPALI_MONTHS } from '../actionPlanConstants';
import { NEPAL_QUARTERS, toNepaliDigits } from '../proactiveDisclosurePrint';
import {
  BranchProgramProgressTable,
  computeProgramRollup,
  type ProgramRollupSummary,
} from './BranchProgramProgressTable';

export type UnifiedProgressPeriodMode = 'monthly' | 'quarterly';

export interface UnifiedBranchProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode: UnifiedProgressPeriodMode;
  fiscalYear: string;
  branches: string[];
  plans?: ActionPlanItem[];
  defaultBranchName?: string;
  defaultMonthNepali?: string;
  defaultQuarter?: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  editingQuarterlyReport?: BranchQuarterlyReportItem | null;
  editingMonthlyReport?: BranchMonthlyReportItem | null;
  onNotify: (msg: { type: 'success' | 'error'; text: string }) => void;
  onSuccess?: (savedMode: UnifiedProgressPeriodMode) => void;
}

export const UnifiedBranchProgressModal: React.FC<UnifiedBranchProgressModalProps> = ({
  isOpen,
  onClose,
  initialMode,
  fiscalYear,
  branches,
  defaultBranchName,
  defaultMonthNepali = 'मङ्सिर',
  defaultQuarter = 'Q1',
  editingQuarterlyReport = null,
  editingMonthlyReport = null,
  onNotify,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const isEditing = Boolean(editingQuarterlyReport?.id || editingMonthlyReport?.id);

  const [periodMode, setPeriodMode] = useState<UnifiedProgressPeriodMode>(initialMode);
  const [branchName, setBranchName] = useState<string>('');
  const [monthNepali, setMonthNepali] = useState<string>(defaultMonthNepali);
  const [quarter, setQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>(defaultQuarter);
  const [actionPlanId, setActionPlanId] = useState<string>('');

  const [branchHeadName, setBranchHeadName] = useState<string>('');
  const [allocatedBudgetNpr, setAllocatedBudgetNpr] = useState<number>(0);
  const [expenditureNpr, setExpenditureNpr] = useState<number>(0);
  const [physicalProgressPercent, setPhysicalProgressPercent] = useState<number>(0);
  const [physicalAchievedQty, setPhysicalAchievedQty] = useState<number>(0);
  const [completedProgramsCount, setCompletedProgramsCount] = useState<number>(0);
  const [ongoingProgramsCount, setOngoingProgramsCount] = useState<number>(0);
  const [beneficiariesCount, setBeneficiariesCount] = useState<number>(0);

  const [majorActivitiesSummary, setMajorActivitiesSummary] = useState<string>('');
  const [servicesDeliveredSummary, setServicesDeliveredSummary] = useState<string>('');
  const [procurementContractsSummary, setProcurementContractsSummary] = useState<string>('');
  const [decisionsAndPoliciesSummary, setDecisionsAndPoliciesSummary] = useState<string>('');
  const [challengesFaced, setChallengesFaced] = useState<string>('');
  const [nextPlanOrActions, setNextPlanOrActions] = useState<string>('');

  const [includeInProactiveDisclosure, setIncludeInProactiveDisclosure] = useState<boolean>(true);
  const [submitImmediately, setSubmitImmediately] = useState<boolean>(true);

  const [unitType, setUnitType] = useState<ReportingUnitType>('branch');
  const [programUpdates, setProgramUpdates] = useState<ProgramProgressRow[]>([]);
  const [unitIndicators, setUnitIndicators] = useState<Record<string, number>>({});
  const [isLoadingPrograms, setIsLoadingPrograms] = useState<boolean>(false);
  const [isPrefilling, setIsPrefilling] = useState<boolean>(false);

  // Initialize form whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (editingQuarterlyReport) {
      setPeriodMode('quarterly');
      setBranchName(editingQuarterlyReport.branchName);
      setQuarter(editingQuarterlyReport.quarter);
      setBranchHeadName(editingQuarterlyReport.branchHeadName || '');
      setAllocatedBudgetNpr(Number(editingQuarterlyReport.allocatedBudgetNpr || 0));
      setExpenditureNpr(Number(editingQuarterlyReport.expenditureNpr || 0));
      setPhysicalProgressPercent(Number(editingQuarterlyReport.physicalProgressPercent || 0));
      setCompletedProgramsCount(Number(editingQuarterlyReport.completedProgramsCount || 0));
      setOngoingProgramsCount(Number(editingQuarterlyReport.ongoingProgramsCount || 0));
      setBeneficiariesCount(Number(editingQuarterlyReport.beneficiariesCount || 0));
      setMajorActivitiesSummary(editingQuarterlyReport.majorActivitiesSummary || '');
      setServicesDeliveredSummary(editingQuarterlyReport.servicesDeliveredSummary || '');
      setProcurementContractsSummary(editingQuarterlyReport.procurementContractsSummary || '');
      setDecisionsAndPoliciesSummary(editingQuarterlyReport.decisionsAndPoliciesSummary || '');
      setChallengesFaced(editingQuarterlyReport.challengesFaced || '');
      setNextPlanOrActions(editingQuarterlyReport.nextQuarterPlan || '');
      setIncludeInProactiveDisclosure(editingQuarterlyReport.includeInProactiveDisclosure !== false);
      setSubmitImmediately(
        editingQuarterlyReport.reviewStatus === 'submitted' ||
          editingQuarterlyReport.reviewStatus === 'approved'
      );
      setUnitType((editingQuarterlyReport.unitType as ReportingUnitType) || 'branch');
      setProgramUpdates(editingQuarterlyReport.programUpdates || []);
      setUnitIndicators(editingQuarterlyReport.unitIndicators || {});
    } else if (editingMonthlyReport) {
      setPeriodMode('monthly');
      setBranchName(editingMonthlyReport.branchName);
      setMonthNepali(editingMonthlyReport.monthNepali || defaultMonthNepali);
      setActionPlanId(editingMonthlyReport.actionPlanId || '');
      setBranchHeadName('');
      setAllocatedBudgetNpr(0);
      setExpenditureNpr(Number(editingMonthlyReport.monthlyExpenditureNpr || 0));
      setPhysicalProgressPercent(Number(editingMonthlyReport.physicalProgressPercent || 0));
      setPhysicalAchievedQty(Number(editingMonthlyReport.physicalAchievedQty || 0));
      setCompletedProgramsCount(0);
      setOngoingProgramsCount(0);
      setBeneficiariesCount(0);
      setMajorActivitiesSummary(editingMonthlyReport.nextMonthPlan || '');
      setServicesDeliveredSummary('');
      setProcurementContractsSummary('');
      setDecisionsAndPoliciesSummary('');
      setChallengesFaced(editingMonthlyReport.challengesFaced || '');
      setNextPlanOrActions(editingMonthlyReport.correctiveActions || '');
      setIncludeInProactiveDisclosure(true);
      setSubmitImmediately(
        editingMonthlyReport.caoReviewStatus === 'submitted' ||
          editingMonthlyReport.caoReviewStatus === 'approved'
      );
      setUnitType((editingMonthlyReport.unitType as ReportingUnitType) || 'branch');
      setProgramUpdates(editingMonthlyReport.programUpdates || []);
      setUnitIndicators(editingMonthlyReport.unitIndicators || {});
    } else {
      const initBranch = defaultBranchName || branches[0] || '';
      setPeriodMode(initialMode);
      setBranchName(initBranch);
      setMonthNepali(defaultMonthNepali);
      setQuarter(defaultQuarter);
      setActionPlanId('');
      setBranchHeadName('');
      setAllocatedBudgetNpr(0);
      setExpenditureNpr(0);
      setPhysicalProgressPercent(0);
      setPhysicalAchievedQty(0);
      setCompletedProgramsCount(0);
      setOngoingProgramsCount(0);
      setBeneficiariesCount(0);
      setMajorActivitiesSummary('');
      setServicesDeliveredSummary('');
      setProcurementContractsSummary('');
      setDecisionsAndPoliciesSummary('');
      setChallengesFaced('');
      setNextPlanOrActions('');
      setIncludeInProactiveDisclosure(true);
      setSubmitImmediately(true);
      setProgramUpdates([]);
      setUnitIndicators({});
    }
  }, [isOpen, editingQuarterlyReport, editingMonthlyReport, initialMode, defaultBranchName, defaultMonthNepali, defaultQuarter, branches]);

  // Auto-load live branch/ward/health-post programs & unit indicators
  useEffect(() => {
    if (!isOpen || !branchName) return;
    let cancelled = false;
    setIsLoadingPrograms(true);
    const activeEditing = editingQuarterlyReport || editingMonthlyReport;
    actionPlansApi
      .prefillBranchPrograms({
        fiscalYear,
        branchName,
        quarter: periodMode === 'quarterly' ? quarter : undefined,
        monthNepali: periodMode === 'monthly' ? monthNepali : undefined,
      })
      .then((pre) => {
        if (cancelled) return;
        setUnitType((prev) =>
          activeEditing?.unitType ? (activeEditing.unitType as ReportingUnitType) : pre.unitType || prev
        );

        const existingMap = new Map<string, ProgramProgressRow>();
        (activeEditing?.programUpdates || []).forEach((u) => {
          if (u.actionPlanId) existingMap.set(u.actionPlanId, u);
        });
        const merged = (pre.programItems || []).map((item) => {
          const saved = existingMap.get(item.actionPlanId);
          return saved ? { ...item, ...saved } : item;
        });
        setProgramUpdates(merged);

        if (activeEditing?.unitIndicators && Object.keys(activeEditing.unitIndicators).length > 0) {
          setUnitIndicators({ ...(pre.unitIndicators || {}), ...activeEditing.unitIndicators });
        } else {
          setUnitIndicators(pre.unitIndicators || {});
        }

        if (!activeEditing) {
          if (pre.branchHeadName) setBranchHeadName(pre.branchHeadName);
          const defaultBudget =
            periodMode === 'quarterly'
              ? pre.totals?.quarterTargetNpr || pre.totals?.annualBudgetNpr || 0
              : pre.totals?.annualBudgetNpr || 0;
          setAllocatedBudgetNpr(defaultBudget);
        } else if (editingMonthlyReport) {
          if (pre.branchHeadName) setBranchHeadName(pre.branchHeadName);
          if (pre.totals?.annualBudgetNpr) setAllocatedBudgetNpr(pre.totals.annualBudgetNpr);
        }
      })
      .catch((err) => {
        console.error('Failed to load branch programs in unified modal', err);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPrograms(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, branchName, periodMode, quarter, monthNepali, fiscalYear, editingQuarterlyReport, editingMonthlyReport]);

  const handleSmartPrefill = async () => {
    if (!branchName) return;
    setIsPrefilling(true);
    try {
      if (periodMode === 'quarterly') {
        const pre = await actionPlansApi.prefillBranchQuarterlyReport({
          fiscalYear,
          quarter,
          branchName,
        });
        if (pre.unitType) setUnitType(pre.unitType);
        if (Array.isArray(pre.programItems)) setProgramUpdates(pre.programItems);
        if (pre.unitIndicators) setUnitIndicators(pre.unitIndicators);
        if (pre.branchHeadName) setBranchHeadName(pre.branchHeadName);
        setAllocatedBudgetNpr(Number(pre.allocatedBudgetNpr || allocatedBudgetNpr || 0));
        setExpenditureNpr(Number(pre.expenditureNpr || expenditureNpr || 0));
        setPhysicalProgressPercent(Number(pre.physicalProgressPercent || physicalProgressPercent || 0));
        setCompletedProgramsCount(Number(pre.completedProgramsCount || 0));
        setOngoingProgramsCount(Number(pre.ongoingProgramsCount || 0));
        if (pre.majorActivitiesSummary) setMajorActivitiesSummary(pre.majorActivitiesSummary);
        if (pre.procurementContractsSummary) setProcurementContractsSummary(pre.procurementContractsSummary);
        if (pre.challengesFaced) setChallengesFaced(pre.challengesFaced);
        if (pre.nextQuarterPlan) setNextPlanOrActions(pre.nextQuarterPlan);
        onNotify({
          type: 'success',
          text: `कार्ययोजना (${toNepaliDigits(pre.programItems?.length || 0)} कार्यक्रम) तथा ${toNepaliDigits(pre.monthlyReportsCount || 0)} मासिक प्रतिवेदनबाट तथ्याङ्क स्वतः भरियो।`,
        });
      } else {
        const pre = await actionPlansApi.prefillBranchPrograms({
          fiscalYear,
          branchName,
          monthNepali,
        });
        setUnitType(pre.unitType || 'branch');
        setProgramUpdates(pre.programItems || []);
        setUnitIndicators(pre.unitIndicators || {});
        if (pre.branchHeadName) setBranchHeadName(pre.branchHeadName);
        setAllocatedBudgetNpr(pre.totals?.annualBudgetNpr || 0);
        setExpenditureNpr(pre.totals?.expenditureNpr || 0);
        setPhysicalProgressPercent(pre.totals?.avgPhysicalProgressPercent || 0);
        onNotify({
          type: 'success',
          text: `शाखा/वडाका ${toNepaliDigits(pre.programItems?.length || 0)} कार्यक्रम र सेवा सूचक स्वतः लोड गरियो।`,
        });
      }
    } catch (e: any) {
      onNotify({ type: 'error', text: e?.response?.data?.detail || e.message || 'स्वतः भर्न सकिएन।' });
    } finally {
      setIsPrefilling(false);
    }
  };

  const handleApplyRollup = (summary: ProgramRollupSummary) => {
    setAllocatedBudgetNpr(
      periodMode === 'quarterly' && summary.quarterTargetNpr > 0
        ? summary.quarterTargetNpr
        : summary.allocatedBudgetNpr
    );
    setExpenditureNpr(summary.expenditureNpr);
    setPhysicalProgressPercent(summary.avgPhysicalProgressPercent);
    setPhysicalAchievedQty(summary.completedCount + summary.ongoingCount);
    setCompletedProgramsCount(summary.completedCount);
    setOngoingProgramsCount(summary.ongoingCount);
    if (summary.activitiesSummaryText) {
      setMajorActivitiesSummary((prev) => prev || summary.activitiesSummaryText);
    }
    if (summary.procurementSummaryText) {
      setProcurementContractsSummary((prev) => prev || summary.procurementSummaryText);
    }
    onNotify({ type: 'success', text: 'कार्यक्रम तालिकाबाट कुल बजेट, खर्च र प्रगति % फारममा भरियो।' });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const derivedRollup = computeProgramRollup(programUpdates);
      const derivedCompleted = programUpdates.length > 0 ? derivedRollup.completedCount : completedProgramsCount;
      const derivedOngoing = programUpdates.length > 0 ? derivedRollup.ongoingCount : ongoingProgramsCount;
      const derivedBeneficiaries =
        beneficiariesCount ||
        Number(
          unitIndicators.beneficiariesServedCount ||
            unitIndicators.patientsServedCount ||
            unitIndicators.farmersTrainedCount ||
            unitIndicators.totalStudentsActive ||
            unitIndicators.allowancesDistributedCount ||
            unitIndicators.wardRecommendationsCount ||
            0
        );

      if (periodMode === 'quarterly') {
        const payload = {
          branchName,
          quarter,
          fiscalYear,
          branchHeadName,
          allocatedBudgetNpr,
          expenditureNpr,
          physicalProgressPercent,
          completedProgramsCount: derivedCompleted,
          ongoingProgramsCount: derivedOngoing,
          beneficiariesCount: derivedBeneficiaries,
          majorActivitiesSummary,
          servicesDeliveredSummary,
          procurementContractsSummary,
          decisionsAndPoliciesSummary,
          challengesFaced,
          nextQuarterPlan: nextPlanOrActions,
          includeInProactiveDisclosure,
          submitImmediately,
          unitType,
          programUpdates,
          unitIndicators,
        };
        return editingQuarterlyReport?.id
          ? await actionPlansApi.updateBranchQuarterlyReport(editingQuarterlyReport.id, payload)
          : await actionPlansApi.saveBranchQuarterlyReport(payload);
      }

      const monthlyPayload = {
        actionPlanId: actionPlanId || undefined,
        branchName,
        fiscalYear,
        monthNepali,
        physicalAchievedQty: physicalAchievedQty || derivedCompleted + derivedOngoing,
        physicalProgressPercent,
        monthlyExpenditureNpr: expenditureNpr,
        cumulativeExpenditureNpr: expenditureNpr,
        challengesFaced,
        correctiveActions: nextPlanOrActions,
        nextMonthPlan: majorActivitiesSummary || nextPlanOrActions,
        submitImmediately,
        unitType,
        programUpdates,
        unitIndicators,
      };
      return editingMonthlyReport?.id
        ? await actionPlansApi.updateMonthlyReport(editingMonthlyReport.id, monthlyPayload)
        : await actionPlansApi.createMonthlyReport(monthlyPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branch-monthly-reports'] });
      queryClient.invalidateQueries({ queryKey: ['branch-quarterly-reports'] });
      queryClient.invalidateQueries({ queryKey: ['proactive-disclosures'] });
      queryClient.invalidateQueries({ queryKey: ['public-proactive-disclosures'] });
      queryClient.invalidateQueries({ queryKey: ['action-plans'] });
      queryClient.invalidateQueries({ queryKey: ['quarterly-rollup'] });
      onNotify({
        type: 'success',
        text: isEditing
          ? 'प्रगति प्रतिवेदन सफलतापूर्वक अद्यावधिक गरियो।'
          : periodMode === 'quarterly'
            ? submitImmediately
              ? 'त्रैमासिक प्रगति प्रतिवेदन CAO तथा सूचना अधिकारी समक्ष पेश गरियो।'
              : 'त्रैमासिक प्रगति मस्यौदा सुरक्षित गरियो।'
            : submitImmediately
              ? 'मासिक प्रगति प्रतिवेदन CAO तथा सूचना अधिकारी समक्ष पेश गरियो।'
              : 'मासिक प्रगति मस्यौदा सुरक्षित गरियो।',
      });
      onSuccess?.(periodMode);
      onClose();
    },
    onError: (e: any) => {
      onNotify({ type: 'error', text: e?.response?.data?.detail || e.message || 'सुरक्षित गर्न सकिएन।' });
    },
  });

  if (!isOpen) return null;

  const isQuarterly = periodMode === 'quarterly';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1350,
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '980px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderTop: `4px solid ${isQuarterly ? '#059669' : '#0F4C81'}`,
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
        }}
      >
        {/* ── UNIFIED HEADER & PERIOD MODE SWITCH ───────────────────────── */}
        <div
          style={{
            padding: '1rem 1.35rem',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1.05rem', color: '#0F172A' }}>
              {isEditing
                ? 'शाखा / वडा प्रगति प्रतिवेदन सम्पादन'
                : 'एकीकृत प्रगति प्रतिवेदन फारम (शाखा / वडा / स्वास्थ्य संस्था)'}
            </h3>
            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
              आर्थिक वर्ष {fiscalYear} • बजेट र कार्यक्रमको कार्यान्वयन अवस्था सहित
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            {!isEditing && (
              <div
                style={{
                  display: 'inline-flex',
                  backgroundColor: '#E2E8F0',
                  padding: '3px',
                  borderRadius: '9px',
                  gap: '3px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setPeriodMode('monthly')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '0.36rem 0.75rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    backgroundColor: !isQuarterly ? '#0F4C81' : 'transparent',
                    color: !isQuarterly ? '#FFFFFF' : '#334155',
                  }}
                >
                  <Clock size={13} /> मासिक (७-दिने SLA)
                </button>
                <button
                  type="button"
                  onClick={() => setPeriodMode('quarterly')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '0.36rem 0.75rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    backgroundColor: isQuarterly ? '#059669' : 'transparent',
                    color: isQuarterly ? '#FFFFFF' : '#334155',
                  }}
                >
                  <Calendar size={13} /> त्रैमासिक (Q1–Q4)
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ── SCROLLABLE UNIFIED BODY ──────────────────────────────────── */}
        <div
          style={{
            padding: '1.15rem 1.35rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.95rem',
            flex: 1,
          }}
        >
          {/* Row 1: Unit + Period + Auto-Fill + Head/Plan */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.7rem' }}>
            <div>
              <label style={labelStyle}>शाखा / वडा / स्वास्थ्य संस्था *</label>
              <select
                value={branchName}
                disabled={isEditing}
                onChange={(e) => setBranchName(e.target.value)}
                style={inputStyle}
              >
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {isQuarterly ? (
              <div>
                <label style={labelStyle}>त्रैमासिक अवधि *</label>
                <select
                  value={quarter}
                  disabled={isEditing}
                  onChange={(e) => setQuarter(e.target.value as 'Q1' | 'Q2' | 'Q3' | 'Q4')}
                  style={inputStyle}
                >
                  {NEPAL_QUARTERS.map((q) => (
                    <option key={q.code} value={q.code}>
                      {q.labelNp}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label style={labelStyle}>महिना *</label>
                <select value={monthNepali} disabled={isEditing} onChange={(e) => setMonthNepali(e.target.value)} style={inputStyle}>
                  {NEPALI_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label style={labelStyle}>शाखा / कार्यालय प्रमुख</label>
              <input
                type="text"
                placeholder="प्रमुखको नाम"
                value={branchHeadName}
                onChange={(e) => setBranchHeadName(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="button"
                disabled={isPrefilling || !branchName}
                onClick={handleSmartPrefill}
                style={{
                  width: '100%',
                  padding: '0.52rem 0.75rem',
                  borderRadius: '8px',
                  border: '1px solid #0284C7',
                  backgroundColor: '#F0F9FF',
                  color: '#0369A1',
                  fontWeight: 700,
                  fontSize: '0.77rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                }}
              >
                <FileCheck2 size={14} />
                <span>{isPrefilling ? 'भर्दैछ...' : 'कार्ययोजनाबाट स्वतः भर्नुहोस्'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Streamlined 3-Metric Budget & Progress Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.65rem', backgroundColor: '#F8FAFC', padding: '0.75rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
            <div>
              <label style={labelStyle}>{isQuarterly ? 'त्रैमासिक लक्ष्य बजेट (रु.)' : 'कुल लक्षित बजेट (रु.)'}</label>
              <input
                type="number"
                min="0"
                value={allocatedBudgetNpr}
                onChange={(e) => setAllocatedBudgetNpr(Number(e.target.value || 0))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>{isQuarterly ? 'यस त्रैमासको यथार्थ खर्च (रु.)' : 'यस महिनाको वित्तीय खर्च (रु.)'}</label>
              <input
                type="number"
                min="0"
                value={expenditureNpr}
                onChange={(e) => setExpenditureNpr(Number(e.target.value || 0))}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>औसत भौतिक प्रगति (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={physicalProgressPercent}
                onChange={(e) => setPhysicalProgressPercent(Number(e.target.value || 0))}
                style={inputStyle}
              />
            </div>
          </div>

          {/* Row 3: Dynamic Program Implementation Table + Unit-Specific Indicators */}
          <BranchProgramProgressTable
            unitType={unitType}
            programRows={programUpdates}
            onChangePrograms={setProgramUpdates}
            unitIndicators={unitIndicators}
            onChangeIndicators={setUnitIndicators}
            onApplyRollup={handleApplyRollup}
            isLoading={isLoadingPrograms}
            periodMode={periodMode}
          />

          {/* Row 4: Narrative Summaries (Consistent Order) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>
                {isQuarterly ? 'यस त्रैमासमा सम्पादित प्रमुख काम तथा कारबाहीहरू *' : 'यस महिनामा सम्पादित प्रमुख काम तथा उपलब्धि सारांश'}
              </label>
              <textarea
                rows={2}
                placeholder="सम्पन्न भएका वा चालु मुख्य कार्य, योजना र गतिविधिको संक्षिप्त विवरण..."
                value={majorActivitiesSummary}
                onChange={(e) => setMajorActivitiesSummary(e.target.value)}
                style={inputStyle}
              />
            </div>

            {isQuarterly && (
              <>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={labelStyle}>सेवा प्रवाहको विवरण (सिफारिस, दर्ता, शिविर, तालिम, अनुदान आदि)</label>
                  <textarea
                    rows={2}
                    placeholder="नागरिकलाई प्रदान गरिएका प्रमुख सेवा र उपलब्धि..."
                    value={servicesDeliveredSummary}
                    onChange={(e) => setServicesDeliveredSummary(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>सार्वजनिक खरिद तथा ठेक्का/सम्झौता विवरण</label>
                  <textarea
                    rows={2}
                    placeholder="सम्झौता भएका खरिद वा उपभोक्ता समिति विवरण..."
                    value={procurementContractsSummary}
                    onChange={(e) => setProcurementContractsSummary(e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>प्रमुख निर्णय, कार्यविधि वा निर्देशनहरू</label>
                  <textarea
                    rows={2}
                    placeholder="शाखागत वा समितिबाट भएका प्रमुख निर्णयहरू..."
                    value={decisionsAndPoliciesSummary}
                    onChange={(e) => setDecisionsAndPoliciesSummary(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </>
            )}

            <div>
              <label style={labelStyle}>समस्या तथा अवरोधहरू</label>
              <textarea
                rows={2}
                placeholder="कार्यान्वयनमा देखिएका समस्या वा ढिलाइका कारण..."
                value={challengesFaced}
                onChange={(e) => setChallengesFaced(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>{isQuarterly ? 'समाधानका उपाय / आगामी त्रैमासको योजना' : 'समाधानका उपाय / आगामी महिनाको योजना'}</label>
              <textarea
                rows={2}
                placeholder="अगामी अवधिमा गरिने मुख्य सुधार र कार्ययोजना..."
                value={nextPlanOrActions}
                onChange={(e) => setNextPlanOrActions(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* ── STICKY FOOTER ─────────────────────────────────────────────── */}
        <div
          style={{
            padding: '0.9rem 1.35rem',
            borderTop: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {isQuarterly && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeInProactiveDisclosure}
                  onChange={(e) => setIncludeInProactiveDisclosure(e.target.checked)}
                />
                स्वतः प्रकाशन (RTI दफा ५) मा समावेश गर्नुहोस्
              </label>
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={submitImmediately}
                onChange={(e) => setSubmitImmediately(e.target.checked)}
              />
              सुरक्षित गरेलगत्तै CAO समक्ष पेश गर्नुहोस्
            </label>
          </div>

          <div style={{ display: 'flex', gap: '0.55rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              रद्द
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
              style={{
                padding: '0.5rem 1.25rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isQuarterly ? '#059669' : '#0F4C81',
                color: '#FFFFFF',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {saveMutation.isPending
                ? 'सुरक्षित हुँदैछ...'
                : isEditing
                  ? 'अद्यावधिक गर्नुहोस्'
                  : submitImmediately
                    ? 'CAO समक्ष पेश गर्नुहोस्'
                    : 'मस्यौदा सुरक्षित गर्नुहोस्'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Plus,
  Upload,
  Send,
  Printer,
  FileSpreadsheet,
  Search,
  X,
  Pencil,
  Check,
  Layers,
  Edit3,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import {
  actionPlansApi,
  type ActionPlanItem,
  type BranchMonthlyReportItem,
  type ProgressAccessProfile,
} from '../../../api/actionPlans';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { getNepalTodayBs } from '../../../utils/nepaliCalendar';
import { useLetterheadConfig } from '../../../components/common/CentralLetterhead';
import { printBranchMonthlyReportPdf } from '../proactiveDisclosurePrint';
import { Pagination } from '../../../components/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';
import {
  cardStyle,
  formatBudgetAmt,
  formatNpr,
  inputStyle,
  toNepaliNum,
} from '../actionPlanConstants';

export interface ActionPlanSecondaryTabsProps {
  activeTab: 'source_budget' | 'monthly' | 'quarterly';
  tenantId: string | null | undefined;
  palikaName: string;
  palikaProvince: string;
  palikaAddress: string;
  logoUrl: string;
  selectedFY: string;
  selectedBranch: string;
  selectedSource: string;
  setSelectedSource: React.Dispatch<React.SetStateAction<string>>;
  selectedSubSector: string;
  setSelectedSubSector: React.Dispatch<React.SetStateAction<string>>;
  sourceOptions: string[];
  subSectorOptions: string[];
  sourceBudgetRows: ActionPlanItem[];
  sourceTotals: { q1: number; q2: number; q3: number; q4: number; total: number };
  filteredSourceSummary: Array<{
    sourceOfFund: string;
    planCount: number;
    q1Total: number;
    q2Total: number;
    q3Total: number;
    q4Total: number;
    totalBudgetNpr: number;
  }>;
  plans: ActionPlanItem[];
  isPlansLoading: boolean;
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  selectedQuarter: string;
  setSelectedQuarter: React.Dispatch<React.SetStateAction<string>>;
  monthlyReports: BranchMonthlyReportItem[];
  isMonthlyLoading: boolean;
  accessProfile?: ProgressAccessProfile | null;
  sla: any;
  isCaoOrAdmin: boolean;
  setNotice: React.Dispatch<React.SetStateAction<{ type: 'success' | 'error'; text: string } | null>>;
  invalidateAll: () => void;
  invalidateBudgets: () => void;
  onOpenMonthlyModal: () => void;
  onEditMonthlyReport?: (report: BranchMonthlyReportItem) => void;
  onSwitchToPlans: () => void;
  handleExportThreeSheetExcel: () => void;
  handlePrintSourceBudget: () => void;
  onTriggerExcelUpload: () => void;
  isParsingExcel: boolean;
}

export const ActionPlanSecondaryTabs: React.FC<ActionPlanSecondaryTabsProps> = ({
  activeTab,
  tenantId,
  palikaName,
  palikaProvince,
  palikaAddress,
  logoUrl,
  selectedFY,
  selectedBranch,
  selectedSource,
  setSelectedSource,
  selectedSubSector,
  setSelectedSubSector,
  sourceOptions,
  subSectorOptions,
  sourceBudgetRows,
  sourceTotals,
  filteredSourceSummary,
  isPlansLoading,
  searchTerm,
  setSearchTerm,
  selectedQuarter,
  setSelectedQuarter,
  monthlyReports,
  isMonthlyLoading,
  accessProfile,
  sla,
  isCaoOrAdmin,
  setNotice,
  invalidateAll,
  invalidateBudgets,
  onOpenMonthlyModal,
  onEditMonthlyReport,
  onSwitchToPlans,
  handleExportThreeSheetExcel,
  handlePrintSourceBudget,
  onTriggerExcelUpload,
  isParsingExcel,
}) => {
  const { confirm, confirmModal } = useConfirm();
  const lhConfig = useLetterheadConfig({ palikaName, address: palikaAddress, logoUrl });
  const letterheadMeta = {
    palikaName: lhConfig.palikaName,
    palikaNameEn: lhConfig.palikaNameEn,
    localGovType: lhConfig.localGovType,
    officeTitle: lhConfig.officeTitle,
    location: lhConfig.location,
    palikaProvince,
    provinceCountry: lhConfig.provinceCountry,
    palikaAddress: palikaAddress || lhConfig.address,
    establishedYear: lhConfig.establishedYear,
    slogan: lhConfig.slogan,
    website: lhConfig.website,
    email: lhConfig.email,
    phone: lhConfig.phone,
    logoUrl: logoUrl || lhConfig.logoUrl,
    emblemUrl: lhConfig.emblemUrl,
    primaryColor: lhConfig.primaryColor,
  };
  const [showSourceSummary, setShowSourceSummary] = useState<boolean>(false);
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
  const [execDecision, setExecDecision] = useState('');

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
      invalidateBudgets();
      setEditingSourceRowId(null);
      setNotice({
        type: 'success',
        text: 'त्रैमासिक बजेट स्रोत विवरण अद्यावधिक भयो र वार्षिक कार्ययोजना (१२ महिने तालिका) सँग स्वतः सिङ्क गरियो।',
      });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const submitMonthlyMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.submitMonthlyReport(id),
    onSuccess: () => {
      invalidateAll();
      setNotice({ type: 'success', text: 'प्रतिवेदन प्रमुख प्रशासकीय अधिकृत (CAO) र सूचना अधिकारी समक्ष पेश गरियो।' });
    },
  });

  const deleteMonthlyMutation = useMutation({
    mutationFn: (id: string) => actionPlansApi.deleteMonthlyReport(id),
    onSuccess: () => {
      invalidateAll();
      setNotice({ type: 'success', text: 'मासिक प्रगति प्रतिवेदन सफलतापूर्वक हटाइयो।' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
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

  const handleExportQuarterlyExcel = async () => {
    const { exportQuarterlyRollupExcel } = await import('../actionPlanPrintExport');
    await exportQuarterlyRollupExcel(rollupData, selectedFY, selectedQuarter);
  };

  const sourceBudgetPagination = usePagination(
    sourceBudgetRows,
    20,
    `${selectedFY}-${selectedBranch}-${selectedSource}-${selectedSubSector}-${searchTerm}-${activeTab}`
  );
  const monthlyPagination = usePagination(
    monthlyReports,
    20,
    `${selectedFY}-${selectedBranch}-${selectedQuarter}`
  );

  return (
    <>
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
              onClick={() => onSwitchToPlans()}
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
                onClick={onTriggerExcelUpload}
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


      {/* TAB 3: BRANCH MONTHLY PROGRESS REPORTS (7-DAY SLA & CAO REVIEW) */}
      {activeTab === 'monthly' && (
        <div style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                  शाखागत मासिक प्रगति प्रतिवेदन (महिना सकिएको ७ दिनभित्र CAO समक्ष पेश)
                </h2>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    backgroundColor: (accessProfile?.isOversightViewer || isCaoOrAdmin) ? '#EFF6FF' : '#F1F5F9',
                    color: (accessProfile?.isOversightViewer || isCaoOrAdmin) ? '#1D4ED8' : '#475569',
                  }}
                >
                  <ShieldCheck size={12} />
                  {accessProfile?.isOversightViewer || isCaoOrAdmin
                    ? 'CAO / सूचना अधिकारी दृश्य (पेश भएका सबै प्रतिवेदन)'
                    : 'तपाईंको शाखा / आफ्नै र प्रकाशित प्रतिवेदन मात्र दृश्य'}
                </span>
              </div>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                समयमै पेश: {sla?.onTimeCount ?? 0} • म्याद नाघेको: {sla?.overdueCount ?? 0} • स्वीकृत: {sla?.approvedCount ?? 0}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenMonthlyModal}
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
                        {Array.isArray(r.programUpdates) && r.programUpdates.length > 0 && (
                          <div style={{ fontSize: '0.7rem', color: '#0F4C81', fontWeight: 700, marginTop: '2px' }}>
                            ✓ {r.programUpdates.length} कार्यक्रम अद्यावधिक
                          </div>
                        )}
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
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          {onEditMonthlyReport && (r.caoReviewStatus !== 'approved' || isCaoOrAdmin) && (
                            <button
                              type="button"
                              onClick={() => onEditMonthlyReport(r)}
                              title="सम्पादन गर्नुहोस्"
                              style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#1E293B', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                            >
                              <Edit3 size={12} /> सम्पादन
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => printBranchMonthlyReportPdf(r, letterheadMeta)}
                            title="आधिकारिक लेटरहेडमा प्रिन्ट / PDF"
                            style={{ padding: '0.28rem 0.5rem', borderRadius: '6px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF', color: '#1D4ED8', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                          >
                            <Printer size={12} />
                          </button>
                          {(r.caoReviewStatus === 'draft' || r.caoReviewStatus === 'revision_requested') && (
                            <button
                              type="button"
                              onClick={() => submitMonthlyMutation.mutate(r.id)}
                              style={{ padding: '0.3rem 0.6rem', borderRadius: '6px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}
                            >
                              <Send size={12} style={{ verticalAlign: 'middle' }} /> पेश गर्नुहोस्
                            </button>
                          )}
                          {isCaoOrAdmin && r.caoReviewStatus === 'submitted' && (
                            <>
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
                            </>
                          )}
                          {(r.caoReviewStatus !== 'approved' || isCaoOrAdmin) && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (await confirm({ title: 'मासिक प्रतिवेदन हटाउने पुष्टि', message: 'यो मासिक प्रगति प्रतिवेदन हटाउने हो?', tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
                                  deleteMonthlyMutation.mutate(r.id);
                                }
                              }}
                              title="हटाउनुहोस्"
                              style={{ padding: '0.28rem 0.45rem', borderRadius: '6px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', color: '#DC2626', cursor: 'pointer' }}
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
                      <th style={{ padding: '0.55rem' }}>शाखा / वडा / स्वास्थ्य</th>
                      <th style={{ padding: '0.55rem', textAlign: 'center' }}>कार्यक्रम र कार्यान्वयन अवस्था</th>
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
                          <td style={{ padding: '0.55rem', textAlign: 'center' }}>
                            <div style={{ fontWeight: 800 }}>{b.planCount} कार्यक्रम</div>
                            <div style={{ fontSize: '0.68rem', color: '#475569', display: 'flex', gap: '5px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '2px' }}>
                              <span style={{ color: '#166534', fontWeight: 700 }}>सम्पन्न: {b.completedPlansCount ?? 0}</span>
                              <span style={{ color: '#1E40AF', fontWeight: 700 }}>चालु: {b.ongoingPlansCount ?? 0}</span>
                              <span style={{ color: '#64748B' }}>बाँकी: {b.notStartedPlansCount ?? 0}</span>
                              {(b.stalledPlansCount ?? 0) > 0 && (
                                <span style={{ color: '#DC2626', fontWeight: 700 }}>रोकिएको: {b.stalledPlansCount}</span>
                              )}
                            </div>
                          </td>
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

      {confirmModal}
    </>
  );
};

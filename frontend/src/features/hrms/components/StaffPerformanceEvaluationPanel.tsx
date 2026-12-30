import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import {
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Shirt,
  FileCheck2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  employeeEvaluationsApi,
  type StaffPerformanceEvaluationItem,
} from '../../../api/employeeEvaluations';
import { useAuth } from '../../../context/AuthContext';
import { useFiscalYear } from '../../../context/FiscalYearContext';
import { useTenant } from '../../../context/TenantContext';
import { getNepalTodayBs } from '../../../utils/nepaliCalendar';
import { Pagination } from '../../../components/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';

interface StaffPerformanceEvaluationPanelProps {
  branches: string[];
  preselectedEmployeeId?: string | null;
  onClearPreselectedEmployee?: () => void;
}

const QUARTERS = [
  { id: 'Q1', label: 'प्रथम त्रैमास (साउन–असोज)' },
  { id: 'Q2', label: 'दोस्रो त्रैमास (कार्तिक–पुस)' },
  { id: 'Q3', label: 'तेस्रो त्रैमास (माघ–चैत)' },
  { id: 'Q4', label: 'चौथो त्रैमास (बैशाख–असार)' },
  { id: 'ALL', label: 'वार्षिक समग्र (Annual)' },
];

const STATUS_BADGES: Record<string, { label: string; bg: string; color: string; border: string }> = {
  draft: { label: 'ड्राफ्ट (Auto-Sync)', bg: '#F8FAFC', color: '#475569', border: '#CBD5E1' },
  conduct_scored: { label: 'हाजिरी/आचरण अंकित (CAO बाँकी)', bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' },
  cao_approved: { label: 'CAO स्वीकृत', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' },
  revision_requested: { label: 'परिमार्जन फिर्ता', bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' },
};

const cardStyle: React.CSSProperties = {
  background: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.52rem 0.7rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.86rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 700,
  color: '#334155',
  marginBottom: '0.28rem',
};

export const StaffPerformanceEvaluationPanel: React.FC<StaffPerformanceEvaluationPanelProps> = ({
  branches,
  preselectedEmployeeId,
  onClearPreselectedEmployee,
}) => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const { user } = useAuth();
  const { settings } = useTenant();
  const { activeFiscalYear, currentFiscalYear, fiscalYears } = useFiscalYear();

  const defaultFy = activeFiscalYear || currentFiscalYear?.name || '२०८१/०८२';
  const [selectedFY, setSelectedFY] = useState<string>(defaultFy);
  const [selectedQuarter, setSelectedQuarter] = useState<string>('Q1');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [activeEval, setActiveEval] = useState<StaffPerformanceEvaluationItem | null>(null);
  const [printEval, setPrintEval] = useState<StaffPerformanceEvaluationItem | null>(null);

  // Editable form state for modal
  const [conductForm, setConductForm] = useState({
    workingDays: 65,
    presentDays: 62,
    lateDays: 0,
    leaveDays: 3,
    absentDays: 0,
    uniformCompliantDays: 62,
    attendanceScore: 0,
    dressCodeScore: 0,
    conductScore: 0,
    isAlwaysInUniform: true,
    isPunctual: true,
    citizenFriendlyBehavior: true,
    conductRemarks: '',
    selfAppraisalNotes: '',
    torHighlights: '',
  });

  const [caoForm, setCaoForm] = useState({
    caoExecutionScore: 0,
    caoDisciplineScore: 0,
    caoSpecialScore: 0,
    caoRemarks: '',
  });

  const userRole = String(user?.role || '').toLowerCase();
  const canCaoScore = ['cao', 'super_admin', 'admin'].includes(userRole);
  const canConductScore = ['cao', 'super_admin', 'admin', 'it_admin', 'planning_officer'].includes(userRole);

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const palikaProvince = settings?.province || '';
  const palikaAddress = settings?.address || `${palikaName} कार्यपालिकाको कार्यालय`;
  const logoUrl =
    settings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png';

  const { data, isLoading } = useQuery({
    queryKey: ['employee-evaluations', selectedFY, selectedQuarter, branchFilter, statusFilter],
    queryFn: () =>
      employeeEvaluationsApi.list({
        fiscalYear: selectedFY,
        quarter: selectedQuarter,
        branchName: branchFilter,
        status: statusFilter,
      }),
  });

  const openScoringModal = (item: StaffPerformanceEvaluationItem) => {
    setActiveEval(item);
    setConductForm({
      workingDays: item.workingDays || 65,
      presentDays: item.presentDays || 0,
      lateDays: item.lateDays || 0,
      leaveDays: item.leaveDays || 0,
      absentDays: item.absentDays || 0,
      uniformCompliantDays: item.uniformCompliantDays || 0,
      attendanceScore: item.attendanceScore || 0,
      dressCodeScore: item.dressCodeScore || 0,
      conductScore: item.conductScore || 0,
      isAlwaysInUniform: item.isAlwaysInUniform,
      isPunctual: item.isPunctual,
      citizenFriendlyBehavior: item.citizenFriendlyBehavior,
      conductRemarks: item.conductRemarks || '',
      selfAppraisalNotes: item.selfAppraisalNotes || '',
      torHighlights: item.torHighlights || '',
    });
    setCaoForm({
      caoExecutionScore: item.caoExecutionScore || 0,
      caoDisciplineScore: item.caoDisciplineScore || 0,
      caoSpecialScore: item.caoSpecialScore || 0,
      caoRemarks: item.caoRemarks || '',
    });
  };

  // Auto-open or auto-generate when clicked from a specific employee card
  useEffect(() => {
    if (!preselectedEmployeeId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await employeeEvaluationsApi.generateQuarterly({
          fiscalYear: selectedFY,
          quarter: selectedQuarter,
          employeeId: preselectedEmployeeId,
        });
        if (!cancelled && res.items?.length > 0) {
          queryClient.invalidateQueries({ queryKey: ['employee-evaluations'] });
          openScoringModal(res.items[0]);
        }
      } catch (e: any) {
        if (!cancelled) {
          setNotice({ type: 'err', text: e?.message || 'कर्मचारी मूल्याङ्कन खोल्न सकिएन।' });
        }
      } finally {
        onClearPreselectedEmployee?.();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [preselectedEmployeeId]);

  const generateMutation = useMutation({
    mutationFn: () =>
      employeeEvaluationsApi.generateQuarterly({
        fiscalYear: selectedFY,
        quarter: selectedQuarter,
        branchName: branchFilter !== 'all' ? branchFilter : undefined,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['employee-evaluations'] });
      setNotice({
        type: 'ok',
        text: `७-दिने SLA र कार्यभार सिङ्क सम्पन्न: ${res.createdCount} नयाँ सिर्जना, ${res.syncedCount} अद्यावधिक।`,
      });
    },
    onError: (err: any) => {
      setNotice({ type: 'err', text: err?.message || 'मूल्याङ्कन सिङ्क गर्न सकिएन।' });
    },
  });

  const saveConductMutation = useMutation({
    mutationFn: (opts?: { refreshAutoMetrics?: boolean; autoComputeFromAttendanceDays?: boolean }) => {
      if (!activeEval) throw new Error('No active evaluation');
      return employeeEvaluationsApi.updateConduct(activeEval.id, {
        ...conductForm,
        refreshAutoMetrics: opts?.refreshAutoMetrics ?? false,
        autoComputeFromAttendanceDays: opts?.autoComputeFromAttendanceDays ?? false,
      });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['employee-evaluations'] });
      openScoringModal(updated);
      setNotice({ type: 'ok', text: `${updated.employeeName} को हाजिरी, पोशाक र आचरण मूल्याङ्कन सुरक्षित भयो।` });
    },
    onError: (err: any) => {
      setNotice({ type: 'err', text: err?.message || 'सुरक्षित गर्न समस्या आयो।' });
    },
  });

  const caoReviewMutation = useMutation({
    mutationFn: (decision: 'approved' | 'revision_requested' | 'draft_saved') => {
      if (!activeEval) throw new Error('No active evaluation');
      return employeeEvaluationsApi.caoReview(activeEval.id, {
        ...caoForm,
        decision,
      });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['employee-evaluations'] });
      openScoringModal(updated);
      setNotice({
        type: 'ok',
        text:
          updated.status === 'cao_approved'
            ? `${updated.employeeName} को मूल्याङ्कन प्रमुख प्रशासकीय अधिकृत (CAO) बाट स्वीकृत भयो (${updated.totalScore}/१००)।`
            : `${updated.employeeName} को CAO मूल्याङ्कन अद्यावधिक भयो।`,
      });
    },
    onError: (err: any) => {
      setNotice({ type: 'err', text: err?.message || 'CAO मूल्याङ्कन सुरक्षित गर्न सकिएन।' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => employeeEvaluationsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-evaluations'] });
      setNotice({ type: 'ok', text: 'मूल्याङ्कन अभिलेख हटाइयो।' });
    },
  });

  const handleCalculateAttendanceScores = () => {
    const wd = Math.max(0, Number(conductForm.workingDays || 0));
    const pd = Math.max(0, Number(conductForm.presentDays || 0));
    const ld = Math.max(0, Number(conductForm.lateDays || 0));
    const ud = Math.max(0, Number(conductForm.uniformCompliantDays || 0));
    if (wd <= 0) {
      setNotice({ type: 'err', text: 'कृपया कार्यदिन (Working Days) ० भन्दा बढी राख्नुहोस्।' });
      return;
    }
    const effPresent = Math.max(0, pd - ld * 0.25);
    const attScore = Math.round(Math.min(10, (effPresent / wd) * 10) * 100) / 100;
    const dressScore = pd > 0 ? Math.round(Math.min(10, (ud / pd) * 10) * 100) / 100 : 0;
    setConductForm((prev) => ({
      ...prev,
      attendanceScore: attScore,
      dressCodeScore: dressScore,
      isAlwaysInUniform: pd > 0 ? ud / pd >= 0.95 : prev.isAlwaysInUniform,
      isPunctual: wd > 0 ? ld <= 2 && pd / wd >= 0.85 : prev.isPunctual,
    }));
  };

  const items = data?.items || [];
  const summary = data?.summary;

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        (it.employeeName || '').toLowerCase().includes(q) ||
        (it.employeeCode || '').toLowerCase().includes(q) ||
        (it.branchName || '').toLowerCase().includes(q) ||
        (it.designation || '').toLowerCase().includes(q)
    );
  }, [items, searchTerm]);

  const evalPagination = usePagination(
    filteredItems,
    20,
    `${selectedFY}-${selectedQuarter}-${branchFilter}-${statusFilter}-${searchTerm}`
  );

  const liveModalConductTotal =
    Number(conductForm.attendanceScore || 0) +
    Number(conductForm.dressCodeScore || 0) +
    Number(conductForm.conductScore || 0);
  const liveModalCaoTotal =
    Number(caoForm.caoExecutionScore || 0) +
    Number(caoForm.caoDisciplineScore || 0) +
    Number(caoForm.caoSpecialScore || 0);
  const liveModalGrandTotal = Math.min(
    100,
    Math.round(
      ((activeEval?.autoBranchScore || 0) +
        (activeEval?.autoTaskScore || 0) +
        liveModalConductTotal +
        liveModalCaoTotal) *
        100
    ) / 100
  );

  // Printable view overlay
  if (printEval) {
    const snap = printEval.metricsSnapshot || {};
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...cardStyle, padding: '0.85rem 1.2rem' }}>
          <button
            type="button"
            onClick={() => setPrintEval(null)}
            style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', fontWeight: 700, cursor: 'pointer' }}
          >
            ← मूल्याङ्कन सूचीमा फर्कनुहोस्
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1.1rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
          >
            <Printer size={16} /> कासमु फारम प्रिन्ट / PDF
          </button>
        </div>

        <div style={{ ...cardStyle, padding: '2rem', borderTop: '6px solid #0F4C81' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0F4C81', paddingBottom: '0.9rem', marginBottom: '1.25rem' }}>
            <img src={logoUrl} alt={palikaName} style={{ width: '64px', height: '64px', objectFit: 'contain' }} />
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#B91C1C' }}>स्थानीय सरकार • {palikaProvince}</div>
              <h2 style={{ margin: '0.1rem 0', fontSize: '1.35rem', fontWeight: 900, color: '#0F4C81' }}>{palikaName}</h2>
              <div style={{ fontSize: '0.78rem', color: '#475569' }}>{palikaAddress}</div>
              <div style={{ marginTop: '0.4rem', display: 'inline-block', background: '#EFF6FF', color: '#0F4C81', padding: '0.25rem 0.9rem', borderRadius: '999px', fontWeight: 800, fontSize: '0.85rem' }}>
                कर्मचारी कार्यसम्पादन मूल्याङ्कन (कासमु) प्रतिवेदन — आ.व. {printEval.fiscalYear} ({printEval.quarter})
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '0.76rem', color: '#475569' }}>
              <div><strong>मिति:</strong> {getNepalTodayBs()}</div>
              <div><strong>अवस्था:</strong> {STATUS_BADGES[printEval.status]?.label || printEval.status}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', background: '#F8FAFC', padding: '0.9rem', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '1.2rem', fontSize: '0.84rem' }}>
            <div><strong>कर्मचारी नाम:</strong> {printEval.employeeName}</div>
            <div><strong>संकेत नं.:</strong> {printEval.employeeCode || '-'}</div>
            <div><strong>पद:</strong> {printEval.designation || '-'}</div>
            <div><strong>शाखा / कार्यालय:</strong> {printEval.branchName}</div>
            <div><strong>जिम्मेवारी भूमिका:</strong> {printEval.isDepartmentHead ? 'शाखा प्रमुख' : 'शाखा कर्मचारी'}</div>
            <div><strong>प्राप्त ग्रेड:</strong> <span style={{ color: '#0F4C81', fontWeight: 800 }}>{printEval.grade} ({printEval.totalScore}/१००)</span></div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', marginBottom: '1.2rem' }}>
            <thead>
              <tr style={{ background: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                <th style={{ padding: '0.55rem' }}>मूल्याङ्कन सूचक / खण्ड</th>
                <th style={{ padding: '0.55rem' }}>आधार / प्रमाण विवरण</th>
                <th style={{ padding: '0.55rem', textAlign: 'center' }}>पूर्णाङ्क</th>
                <th style={{ padding: '0.55rem', textAlign: 'center' }}>प्राप्ताङ्क</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '0.55rem', fontWeight: 700 }}>१. शाखागत मासिक (७-दिने SLA) र त्रैमासिक प्रगति</td>
                <td style={{ padding: '0.55rem' }}>
                  समयबद्ध प्रतिवेदन: {snap.onTimeReportsCount ?? 0}/{snap.monthlyReportsCount ?? 0} • CAO स्वीकृत: {snap.approvedReportsCount ?? 0} • औसत भौतिक: {snap.avgPhysicalProgressPercent ?? 0}% • वित्तीय: {snap.financialProgressPercent ?? 0}%
                </td>
                <td style={{ padding: '0.55rem', textAlign: 'center' }}>{printEval.branchMaxScore}</td>
                <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800 }}>{printEval.autoBranchScore}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '0.55rem', fontWeight: 700 }}>२. व्यक्तिगत कार्यभार (Task Board)</td>
                <td style={{ padding: '0.55rem' }}>सम्पन्न कार्य: {snap.completedTasks ?? 0} / {snap.totalTasks ?? 0}</td>
                <td style={{ padding: '0.55rem', textAlign: 'center' }}>{printEval.taskMaxScore}</td>
                <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800 }}>{printEval.autoTaskScore}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '0.55rem', fontWeight: 700 }}>३.क. नियमित हाजिरी</td>
                <td style={{ padding: '0.55rem' }}>उपस्थित: {printEval.presentDays}/{printEval.workingDays} दिन • ढिलो: {printEval.lateDays} • विदा: {printEval.leaveDays}</td>
                <td style={{ padding: '0.55rem', textAlign: 'center' }}>१०</td>
                <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800 }}>{printEval.attendanceScore}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '0.55rem', fontWeight: 700 }}>३.ख. संधै पोशाक (ड्रेस कोड) पालना</td>
                <td style={{ padding: '0.55rem' }}>पोशाकमा आएको दिन: {printEval.uniformCompliantDays}/{printEval.presentDays} • {printEval.isAlwaysInUniform ? 'संधै पोशाकमा आउने' : 'अनियमित पोशाक'}</td>
                <td style={{ padding: '0.55rem', textAlign: 'center' }}>१०</td>
                <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800 }}>{printEval.dressCodeScore}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                <td style={{ padding: '0.55rem', fontWeight: 700 }}>३.ग. व्यक्तिगत आचरण, चालचलन र व्यवहार</td>
                <td style={{ padding: '0.55rem' }}>{printEval.conductRemarks || 'सेवाग्राहीमैत्री तथा अनुशासित आचरण'}</td>
                <td style={{ padding: '0.55rem', textAlign: 'center' }}>१०</td>
                <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800 }}>{printEval.conductScore}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #E2E8F0', background: '#F0FDF4' }}>
                <td style={{ padding: '0.55rem', fontWeight: 700 }}>४. प्रमुख प्रशासकीय अधिकृत (CAO) मूल्याङ्कन</td>
                <td style={{ padding: '0.55rem' }}>
                  कार्यक्षमता: {printEval.caoExecutionScore}/१० • अनुशासन/समन्वय: {printEval.caoDisciplineScore}/१० • विशेष योगदान: {printEval.caoSpecialScore}/१०
                  {printEval.caoRemarks ? ` — "${printEval.caoRemarks}"` : ''}
                </td>
                <td style={{ padding: '0.55rem', textAlign: 'center' }}>३०</td>
                <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800 }}>{printEval.caoTotalScore}</td>
              </tr>
              <tr style={{ background: '#EFF6FF', fontWeight: 900 }}>
                <td colSpan={2} style={{ padding: '0.65rem', textAlign: 'right' }}>कुल प्राप्ताङ्क र ग्रेड:</td>
                <td style={{ padding: '0.65rem', textAlign: 'center' }}>१००</td>
                <td style={{ padding: '0.65rem', textAlign: 'center', color: '#0F4C81', fontSize: '1rem' }}>
                  {printEval.totalScore} ({printEval.grade})
                </td>
              </tr>
            </tbody>
          </table>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2.2rem', fontSize: '0.82rem' }}>
            <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.5rem', textAlign: 'center' }}>
              <strong>मूल्याङ्कनकर्ता (शाखा / प्रशासन):</strong> {printEval.conductEvaluatedBy || '....................'}
            </div>
            <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.5rem', textAlign: 'center' }}>
              <strong>प्रमुख प्रशासकीय अधिकृत (CAO):</strong> {printEval.caoReviewerName || '....................'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Notice Banner */}
      {notice && (
        <div
          style={{
            padding: '0.8rem 1.1rem',
            borderRadius: '10px',
            background: notice.type === 'ok' ? '#ECFDF5' : '#FEF2F2',
            border: `1px solid ${notice.type === 'ok' ? '#A7F3D0' : '#FECACA'}`,
            color: notice.type === 'ok' ? '#065F46' : '#991B1B',
            fontWeight: 700,
            fontSize: '0.86rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Scoring Formula Info Banner */}
      <div
        style={{
          ...cardStyle,
          padding: '1rem 1.25rem',
          background: 'linear-gradient(135deg, #EFF6FF 0%, #F8FAFC 100%)',
          border: '1px solid #BFDBFE',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F4C81', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Award size={18} /> एकीकृत कर्मचारी कार्यसम्पादन मूल्याङ्कन (१०० पूर्णाङ्क प्रणाली)
          </div>
          <div style={{ fontSize: '0.8rem', color: '#334155', marginTop: '0.3rem', lineHeight: 1.5 }}>
            <strong>शाखागत ७-दिने SLA र त्रैमासिक प्रगति</strong> (Auto: प्रमुख ३० / कर्मचारी २०) +{' '}
            <strong>कार्यभार Task Board</strong> (Auto: १० / २०) +{' '}
            <strong>नियमित हाजिरी, पोशाक र आचरण</strong> (३०) +{' '}
            <strong>प्रमुख प्रशासकीय अधिकृत (CAO) अंक</strong> (३०)
          </div>
        </div>

        {canConductScore && (
          <button
            type="button"
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            style={{
              padding: '0.68rem 1.15rem',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #0F4C81 0%, #0284C7 100%)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: generateMutation.isPending ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
            }}
          >
            <RefreshCw size={16} className={generateMutation.isPending ? 'animate-spin' : ''} />
            {generateMutation.isPending ? 'सिङ्क हुँदैछ...' : '७-दिने SLA र कार्यभार Auto-Sync गर्नुहोस्'}
          </button>
        )}
      </div>

      {/* KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
        <div style={{ ...cardStyle, padding: '1rem 1.2rem', borderLeft: '4px solid #0284C7' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>मूल्याङ्कन सूची</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0F172A', marginTop: '0.2rem' }}>
            {summary?.totalEvaluations ?? 0} <span style={{ fontSize: '0.88rem', color: '#64748B' }}>जना</span>
          </div>
        </div>
        <div style={{ ...cardStyle, padding: '1rem 1.2rem', borderLeft: '4px solid #059669' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#059669' }}>औसत कुल प्राप्ताङ्क</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#059669', marginTop: '0.2rem' }}>
            {summary?.averageScore ?? 0} <span style={{ fontSize: '0.88rem', color: '#64748B' }}>/ १००</span>
          </div>
        </div>
        <div style={{ ...cardStyle, padding: '1rem 1.2rem', borderLeft: '4px solid #1B3B6F' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1B3B6F' }}>हाजिरी + पोशाक + आचरण</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#1B3B6F', marginTop: '0.2rem' }}>
            {summary?.averageConductScore ?? 0} <span style={{ fontSize: '0.88rem', color: '#64748B' }}>/ ३० (संधै पोशाक: {summary?.alwaysUniformCount ?? 0})</span>
          </div>
        </div>
        <div style={{ ...cardStyle, padding: '1rem 1.2rem', borderLeft: '4px solid #D97706' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#D97706' }}>CAO स्वीकृत / औसत अंक</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#B45309', marginTop: '0.2rem' }}>
            {summary?.approvedCount ?? 0} <span style={{ fontSize: '0.88rem', color: '#64748B' }}>(औसत {summary?.averageCaoScore ?? 0}/३०)</span>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div style={{ ...cardStyle, padding: '0.95rem 1.15rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ minWidth: '150px' }}>
          <select value={selectedFY} onChange={(e) => setSelectedFY(e.target.value)} style={inputStyle}>
            {fiscalYears.map((fy) => (
              <option key={fy.id} value={fy.name}>आ.व. {fy.name}</option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '215px' }}>
          <select value={selectedQuarter} onChange={(e) => setSelectedQuarter(e.target.value)} style={inputStyle}>
            {QUARTERS.map((q) => (
              <option key={q.id} value={q.id}>{q.label}</option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '210px', flex: 1 }}>
          <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} style={inputStyle}>
            <option value="all">सबै शाखाहरू ({branches.length})</option>
            {branches.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        <div style={{ minWidth: '175px' }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={inputStyle}>
            <option value="all">सबै अवस्था</option>
            <option value="draft">ड्राफ्ट (Auto-Sync)</option>
            <option value="conduct_scored">CAO स्वीकृति बाँकी</option>
            <option value="cao_approved">CAO स्वीकृत</option>
            <option value="revision_requested">परिमार्जन फिर्ता</option>
          </select>
        </div>

        <div style={{ position: 'relative', minWidth: '220px', flex: 1 }}>
          <Search size={15} color="#64748B" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="कर्मचारी नाम, कोड वा पद खोज्नुहोस्..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...inputStyle, paddingLeft: '2rem' }}
          />
        </div>
      </div>

      {/* Evaluations Table */}
      <div style={{ ...cardStyle, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>कार्यसम्पादन मूल्याङ्कन लोड हुँदैछ...</div>
        ) : filteredItems.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            <ClipboardCheck size={40} color="#94A3B8" style={{ marginBottom: '0.5rem' }} />
            <div style={{ fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
              आ.व. {selectedFY} ({selectedQuarter}) का लागि मूल्याङ्कन अभिलेख तयार गरिएको छैन।
            </div>
            <div style={{ fontSize: '0.84rem' }}>
              माथिको <strong>“७-दिने SLA र कार्यभार Auto-Sync गर्नुहोस्”</strong> बटन थिचेर सबै कार्यरत कर्मचारीको मूल्याङ्कन सुरु गर्नुहोस्।
            </div>
          </div>
        ) : (
          <>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', color: '#334155' }}>
                  <th style={{ padding: '0.8rem 1rem' }}>कर्मचारी र शाखा</th>
                  <th style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>७-दिने SLA र प्रगति (Auto)</th>
                  <th style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>कार्यभार (Auto)</th>
                  <th style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>हाजिरी / पोशाक / आचरण</th>
                  <th style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>CAO अंक</th>
                  <th style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>कुल अंक र ग्रेड</th>
                  <th style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>अवस्था</th>
                  <th style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>कार्य</th>
                </tr>
              </thead>
              <tbody>
                {evalPagination.paginatedItems.map((item) => {
                  const badge = STATUS_BADGES[item.status] || STATUS_BADGES.draft;
                  const snap = item.metricsSnapshot || {};
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '0.8rem 1rem' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {item.employeeName}
                          {item.isDepartmentHead && (
                            <span style={{ fontSize: '0.75rem', background: '#EDE9FE', color: '#142D54', padding: '1px 6px', borderRadius: '999px', fontWeight: 700 }}>
                              शाखा प्रमुख
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                          {item.designation || '-'} • {item.branchName}
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                        <div style={{ fontWeight: 800, color: '#0F4C81' }}>
                          {item.autoBranchScore} / {item.branchMaxScore}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          SLA: {snap.onTimeReportsCount ?? 0}/{snap.monthlyReportsCount ?? 0} • भौतिक {snap.avgPhysicalProgressPercent ?? 0}%
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, color: '#0284C7' }}>
                          {item.autoTaskScore} / {item.taskMaxScore}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {snap.completedTasks ?? 0}/{snap.totalTasks ?? 0} सम्पन्न
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                        <div style={{ fontWeight: 800, color: '#1B3B6F' }}>{item.conductTotalScore} / 30</div>
                        <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                          हा:{item.attendanceScore} • पो:{item.dressCodeScore} • आ:{item.conductScore}
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: '2px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '999px',
                            background: item.isAlwaysInUniform ? '#ECFDF5' : '#FEF2F2',
                            color: item.isAlwaysInUniform ? '#047857' : '#DC2626',
                          }}
                        >
                          {item.isAlwaysInUniform ? '👔 संधै पोशाक' : '⚠️ पोशाक अनियमित'}
                        </span>
                      </td>

                      <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                        <div style={{ fontWeight: 800, color: '#B45309' }}>{item.caoTotalScore} / 30</div>
                        {item.caoReviewerName && (
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{item.caoReviewerName}</div>
                        )}
                      </td>

                      <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '1.02rem', fontWeight: 900, color: item.totalScore >= 80 ? '#059669' : item.totalScore >= 65 ? '#0F4C81' : '#B45309' }}>
                          {item.totalScore}
                        </div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#334155' }}>{item.grade}</div>
                      </td>

                      <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => openScoringModal(item)}
                            style={{
                              padding: '0.4rem 0.72rem',
                              borderRadius: '8px',
                              border: 'none',
                              background: '#0284C7',
                              color: '#FFFFFF',
                              fontWeight: 700,
                              fontSize: '0.76rem',
                              cursor: 'pointer',
                            }}
                          >
                            अंक / समीक्षा
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintEval(item)}
                            title="कासमु फारम प्रिन्ट"
                            style={{
                              padding: '0.4rem 0.55rem',
                              borderRadius: '8px',
                              border: '1px solid #CBD5E1',
                              background: '#FFFFFF',
                              color: '#334155',
                              cursor: 'pointer',
                            }}
                          >
                            <Printer size={14} />
                          </button>
                          {canCaoScore && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (await confirm({ title: 'मूल्याङ्कन अभिलेख हटाउने पुष्टि', message: `${item.employeeName} को यो मूल्याङ्कन अभिलेख हटाउनुहुन्छ?`, tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
                                  deleteMutation.mutate(item.id);
                                }
                              }}
                              title="हटाउनुहोस्"
                              style={{
                                padding: '0.4rem 0.55rem',
                                borderRadius: '8px',
                                border: '1px solid #FECACA',
                                background: '#FEF2F2',
                                color: '#DC2626',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={evalPagination.currentPage}
            totalPages={evalPagination.totalPages}
            totalItems={evalPagination.totalItems}
            pageSize={evalPagination.pageSize}
            startIndex={evalPagination.startIndex}
            endIndex={evalPagination.endIndex}
            onPageChange={evalPagination.setCurrentPage}
            onPageSizeChange={evalPagination.setPageSize}
          />
          </>
        )}
      </div>

      {/* EVALUATION SCORING MODAL */}
      {activeEval && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '940px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '1.15rem 1.6rem',
                background: 'linear-gradient(135deg, #0F4C81 0%, #0284C7 100%)',
                color: '#FFFFFF',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Award size={20} />
                  {activeEval.employeeName} — कार्यसम्पादन मूल्याङ्कन ({activeEval.fiscalYear} • {activeEval.quarter})
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#E0F2FE', marginTop: '0.2rem' }}>
                  {activeEval.designation || '-'} • {activeEval.branchName} •{' '}
                  {activeEval.isDepartmentHead ? 'शाखा प्रमुख (३० शाखा + १० कार्यभार + ३० आचरण + ३० CAO)' : 'शाखा कर्मचारी (२० शाखा + २० कार्यभार + ३० आचरण + ३० CAO)'}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.18)', padding: '0.35rem 0.85rem', borderRadius: '999px', fontWeight: 900, fontSize: '0.95rem' }}>
                  कुल: {liveModalGrandTotal} / १००
                </div>
                <button
                  type="button"
                  onClick={() => setActiveEval(null)}
                  style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '34px', height: '34px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ overflowY: 'auto', padding: '1.4rem 1.6rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* SECTION 1: AUTO SLA + QUARTERLY + TASK */}
              <div style={{ ...cardStyle, padding: '1rem 1.15rem', background: '#F8FAFC' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0F4C81', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Clock size={17} /> १. शाखागत मासिक (७-दिने SLA), त्रैमासिक प्रगति र कार्यभार (Auto-Calculated)
                  </h4>
                  {canConductScore && (
                    <button
                      type="button"
                      onClick={() => saveConductMutation.mutate({ refreshAutoMetrics: true })}
                      disabled={saveConductMutation.isPending}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid #93C5FD',
                        background: '#EFF6FF',
                        color: '#1E40AF',
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <RefreshCw size={13} /> Live Re-Sync
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem', fontSize: '0.8rem' }}>
                  <div style={{ background: '#FFFFFF', padding: '0.7rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ color: '#64748B', fontWeight: 700 }}>७-दिने SLA समयपालना</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F4C81', marginTop: '0.2rem' }}>
                      {activeEval.metricsSnapshot?.onTimeReportsCount ?? 0} / {activeEval.metricsSnapshot?.monthlyReportsCount ?? 0} प्रतिवेदन
                    </div>
                    <div style={{ color: '#059669', fontSize: '0.74rem' }}>
                      CAO स्वीकृत: {activeEval.metricsSnapshot?.approvedReportsCount ?? 0} • स्कोर: {activeEval.slaOnTimeScore}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.7rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ color: '#64748B', fontWeight: 700 }}>त्रैमासिक भौतिक/वित्तीय</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#059669', marginTop: '0.2rem' }}>
                      {activeEval.metricsSnapshot?.avgPhysicalProgressPercent ?? 0}% / {activeEval.metricsSnapshot?.financialProgressPercent ?? 0}%
                    </div>
                    <div style={{ color: '#475569', fontSize: '0.74rem' }}>
                      योजना: {activeEval.metricsSnapshot?.planCount ?? 0} (फ्रिज जोखिम: {activeEval.metricsSnapshot?.freezeRiskPlansCount ?? 0}) • स्कोर: {activeEval.branchProgressScore}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.7rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ color: '#64748B', fontWeight: 700 }}>शाखागत कुल (Auto)</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0F4C81', marginTop: '0.2rem' }}>
                      {activeEval.autoBranchScore} / {activeEval.branchMaxScore}
                    </div>
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.7rem', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <div style={{ color: '#64748B', fontWeight: 700 }}>व्यक्तिगत कार्यभार (Task)</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0284C7', marginTop: '0.2rem' }}>
                      {activeEval.autoTaskScore} / {activeEval.taskMaxScore}
                    </div>
                    <div style={{ color: '#475569', fontSize: '0.74rem' }}>
                      सम्पन्न: {activeEval.metricsSnapshot?.completedTasks ?? 0} / {activeEval.metricsSnapshot?.totalTasks ?? 0}
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: REGULAR ATTENDANCE, UNIFORM & PERSONAL CONDUCT (30) */}
              <div style={{ ...cardStyle, padding: '1.1rem 1.2rem', border: '1px solid #DDD6FE', background: '#FAF5FF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#142D54', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <UserCheck size={18} /> २. नियमित हाजिरी, संधै पोशाक (Uniform) र व्यक्तिगत आचरण / चालचलन ({liveModalConductTotal.toFixed(2)} / ३०)
                  </h4>
                  <button
                    type="button"
                    onClick={handleCalculateAttendanceScores}
                    disabled={!canConductScore}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid #C4B5FD',
                      background: '#FFFFFF',
                      color: '#142D54',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      cursor: canConductScore ? 'pointer' : 'not-allowed',
                    }}
                  >
                    <FileCheck2 size={13} style={{ display: 'inline', marginRight: '4px' }} />
                    हाजिरी दिनबाट अंक निकाल्नुहोस्
                  </button>
                </div>

                {/* Attendance day counters */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.65rem', marginBottom: '0.9rem' }}>
                  <div>
                    <label style={labelStyle}>कार्यदिन (Working)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canConductScore}
                      value={conductForm.workingDays}
                      onChange={(e) => setConductForm({ ...conductForm, workingDays: Number(e.target.value) })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>उपस्थित दिन (Present)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canConductScore}
                      value={conductForm.presentDays}
                      onChange={(e) => setConductForm({ ...conductForm, presentDays: Number(e.target.value) })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>ढिलो आगमन (Late)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canConductScore}
                      value={conductForm.lateDays}
                      onChange={(e) => setConductForm({ ...conductForm, lateDays: Number(e.target.value) })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>स्वीकृत बिदा (Leave)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canConductScore}
                      value={conductForm.leaveDays}
                      onChange={(e) => setConductForm({ ...conductForm, leaveDays: Number(e.target.value) })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>अनुपस्थित (Absent)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canConductScore}
                      value={conductForm.absentDays}
                      onChange={(e) => setConductForm({ ...conductForm, absentDays: Number(e.target.value) })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>पोशाकमा आएको दिन</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canConductScore}
                      value={conductForm.uniformCompliantDays}
                      onChange={(e) => setConductForm({ ...conductForm, uniformCompliantDays: Number(e.target.value) })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* 3 Sub-scores out of 10 each */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '0.85rem' }}>
                  <div style={{ background: '#FFFFFF', padding: '0.75rem', borderRadius: '10px', border: '1px solid #E9D5FF' }}>
                    <label style={labelStyle}>
                      <Calendar size={13} style={{ display: 'inline', marginRight: '4px' }} />
                      नियमित हाजिरी र समयपालना (०–१० अंक)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={10}
                      disabled={!canConductScore}
                      value={conductForm.attendanceScore}
                      onChange={(e) => setConductForm({ ...conductForm, attendanceScore: Math.min(10, Math.max(0, Number(e.target.value))) })}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.75rem', borderRadius: '10px', border: '1px solid #E9D5FF' }}>
                    <label style={labelStyle}>
                      <Shirt size={13} style={{ display: 'inline', marginRight: '4px' }} />
                      संधै पोशाक / ड्रेस कोड पालना (०–१० अंक)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={10}
                      disabled={!canConductScore}
                      value={conductForm.dressCodeScore}
                      onChange={(e) => setConductForm({ ...conductForm, dressCodeScore: Math.min(10, Math.max(0, Number(e.target.value))) })}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.75rem', borderRadius: '10px', border: '1px solid #E9D5FF' }}>
                    <label style={labelStyle}>
                      <BadgeCheck size={13} style={{ display: 'inline', marginRight: '4px' }} />
                      व्यक्तिगत आचरण, चालचलन र व्यवहार (०–१० अंक)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={10}
                      disabled={!canConductScore}
                      value={conductForm.conductScore}
                      onChange={(e) => setConductForm({ ...conductForm, conductScore: Math.min(10, Math.max(0, Number(e.target.value))) })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Conduct Checkboxes */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.1rem', marginBottom: '0.75rem', fontSize: '0.84rem', fontWeight: 600, color: '#1E293B' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      disabled={!canConductScore}
                      checked={conductForm.isAlwaysInUniform}
                      onChange={(e) => setConductForm({ ...conductForm, isAlwaysInUniform: e.target.checked })}
                    />
                    संधै निर्धारित पोशाक (Uniform) र परिचयपत्रमा आउने गरेको
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      disabled={!canConductScore}
                      checked={conductForm.isPunctual}
                      onChange={(e) => setConductForm({ ...conductForm, isPunctual: e.target.checked })}
                    />
                    कार्यालय समयको नियमित पालना (कार्तीक १६–फाल्गुन १५: ०९–४, फाल्गुन १६–कार्तीक १५: ०९–५)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      disabled={!canConductScore}
                      checked={conductForm.citizenFriendlyBehavior}
                      onChange={(e) => setConductForm({ ...conductForm, citizenFriendlyBehavior: e.target.checked })}
                    />
                    सेवाग्राही तथा सहकर्मीप्रति शिष्ट आचरण र चालचलन
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.8rem' }}>
                  <div>
                    <label style={labelStyle}>हाजिरी, पोशाक र आचरण सम्बन्धी कैफियत</label>
                    <textarea
                      rows={2}
                      disabled={!canConductScore}
                      placeholder="जस्तै: नियमित पोशाकमा उपस्थित, समयबद्ध र सेवाग्राहीमैत्री व्यवहार..."
                      value={conductForm.conductRemarks}
                      onChange={(e) => setConductForm({ ...conductForm, conductRemarks: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>कर्मचारी स्व-मूल्याङ्कन / ToR मुख्य उपलब्धि</label>
                    <textarea
                      rows={2}
                      disabled={!canConductScore}
                      placeholder="व्यक्तिगत कार्यविवरण (ToR) अनुसार गरेका मुख्य कार्यहरू..."
                      value={conductForm.selfAppraisalNotes}
                      onChange={(e) => setConductForm({ ...conductForm, selfAppraisalNotes: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                {canConductScore && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => saveConductMutation.mutate({})}
                      disabled={saveConductMutation.isPending}
                      style={{
                        padding: '0.55rem 1.2rem',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#1B3B6F',
                        color: '#FFFFFF',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      {saveConductMutation.isPending ? 'सुरक्षित गरिँदै...' : 'हाजिरी, पोशाक र आचरण अंक सुरक्षित गर्नुहोस्'}
                    </button>
                  </div>
                )}
              </div>

              {/* SECTION 3: CHIEF ADMINISTRATIVE OFFICER (CAO) SCORING (30) */}
              <div style={{ ...cardStyle, padding: '1.1rem 1.2rem', border: '1px solid #A7F3D0', background: '#F0FDF4' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#047857', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ShieldCheck size={18} /> ३. प्रमुख प्रशासकीय अधिकृत (CAO) मूल्याङ्कन अंक र अन्तिम निर्णय ({liveModalCaoTotal.toFixed(2)} / ३०)
                  </h4>
                  {!canCaoScore && (
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#B45309', background: '#FEF3C7', padding: '3px 9px', borderRadius: '999px' }}>
                      प्रमुख प्रशासकीय अधिकृत / प्रशासक मात्र अंक दिन योग्य
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '0.8rem' }}>
                  <div style={{ background: '#FFFFFF', padding: '0.75rem', borderRadius: '10px', border: '1px solid #BBF7D0' }}>
                    <label style={labelStyle}>कार्यसम्पादन गुणस्तर र नतिजा क्षमता (०–१०)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={10}
                      disabled={!canCaoScore}
                      value={caoForm.caoExecutionScore}
                      onChange={(e) => setCaoForm({ ...caoForm, caoExecutionScore: Math.min(10, Math.max(0, Number(e.target.value))) })}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.75rem', borderRadius: '10px', border: '1px solid #BBF7D0' }}>
                    <label style={labelStyle}>प्रशासनिक अनुशासन, समन्वय र गोपनीयता (०–१०)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={10}
                      disabled={!canCaoScore}
                      value={caoForm.caoDisciplineScore}
                      onChange={(e) => setCaoForm({ ...caoForm, caoDisciplineScore: Math.min(10, Math.max(0, Number(e.target.value))) })}
                      style={inputStyle}
                    />
                  </div>
                  <div style={{ background: '#FFFFFF', padding: '0.75rem', borderRadius: '10px', border: '1px solid #BBF7D0' }}>
                    <label style={labelStyle}>विशेष योगदान / CAO विवेकाधीन अंक (०–१०)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={10}
                      disabled={!canCaoScore}
                      value={caoForm.caoSpecialScore}
                      onChange={(e) => setCaoForm({ ...caoForm, caoSpecialScore: Math.min(10, Math.max(0, Number(e.target.value))) })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '0.85rem' }}>
                  <label style={labelStyle}>प्रमुख प्रशासकीय अधिकृतको टिप्पणी / निर्देशन</label>
                  <textarea
                    rows={2}
                    disabled={!canCaoScore}
                    placeholder="कार्यसम्पादन, ७-दिने SLA, हाजिरी र अनुशासनबारे CAO को मूल्याङ्कन टिप्पणी..."
                    value={caoForm.caoRemarks}
                    onChange={(e) => setCaoForm({ ...caoForm, caoRemarks: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeEval;
                      setActiveEval(null);
                      setPrintEval(target);
                    }}
                    style={{
                      padding: '0.52rem 0.95rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      background: '#FFFFFF',
                      color: '#0F172A',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <FileText size={15} /> कासमु फारम प्रिन्ट पूर्वावलोकन
                  </button>

                  {canCaoScore && (
                    <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => caoReviewMutation.mutate('draft_saved')}
                        disabled={caoReviewMutation.isPending}
                        style={{ padding: '0.52rem 0.95rem', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#334155', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                      >
                        CAO अंक ड्राफ्ट सेभ
                      </button>
                      <button
                        type="button"
                        onClick={() => caoReviewMutation.mutate('revision_requested')}
                        disabled={caoReviewMutation.isPending}
                        style={{ padding: '0.52rem 0.95rem', borderRadius: '8px', border: '1px solid #FCA5A5', background: '#FEF2F2', color: '#DC2626', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                      >
                        परिमार्जन फिर्ता
                      </button>
                      <button
                        type="button"
                        onClick={() => caoReviewMutation.mutate('approved')}
                        disabled={caoReviewMutation.isPending}
                        style={{
                          padding: '0.52rem 1.2rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: '#059669',
                          color: '#FFFFFF',
                          fontWeight: 800,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                        }}
                      >
                        <CheckCircle2 size={15} /> CAO अन्तिम स्वीकृति प्रदान गर्नुहोस्
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {confirmModal}
    </div>
  );
};

import React, { Suspense, lazy, useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { dartaChalaniApi } from '../../api/darta-chalani';
import { api } from '../../api/client';
import {
  Inbox,
  Send,
  Search,
  Plus,
  X,
  CheckCircle,
  XCircle,
  Lock,
  Edit2,
  Eye,
  FileText,
  Printer,
  UserCheck,
  Clock,
  ShieldCheck,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { exportToExcel } from '../../utils/exportUtils';
import { toNepaliDigits, toEnglishDigits } from '../../utils/nepaliCalendar';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import { useTenant } from '../../context/TenantContext';
import { formatNepaliTime } from './dartaChalaniHelpers';

const DartaChalaniEntryModal = lazy(() =>
  import('./components/DartaChalaniEntryModal').then((m) => ({
    default: m.DartaChalaniEntryModal,
  }))
);
const DartaChalaniActionModals = lazy(() =>
  import('./components/DartaChalaniActionModals').then((m) => ({
    default: m.DartaChalaniActionModals,
  }))
);

export const DartaChalaniPage: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || 'स्थानीय तह';
  const filePrefix = (tenantId || 'palika').replace(/[^a-zA-Z0-9_-]/g, '_');
  const { branchNames: officialBranchNames, defaultBranchName } = useOfficialBranches();
  const BRANCH_OPTIONS = officialBranchNames;

  const [activeTab, setActiveTab] = useState<'darta' | 'chalani'>('darta');
  const [searchTerm, setSearchTerm] = useState('');
  const [fiscalYear, setFiscalYear] = useState('२०८१/०८२');
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Fetch currently active Fiscal Year from backend
  const { data: currentFyData } = useQuery({
    queryKey: ['active-fiscal-year'],
    queryFn: async () => {
      try {
        const res: any = await api.get('/fiscal-years/current');
        return res?.yearNp || res?.yearEn || '२०८१/०८२';
      } catch {
        return '२०८१/०८२';
      }
    },
    staleTime: 1000 * 60 * 60,
  });

  const activeFiscalYear = currentFyData || '२०८१/०८२';

  useEffect(() => {
    if (activeFiscalYear) {
      setFiscalYear(activeFiscalYear);
    }
  }, [activeFiscalYear]);

  // Lazy Modal States
  const [showTokModal, setShowTokModal] = useState(false);
  const [tokRecord, setTokRecord] = useState<any | null>(null);
  const [showLetterModal, setShowLetterModal] = useState(false);
  const [letterRecord, setLetterRecord] = useState<any | null>(null);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [slipRecord, setSlipRecord] = useState<any | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: dartaList = [], isLoading: isDartaLoading } = useQuery({
    queryKey: ['darta-list'],
    queryFn: () => dartaChalaniApi.getDartaList(),
  });

  const { data: chalaniList = [], isLoading: isChalaniLoading } = useQuery({
    queryKey: ['chalani-list'],
    queryFn: () => dartaChalaniApi.getChalaniList(),
  });

  // Open New Entry Modal
  const openNewModal = (type?: 'darta' | 'chalani') => {
    if (type) setActiveTab(type);
    setEditingRecord(null);
    setShowModal(true);
  };

  // Approval Mutations
  const dartaApprovalMutation = useMutation({
    mutationFn: ({ id, approvalStatus, reason }: { id: string; approvalStatus: string; reason?: string }) =>
      dartaChalaniApi.setDartaApproval(id, approvalStatus, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['darta-list'] });
    },
    onError: (err: any) => {
      toast.error('स्वीकृति त्रुटि: ' + (err?.message || 'असफल भयो'));
    }
  });

  const chalaniApprovalMutation = useMutation({
    mutationFn: ({ id, approvalStatus, reason }: { id: string; approvalStatus: string; reason?: string }) =>
      dartaChalaniApi.setChalaniApproval(id, approvalStatus, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chalani-list'] });
    },
    onError: (err: any) => {
      toast.error('स्वीकृति त्रुटि: ' + (err?.message || 'असफल भयो'));
    }
  });

  const handleToggleApproval = (item: any, type: 'darta' | 'chalani') => {
    const isApproved = item.approvalStatus === 'approved';
    const targetStatus = isApproved ? 'rejected' : 'approved';

    let reason = '';
    if (targetStatus === 'rejected') {
      const input = prompt('अस्विकृत गर्नुको कारण उल्लेख गर्नुहोस् (वैकल्पिक):', 'सम्पादन तथा आवश्यक संशोधनका लागि');
      if (input === null) return;
      reason = input.trim();
    }

    if (type === 'darta') {
      dartaApprovalMutation.mutate({ id: item.id, approvalStatus: targetStatus, reason });
    } else {
      chalaniApprovalMutation.mutate({ id: item.id, approvalStatus: targetStatus, reason });
    }
  };

  const handleOpenTokModal = (item: any) => {
    setTokRecord(item);
    setShowTokModal(true);
  };

  const handleOpenLetterModal = (item: any) => {
    setLetterRecord(item);
    setShowLetterModal(true);
  };

  const handleOpenSlipModal = (item: any) => {
    setSlipRecord(item);
    setShowSlipModal(true);
  };

  const handleEditClick = (item: any, type?: 'darta' | 'chalani') => {
    if (item.approvalStatus === 'approved') {
      toast.error('यो पत्र स्विकृत भइसकेकोले सुरक्षित छ। सम्पादन (Edit) गर्नका लागि पहिले अस्विकृत (Revert Approval) गर्नुहोस्।');
      return;
    }
    const editType = type || (item.dispatchNo ? 'chalani' : 'darta');
    setActiveTab(editType);
    setEditingRecord(item);
    setShowModal(true);
  };

  const handleViewDetails = (item: any) => {
    setSelectedRecord(item);
    setShowDetailsModal(true);
  };

  const filteredDarta = useMemo(() => {
    return dartaList.filter((d: any) => {
      if (branchFilter && (d.assignedBranch !== branchFilter && d.department !== branchFilter)) return false;
      if (statusFilter && d.status !== statusFilter) return false;
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const nepTerm = toNepaliDigits(term);
      const enTerm = toEnglishDigits(term);
      const subject = (d.subject || '').toLowerCase();
      const sender = (d.senderName || d.senderOrganization || '').toLowerCase();
      const no = (d.registrationNo || d.dartaNo || '').toString().toLowerCase();
      const ref = (d.letterRefNo || d.letterNo || '').toLowerCase();
      const vCode = (d.verificationCode || '').toLowerCase();
      return (
        subject.includes(term) ||
        sender.includes(term) ||
        no.includes(term) ||
        no.includes(nepTerm) ||
        no.includes(enTerm) ||
        ref.includes(term) ||
        vCode.includes(term)
      );
    });
  }, [dartaList, searchTerm, branchFilter, statusFilter]);

  const filteredChalani = useMemo(() => {
    return chalaniList.filter((c: any) => {
      if (branchFilter && c.department !== branchFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      if (sourceFilter !== 'all') {
        if (sourceFilter === 'general_admin') {
          if (c.sourceModule && c.sourceModule !== 'general_admin' && c.sourceModule !== 'admin') return false;
        } else {
          if (c.sourceModule !== sourceFilter) return false;
        }
      }
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const nepTerm = toNepaliDigits(term);
      const enTerm = toEnglishDigits(term);
      const subject = (c.subject || '').toLowerCase();
      const rec = (c.receiverName || c.receiver || c.recipientOrganization || '').toLowerCase();
      const no = (c.dispatchNo || c.chalaniNo || '').toString().toLowerCase();
      const vCode = (c.verificationCode || '').toLowerCase();
      return (
        subject.includes(term) ||
        rec.includes(term) ||
        no.includes(term) ||
        no.includes(nepTerm) ||
        no.includes(enTerm) ||
        vCode.includes(term)
      );
    });
  }, [chalaniList, searchTerm, branchFilter, statusFilter, sourceFilter]);

  const dartaPagination = usePagination(filteredDarta, 20, `${searchTerm}-${branchFilter}-${statusFilter}`);
  const chalaniPagination = usePagination(filteredChalani, 20, `${searchTerm}-${branchFilter}-${statusFilter}-${sourceFilter}`);

  const stats = useMemo(() => {
    const totalDarta = dartaList.length;
    const totalChalani = chalaniList.length;
    const allRecords = [...dartaList, ...chalaniList];
    const approvedCount = allRecords.filter((r: any) => r.approvalStatus === 'approved').length;
    const pendingCount = allRecords.filter((r: any) => r.approvalStatus !== 'approved' && r.approvalStatus !== 'rejected').length;
    return {
      totalDarta,
      totalChalani,
      approvedCount,
      pendingCount,
    };
  }, [dartaList, chalaniList]);

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    if (activeTab === 'darta') {
      const columns = [
        { header: 'क्र.सं.', key: '__index__', width: 8 },
        { header: 'दर्ता नं.', key: 'registrationNo', width: 16 },
        { header: 'दर्ता मिति (BS)', key: 'registeredDate', width: 16 },
        { header: 'दर्ता मिति (AD)', key: 'registeredDateAd', width: 16 },
        { header: 'पठाउने कार्यालय / व्यक्ति', key: 'senderName', width: 28 },
        { header: 'ठेगाना', key: 'senderAddress', width: 22 },
        { header: 'सम्पर्क नं.', key: 'senderContact', width: 16 },
        { header: 'प्राप्त चलानी नं.', key: 'senderChalaniNo', width: 18 },
        { header: 'पत्र संख्या', key: 'letterRefNo', width: 16 },
        { header: 'पत्रको विषय', key: 'subject', width: 36 },
        { header: 'तोकिएको शाखा', key: 'assignedBranch', width: 26, format: (v: any, r: any) => v || r.department || '-' },
        { header: 'कर्मचारी', key: 'assignedOfficer', width: 20 },
        { header: 'स्थिति', key: 'status', width: 16 },
        { header: 'स्वीकृति स्थिति', key: 'approvalStatus', width: 16 },
        { header: 'प्रमाणीकरण कोड', key: 'verificationCode', width: 18 },
      ];
      exportToExcel({
        filename: `${filePrefix}_Darta_Register_${dateStr}`,
        sheetName: 'दर्ता_किताब',
        columns,
        data: filteredDarta,
      });
    } else {
      const columns = [
        { header: 'क्र.सं.', key: '__index__', width: 8 },
        { header: 'चलानी नं.', key: 'dispatchNo', width: 16 },
        { header: 'चलानी मिति (BS)', key: 'dispatchDate', width: 16 },
        { header: 'चलानी मिति (AD)', key: 'dispatchDateAd', width: 16 },
        { header: 'पाउने कार्यालय / व्यक्ति', key: 'receiverName', width: 28, format: (v: any, r: any) => v || r.receiver || '-' },
        { header: 'ठेगाना', key: 'receiverAddress', width: 22 },
        { header: 'सम्पर्क नं.', key: 'receiverContact', width: 16 },
        { header: 'पत्र संख्या', key: 'letterRefNo', width: 16 },
        { header: 'पत्रको विषय', key: 'subject', width: 36 },
        { header: 'पठाउने शाखा', key: 'department', width: 26 },
        { header: 'हस्ताक्षरकर्ता', key: 'signedBy', width: 22 },
        { header: 'स्थिति', key: 'status', width: 16 },
        { header: 'स्वीकृति स्थिति', key: 'approvalStatus', width: 16 },
        { header: 'प्रमाणीकरण कोड', key: 'verificationCode', width: 18 },
      ];
      exportToExcel({
        filename: `${filePrefix}_Chalani_Register_${dateStr}`,
        sheetName: 'चलानी_किताब',
        columns,
        data: filteredChalani,
      });
    }
  };

  const handleExportCsv = () => {
    if (activeTab === 'darta') {
      const headers = ['दर्ता नं.', 'दर्ता मिति (BS)', 'दर्ता मिति (AD)', 'पठाउने कार्यालय/व्यक्ति', 'ठेगाना', 'सम्पर्क नं.', 'प्राप्त चलानी नं.', 'पत्र संख्या', 'विषय', 'तोकिएको शाखा', 'कर्मचारी', 'स्थिति', 'स्वीकृति स्थिति', 'प्रमाणीकरण कोड'];
      const rows = filteredDarta.map((d: any) => [
        `"${d.registrationNo || ''}"`,
        `"${d.registeredDate || ''}"`,
        `"${d.registeredDateAd || ''}"`,
        `"${d.senderName || ''}"`,
        `"${d.senderAddress || ''}"`,
        `"${d.senderContact || ''}"`,
        `"${d.senderChalaniNo || ''}"`,
        `"${d.letterRefNo || ''}"`,
        `"${(d.subject || '').replace(/"/g, '""')}"`,
        `"${d.assignedBranch || d.department || ''}"`,
        `"${d.assignedOfficer || ''}"`,
        `"${d.status || ''}"`,
        `"${d.approvalStatus || ''}"`,
        `"${d.verificationCode || ''}"`,
      ]);
      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `${filePrefix}_Darta_Register_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = ['चलानी नं.', 'चलानी मिति (BS)', 'चलानी मिति (AD)', 'पाउने कार्यालय/व्यक्ति', 'ठेगाना', 'सम्पर्क नं.', 'पत्र संख्या', 'विषय', 'पठाउने शाखा', 'हस्ताक्षरकर्ता', 'स्थिति', 'स्वीकृति स्थिति', 'प्रमाणीकरण कोड'];
      const rows = filteredChalani.map((c: any) => [
        `"${c.dispatchNo || ''}"`,
        `"${c.dispatchDate || ''}"`,
        `"${c.dispatchDateAd || ''}"`,
        `"${c.receiverName || c.receiver || ''}"`,
        `"${c.receiverAddress || ''}"`,
        `"${c.receiverContact || ''}"`,
        `"${c.letterRefNo || ''}"`,
        `"${(c.subject || '').replace(/"/g, '""')}"`,
        `"${c.department || ''}"`,
        `"${c.signedBy || ''}"`,
        `"${c.status || ''}"`,
        `"${c.approvalStatus || ''}"`,
        `"${c.verificationCode || ''}"`,
      ]);
      const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `${filePrefix}_Chalani_Register_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const renderApprovalBadge = (status?: string) => {
    if (status === 'approved') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #86efac' }}>
          ✓ स्वीकृत (Approved)
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' }}>
          ✕ अस्वीकृत (Rejected)
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: 700, backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
        ⏱ पेश भएको (Pending)
      </span>
    );
  };

  const getPriorityBadge = (p?: string) => {
    if (p === 'अति जरुरी' || p === 'तुरुन्त') {
      return <span style={{ padding: '2px 7px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' }}>अति जरुरी</span>;
    }
    if (p === 'जरुरी') {
      return <span style={{ padding: '2px 7px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' }}>जरुरी</span>;
    }
    return <span style={{ padding: '2px 7px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 600, backgroundColor: '#f1f5f9', color: '#475569', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>साधारण</span>;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'Outfit, "Noto Sans Devanagari", sans-serif' }}>
      {/* ─── 1. TOP HERO BANNER (नेपाल सरकार मानक डिजिटल ब्यानर) ─── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #0284c7 100%)',
          borderRadius: '18px',
          padding: '1.75rem 2rem',
          color: '#ffffff',
          boxShadow: '0 10px 30px -5px rgba(15, 23, 42, 0.35)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1.25rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorative background glow */}
        <div
          style={{
            position: 'absolute',
            right: '-50px',
            bottom: '-50px',
            width: '220px',
            height: '220px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.2) 0%, rgba(255,255,255,0) 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ zIndex: 1, maxWidth: '720px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
            <span style={{ backgroundColor: 'rgba(239, 68, 68, 0.25)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.4)', padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700 }}>
              🇳🇵 नेपाल सरकार मानक
            </span>
            <span style={{ backgroundColor: 'rgba(16, 185, 129, 0.25)', color: '#6ee7b7', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700 }}>
              DoIT NeGIF Standard
            </span>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.15)', color: '#e2e8f0', padding: '0.2rem 0.65rem', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 600 }}>
              आ.व. {activeFiscalYear}
            </span>
          </div>

          <h1 style={{ fontSize: '1.85rem', fontWeight: 900, margin: '0 0 0.4rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem', letterSpacing: '-0.01em', lineHeight: 1.2, color: '#ffffff' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.3)' }}>
              <FileText size={26} color="#ffffff" />
            </div>
            <span style={{ color: '#ffffff' }}>डिजिटल दर्ता तथा चलानी व्यवस्थापन प्रणाली</span>
          </h1>

          <p style={{ margin: 0, opacity: 0.95, fontSize: '0.92rem', lineHeight: 1.5, color: '#f1f5f9' }}>
            {palikaName} — अधिकारिक तोक आदेश, सरकारी लेटरहेड, डिजिटल QR प्रमाणीकरण र नागरिक पावती रसिद
          </p>
        </div>

        {/* Action Buttons in Hero */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', zIndex: 1 }}>
          <button
            onClick={() => openNewModal('darta')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.88rem',
              padding: '0.65rem 1.15rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.35)',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(220, 38, 38, 0.45)',
              transition: 'all 0.2s ease',
            }}
          >
            <Plus size={18} />
            <span>+ नयाँ दर्ता (Inward)</span>
          </button>

          <button
            onClick={() => openNewModal('chalani')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.88rem',
              padding: '0.65rem 1.15rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.25)',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.2s ease',
            }}
          >
            <Send size={16} />
            <span>+ नयाँ चलानी (Outward)</span>
          </button>

          <button
            onClick={() => setShowVerifyModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.88rem',
              padding: '0.65rem 1rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.25)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <ShieldCheck size={17} />
            <span>पत्र प्रमाणीकरण (QR)</span>
          </button>

          <button
            onClick={handleExportExcel}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: '#10b981',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.88rem',
              padding: '0.65rem 1.15rem',
              borderRadius: '10px',
              border: '1px solid #059669',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(16,185,129,0.3)',
              transition: 'all 0.2s ease',
            }}
            title="वर्तमान सूची एक्सेल (.xlsx) मा डाउनलोड गर्नुहोस्"
          >
            <FileSpreadsheet size={16} />
            <span>एक्सेल (.xlsx)</span>
          </button>

          <button
            onClick={handleExportCsv}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.88rem',
              padding: '0.65rem 0.95rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.25)',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            title="वर्तमान सूची CSV मा डाउनलोड गर्नुहोस्"
          >
            <Download size={15} />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* ─── 2. FOUR KPI STATISTIC CARDS (आधुनिक तथ्याङ्क कार्डहरू) ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        {/* Card 1: Total Darta */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
            border: '1.5px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: '#2563eb' }} />
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>कुल दर्ता पत्र (Inward)</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#1e3a8a', margin: '4px 0 2px' }}>{toNepaliDigits(stats.totalDarta)}</div>
            <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 600 }}>आ.व. {toNepaliDigits(activeFiscalYear)} अभिलेख</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Inbox size={26} />
          </div>
        </div>

        {/* Card 2: Total Chalani */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
            border: '1.5px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: '#16a34a' }} />
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>कुल चलानी पत्र (Outward)</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#14532d', margin: '4px 0 2px' }}>{toNepaliDigits(stats.totalChalani)}</div>
            <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>बाहिर पठाइएका पत्राचार</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#f0fdf4', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Send size={24} />
          </div>
        </div>

        {/* Card 3: Approved & Executed */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
            border: '1.5px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: '#8b5cf6' }} />
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>स्वीकृत / फर्स्यौट</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#581c87', margin: '4px 0 2px' }}>{toNepaliDigits(stats.approvedCount)}</div>
            <div style={{ fontSize: '0.75rem', color: '#7c3aed', fontWeight: 600 }}>तोक आदेश कार्यान्वयन सम्पन्न</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#faf5ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={26} />
          </div>
        </div>

        {/* Card 4: Pending Action */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
            border: '1.5px solid #e2e8f0',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: '#f59e0b' }} />
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>विचाराधीन / कारबाहीमा</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#78350f', margin: '4px 0 2px' }}>{toNepaliDigits(stats.pendingCount)}</div>
            <div style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 600 }}>तोक आदेश वा फर्स्यौट बाँकी</div>
          </div>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#fffbeb', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={26} />
          </div>
        </div>
      </div>

      {showModal && (
        <Suspense fallback={null}>
          <DartaChalaniEntryModal
            isOpen={showModal}
            onClose={() => setShowModal(false)}
            activeTab={activeTab}
            editingRecord={editingRecord}
            onResetEditing={() => setEditingRecord(null)}
            activeFiscalYear={activeFiscalYear}
            BRANCH_OPTIONS={BRANCH_OPTIONS}
            defaultBranchName={defaultBranchName}
            dartaCount={dartaList.length}
            chalaniCount={chalaniList.length}
          />
        </Suspense>
      )}

      {(showTokModal || showLetterModal || showSlipModal || showVerifyModal || showDetailsModal) && (
        <Suspense fallback={null}>
          <DartaChalaniActionModals
            activeTab={activeTab}
            BRANCH_OPTIONS={BRANCH_OPTIONS}
            defaultBranchName={defaultBranchName}
            showTokModal={showTokModal}
            tokRecord={tokRecord}
            onCloseTokModal={() => setShowTokModal(false)}
            showLetterModal={showLetterModal}
            letterRecord={letterRecord}
            onCloseLetterModal={() => setShowLetterModal(false)}
            showSlipModal={showSlipModal}
            slipRecord={slipRecord}
            onCloseSlipModal={() => setShowSlipModal(false)}
            showVerifyModal={showVerifyModal}
            onCloseVerifyModal={() => setShowVerifyModal(false)}
            showDetailsModal={showDetailsModal}
            selectedRecord={selectedRecord}
            onCloseDetailsModal={() => setShowDetailsModal(false)}
            renderApprovalBadge={renderApprovalBadge}
          />
        </Suspense>
      )}

      {/* ─── 3. MODERN TABS & ADVANCED FILTER TOOLBAR ─── */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '1rem 1.25rem',
          border: '1.5px solid #e2e8f0',
          boxShadow: '0 4px 15px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Segmented Tab Buttons (Darta vs Chalani) */}
        <div
          style={{
            display: 'inline-flex',
            padding: '5px',
            backgroundColor: '#f1f5f9',
            borderRadius: '14px',
            gap: '6px',
            border: '1.5px solid #e2e8f0',
          }}
        >
          <button
            type="button"
            onClick={() => { setActiveTab('darta'); setBranchFilter(''); setStatusFilter(''); setSourceFilter('all'); }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0.65rem 1.3rem',
              borderRadius: '10px',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.9rem',
              cursor: 'pointer',
              background: activeTab === 'darta'
                ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'
                : 'transparent',
              color: activeTab === 'darta' ? '#ffffff' : '#475569',
              boxShadow: activeTab === 'darta' ? '0 4px 12px rgba(37, 99, 235, 0.3)' : 'none',
              transition: 'all 0.18s ease',
            }}
          >
            <Inbox size={18} />
            <span>दर्ता किताब (Inward Register)</span>
            <span
              style={{
                backgroundColor: activeTab === 'darta' ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                color: activeTab === 'darta' ? '#ffffff' : '#334155',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: 800,
              }}
            >
              {toNepaliDigits(dartaList.length)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('chalani'); setBranchFilter(''); setStatusFilter(''); setSourceFilter('all'); }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0.65rem 1.3rem',
              borderRadius: '10px',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.9rem',
              cursor: 'pointer',
              background: activeTab === 'chalani'
                ? 'linear-gradient(135deg, #065f46 0%, #16a34a 100%)'
                : 'transparent',
              color: activeTab === 'chalani' ? '#ffffff' : '#475569',
              boxShadow: activeTab === 'chalani' ? '0 4px 12px rgba(22, 163, 74, 0.3)' : 'none',
              transition: 'all 0.18s ease',
            }}
          >
            <Send size={17} />
            <span>चलानी किताब (Outward Register)</span>
            <span
              style={{
                backgroundColor: activeTab === 'chalani' ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                color: activeTab === 'chalani' ? '#ffffff' : '#334155',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: 800,
              }}
            >
              {toNepaliDigits(chalaniList.length)}
            </span>
          </button>
        </div>

        {/* Filter Toolbar */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              className="dt-input"
              style={{ paddingLeft: '36px', height: '42px', borderRadius: '10px', fontSize: '0.88rem' }}
              placeholder="विषय, कार्यालय वा नं. खोज्नुहोस्..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Branch Filter */}
          <select
            className="dt-select"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            style={{ maxWidth: '200px', height: '42px', borderRadius: '10px', fontSize: '0.85rem' }}
          >
            <option value="">सबै शाखा (All Branches)</option>
            {BRANCH_OPTIONS.map(b => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          {/* Central Source Module Filter */}
          {activeTab === 'chalani' && (
            <select
              className="dt-select"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              style={{ maxWidth: '210px', height: '42px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600, borderColor: '#38bdf8' }}
            >
              <option value="all">🌐 सबै स्रोत (All Sources)</option>
              <option value="yojana_planning">🏗️ योजना तथा पूर्वाधार विकास</option>
              <option value="ward_sifaris">📜 नागरिक वडा सिफारिस</option>
              <option value="tippani_eoffice">📝 ई-कार्यालय तथा टिप्पणी</option>
              <option value="revenue">💰 राजस्व तथा कर</option>
              <option value="general_admin">🏛️ सामान्य प्रशासन / अन्य</option>
            </select>
          )}

          {/* Status Filter */}
          <select
            className="dt-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ height: '42px', borderRadius: '10px', fontSize: '0.85rem' }}
          >
            <option value="">सबै स्थिति (All Status)</option>
            <option value="दर्ता भएको">दर्ता भएको</option>
            <option value="तोक आदेश भएको">तोक आदेश भएको</option>
            <option value="कारबाहीमा">कारबाहीमा</option>
            <option value="फर्स्यौट भएको">फर्स्यौट भएको</option>
            <option value="चलानी भएको">चलानी भएको</option>
          </select>

          {/* Fiscal Year Filter */}
          <select
            className="dt-select"
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            style={{ height: '42px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 600 }}
          >
            <option value="२०८२/०८३">आ.व. २०८२/०८३</option>
            <option value="२०८१/०८२">आ.व. २०८१/०८२</option>
            <option value="२०८०/०८१">आ.व. २०८०/०८१</option>
          </select>
        </div>
      </div>

      {/* ─── DATA TABLE ─── */}
      {activeTab === 'darta' ? (
        <div className="dt-table-wrapper" style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}>
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>दर्ता नं. र मिति</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पठाउने कार्यालय / संस्था</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पत्र संख्या</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पत्रको विषय</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>तोकिएको शाखा</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>तोक आदेश / स्थिति</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155', textAlign: 'center' }}>सरकारी कार्यहरू (Official Actions)</th>
              </tr>
            </thead>
            <tbody>
              {isDartaLoading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '4rem 1rem', color: '#475569' }}>
                    <div style={{ display: 'inline-block', width: '24px', height: '24px', border: '3px solid #cbd5e1', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '8px' }} />
                    <div>रेकर्ड लोड हुँदैछ...</div>
                  </td>
                </tr>
              ) : filteredDarta.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                    <div style={{ display: 'inline-flex', width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                      <Inbox size={32} />
                    </div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1e293b', margin: '0 0 0.5rem 0' }}>कुनै दर्ता अभिलेख भेटिएन</h3>
                    <p style={{ color: '#475569', fontSize: '0.88rem', maxWidth: '420px', margin: '0 auto 1.25rem auto' }}>
                      खोजिएको फिल्टर अनुसार कुनै दर्ता पत्र प्राप्त भएन वा यस आ.व. मा नयाँ दर्ता सुरु गरिएको छैन।
                    </p>
                    <button
                      type="button"
                      onClick={() => openNewModal('darta')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '0.65rem 1.35rem',
                        borderRadius: '9px',
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                      }}
                    >
                      <Plus size={16} />
                      <span>+ नयाँ दर्ता प्रविष्टि गर्नुहोस्</span>
                    </button>
                  </td>
                </tr>
              ) : (
                dartaPagination.paginatedItems.map((d: any) => {
                  const isApproved = d.approvalStatus === 'approved';
                  return (
                    <tr key={d.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: '#2563eb', fontSize: '0.95rem' }}>दर्ता नं. {toNepaliDigits(d.registrationNo) || '-'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {toNepaliDigits(d.registeredDate) || '-'} {d.registeredTime ? `(${formatNepaliTime(d.registeredTime)})` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.senderName || '-'}</div>
                        {d.senderAddress && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.senderAddress}</div>}
                      </td>
                      <td>
                        <div>{toNepaliDigits(d.letterRefNo) || '-'}</div>
                        {getPriorityBadge(d.priority || d.classification)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{d.subject || '-'}</div>
                        {d.verificationCode && (
                          <div style={{ fontSize: '0.72rem', color: '#475569' }}>कोड: <code>{d.verificationCode}</code></div>
                        )}
                      </td>
                      <td>
                        <span className="dt-badge dt-badge-info">{d.assignedBranch || d.department || 'प्रशासन शाखा'}</span>
                        {d.assignedOfficer && (
                          <div style={{ fontSize: '0.74rem', color: '#0284c7', marginTop: '2px' }}>({d.assignedOfficer})</div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{d.status || 'दर्ता भएको'}</div>
                        {d.tokAdesh && (
                          <div style={{ fontSize: '0.72rem', color: '#b45309', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.tokAdesh}>
                            ✍️ {d.tokAdesh}
                          </div>
                        )}
                        <div style={{ marginTop: '4px' }}>{renderApprovalBadge(d.approvalStatus)}</div>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          {/* 1. Tok Aadesh Action */}
                          <button
                            type="button"
                            onClick={() => handleOpenTokModal(d)}
                            title="तोक आदेश लगाउनुहोस् / शाखा तोक्नुहोस्"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #d97706', color: '#b45309', background: '#fef3c7', cursor: 'pointer' }}
                          >
                            <UserCheck size={14} />
                            <span>तोक आदेश</span>
                          </button>

                          {/* 2. Citizen Receipt Slip Print */}
                          <button
                            type="button"
                            onClick={() => handleOpenSlipModal(d)}
                            title="नागरिक दर्ता पावती रसिद प्रिन्ट गर्नुहोस्"
                            style={{ padding: '5px 8px', borderRadius: '6px', border: '1.5px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', outline: 'none', background: '#f8fafc', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}
                          >
                            <Printer size={14} color="#0284c7" />
                            <span>पावती</span>
                          </button>

                          {/* 3. Approval / Rejection Action */}
                          {isApproved ? (
                            <button
                              type="button"
                              onClick={() => handleToggleApproval(d, 'darta')}
                              title="अस्विकृत गर्नुहोस् (सम्पादन गर्नका लागि पहिले अस्विकृत गर्नुपर्छ)"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #dc2626', color: '#dc2626', background: '#fee2e2', cursor: 'pointer' }}
                            >
                              <XCircle size={14} />
                              <span>अस्विकृत</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleApproval(d, 'darta')}
                              title="स्विकृत गर्नुहोस्"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #16a34a', color: '#16a34a', background: '#dcfce7', cursor: 'pointer' }}
                            >
                              <CheckCircle size={14} />
                              <span>स्विकृत</span>
                            </button>
                          )}

                          {/* 4. View Details */}
                          <button
                            type="button"
                            onClick={() => handleViewDetails(d)}
                            title="विस्तृत विवरण हेर्नुहोस्"
                            style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer' }}
                          >
                            <Eye size={15} color="var(--primary)" />
                          </button>

                          {/* 5. Edit (Locked when approved) */}
                          {isApproved ? (
                            <button
                              type="button"
                              onClick={() => handleEditClick(d)}
                              title="स्विकृत भइसकेकोले सम्पादन लक छ (पहिले अस्विकृत गर्नुहोस्)"
                              style={{ padding: '5px', borderRadius: '6px', border: '1.5px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', outline: 'none', color: '#0f172a', background: '#f1f5f9', cursor: 'not-allowed', opacity: 0.6 }}
                            >
                              <Lock size={15} color="#64748b" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEditClick(d)}
                              title="सम्पादन गर्नुहोस्"
                              style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer' }}
                            >
                              <Edit2 size={15} color="#2563eb" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
</div>
          <Pagination
            currentPage={dartaPagination.currentPage}
            totalPages={dartaPagination.totalPages}
            totalItems={dartaPagination.totalItems}
            pageSize={dartaPagination.pageSize}
            startIndex={dartaPagination.startIndex}
            endIndex={dartaPagination.endIndex}
            onPageChange={dartaPagination.setCurrentPage}
            onPageSizeChange={dartaPagination.setPageSize}
          />
        </div>
      ) : (
        <div className="dt-table-wrapper" style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)', overflow: 'hidden' }}>
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>चलानी नं. र मिति</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पाउने कार्यालय / व्यक्ति</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पत्र संख्या</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पत्रको विषय</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>पठाउने शाखा</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155' }}>स्थिति तथा स्वीकृति</th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', fontWeight: 800, color: '#334155', textAlign: 'center' }}>सरकारी कार्यहरू (Official Actions)</th>
              </tr>
            </thead>
            <tbody>
              {isChalaniLoading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '4rem 1rem', color: '#475569' }}>
                    <div style={{ display: 'inline-block', width: '24px', height: '24px', border: '3px solid #cbd5e1', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '8px' }} />
                    <div>रेकर्ड लोड हुँदैछ...</div>
                  </td>
                </tr>
              ) : filteredChalani.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                    <div style={{ display: 'inline-flex', width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#ecfdf5', color: '#059669', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                      <Send size={32} />
                    </div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1e293b', margin: '0 0 0.5rem 0' }}>कुनै चलानी अभिलेख भेटिएन</h3>
                    <p style={{ color: '#475569', fontSize: '0.88rem', maxWidth: '420px', margin: '0 auto 1.25rem auto' }}>
                      खोजिएको फिल्टर अनुसार कुनै चलानी पत्र प्राप्त भएन वा यस आ.व. मा नयाँ चलानी दर्ता गरिएको छैन।
                    </p>
                    <button
                      type="button"
                      onClick={() => openNewModal('chalani')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '0.65rem 1.35rem',
                        borderRadius: '9px',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
                      }}
                    >
                      <Plus size={16} />
                      <span>+ नयाँ चलानी प्रविष्टि गर्नुहोस्</span>
                    </button>
                  </td>
                </tr>
              ) : (
                chalaniPagination.paginatedItems.map((c: any) => {
                  const isApproved = c.approvalStatus === 'approved';
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '0.95rem' }}>चलानी नं. {toNepaliDigits(c.dispatchNo) || '-'}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {toNepaliDigits(c.dispatchDate) || '-'} {c.dispatchTime ? `(${formatNepaliTime(c.dispatchTime)})` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.receiverName || c.receiver || '-'}</div>
                        {c.receiverAddress && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.receiverAddress}</div>}
                      </td>
                      <td>
                        <div>{toNepaliDigits(c.letterRefNo) || '-'}</div>
                        {getPriorityBadge(c.priority || c.classification)}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.subject || '-'}</div>
                        {/* Source Module & Bi-directional Link Badge */}
                        {c.sourceModule && (
                          <div style={{ marginTop: '5px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            {c.sourceModule === 'yojana_planning' && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 7px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                                🏗️ योजना शाखा
                              </span>
                            )}
                            {c.sourceModule === 'ward_sifaris' && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 7px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#fdf4ff', color: '#a21caf', border: '1px solid #f5d0fe' }}>
                                📜 वडा सिफारिस
                              </span>
                            )}
                            {c.sourceModule === 'tippani_eoffice' && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 7px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' }}>
                                📝 ई-कार्यालय
                              </span>
                            )}
                            {c.sourceRecordId && c.sourceModule === 'yojana_planning' && (
                              <a
                                href="/app/projects"
                                title={`सम्बन्धित योजना खोल्नुहोस् (ID: ${c.sourceRecordId})`}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem', color: '#0284c7', textDecoration: 'underline', fontWeight: 700 }}
                              >
                                🔗 योजना हेर्नुहोस्
                              </a>
                            )}
                            {c.letterType && (
                              <span style={{ fontSize: '0.7rem', color: '#64748b', backgroundColor: '#f8fafc', padding: '1px 6px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                                {c.letterType === 'work_order' ? 'कार्यादेश' : c.letterType === 'bank_rec' ? 'बैंक सिफारिस' : c.letterType === 'agreement_deed' ? 'सम्झौता' : c.letterType === 'committee_reg' ? 'दर्ता प्रमाणपत्र' : c.letterType === 'time_extension' ? 'म्याद थप' : c.letterType === 'completion_farfarak' ? 'फरफारक' : c.letterType}
                              </span>
                            )}
                          </div>
                        )}
                        {c.verificationCode && (
                          <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '3px' }}>कोड: <code>{c.verificationCode}</code></div>
                        )}
                      </td>
                      <td>
                        <span className="dt-badge dt-badge-info">{c.department || 'प्रशासन शाखा'}</span>
                      </td>
                      <td>
                        <div>{c.status || 'चलानी भएको'}</div>
                        <div style={{ marginTop: '4px' }}>{renderApprovalBadge(c.approvalStatus)}</div>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          {/* 1. Official Letterhead Print with QR code */}
                          <button
                            type="button"
                            onClick={() => handleOpenLetterModal(c)}
                            title="सरकारी लेटरहेड तथा प्रमाणीकरण QR कोड सहितको पत्र प्रिन्ट गर्नुहोस्"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #dc2626', color: '#b91c1c', background: '#fee2e2', cursor: 'pointer' }}
                          >
                            <Printer size={14} />
                            <span>पत्र प्रिन्ट</span>
                          </button>

                          {/* 2. Approval / Rejection Action Button */}
                          {isApproved ? (
                            <button
                              type="button"
                              onClick={() => handleToggleApproval(c, 'chalani')}
                              title="अस्विकृत गर्नुहोस् (सम्पादन गर्नका लागि पहिले अस्विकृत गर्नुपर्छ)"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #dc2626', color: '#dc2626', background: '#fee2e2', cursor: 'pointer' }}
                            >
                              <XCircle size={14} />
                              <span>अस्विकृत</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleApproval(c, 'chalani')}
                              title="स्विकृत गर्नुहोस्"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, border: '1px solid #16a34a', color: '#16a34a', background: '#dcfce7', cursor: 'pointer' }}
                            >
                              <CheckCircle size={14} />
                              <span>स्विकृत</span>
                            </button>
                          )}

                          {/* 3. View Details Button */}
                          <button
                            type="button"
                            onClick={() => handleViewDetails(c)}
                            title="विस्तृत विवरण हेर्नुहोस्"
                            style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer' }}
                          >
                            <Eye size={15} color="var(--primary)" />
                          </button>

                          {/* 4. Edit Button (Locked when approved) */}
                          {isApproved ? (
                            <button
                              type="button"
                              onClick={() => handleEditClick(c)}
                              title="स्विकृत भइसकेकोले सम्पादन लक छ (पहिले अस्विकृत गर्नुहोस्)"
                              style={{ padding: '5px', borderRadius: '6px', border: '1.5px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', outline: 'none', color: '#0f172a', background: '#f1f5f9', cursor: 'not-allowed', opacity: 0.6 }}
                            >
                              <Lock size={15} color="#64748b" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEditClick(c)}
                              title="सम्पादन गर्नुहोस्"
                              style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer' }}
                            >
                              <Edit2 size={15} color="#2563eb" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
</div>
          <Pagination
            currentPage={chalaniPagination.currentPage}
            totalPages={chalaniPagination.totalPages}
            totalItems={chalaniPagination.totalItems}
            pageSize={chalaniPagination.pageSize}
            startIndex={chalaniPagination.startIndex}
            endIndex={chalaniPagination.endIndex}
            onPageChange={chalaniPagination.setCurrentPage}
            onPageSizeChange={chalaniPagination.setPageSize}
          />
        </div>
      )}
    </div>
  );
};

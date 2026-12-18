import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FileText,
  Send,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Search,
  Plus,
  ArrowRight,
  UserCheck,
  Building2,
  Calendar,
  Layers,
  KeyRound,
  FileCheck,
  AlertCircle,
  Eye,
  RefreshCw,
  FolderTree,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import './EOfficeManagement.css';
import { useTenant } from '../../context/TenantContext';
import { useAuth } from '../../context/AuthContext';
import { isPanchpokhariTenant } from '../../api/client';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';

interface Darta {
  id: string;
  darta_no: string;
  sender_name: string;
  subject: string;
  document_date: string;
  status: string;
}

interface Chalani {
  id: string;
  chalani_no: string;
  receiver_name: string;
  subject: string;
  dispatch_date: string;
}

interface Tippani {
  id: string;
  tippani_no: string;
  subject: string;
  initiated_by: string;
  status: string;
  content_html?: string;
  file_id?: string;
  created_at?: string;
}

interface FileMovement {
  id: string;
  file_id: string;
  file_no: string;
  file_subject: string;
  from_employee_id: string;
  to_employee_id: string;
  from_branch?: string | null;
  to_branch?: string | null;
  current_branch?: string | null;
  action_requested: string;
  remarks: string;
  is_read: boolean;
  action_taken_date?: string;
  dispatched_at: string;
}

interface EOfficeFileItem {
  id: string;
  file_no: string;
  subject: string;
  classification: string;
  status: string;
  created_by_branch?: string | null;
  current_branch?: string | null;
  current_owner_id?: string | null;
  tippanis_count?: number;
  movements_count?: number;
  created_at?: string;
  updated_at?: string;
}

interface BranchDirItem {
  id: string;
  name: string;
  code?: string | null;
  type?: string;
  wardNumber?: number | null;
  headEmployeeName?: string | null;
  headEmployeeId?: string | null;
  headDesignation?: string | null;
}

interface EmpDirItem {
  id: string;
  employeeId?: string | null;
  fullName: string;
  designation?: string | null;
  department?: string | null;
  branchCode?: string | null;
  isDepartmentHead: boolean;
  userId?: string | null;
  displayOrder: number;
  label: string;
}

interface BranchSummaryItem {
  branchId: string;
  branchName: string;
  branchCode?: string | null;
  branchType?: string;
  wardNumber?: number | null;
  headEmployeeName?: string | null;
  headDesignation?: string | null;
  activeFilesCount: number;
  incomingMovementsCount: number;
  unreadCount: number;
  outgoingMovementsCount: number;
}

interface DigitalSignature {
  id: string;
  document_id: string;
  document_type: string;
  signed_by: string;
  cert_thumbprint: string;
  signature_payload: string;
  signed_at: string;
}

interface EOfficeStats {
  totalFiles: number;
  openFiles: number;
  totalTippani: number;
  approvedTippani: number;
  pendingTippani: number;
  totalMovements: number;
  totalDigitalSignatures: number;
  totalDarta: number;
  totalChalani: number;
}

export default function EOfficeManagement() {
  const { settings, tenantId } = useTenant();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  const initialBranchParam = searchParams.get('branch') || 'all';
  const [activeTab, setActiveTab] = useState<'movements' | 'branches' | 'signatures' | 'tippani' | 'darta' | 'chalani'>(
    initialBranchParam !== 'all' ? 'branches' : 'movements'
  );
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(initialBranchParam);

  // Data States
  const [stats, setStats] = useState<EOfficeStats | null>(null);
  const [files, setFiles] = useState<EOfficeFileItem[]>([]);
  const [branches, setBranches] = useState<BranchDirItem[]>([]);
  const [employees, setEmployees] = useState<EmpDirItem[]>([]);
  const [branchSummary, setBranchSummary] = useState<BranchSummaryItem[]>([]);
  const [currentEmp, setCurrentEmp] = useState<EmpDirItem | null>(null);
  const [currentUserDisplay, setCurrentUserDisplay] = useState<string>(user?.fullName || 'प्रशासकीय अधिकृत');
  const [movements, setMovements] = useState<FileMovement[]>([]);
  const [signatures, setSignatures] = useState<DigitalSignature[]>([]);
  const [tippanis, setTippanis] = useState<Tippani[]>([]);
  const [dartas, setDartas] = useState<Darta[]>([]);
  const [chalanis, setChalanis] = useState<Chalani[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [showSignModal, setShowSignModal] = useState<Tippani | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState<any | null>(null);
  const [showTippaniModal, setShowTippaniModal] = useState(false);
  const [showDartaModal, setShowDartaModal] = useState(false);
  const [showChalaniModal, setShowChalaniModal] = useState(false);
  const [printTippani, setPrintTippani] = useState<Tippani | null>(null);
  const [printQrUrl, setPrintQrUrl] = useState<string>('');

  const handleOpenTippaniPrint = async (t: Tippani) => {
    setPrintTippani(t);
    setPrintQrUrl('');
    try {
      const verifyUrl = `${window.location.origin}/verify-certificate?code=${encodeURIComponent(t.tippani_no)}`;
      const dataUrl = await QRCode.toDataURL(verifyUrl, { width: 132, margin: 1 });
      setPrintQrUrl(dataUrl);
    } catch {
      setPrintQrUrl('');
    }
  };

  // Forms (populated dynamically from real Branches & HRMS Employees)
  const [createFileInline, setCreateFileInline] = useState(false);
  const [newFileForm, setNewFileForm] = useState({
    file_no: '',
    subject: '',
    classification: 'General',
    created_by_branch: '',
    current_owner_id: '',
  });

  const [dispatchForm, setDispatchForm] = useState({
    file_id: '',
    from_branch: '',
    from_employee_id: '',
    to_branch: '',
    to_employee_id: '',
    action_requested: 'निर्णय/स्वीकृतिका लागि पेश (Final Approval)',
    remarks: '',
  });

  const [dartaForm, setDartaForm] = useState({ darta_no: '', sender_name: '', subject: '', document_date: '', received_by: user?.fullName || 'Admin' });
  const [chalaniForm, setChalaniForm] = useState({ chalani_no: '', receiver_name: '', subject: '', dispatched_by: user?.fullName || 'Admin' });
  const [tippaniForm, setTippaniForm] = useState({ tippani_no: '', subject: '', content_text: '', initiated_by: user?.fullName || 'प्रशासकीय अधिकृत' });

  // Helper: pick branch head label for a branch
  const getBranchDefaultRecipient = (branchName: string, emps: EmpDirItem[], branchList: BranchDirItem[]): string => {
    const clean = branchName.trim().toLowerCase();
    const headEmp = emps.find(
      (e) => e.isDepartmentHead && (e.department || '').trim().toLowerCase() === clean
    ) || emps.find(
      (e) => e.isDepartmentHead && ((e.department || '').toLowerCase().includes(clean) || clean.includes((e.department || '').toLowerCase()))
    );
    if (headEmp) return headEmp.label;
    const br = branchList.find((b) => b.name.trim().toLowerCase() === clean);
    if (br?.headEmployeeName) return `${br.headEmployeeName} (शाखा प्रमुख — ${br.name})`;
    const anyBranchEmp = emps.find((e) => (e.department || '').trim().toLowerCase() === clean);
    if (anyBranchEmp) return anyBranchEmp.label;
    return emps[0]?.label || '';
  };

  // Fetch Real Directory (Branches + HRMS Employees + Files + Branch Summary)
  const fetchDirectoryAndFiles = async () => {
    try {
      const [dirRes, filesRes, sumRes] = await Promise.all([
        fetch('/api/v1/e-office/directory'),
        fetch('/api/v1/e-office/files/'),
        fetch('/api/v1/e-office/branch-summary'),
      ]);
      let dirBranches: BranchDirItem[] = [];
      let dirEmps: EmpDirItem[] = [];
      let curEmp: EmpDirItem | null = null;
      let curDisp = user?.fullName || 'प्रशासकीय अधिकृत';

      if (dirRes.ok) {
        const d = await dirRes.json();
        dirBranches = d.branches || [];
        dirEmps = d.employees || [];
        curEmp = d.currentEmployee || null;
        curDisp = d.currentUserDisplay || curDisp;
        setBranches(dirBranches);
        setEmployees(dirEmps);
        setCurrentEmp(curEmp);
        setCurrentUserDisplay(curDisp);
      }

      let loadedFiles: EOfficeFileItem[] = [];
      if (filesRes.ok) {
        loadedFiles = await filesRes.json();
        setFiles(loadedFiles);
      }

      if (sumRes.ok) {
        const s = await sumRes.json();
        setBranchSummary(s.branches || []);
      }

      // Auto-initialize dispatch/new-file/tippani forms with real data (never hardcoded demo names)
      const defaultFromBranch = curEmp?.department || dirBranches[0]?.name || '';
      const defaultFromEmp = curEmp?.label || getBranchDefaultRecipient(defaultFromBranch, dirEmps, dirBranches) || curDisp;
      const adminBranch = dirBranches.find((b) => b.code === 'ADM' || b.name.includes('सामान्य प्रशासन')) || dirBranches[0];
      const defaultToBranch = adminBranch?.name || defaultFromBranch;
      const defaultToEmp = getBranchDefaultRecipient(defaultToBranch, dirEmps, dirBranches);

      setDispatchForm((prev) => ({
        ...prev,
        file_id: prev.file_id && loadedFiles.some((f) => f.id === prev.file_id) ? prev.file_id : (loadedFiles[0]?.id || ''),
        from_branch: prev.from_branch || defaultFromBranch,
        from_employee_id: prev.from_employee_id || defaultFromEmp,
        to_branch: prev.to_branch || defaultToBranch,
        to_employee_id: prev.to_employee_id || defaultToEmp,
      }));
      setNewFileForm((prev) => ({
        ...prev,
        file_no: prev.file_no || `FILE-${new Date().getFullYear()}-${String((loadedFiles.length || 0) + 1).padStart(3, '0')}`,
        created_by_branch: prev.created_by_branch || defaultFromBranch,
        current_owner_id: prev.current_owner_id || defaultFromEmp,
      }));
      setTippaniForm((prev) => ({
        ...prev,
        initiated_by: curEmp?.label || curDisp,
      }));
    } catch (e) {
      console.error('Failed to load E-Office real directory/files', e);
    }
  };

  // Fetch Stats
  const fetchStats = async () => {
    try {
      const res = await fetch('/api/v1/e-office/stats');
      if (res.ok) setStats(await res.json());
    } catch (e) {
      console.error('Failed to fetch e-office stats', e);
    }
  };

  // Fetch Active Tab Data
  const fetchData = async (branchOverride?: string) => {
    setLoading(true);
    const activeBranch = branchOverride !== undefined ? branchOverride : selectedBranchFilter;
    const branchQs = activeBranch && activeBranch !== 'all' ? `?branch=${encodeURIComponent(activeBranch)}` : '';
    try {
      if (activeTab === 'movements' || activeTab === 'branches') {
        const res = await fetch(`/api/v1/e-office/movements/${branchQs}`);
        if (res.ok) setMovements(await res.json());
      }
      if (activeTab === 'signatures') {
        const res = await fetch('/api/v1/e-office/signatures/');
        if (res.ok) setSignatures(await res.json());
      } else if (activeTab === 'tippani') {
        const res = await fetch('/api/v1/e-office/tippani/');
        if (res.ok) setTippanis(await res.json());
      } else if (activeTab === 'darta') {
        const res = await fetch('/api/v1/e-office/darta/');
        if (res.ok) setDartas(await res.json());
      } else if (activeTab === 'chalani') {
        const res = await fetch('/api/v1/e-office/chalani/');
        if (res.ok) setChalanis(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectoryAndFiles();
    fetchStats();
  }, [tenantId]);

  useEffect(() => {
    fetchData();
  }, [activeTab, selectedBranchFilter, tenantId]);

  const handleSelectBranchFilter = (branchName: string) => {
    setSelectedBranchFilter(branchName);
    if (branchName === 'all') {
      searchParams.delete('branch');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ branch: branchName }, { replace: true });
    }
  };

  // Create Standalone New Digital File
  const submitNewFile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/e-office/files/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newFileForm,
          current_branch: newFileForm.created_by_branch,
          status: 'Open',
        }),
      });
      if (res.ok) {
        const created: EOfficeFileItem = await res.json();
        setShowNewFileModal(false);
        setNewFileForm({
          file_no: `FILE-${new Date().getFullYear()}-${String(files.length + 2).padStart(3, '0')}`,
          subject: '',
          classification: 'General',
          created_by_branch: currentEmp?.department || branches[0]?.name || '',
          current_owner_id: currentEmp?.label || currentUserDisplay,
        });
        await fetchDirectoryAndFiles();
        await fetchStats();
        setDispatchForm((prev) => ({ ...prev, file_id: created.id }));
        toast.success(`नयाँ डिजिटल फाइल (${created.file_no}) सफलतापूर्वक खोलियो!`);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.detail || 'फाइल खोल्न सकिएन। फाइल नं. अद्वितीय हुनुपर्छ।');
      }
    } catch {
      toast.error('नयाँ फाइल सिर्जना गर्दा त्रुटि भयो।');
    }
  };

  // Submit Movement (Dispatch / Forward) — supports creating file inline if none selected
  const submitMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let targetFileId = dispatchForm.file_id;
      if (createFileInline || !targetFileId) {
        if (!newFileForm.subject.trim()) {
          toast.error('कृपया नयाँ फाइलको विषय लेख्नुहोस् वा अवस्थित फाइल छान्नुहोस्।');
          return;
        }
        const fRes = await fetch('/api/v1/e-office/files/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            file_no: newFileForm.file_no || `FILE-${Date.now().toString().slice(-6)}`,
            subject: newFileForm.subject.trim(),
            classification: newFileForm.classification || 'General',
            created_by_branch: dispatchForm.from_branch || newFileForm.created_by_branch,
            current_branch: dispatchForm.from_branch || newFileForm.created_by_branch,
            current_owner_id: dispatchForm.from_employee_id,
            status: 'Open',
          }),
        });
        if (!fRes.ok) {
          const ferr = await fRes.json().catch(() => ({}));
          toast.error(ferr?.detail || 'नयाँ फाइल सिर्जना गर्न सकिएन।');
          return;
        }
        const createdFile = await fRes.json();
        targetFileId = createdFile.id;
      }

      const res = await fetch('/api/v1/e-office/movements/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...dispatchForm,
          file_id: targetFileId,
        }),
      });
      if (res.ok) {
        setShowDispatchModal(false);
        setCreateFileInline(false);
        setNewFileForm((prev) => ({ ...prev, subject: '' }));
        setDispatchForm((prev) => ({ ...prev, remarks: '', file_id: targetFileId }));
        await fetchDirectoryAndFiles();
        await fetchData();
        await fetchStats();
        toast.success(`फाइल सफलतापूर्वक ${dispatchForm.to_branch || 'सम्बन्धित शाखा'} मा चालचलन गरियो!`);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err?.detail || 'फाइल चालचलन गर्न त्रुटि भयो।');
      }
    } catch (e) {
      toast.error('फाइल चालचलन गर्न त्रुटि भयो।');
    }
  };

  // Acknowledge / Receive movement in target branch
  const handleAcknowledgeMovement = async (movementId: string) => {
    try {
      const res = await fetch(`/api/v1/e-office/movements/${movementId}/acknowledge`, { method: 'POST' });
      if (res.ok) {
        await fetchDirectoryAndFiles();
        await fetchData();
      }
    } catch {
      toast.error('बुझिलिने स्थिति अद्यावधिक गर्न सकिएन।');
    }
  };

  // Submit Digital Signature
  const handleSignDocument = async (docId: string, docType = 'TIPPANI') => {
    try {
      const signerLabel = currentEmp?.label || currentUserDisplay || 'प्रमुख प्रशासकीय अधिकृत';
      const res = await fetch('/api/v1/e-office/signatures/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: docId,
          document_type: docType,
          signed_by: signerLabel,
        }),
      });
      if (res.ok) {
        setShowSignModal(null);
        fetchData();
        fetchStats();
        toast.success('कागजातमा डिजिटल हस्ताक्षर सफलतापूर्वक प्रमाणित गरियो!');
      }
    } catch (e) {
      toast.error('डिजिटल हस्ताक्षर गर्न त्रुटि भयो।');
    }
  };

  // Verify Signature
  const handleVerify = async (docId: string) => {
    try {
      const res = await fetch(`/api/v1/e-office/signatures/verify/${docId}`);
      if (res.ok) {
        const data = await res.json();
        setShowVerifyModal(data);
      }
    } catch (e) {
      toast.error('हस्ताक्षर प्रमाणीकरण जाँच गर्न सकिएन।');
    }
  };

  // Submit Darta
  const submitDarta = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/e-office/darta/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dartaForm),
      });
      if (res.ok) {
        setShowDartaModal(false);
        setDartaForm({ darta_no: '', sender_name: '', subject: '', document_date: '', received_by: 'Admin' });
        fetchData();
        fetchStats();
        toast.success('दर्ता सफलतापूर्वक सम्पन्न भयो!');
      }
    } catch (error) {
      toast.error('दर्ता गर्दा समस्या आयो।');
    }
  };

  // Submit Chalani
  const submitChalani = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/e-office/chalani/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chalaniForm),
      });
      if (res.ok) {
        setShowChalaniModal(false);
        setChalaniForm({ chalani_no: '', receiver_name: '', subject: '', dispatched_by: 'Admin' });
        fetchData();
        fetchStats();
        toast.success('चलानी सफलतापूर्वक सम्पन्न भयो!');
      }
    } catch (error) {
      toast.error('चलानी गर्दा समस्या आयो।');
    }
  };

  // Submit Tippani
  const submitTippani = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/e-office/tippani/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tippaniForm),
      });
      if (res.ok) {
        setShowTippaniModal(false);
        setTippaniForm({ tippani_no: '', subject: '', content_text: '', initiated_by: 'प्रशासकीय अधिकृत' });
        fetchData();
        fetchStats();
        toast.success('टिप्पणी सफलतापूर्वक उठाइयो!');
      }
    } catch (error) {
      toast.error('टिप्पणी सिर्जना गर्दा समस्या आयो।');
    }
  };

  // Filtered movements & branch files
  const filteredMovements = movements.filter((m) => {
    if (!searchTerm) return true;
    const s = searchTerm.toLowerCase();
    return (
      (m.file_no && m.file_no.toLowerCase().includes(s)) ||
      (m.file_subject && m.file_subject.toLowerCase().includes(s)) ||
      (m.from_employee_id && m.from_employee_id.toLowerCase().includes(s)) ||
      (m.to_employee_id && m.to_employee_id.toLowerCase().includes(s)) ||
      (m.remarks && m.remarks.toLowerCase().includes(s))
    );
  });

  const filteredBranchFiles = useMemo(() => {
    return files.filter((f) => {
      if (selectedBranchFilter === 'all') return true;
      const sel = selectedBranchFilter.toLowerCase();
      const cur = (f.current_branch || f.created_by_branch || '').toLowerCase();
      const orig = (f.created_by_branch || '').toLowerCase();
      return cur.includes(sel) || sel.includes(cur) || orig.includes(sel) || sel.includes(orig);
    });
  }, [files, selectedBranchFilter]);

  const movementPagination = usePagination(filteredMovements, 20, `${selectedBranchFilter}-${searchTerm}`);
  const branchFilePagination = usePagination(filteredBranchFiles, 20, selectedBranchFilter);

  return (
    <div
      className="eoffice-container"
      style={{
        padding: '20px 24px',
        background: '#F1F5F9',
        minHeight: '100vh',
        fontFamily: "'Noto Sans Devanagari', 'Mukta', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#0F172A',
      }}
    >
      {/* Official Nepal Gov Top Title Banner */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          borderTop: '4px solid #2460B9',
          padding: '18px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '16px',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
              borderBottom: '3px solid #DC143C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 4px 12px rgba(36, 96, 185, 0.28)',
            }}
          >
            <Layers size={25} />
          </div>
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#DC143C', letterSpacing: '0.2px' }}>
              नेपाल सरकार • स्थानीय तह ई-कार्यालय प्रणाली
            </div>
            <h1 style={{ fontSize: '21px', fontWeight: 800, color: '#0F172A', margin: '1px 0 2px', lineHeight: 1.3 }}>
              एकीकृत ई-अफिस, डिजिटल हस्ताक्षर तथा फाइल चालचलन
            </h1>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569', fontWeight: 500 }}>
              {palikaName} — कागजरहित प्रशासन, टिप्पणी निर्णय तथा शाखागत फाइल ट्र्याकिङ
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              fetchDirectoryAndFiles();
              fetchStats();
              fetchData();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#1E293B',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} color="#2460B9" /> ताजा गर्नुहोस्
          </button>

          {(activeTab === 'movements' || activeTab === 'branches') && (
            <>
              <button
                onClick={() => setShowNewFileModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid #2460B9',
                  background: '#EFF6FF',
                  color: '#19478C',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Plus size={15} /> नयाँ डिजिटल फाइल
              </button>
              <button
                onClick={() => {
                  setCreateFileInline(files.length === 0);
                  setShowDispatchModal(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(36, 96, 185, 0.25)',
                }}
              >
                <Send size={15} /> नयाँ फाइल चालचलन (Dispatch)
              </button>
            </>
          )}

          {activeTab === 'tippani' && (
            <button
              onClick={() => setShowTippaniModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={15} /> नयाँ टिप्पणी उठाउनुहोस्
            </button>
          )}

          {activeTab === 'darta' && (
            <button
              onClick={() => setShowDartaModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #047857 0%, #065F46 100%)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={15} /> नयाँ दर्ता
            </button>
          )}

          {activeTab === 'chalani' && (
            <button
              onClick={() => setShowChalaniModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #DC143C 0%, #B91C1C 100%)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={15} /> नयाँ चलानी
            </button>
          )}
        </div>
      </div>

      {/* 4 Official Gov KPI Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        {/* Card 1 */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '16px 20px',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #2460B9',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>कुल डिजिटल फाइलहरू</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', margin: '4px 0' }}>
              {stats?.totalFiles ?? 0} <span style={{ fontSize: '15px', fontWeight: 700, color: '#475569' }}>फाइल</span>
            </div>
            <div style={{ fontSize: '12px', color: '#047857', fontWeight: 700 }}>
              सक्रिय / खुला: {stats?.openFiles ?? 0}
            </div>
          </div>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              background: '#EFF6FF',
              color: '#2460B9',
              border: '1px solid #BFDBFE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FolderTree size={22} />
          </div>
        </div>

        {/* Card 2 */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '16px 20px',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #0284C7',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>फाइल चालचलन इतिहास</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', margin: '4px 0' }}>
              {stats?.totalMovements ?? 0} <span style={{ fontSize: '15px', fontWeight: 700, color: '#475569' }}>पटक</span>
            </div>
            <div style={{ fontSize: '12px', color: '#19478C', fontWeight: 600 }}>शाखा तथा अधिकृत हस्तान्तरण</div>
          </div>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              background: '#F0F9FF',
              color: '#0284C7',
              border: '1px solid #BAE6FD',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Send size={22} />
          </div>
        </div>

        {/* Card 3 */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '16px 20px',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #047857',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>टिप्पणी तथा निर्णय आदेश</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', margin: '4px 0' }}>
              {stats?.totalTippani ?? 0} <span style={{ fontSize: '15px', fontWeight: 700, color: '#475569' }}>वटा</span>
            </div>
            <div style={{ fontSize: '12px', color: '#047857', fontWeight: 700 }}>
              स्वीकृत: {stats?.approvedTippani ?? 0} | विचाराधीन: {stats?.pendingTippani ?? 0}
            </div>
          </div>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              background: '#ECFDF5',
              color: '#047857',
              border: '1px solid #A7F3D0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FileText size={22} />
          </div>
        </div>

        {/* Card 4 */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '16px 20px',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #DC143C',
            boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', color: '#334155', fontWeight: 700 }}>डिजिटल हस्ताक्षर प्रमाणित</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#0F172A', margin: '4px 0' }}>
              {stats?.totalDigitalSignatures ?? 0} <span style={{ fontSize: '15px', fontWeight: 700, color: '#475569' }}>सहि</span>
            </div>
            <div style={{ fontSize: '12px', color: '#991B1B', fontWeight: 600 }}>SHA-256 सुरक्षित प्रमाणीकरण</div>
          </div>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '10px',
              background: '#FEF2F2',
              color: '#DC143C',
              border: '1px solid #FECACA',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KeyRound size={22} />
          </div>
        </div>
      </div>

      {/* Official Gov Tabs Strip + Clean Branch Filter Toolbar */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          marginBottom: '20px',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
        }}
      >
        {/* Row 1: Balanced 2-Line (3x2) Official Gov Tabs */}
        <div className="eoffice-tabs-grid">
          {[
            { key: 'movements', label: 'फाइल चालचलन ट्र्याकर', icon: <Send size={15} />, count: movements.length },
            { key: 'branches', label: 'शाखागत फाइल डेस्क', icon: <Building2 size={15} />, count: branches.length },
            { key: 'signatures', label: 'डिजिटल हस्ताक्षर लग', icon: <ShieldCheck size={15} />, count: signatures.length },
            { key: 'tippani', label: 'टिप्पणी तथा निर्णय', icon: <FileText size={15} />, count: tippanis.length },
            { key: 'darta', label: 'दर्ता किताब', icon: <FileCheck size={15} />, count: dartas.length },
            { key: 'chalani', label: 'चलानी किताब', icon: <Send size={15} />, count: chalanis.length },
          ].map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                className={`eoffice-tab-btn ${isActive ? 'active' : ''}`}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
                <span
                  style={{
                    background: isActive ? 'rgba(255,255,255,0.22)' : '#EFF6FF',
                    color: isActive ? '#FFFFFF' : '#19478C',
                    border: isActive ? '1px solid rgba(255,255,255,0.35)' : '1px solid #BFDBFE',
                    padding: '1px 9px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Dedicated Branch Filter Bar (Shown cleanly on Movements / Branch Desk) */}
        {(activeTab === 'movements' || activeTab === 'branches') && (
          <div
            style={{
              padding: '11px 18px',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 360px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: '#19478C', whiteSpace: 'nowrap' }}>
                <Building2 size={16} color="#2460B9" /> सम्बन्धित शाखा छान्नुहोस्:
              </span>
              <select
                value={selectedBranchFilter}
                onChange={(e) => handleSelectBranchFilter(e.target.value)}
                style={{
                  flex: 1,
                  maxWidth: '460px',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#0F172A',
                  background: '#F8FAFC',
                }}
              >
                <option value="all">सबै शाखा / वडा कार्यालय ({branches.length})</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name} {b.headEmployeeName ? `— प्रमुख: ${b.headEmployeeName}` : ''}
                  </option>
                ))}
              </select>
              {selectedBranchFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleSelectBranchFilter('all')}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '7px',
                    border: '1px solid #FECACA',
                    background: '#FEF2F2',
                    color: '#991B1B',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  फिल्टर हटाउनुहोस्
                </button>
              )}
            </div>
            <div style={{ fontSize: '12.5px', color: '#475569', fontWeight: 600 }}>
              सक्रिय फाइल: <strong style={{ color: '#19478C' }}>{files.length}</strong> • कुल चालचलन: <strong style={{ color: '#19478C' }}>{movements.length}</strong>
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: FILE MOVEMENTS */}
      {activeTab === 'movements' && (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ position: 'relative', minWidth: '280px', flex: 1 }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="फाइल नं, विषय, पठाउने वा पाउने अधिकृत खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 12px 7px 34px',
                  borderRadius: '7px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ fontSize: '13px', color: '#64748b' }}>
              कुल अभिलेख: <strong>{filteredMovements.length}</strong>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13.5px' }}>
              <thead style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
                <tr>
                  <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>फाइल नं / विषय</th>
                  <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>पठाउने फाँट / कर्मचारी</th>
                  <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>हस्तान्तरित अधिकृत</th>
                  <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>अनुरोध कार्य</th>
                  <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>कैफियत / टिप्पणी</th>
                  <th style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 700 }}>मिति र अवस्था</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '44px', textAlign: 'center', color: '#475569', fontWeight: 600 }}>
                      कुनै फाइल चालचलन अभिलेख फेला परेन। माथिको <strong>“नयाँ फाइल चालचलन (Dispatch)”</strong> बाट फाइल पठाउन सक्नुहुन्छ।
                    </td>
                  </tr>
                ) : (
                  movementPagination.paginatedItems.map((m) => (
                    <tr key={m.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 800, color: '#19478C' }}>{m.file_no || 'FILE'}</div>
                        <div style={{ fontSize: '12.5px', color: '#334155', maxWidth: '250px' }}>{m.file_subject}</div>
                        {m.current_branch && (
                          <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '11.5px', background: '#EFF6FF', color: '#19478C', border: '1px solid #BFDBFE', padding: '1px 7px', borderRadius: '6px', fontWeight: 700 }}>
                            हालको शाखा: {m.current_branch}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 600 }}>
                        <div>{m.from_employee_id}</div>
                        {m.from_branch && <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '2px' }}>शाखा: {m.from_branch}</div>}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontWeight: 700,
                            color: '#0F172A',
                          }}
                        >
                          <ArrowRight size={13} style={{ color: '#2460B9' }} /> {m.to_employee_id}
                        </span>
                        {m.to_branch && (
                          <div style={{ fontSize: '11.5px', color: '#19478C', fontWeight: 700, marginTop: '2px' }}>
                            लक्ष्य शाखा: {m.to_branch}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            background: '#F1F5F9',
                            color: '#1E293B',
                            border: '1px solid #E2E8F0',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 600,
                          }}
                        >
                          {m.action_requested}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#334155', maxWidth: '300px', fontSize: '12.5px' }}>
                        {m.remarks || '—'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#475569', fontSize: '12px' }}>
                        <div>{m.dispatched_at ? new Date(m.dispatched_at).toLocaleString('ne-NP') : '—'}</div>
                        {m.is_read ? (
                          <span style={{ display: 'inline-block', marginTop: '4px', fontSize: '11.5px', color: '#047857', background: '#ECFDF5', padding: '1px 7px', borderRadius: '999px', fontWeight: 700 }}>
                            ✓ बुझिलिइएको
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAcknowledgeMovement(m.id)}
                            style={{ marginTop: '4px', padding: '3px 9px', fontSize: '11.5px', fontWeight: 700, borderRadius: '6px', border: '1px solid #2460B9', background: '#EFF6FF', color: '#19478C', cursor: 'pointer' }}
                          >
                            बुझिलिनुहोस्
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={movementPagination.currentPage}
            totalPages={movementPagination.totalPages}
            totalItems={movementPagination.totalItems}
            pageSize={movementPagination.pageSize}
            startIndex={movementPagination.startIndex}
            endIndex={movementPagination.endIndex}
            onPageChange={movementPagination.setCurrentPage}
            onPageSizeChange={movementPagination.setPageSize}
          />
        </div>
      )}

      {/* TAB 1B: BRANCH FILE DESK (वास्तविक शाखागत फाइल डेस्क) */}
      {activeTab === 'branches' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Branch Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
            {branchSummary.map((bs) => {
              const isSelected = selectedBranchFilter === bs.branchName;
              return (
                <div
                  key={bs.branchId}
                  onClick={() => handleSelectBranchFilter(isSelected ? 'all' : bs.branchName)}
                  style={{
                    background: isSelected ? '#EFF6FF' : '#FFFFFF',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    border: isSelected ? '2px solid #2460B9' : '1px solid #E2E8F0',
                    borderLeft: isSelected ? '4px solid #DC143C' : '4px solid #2460B9',
                    cursor: 'pointer',
                    boxShadow: isSelected ? '0 4px 12px rgba(36, 96, 185, 0.14)' : '0 1px 4px rgba(15,23,42,0.04)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '14.5px', lineHeight: 1.35 }}>{bs.branchName}</div>
                    {bs.unreadCount > 0 && (
                      <span style={{ background: '#DC143C', color: '#FFFFFF', fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                        {bs.unreadCount} नयाँ
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#334155', marginTop: '5px' }}>
                    <strong style={{ color: '#19478C' }}>प्रमुख:</strong> {bs.headEmployeeName || 'तोकिएको छैन'}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px', fontSize: '12px', fontWeight: 700, flexWrap: 'wrap' }}>
                    <span style={{ background: '#EFF6FF', color: '#19478C', border: '1px solid #BFDBFE', padding: '2px 8px', borderRadius: '6px' }}>
                      हाल फाइल: {bs.activeFilesCount}
                    </span>
                    <span style={{ background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', padding: '2px 8px', borderRadius: '6px' }}>
                      आएका: {bs.incomingMovementsCount}
                    </span>
                    <span style={{ background: '#F8FAFC', color: '#334155', border: '1px solid #E2E8F0', padding: '2px 8px', borderRadius: '6px' }}>
                      पठाइएका: {bs.outgoingMovementsCount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tracked Files currently in selected branch (or all) */}
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
                  {selectedBranchFilter === 'all'
                    ? 'सबै शाखामा रहेका डिजिटल फाइलहरू'
                    : `${selectedBranchFilter} — सम्बन्धित/आएका फाइलहरू`}
                </h3>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  यस शाखामा हाल रहेका फाइल र सम्बन्धित चालचलन अभिलेख
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const targetB = selectedBranchFilter !== 'all' ? selectedBranchFilter : (branches[0]?.name || '');
                  setDispatchForm((prev) => ({
                    ...prev,
                    from_branch: targetB,
                    from_employee_id: getBranchDefaultRecipient(targetB, employees, branches) || prev.from_employee_id,
                  }));
                  setCreateFileInline(files.length === 0);
                  setShowDispatchModal(true);
                }}
                style={{ padding: '8px 15px', borderRadius: '8px', border: 'none', background: '#2460B9', color: '#FFFFFF', fontSize: '13px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Send size={14} /> यो शाखाबाट फाइल पठाउनुहोस्
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                <thead style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
                  <tr>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>फाइल नं.</th>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>विषय</th>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>उत्पत्ति शाखा</th>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>हाल रहेको शाखा</th>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>हालको जिम्मेवार अधिकृत</th>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700 }}>अवस्था</th>
                    <th style={{ padding: '11px 14px', color: '#1E293B', fontWeight: 700, textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {branchFilePagination.paginatedItems.map((f) => (
                      <tr key={f.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '10px 14px', fontWeight: 800, color: '#19478C' }}>{f.file_no}</td>
                        <td style={{ padding: '10px 14px', fontWeight: 600, color: '#0F172A' }}>{f.subject}</td>
                        <td style={{ padding: '10px 14px', color: '#334155' }}>{f.created_by_branch || '—'}</td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ background: '#EFF6FF', color: '#19478C', border: '1px solid #BFDBFE', padding: '2px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}>
                            {f.current_branch || f.created_by_branch || '—'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#1E293B' }}>{f.current_owner_id || '—'}</td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ background: '#ECFDF5', color: '#047857', padding: '2px 8px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 700 }}>
                            {f.status}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setCreateFileInline(false);
                              setDispatchForm((prev) => ({
                                ...prev,
                                file_id: f.id,
                                from_branch: f.current_branch || f.created_by_branch || prev.from_branch,
                                from_employee_id: f.current_owner_id || prev.from_employee_id,
                              }));
                              setShowDispatchModal(true);
                            }}
                            style={{ padding: '4px 11px', borderRadius: '6px', border: '1px solid #2460B9', background: '#EFF6FF', color: '#19478C', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            अगाडि पठाउनुहोस् →
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={branchFilePagination.currentPage}
              totalPages={branchFilePagination.totalPages}
              totalItems={branchFilePagination.totalItems}
              pageSize={branchFilePagination.pageSize}
              startIndex={branchFilePagination.startIndex}
              endIndex={branchFilePagination.endIndex}
              onPageChange={branchFilePagination.setCurrentPage}
              onPageSizeChange={branchFilePagination.setPageSize}
            />
          </div>
        </div>
      )}

      {/* TAB 2: DIGITAL SIGNATURES */}
      {activeTab === 'signatures' && (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>
              डिजिटल हस्ताक्षर तथा सुरक्षा प्रमाणीकरण अभिलेख (Cryptographic Signatures)
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>
              नेपाल डिजिटल हस्ताक्षर तथा प्रमाणीकरण नियमावली बमोजिम सुरक्षित डिजिटल सहिहरूको आधिकारिक अभिलेख
            </p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>प्रमाणित कागजात</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>कागजात प्रकार</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>डिजिटल हस्ताक्षरकर्ता</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>प्रमाणपत्र थम्बप्रिन्ट (SHA-256)</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>हस्ताक्षर मिति</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>प्रमाणीकरण</th>
                </tr>
              </thead>
              <tbody>
                {signatures.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                      कुनै डिजिटल हस्ताक्षर अभिलेख फेला परेन।
                    </td>
                  </tr>
                ) : (
                  signatures.map((s) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 16px', fontWeight: '600', color: '#1e40af' }}>
                        {s.document_id}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            background: s.document_type === 'TIPPANI' ? '#EFF6FF' : '#ECFDF5',
                            color: s.document_type === 'TIPPANI' ? '#19478C' : '#047857',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '700',
                          }}
                        >
                          {s.document_type}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: '600', color: '#0f172a' }}>
                        {s.signed_by}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <code
                          style={{
                            background: '#f1f5f9',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            color: '#334155',
                          }}
                        >
                          {s.cert_thumbprint ? `${s.cert_thumbprint.slice(0, 23)}...` : 'N/A'}
                        </code>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '12px' }}>
                        {s.signed_at ? new Date(s.signed_at).toLocaleString('ne-NP') : '—'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <button
                          onClick={() => handleVerify(s.document_id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid #10b981',
                            background: '#ecfdf5',
                            color: '#059669',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                          }}
                        >
                          <CheckCircle2 size={12} /> रुजु / प्रमाणीकरण
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={movementPagination.currentPage}
            totalPages={movementPagination.totalPages}
            totalItems={movementPagination.totalItems}
            pageSize={movementPagination.pageSize}
            startIndex={movementPagination.startIndex}
            endIndex={movementPagination.endIndex}
            onPageChange={movementPagination.setCurrentPage}
            onPageSizeChange={movementPagination.setPageSize}
          />
        </div>
      )}

      {/* TAB 3: TIPPANI */}
      {activeTab === 'tippani' && (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>
              डिजिटल टिप्पणी तथा कार्यपालिका निर्णय आदेश
            </h3>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>टिप्पणी नं.</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>विषय</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>उठाउने अधिकृत</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>अवस्था</th>
                  <th style={{ padding: '12px 16px', color: '#475569', fontWeight: '600' }}>डिजिटल हस्ताक्षर</th>
                </tr>
              </thead>
              <tbody>
                {tippanis.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                      कुनै टिप्पणी फेला परेन।
                    </td>
                  </tr>
                ) : (
                  tippanis.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 16px', fontWeight: '700', color: '#1e40af' }}>{t.tippani_no}</td>
                      <td style={{ padding: '12px 16px', color: '#0f172a', fontWeight: '600' }}>{t.subject}</td>
                      <td style={{ padding: '12px 16px', color: '#475569' }}>{t.initiated_by}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span
                          style={{
                            background: t.status === 'Approved' ? '#ecfdf5' : '#fffbeb',
                            color: t.status === 'Approved' ? '#059669' : '#d97706',
                            padding: '3px 10px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            fontWeight: '700',
                          }}
                        >
                          {t.status === 'Approved' ? 'स्वीकृत' : t.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {t.status !== 'Approved' ? (
                            <button
                              onClick={() => handleSignDocument(t.id, 'TIPPANI')}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '5px 12px',
                                borderRadius: '6px',
                                border: 'none',
                                background: '#2460B9',
                                color: '#fff',
                                fontSize: '12px',
                                fontWeight: '600',
                                cursor: 'pointer',
                              }}
                            >
                              <KeyRound size={12} /> डिजिटल सहि गर्नुहोस्
                            </button>
                          ) : (
                            <button
                              onClick={() => handleVerify(t.id)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: '1px solid #10b981',
                                background: '#ecfdf5',
                                color: '#059669',
                                fontSize: '12px',
                                fontWeight: '600',
                                cursor: 'pointer',
                              }}
                            >
                              <CheckCircle2 size={12} /> प्रमाणित सहि हेर्नुहोस्
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenTippaniPrint(t)}
                            title="QR कोड सहितको आधिकारिक टिप्पणी–आदेश प्रिन्ट गर्नुहोस्"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#0f172a',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: 'pointer',
                            }}
                          >
                            <QrCode size={12} /> QR प्रिन्ट
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={movementPagination.currentPage}
            totalPages={movementPagination.totalPages}
            totalItems={movementPagination.totalItems}
            pageSize={movementPagination.pageSize}
            startIndex={movementPagination.startIndex}
            endIndex={movementPagination.endIndex}
            onPageChange={movementPagination.setCurrentPage}
            onPageSizeChange={movementPagination.setPageSize}
          />
        </div>
      )}

      {/* TAB 4: DARTA */}
      {activeTab === 'darta' && (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>दर्ता किताब (Incoming Registry)</h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: '12px 16px' }}>दर्ता नं.</th>
                  <th style={{ padding: '12px 16px' }}>पठाउने व्यक्ति/संस्था</th>
                  <th style={{ padding: '12px 16px' }}>पत्रको विषय</th>
                  <th style={{ padding: '12px 16px' }}>दर्ता मिति</th>
                  <th style={{ padding: '12px 16px' }}>अवस्था</th>
                </tr>
              </thead>
              <tbody>
                {dartas.map((d) => (
                  <tr key={d.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: '700', color: '#059669' }}>{d.darta_no}</td>
                    <td style={{ padding: '12px 16px' }}>{d.sender_name}</td>
                    <td style={{ padding: '12px 16px' }}>{d.subject}</td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{d.document_date}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ background: '#ecfdf5', color: '#059669', padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '600' }}>
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={movementPagination.currentPage}
            totalPages={movementPagination.totalPages}
            totalItems={movementPagination.totalItems}
            pageSize={movementPagination.pageSize}
            startIndex={movementPagination.startIndex}
            endIndex={movementPagination.endIndex}
            onPageChange={movementPagination.setCurrentPage}
            onPageSizeChange={movementPagination.setPageSize}
          />
        </div>
      )}

      {/* TAB 5: CHALANI */}
      {activeTab === 'chalani' && (
        <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>चलानी किताब (Outgoing Registry)</h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <tr>
                  <th style={{ padding: '12px 16px' }}>चलानी नं.</th>
                  <th style={{ padding: '12px 16px' }}>पाउने कार्यालय/व्यक्ति</th>
                  <th style={{ padding: '12px 16px' }}>पत्रको विषय</th>
                  <th style={{ padding: '12px 16px' }}>चलानी मिति</th>
                </tr>
              </thead>
              <tbody>
                {chalanis.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: '700', color: '#ea580c' }}>{c.chalani_no}</td>
                    <td style={{ padding: '12px 16px' }}>{c.receiver_name}</td>
                    <td style={{ padding: '12px 16px' }}>{c.subject}</td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{c.dispatch_date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={movementPagination.currentPage}
            totalPages={movementPagination.totalPages}
            totalItems={movementPagination.totalItems}
            pageSize={movementPagination.pageSize}
            startIndex={movementPagination.startIndex}
            endIndex={movementPagination.endIndex}
            onPageChange={movementPagination.setCurrentPage}
            onPageSizeChange={movementPagination.setPageSize}
          />
        </div>
      )}

      {/* DISPATCH FILE MOVEMENT MODAL (Official Nepal Gov Styling) */}
      {showDispatchModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
            backdropFilter: 'blur(3px)',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '660px',
              width: '100%',
              maxHeight: '92vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
              border: '1px solid #E2E8F0',
            }}
          >
            {/* Official Gov Modal Header */}
            <div
              style={{
                padding: '16px 22px',
                background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                borderBottom: '3px solid #DC143C',
                color: '#FFFFFF',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Send size={18} /> नयाँ फाइल चालचलन / पेश गर्नुहोस् (Forward File)
                </h3>
                <div style={{ fontSize: '12px', color: '#DBEAFE', marginTop: '2px' }}>
                  सम्बन्धित वास्तविक शाखा तथा शाखा प्रमुखतर्फ फाइल पठाउनुहोस्
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDispatchModal(false)}
                style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submitMovement} style={{ padding: '20px 24px', overflowY: 'auto' }}>
              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>फाइल छनोट गर्नुहोस् *</label>
                  <button
                    type="button"
                    onClick={() => setCreateFileInline(!createFileInline)}
                    style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '6px', padding: '3px 9px', color: '#19478C', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {createFileInline ? '← अवस्थित फाइलबाट छान्नुहोस्' : '+ नयाँ डिजिटल फाइल खोली पठाउनुहोस्'}
                  </button>
                </div>

                {!createFileInline ? (
                  <select
                    required
                    value={dispatchForm.file_id}
                    onChange={(e) => {
                      const selFile = files.find((f) => f.id === e.target.value);
                      setDispatchForm({
                        ...dispatchForm,
                        file_id: e.target.value,
                        from_branch: selFile?.current_branch || selFile?.created_by_branch || dispatchForm.from_branch,
                      });
                    }}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13.5px', fontWeight: 600 }}
                  >
                    {files.length === 0 ? (
                      <option value="">कुनै फाइल खोलिएको छैन — माथि '+ नयाँ डिजिटल फाइल' थिच्नुहोस्</option>
                    ) : (
                      files.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.file_no} — {f.subject} [{f.current_branch || f.created_by_branch || 'शाखा'}]
                        </option>
                      ))
                    )}
                  </select>
                ) : (
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #CBD5E1', display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px' }}>
                    <input
                      type="text"
                      required
                      placeholder="फाइल नं. (उदा: FILE-2083-001)"
                      value={newFileForm.file_no}
                      onChange={(e) => setNewFileForm({ ...newFileForm, file_no: e.target.value })}
                      style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '13px', color: '#0F172A' }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="नयाँ फाइलको विषय (उदा: सडक स्तरोन्नति फाइल) *"
                      value={newFileForm.subject}
                      onChange={(e) => setNewFileForm({ ...newFileForm, subject: e.target.value })}
                      style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '13px', color: '#0F172A' }}
                    />
                  </div>
                )}
              </div>

              {/* Sending Branch & Officer */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>
                    पठाउने शाखा / कार्यालय
                  </label>
                  <select
                    value={dispatchForm.from_branch}
                    onChange={(e) => {
                      const bName = e.target.value;
                      setDispatchForm({
                        ...dispatchForm,
                        from_branch: bName,
                        from_employee_id: getBranchDefaultRecipient(bName, employees, branches) || dispatchForm.from_employee_id,
                      });
                    }}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 600 }}
                  >
                    <option value="">-- पठाउने शाखा --</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>
                    पठाउने फाँट / अधिकृत
                  </label>
                  <select
                    value={dispatchForm.from_employee_id}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, from_employee_id: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13px' }}
                  >
                    {dispatchForm.from_employee_id && !employees.some((emp) => emp.label === dispatchForm.from_employee_id) && (
                      <option value={dispatchForm.from_employee_id}>{dispatchForm.from_employee_id}</option>
                    )}
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.label}>
                        {emp.isDepartmentHead ? '★ ' : ''}{emp.fullName} ({emp.designation || 'कर्मचारी'} — {emp.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Target Branch & Branch Head / Officer */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '15px', background: '#EFF6FF', padding: '12px 14px', borderRadius: '10px', border: '1px solid #BFDBFE' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#19478C', marginBottom: '5px' }}>
                    हस्तान्तरण गरिने वास्तविक शाखा *
                  </label>
                  <select
                    required
                    value={dispatchForm.to_branch}
                    onChange={(e) => {
                      const targetBranch = e.target.value;
                      setDispatchForm({
                        ...dispatchForm,
                        to_branch: targetBranch,
                        to_employee_id: getBranchDefaultRecipient(targetBranch, employees, branches),
                      });
                    }}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1.5px solid #93C5FD', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 700 }}
                  >
                    <option value="">-- लक्ष्य शाखा छान्नुहोस् --</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}{b.headEmployeeName ? ` (प्रमुख: ${b.headEmployeeName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#19478C', marginBottom: '5px' }}>
                    प्राप्त गर्ने अधिकृत / शाखा प्रमुख *
                  </label>
                  <select
                    required
                    value={dispatchForm.to_employee_id}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, to_employee_id: e.target.value })}
                    style={{ width: '100%', padding: '9px 10px', borderRadius: '8px', border: '1.5px solid #93C5FD', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 600 }}
                  >
                    <option value="">-- अधिकृत छान्नुहोस् --</option>
                    {dispatchForm.to_employee_id && !employees.some((emp) => emp.label === dispatchForm.to_employee_id) && (
                      <option value={dispatchForm.to_employee_id}>{dispatchForm.to_employee_id}</option>
                    )}
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.label}>
                        {emp.isDepartmentHead ? '★ [शाखा प्रमुख] ' : ''}{emp.fullName} — {emp.designation} ({emp.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '6px' }}>
                  अनुरोध कार्य (Action Requested)
                </label>
                <select
                  value={dispatchForm.action_requested}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, action_requested: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A', fontSize: '13px', fontWeight: 600 }}
                >
                  <option value="निर्णय/स्वीकृतिका लागि पेश (Final Approval)">निर्णय/स्वीकृतिका लागि पेश (Final Approval)</option>
                  <option value="राय/प्रतिक्रिया तथा टिप्पणीका लागि (Review)">राय/प्रतिक्रिया तथा टिप्पणीका लागि (Review)</option>
                  <option value="कारबाही तथा कार्यान्वयनका लागि (For Action)">कारबाही तथा कार्यान्वयनका लागि (For Action)</option>
                  <option value="आर्थिक/बजेट सहमतिका लागि (Financial Consent)">आर्थिक/बजेट सहमतिका लागि (Financial Consent)</option>
                  <option value="जानकारी तथा अभिलेखका लागि (FYI)">जानकारी तथा अभिलेखका लागि (FYI)</option>
                </select>
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '6px' }}>
                  कैफियत / राय / निर्देशन
                </label>
                <textarea
                  rows={3}
                  value={dispatchForm.remarks}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, remarks: e.target.value })}
                  placeholder="टिप्पणी राय वा फाइल चालचलन सम्बन्धमा व्यहोरा..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
                <button
                  type="button"
                  onClick={() => setShowDispatchModal(false)}
                  style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  style={{ padding: '9px 20px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 10px rgba(36, 96, 185, 0.25)' }}
                >
                  हस्तान्तरण गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE NEW E-OFFICE FILE MODAL (Official Nepal Gov Styling) */}
      {showNewFileModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px', backdropFilter: 'blur(3px)' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '16px', maxWidth: '560px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '15px 22px', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', borderBottom: '3px solid #DC143C', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>नयाँ डिजिटल फाइल खोल्नुहोस्</h3>
              <button type="button" onClick={() => setShowNewFileModal(false)} style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={submitNewFile} style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>फाइल नं. *</label>
                <input
                  type="text"
                  required
                  value={newFileForm.file_no}
                  onChange={(e) => setNewFileForm({ ...newFileForm, file_no: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>फाइलको विषय *</label>
                <input
                  type="text"
                  required
                  placeholder="उदाहरण: खानेपानी आयोजना सम्झौता तथा भुक्तानी"
                  value={newFileForm.subject}
                  onChange={(e) => setNewFileForm({ ...newFileForm, subject: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', color: '#0F172A', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>सुरु गर्ने वास्तविक शाखा *</label>
                <select
                  required
                  value={newFileForm.created_by_branch}
                  onChange={(e) => {
                    const bName = e.target.value;
                    setNewFileForm({
                      ...newFileForm,
                      created_by_branch: bName,
                      current_owner_id: getBranchDefaultRecipient(bName, employees, branches) || newFileForm.current_owner_id,
                    });
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A' }}
                >
                  <option value="">-- शाखा छान्नुहोस् --</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.name}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#1E293B', marginBottom: '5px' }}>जिम्मेवार अधिकृत / शाखा प्रमुख</label>
                <select
                  value={newFileForm.current_owner_id}
                  onChange={(e) => setNewFileForm({ ...newFileForm, current_owner_id: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A' }}
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.label}>
                      {emp.isDepartmentHead ? '★ ' : ''}{emp.fullName} ({emp.designation})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid #E2E8F0', paddingTop: '14px' }}>
                <button type="button" onClick={() => setShowNewFileModal(false)} style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#334155', fontWeight: 700, cursor: 'pointer' }}>
                  रद्द
                </button>
                <button type="submit" style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: '#2460B9', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                  फाइल सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERIFY SIGNATURE MODAL */}
      {showVerifyModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  background: '#ecfdf5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 10px',
                }}
              >
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
                डिजिटल हस्ताक्षर प्रमाणीकरण सफल
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#059669', fontWeight: '600' }}>
                {showVerifyModal.message}
              </p>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '16px', marginBottom: '18px' }}>
              <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                <span style={{ color: '#64748b' }}>कागजात आईडी:</span>{' '}
                <strong>{showVerifyModal.document_id}</strong>
              </div>
              <div style={{ fontSize: '13px', marginBottom: '8px' }}>
                <span style={{ color: '#64748b' }}>डिजिटल हस्ताक्षर संख्या:</span>{' '}
                <strong>{showVerifyModal.signatures_count} वटा</strong>
              </div>

              {showVerifyModal.signatures &&
                showVerifyModal.signatures.map((sig: any, idx: number) => (
                  <div
                    key={sig.id}
                    style={{
                      borderTop: idx > 0 ? '1px solid #e2e8f0' : 'none',
                      paddingTop: idx > 0 ? '10px' : 0,
                      marginTop: idx > 0 ? '10px' : 0,
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                      सहि गर्ने: {sig.signed_by}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      प्रमाणपत्र (SHA-256): <code>{sig.cert_thumbprint}</code>
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                      मिति: {sig.signed_at ? new Date(sig.signed_at).toLocaleString('ne-NP') : '—'}
                    </div>
                  </div>
                ))}
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                onClick={() => setShowVerifyModal(null)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#0f172a',
                  color: '#fff',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW TIPPANI MODAL */}
      {showTippaniModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ padding: '15px 22px', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', borderBottom: '3px solid #DC143C', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>नयाँ टिप्पणी उठाउनुहोस्</h3>
              <button type="button" onClick={() => setShowTippaniModal(false)} style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={submitTippani} style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                  टिप्पणीको विषय:
                </label>
                <input
                  type="text"
                  required
                  value={tippaniForm.subject}
                  onChange={(e) => setTippaniForm({ ...tippaniForm, subject: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                  उठाउने अधिकृत/कर्मचारी:
                </label>
                <select
                  required
                  value={tippaniForm.initiated_by}
                  onChange={(e) => setTippaniForm({ ...tippaniForm, initiated_by: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                >
                  {tippaniForm.initiated_by && !employees.some((e) => e.label === tippaniForm.initiated_by) && (
                    <option value={tippaniForm.initiated_by}>{tippaniForm.initiated_by}</option>
                  )}
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.label}>
                      {emp.isDepartmentHead ? '★ ' : ''}{emp.fullName} ({emp.designation} — {emp.department})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                  टिप्पणीको व्यहोरा:
                </label>
                <textarea
                  rows={4}
                  required
                  value={tippaniForm.content_text}
                  onChange={(e) => setTippaniForm({ ...tippaniForm, content_text: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowTippaniModal(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: '600', cursor: 'pointer' }}
                >
                  टिप्पणी पेश गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW DARTA MODAL */}
      {showDartaModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '540px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ padding: '15px 22px', background: 'linear-gradient(135deg, #047857 0%, #065F46 100%)', borderBottom: '3px solid #2460B9', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>नयाँ दर्ता प्रविष्टि</h3>
              <button type="button" onClick={() => setShowDartaModal(false)} style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={submitDarta} style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>दर्ता नं:</label>
                <input
                  type="text"
                  required
                  value={dartaForm.darta_no}
                  onChange={(e) => setDartaForm({ ...dartaForm, darta_no: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>पठाउने व्यक्ति/संस्था:</label>
                <input
                  type="text"
                  required
                  value={dartaForm.sender_name}
                  onChange={(e) => setDartaForm({ ...dartaForm, sender_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>पत्रको विषय:</label>
                <input
                  type="text"
                  required
                  value={dartaForm.subject}
                  onChange={(e) => setDartaForm({ ...dartaForm, subject: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowDartaModal(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontWeight: '600', cursor: 'pointer' }}
                >
                  दर्ता गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW CHALANI MODAL */}
      {showChalaniModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '540px',
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ padding: '15px 22px', background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)', borderBottom: '3px solid #DC143C', color: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800 }}>नयाँ चलानी प्रविष्टि</h3>
              <button type="button" onClick={() => setShowChalaniModal(false)} style={{ background: 'rgba(255,255,255,0.18)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={submitChalani} style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>चलानी नं:</label>
                <input
                  type="text"
                  required
                  value={chalaniForm.chalani_no}
                  onChange={(e) => setChalaniForm({ ...chalaniForm, chalani_no: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>पाउने कार्यालय/व्यक्ति:</label>
                <input
                  type="text"
                  required
                  value={chalaniForm.receiver_name}
                  onChange={(e) => setChalaniForm({ ...chalaniForm, receiver_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>पत्रको विषय:</label>
                <input
                  type="text"
                  required
                  value={chalaniForm.subject}
                  onChange={(e) => setChalaniForm({ ...chalaniForm, subject: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowChalaniModal(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#ea580c', color: '#fff', fontWeight: '600', cursor: 'pointer' }}
                >
                  चलानी गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR-Verified Printable Tippani-Aadesh Sheet Modal */}
      {printTippani && (
        <div
          onClick={() => setPrintTippani(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1100,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '760px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#ffffff',
              borderRadius: '14px',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
              padding: '1.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0f4c81', paddingBottom: '1rem', marginBottom: '1.25rem', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626' }}>स्थानीय सरकार • डिजिटल ई-अफिस प्रणाली</div>
                <h2 style={{ margin: '2px 0', fontSize: '1.25rem', fontWeight: 900, color: '#0f4c81' }}>
                  {settings?.palika_name || 'स्थानीय तह'} — टिप्पणी तथा आदेश
                </h2>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                  टिप्पणी नं.: <strong>{printTippani.tippani_no}</strong> • अवस्था: <strong>{printTippani.status === 'Approved' ? 'स्वीकृत (Approved)' : printTippani.status}</strong>
                </div>
              </div>
              {printQrUrl && (
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  <img src={printQrUrl} alt={`QR ${printTippani.tippani_no}`} style={{ width: '96px', height: '96px', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '4px' }} />
                  <div style={{ fontSize: '0.66rem', color: '#475569', fontWeight: 700, marginTop: '2px' }}>QR प्रमाणीकरण</div>
                </div>
              )}
            </div>

            <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 700 }}>विषय:</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{printTippani.subject}</div>
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '6px' }}>
                पेश गर्ने: <strong>{printTippani.initiated_by}</strong>
              </div>
            </div>

            <div
              style={{
                minHeight: '160px',
                padding: '1rem',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '0.92rem',
                lineHeight: 1.75,
                color: '#1e293b',
                whiteSpace: 'pre-wrap',
                marginBottom: '1.25rem',
              }}
              dangerouslySetInnerHTML={{ __html: printTippani.content_html || '' }}
            />

            <div style={{ fontSize: '0.74rem', color: '#64748b', background: '#f0f9ff', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid #bae6fd', marginBottom: '1rem' }}>
              यो टिप्पणीको आधिकारिकता अनलाइन जाँच गर्न QR स्क्यान गर्नुहोस् वा <strong>/verify-certificate?code={printTippani.tippani_no}</strong> खोल्नुहोस्।
            </div>

            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => setPrintTippani(null)}
                style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontWeight: 700, cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 18px', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Printer size={15} /> प्रिन्ट / PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

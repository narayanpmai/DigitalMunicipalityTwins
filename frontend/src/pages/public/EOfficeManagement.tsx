import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FileText,
  Send,
  ShieldCheck,
  Plus,
  Building2,
  Layers,
  KeyRound,
  RefreshCw,
  FolderTree,
} from 'lucide-react';
import QRCode from 'qrcode';
import './EOfficeManagement.css';
import { useTenant } from '../../context/TenantContext';
import { useAuth } from '../../context/AuthContext';
import { api, isPanchpokhariTenant } from '../../api/client';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import { usePagination } from '../../hooks/usePagination';
import {
  type Tippani,
  type FileMovement,
  type EOfficeFileItem,
  type BranchDirItem,
  type EmpDirItem,
  type BranchSummaryItem,
  type DigitalSignature,
  type EOfficeStats,
  type SubTabKey,
} from './eofficeTypes';
import {
  EOfficeMovementsTab,
  EOfficeBranchesTab,
  EOfficeTippaniTab,
  EOfficeSignaturesTab,
} from './EOfficeTabPanels';
import { EOfficeModals } from './EOfficeModals';

export default function EOfficeManagement() {
  const { settings, tenantId } = useTenant();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  const initialBranchParam = searchParams.get('branch') || 'all';

  const [activeTab, setActiveTab] = useState<SubTabKey>(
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
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showNewFileModal, setShowNewFileModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState<any | null>(null);
  const [showTippaniModal, setShowTippaniModal] = useState(false);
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

  const [tippaniForm, setTippaniForm] = useState({
    file_id: '',
    subject: '',
    content_text: '',
    initiated_by: user?.fullName || 'प्रशासकीय अधिकृत',
  });

  // Helper: pick branch head label for a branch
  const getBranchDefaultRecipient = useCallback(
    (branchName: string, emps: EmpDirItem[], branchList: BranchDirItem[]): string => {
      const clean = branchName.trim().toLowerCase();
      if (!clean) return emps[0]?.label || '';
      const headEmp =
        emps.find((e) => e.isDepartmentHead && (e.department || '').trim().toLowerCase() === clean) ||
        emps.find(
          (e) =>
            e.isDepartmentHead &&
            ((e.department || '').toLowerCase().includes(clean) || clean.includes((e.department || '').toLowerCase()))
        );
      if (headEmp) return headEmp.label;
      const br = branchList.find((b) => b.name.trim().toLowerCase() === clean);
      if (br?.headEmployeeName) return `${br.headEmployeeName} (शाखा प्रमुख — ${br.name})`;
      const anyBranchEmp = emps.find((e) => (e.department || '').trim().toLowerCase() === clean);
      if (anyBranchEmp) return anyBranchEmp.label;
      return emps[0]?.label || '';
    },
    []
  );

  // Fetch Real Directory (Branches + HRMS Employees + Files + Branch Summary)
  const fetchDirectoryAndFiles = useCallback(async () => {
    try {
      const [dirData, filesData, sumData] = await Promise.all([
        api.get<any>('/e-office/directory').catch(() => null),
        api.get<EOfficeFileItem[]>('/e-office/files/').catch(() => []),
        api.get<any>('/e-office/branch-summary').catch(() => null),
      ]);

      const dirBranches: BranchDirItem[] = dirData?.branches || [];
      const dirEmps: EmpDirItem[] = dirData?.employees || [];
      const curEmp: EmpDirItem | null = dirData?.currentEmployee || null;
      const curDisp: string = dirData?.currentUserDisplay || user?.fullName || 'प्रशासकीय अधिकृत';

      if (dirData) {
        setBranches(dirBranches);
        setEmployees(dirEmps);
        setCurrentEmp(curEmp);
        setCurrentUserDisplay(curDisp);
      }

      const loadedFiles: EOfficeFileItem[] = Array.isArray(filesData) ? filesData : [];
      setFiles(loadedFiles);

      if (sumData?.branches) {
        setBranchSummary(sumData.branches);
      }

      const defaultFromBranch = curEmp?.department || dirBranches[0]?.name || '';
      const defaultFromEmp =
        curEmp?.label || getBranchDefaultRecipient(defaultFromBranch, dirEmps, dirBranches) || curDisp;
      const adminBranch =
        dirBranches.find((b) => b.code === 'ADM' || b.name.includes('सामान्य प्रशासन')) || dirBranches[0];
      const defaultToBranch = adminBranch?.name || defaultFromBranch;
      const defaultToEmp = getBranchDefaultRecipient(defaultToBranch, dirEmps, dirBranches);

      setDispatchForm((prev) => ({
        ...prev,
        file_id:
          prev.file_id && loadedFiles.some((f) => f.id === prev.file_id)
            ? prev.file_id
            : loadedFiles[0]?.id || '',
        from_branch: prev.from_branch || defaultFromBranch,
        from_employee_id: prev.from_employee_id || defaultFromEmp,
        to_branch: prev.to_branch || defaultToBranch,
        to_employee_id: prev.to_employee_id || defaultToEmp,
      }));

      setNewFileForm((prev) => ({
        ...prev,
        file_no:
          prev.file_no ||
          `FILE-${new Date().getFullYear()}-${String((loadedFiles.length || 0) + 1).padStart(3, '0')}`,
        created_by_branch: prev.created_by_branch || defaultFromBranch,
        current_owner_id: prev.current_owner_id || defaultFromEmp,
      }));

      setTippaniForm((prev) => ({
        ...prev,
        initiated_by: curEmp?.label || curDisp,
      }));
    } catch (e) {
      console.error('Failed to load E-Office directory/files', e);
    }
  }, [getBranchDefaultRecipient, user?.fullName]);

  // Fetch Stats
  const fetchStats = useCallback(async () => {
    try {
      const data = await api.get<EOfficeStats>('/e-office/stats');
      if (data) setStats(data);
    } catch (e) {
      console.error('Failed to fetch e-office stats', e);
    }
  }, []);

  // Fetch Active Tab Data
  const fetchData = useCallback(
    async (branchOverride?: string) => {
      setLoading(true);
      const activeBranch = branchOverride !== undefined ? branchOverride : selectedBranchFilter;
      const branchQs =
        activeBranch && activeBranch !== 'all' ? `?branch=${encodeURIComponent(activeBranch)}` : '';
      try {
        if (activeTab === 'movements' || activeTab === 'branches') {
          const data = await api.get<FileMovement[]>(`/e-office/movements/${branchQs}`);
          setMovements(Array.isArray(data) ? data : []);
        } else if (activeTab === 'signatures') {
          const data = await api.get<DigitalSignature[]>('/e-office/signatures/');
          setSignatures(Array.isArray(data) ? data : []);
        } else if (activeTab === 'tippani') {
          const data = await api.get<Tippani[]>('/e-office/tippani/');
          setTippanis(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Failed to fetch e-office tab data:', error);
      } finally {
        setLoading(false);
      }
    },
    [activeTab, selectedBranchFilter]
  );

  useEffect(() => {
    fetchDirectoryAndFiles();
    fetchStats();
  }, [tenantId, fetchDirectoryAndFiles, fetchStats]);

  useEffect(() => {
    fetchData();
  }, [activeTab, selectedBranchFilter, tenantId, fetchData]);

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
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await api.post<EOfficeFileItem>('/e-office/files/', {
        ...newFileForm,
        subject: newFileForm.subject.trim(),
        current_branch: newFileForm.created_by_branch,
        status: 'Open',
      });
      setShowNewFileModal(false);
      setNewFileForm({
        file_no: `FILE-${new Date().getFullYear()}-${String(files.length + 2).padStart(3, '0')}`,
        subject: '',
        classification: 'General',
        created_by_branch: currentEmp?.department || branches[0]?.name || '',
        current_owner_id: currentEmp?.label || currentUserDisplay,
      });
      await Promise.all([fetchDirectoryAndFiles(), fetchStats()]);
      setDispatchForm((prev) => ({ ...prev, file_id: created.id }));
      toast.success(`नयाँ डिजिटल फाइल (${created.file_no}) सफलतापूर्वक खोलियो!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'फाइल खोल्न सकिएन। फाइल नं. अद्वितीय हुनुपर्छ।');
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Movement (Dispatch / Forward) — supports creating file inline if none selected
  const submitMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      let targetFileId = dispatchForm.file_id;
      if (createFileInline || !targetFileId) {
        if (!newFileForm.subject.trim()) {
          toast.error('कृपया नयाँ फाइलको विषय लेख्नुहोस् वा अवस्थित फाइल छान्नुहोस्।');
          return;
        }
        const createdFile = await api.post<EOfficeFileItem>('/e-office/files/', {
          file_no: newFileForm.file_no || `FILE-${Date.now().toString().slice(-6)}`,
          subject: newFileForm.subject.trim(),
          classification: newFileForm.classification || 'General',
          created_by_branch: dispatchForm.from_branch || newFileForm.created_by_branch,
          current_branch: dispatchForm.from_branch || newFileForm.created_by_branch,
          current_owner_id: dispatchForm.from_employee_id,
          status: 'Open',
        });
        targetFileId = createdFile.id;
      }

      await api.post('/e-office/movements/', {
        ...dispatchForm,
        file_id: targetFileId,
      });

      setShowDispatchModal(false);
      setCreateFileInline(false);
      setNewFileForm((prev) => ({ ...prev, subject: '' }));
      setDispatchForm((prev) => ({ ...prev, remarks: '', file_id: targetFileId }));
      await Promise.all([fetchDirectoryAndFiles(), fetchData(), fetchStats()]);
      toast.success(`फाइल सफलतापूर्वक ${dispatchForm.to_branch || 'सम्बन्धित शाखा'} मा चालचलन गरियो!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'फाइल चालचलन गर्न त्रुटि भयो।');
    } finally {
      setSubmitting(false);
    }
  };

  // Acknowledge / Receive movement in target branch
  const handleAcknowledgeMovement = async (movementId: string) => {
    try {
      await api.post(`/e-office/movements/${movementId}/acknowledge`);
      await Promise.all([fetchDirectoryAndFiles(), fetchData()]);
      toast.success('फाइल बुझिलिइएको पुष्टि भयो।');
    } catch {
      toast.error('बुझिलिने स्थिति अद्यावधिक गर्न सकिएन।');
    }
  };

  // Submit Digital Signature
  const handleSignDocument = async (docId: string, docType = 'TIPPANI') => {
    try {
      const signerLabel = currentEmp?.label || currentUserDisplay || 'प्रमुख प्रशासकीय अधिकृत';
      await api.post('/e-office/signatures/', {
        document_id: docId,
        document_type: docType,
        signed_by: signerLabel,
      });
      await Promise.all([fetchData(), fetchStats()]);
      toast.success('कागजातमा डिजिटल हस्ताक्षर सफलतापूर्वक प्रमाणित गरियो!');
    } catch {
      toast.error('डिजिटल हस्ताक्षर गर्न त्रुटि भयो।');
    }
  };

  // Verify Signature
  const handleVerify = async (docId: string) => {
    try {
      const data = await api.get<any>(`/e-office/signatures/verify/${docId}`);
      setShowVerifyModal(data);
    } catch {
      toast.error('हस्ताक्षर प्रमाणीकरण जाँच गर्न सकिएन।');
    }
  };

  // Submit Tippani
  const submitTippani = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.post('/e-office/tippani/', {
        file_id: tippaniForm.file_id || undefined,
        subject: tippaniForm.subject.trim(),
        content_text: tippaniForm.content_text.trim(),
        initiated_by: tippaniForm.initiated_by || currentEmp?.label || currentUserDisplay,
      });
      setShowTippaniModal(false);
      setTippaniForm({
        file_id: '',
        subject: '',
        content_text: '',
        initiated_by: currentEmp?.label || currentUserDisplay,
      });
      await Promise.all([fetchDirectoryAndFiles(), fetchData(), fetchStats()]);
      toast.success('टिप्पणी सफलतापूर्वक उठाइयो!');
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'टिप्पणी सिर्जना गर्दा समस्या आयो।');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered Lists
  const filteredMovements = useMemo(() => {
    if (!searchTerm.trim()) return movements;
    const s = searchTerm.trim().toLowerCase();
    return movements.filter(
      (m) =>
        (m.file_no && m.file_no.toLowerCase().includes(s)) ||
        (m.file_subject && m.file_subject.toLowerCase().includes(s)) ||
        (m.from_employee_id && m.from_employee_id.toLowerCase().includes(s)) ||
        (m.to_employee_id && m.to_employee_id.toLowerCase().includes(s)) ||
        (m.from_branch && m.from_branch.toLowerCase().includes(s)) ||
        (m.to_branch && m.to_branch.toLowerCase().includes(s)) ||
        (m.remarks && m.remarks.toLowerCase().includes(s))
    );
  }, [movements, searchTerm]);

  const filteredBranchFiles = useMemo(() => {
    return files.filter((f) => {
      if (selectedBranchFilter !== 'all') {
        const sel = selectedBranchFilter.toLowerCase();
        const cur = (f.current_branch || f.created_by_branch || '').toLowerCase();
        const orig = (f.created_by_branch || '').toLowerCase();
        if (!cur.includes(sel) && !sel.includes(cur) && !orig.includes(sel) && !sel.includes(orig)) {
          return false;
        }
      }
      if (!searchTerm.trim()) return true;
      const s = searchTerm.trim().toLowerCase();
      return (
        (f.file_no || '').toLowerCase().includes(s) ||
        (f.subject || '').toLowerCase().includes(s) ||
        (f.current_owner_id || '').toLowerCase().includes(s)
      );
    });
  }, [files, selectedBranchFilter, searchTerm]);

  const filteredTippanis = useMemo(() => {
    if (!searchTerm.trim()) return tippanis;
    const s = searchTerm.trim().toLowerCase();
    return tippanis.filter(
      (t) =>
        (t.tippani_no || '').toLowerCase().includes(s) ||
        (t.subject || '').toLowerCase().includes(s) ||
        (t.initiated_by || '').toLowerCase().includes(s)
    );
  }, [tippanis, searchTerm]);

  const filteredSignatures = useMemo(() => {
    if (!searchTerm.trim()) return signatures;
    const s = searchTerm.trim().toLowerCase();
    return signatures.filter(
      (sig) =>
        (sig.document_id || '').toLowerCase().includes(s) ||
        (sig.signed_by || '').toLowerCase().includes(s) ||
        (sig.document_type || '').toLowerCase().includes(s)
    );
  }, [signatures, searchTerm]);

  // Dedicated Pagination per tab
  const movementPagination = usePagination(filteredMovements, 20, `${selectedBranchFilter}-${searchTerm}`);
  const branchFilePagination = usePagination(filteredBranchFiles, 20, `${selectedBranchFilter}-${searchTerm}`);
  const tippaniPagination = usePagination(filteredTippanis, 20, searchTerm);
  const signaturePagination = usePagination(filteredSignatures, 20, searchTerm);

  const tabs: { key: SubTabKey; label: string; icon: React.ReactNode; count: number }[] = [
    {
      key: 'movements',
      label: 'फाइल चालचलन ट्र्याकर',
      icon: <Send size={15} />,
      count: stats?.totalMovements ?? movements.length,
    },
    {
      key: 'branches',
      label: 'शाखागत फाइल डेस्क',
      icon: <Building2 size={15} />,
      count: branches.length,
    },
    {
      key: 'tippani',
      label: 'टिप्पणी तथा निर्णय',
      icon: <FileText size={15} />,
      count: stats?.totalTippani ?? tippanis.length,
    },
    {
      key: 'signatures',
      label: 'डिजिटल हस्ताक्षर लग',
      icon: <ShieldCheck size={15} />,
      count: stats?.totalDigitalSignatures ?? signatures.length,
    },
  ];

  return (
    <div className="eoffice-container">
      {/* Golden Staff Workspace Header — Design System v2 (No Card Soup) */}
      <header className="eoffice-page-head">
        <div className="eoffice-page-title-wrap">
          <h1 className="eoffice-page-title">
            एकीकृत ई-अफिस तथा फाइल चालचलन
          </h1>
          <p className="eoffice-page-sub">
            {palikaName} — कागजरहित प्रशासन, टिप्पणी निर्णय र शाखागत फाइल ट्र्याकिङ
          </p>
        </div>

        <div className="eoffice-hero-actions">
          <button
            type="button"
            className="eoffice-btn eoffice-btn--secondary"
            onClick={() => {
              fetchDirectoryAndFiles();
              fetchStats();
              fetchData();
            }}
          >
            <RefreshCw size={14} /> ताजा गर्नुहोस्
          </button>

          {(activeTab === 'movements' || activeTab === 'branches') && (
            <>
              <button
                type="button"
                className="eoffice-btn eoffice-btn--secondary"
                onClick={() => setShowNewFileModal(true)}
              >
                <Plus size={15} /> नयाँ फाइल
              </button>
              <button
                type="button"
                className="eoffice-btn eoffice-btn--primary eoffice-btn-primary-full"
                onClick={() => {
                  setCreateFileInline(files.length === 0);
                  setShowDispatchModal(true);
                }}
              >
                <Send size={15} /> फाइल चालचलन
              </button>
            </>
          )}

          {activeTab === 'tippani' && (
            <button
              type="button"
              className="eoffice-btn eoffice-btn--primary eoffice-btn-primary-full"
              onClick={() => setShowTippaniModal(true)}
            >
              <Plus size={15} /> नयाँ टिप्पणी
            </button>
          )}
        </div>
      </header>

      {/* Unified Hairline 4-Cell KPI Strip (Zero Rainbow Borders) */}
      <div className="eoffice-kpi-strip" role="group" aria-label="ई-अफिस सारांश">
        <button
          type="button"
          onClick={() => setActiveTab('branches')}
          className={`eoffice-kpi-cell${activeTab === 'branches' ? ' is-active' : ''}`}
        >
          <div className="eoffice-kpi-label">कुल डिजिटल फाइल</div>
          <div className="eoffice-kpi-val">
            {toNepaliDigits(stats?.totalFiles ?? 0)}{' '}
            <span className="eoffice-kpi-unit">फाइल</span>
          </div>
          <div className="eoffice-kpi-meta">
            सक्रिय: {toNepaliDigits(stats?.openFiles ?? 0)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          className={`eoffice-kpi-cell${activeTab === 'movements' ? ' is-active' : ''}`}
        >
          <div className="eoffice-kpi-label">फाइल चालचलन</div>
          <div className="eoffice-kpi-val">
            {toNepaliDigits(stats?.totalMovements ?? 0)}{' '}
            <span className="eoffice-kpi-unit">पटक</span>
          </div>
          <div className="eoffice-kpi-meta">शाखागत हस्तान्तरण</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tippani')}
          className={`eoffice-kpi-cell${activeTab === 'tippani' ? ' is-active' : ''}`}
        >
          <div className="eoffice-kpi-label">टिप्पणी तथा निर्णय</div>
          <div className="eoffice-kpi-val">
            {toNepaliDigits(stats?.totalTippani ?? 0)}{' '}
            <span className="eoffice-kpi-unit">वटा</span>
          </div>
          <div className="eoffice-kpi-meta">
            स्वीकृत: {toNepaliDigits(stats?.approvedTippani ?? 0)} • विचाराधीन: {toNepaliDigits(stats?.pendingTippani ?? 0)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('signatures')}
          className={`eoffice-kpi-cell${activeTab === 'signatures' ? ' is-active' : ''}`}
        >
          <div className="eoffice-kpi-label">डिजिटल हस्ताक्षर</div>
          <div className="eoffice-kpi-val">
            {toNepaliDigits(stats?.totalDigitalSignatures ?? 0)}{' '}
            <span className="eoffice-kpi-unit">सहि</span>
          </div>
          <div className="eoffice-kpi-meta">SHA-256 प्रमाणीकरण</div>
        </button>
      </div>

      {/* Flat Official 4-Tab Strip + Dynamic Branch Filter Toolbar */}
      <div className="eoffice-tabs-shell">
        <div className="eoffice-tabs-grid">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSearchTerm('');
                }}
                className={`eoffice-tab-btn ${isActive ? 'active' : ''}`}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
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
                    fontSize: '12px',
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

        {/* Dedicated Branch Filter Bar (Shown on Movements / Branch Desk) */}
        {(activeTab === 'movements' || activeTab === 'branches') && (
          <div
            style={{
              padding: '11px 16px',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 360px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#19478C',
                  whiteSpace: 'nowrap',
                }}
              >
                <Building2 size={16} color="#2460B9" /> सम्बन्धित शाखा:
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
              सक्रिय फाइल: <strong style={{ color: '#19478C' }}>{files.length}</strong> • कुल चालचलन:{' '}
              <strong style={{ color: '#19478C' }}>{movements.length}</strong>
            </div>
          </div>
        )}
      </div>

      {activeTab === 'movements' && (
        <EOfficeMovementsTab
          loading={loading}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filteredMovements={filteredMovements}
          movementPagination={movementPagination}
          onAcknowledge={handleAcknowledgeMovement}
        />
      )}

      {activeTab === 'branches' && (
        <EOfficeBranchesTab
          branchSummary={branchSummary}
          selectedBranchFilter={selectedBranchFilter}
          onSelectBranchFilter={handleSelectBranchFilter}
          filteredBranchFiles={filteredBranchFiles}
          branchFilePagination={branchFilePagination}
          onDispatchFromSelectedBranch={() => {
            const targetB = selectedBranchFilter !== 'all' ? selectedBranchFilter : branches[0]?.name || '';
            setDispatchForm((prev) => ({
              ...prev,
              from_branch: targetB,
              from_employee_id: getBranchDefaultRecipient(targetB, employees, branches) || prev.from_employee_id,
            }));
            setCreateFileInline(files.length === 0);
            setShowDispatchModal(true);
          }}
          onForwardFile={(f) => {
            setCreateFileInline(false);
            setDispatchForm((prev) => ({
              ...prev,
              file_id: f.id,
              from_branch: f.current_branch || f.created_by_branch || prev.from_branch,
              from_employee_id: f.current_owner_id || prev.from_employee_id,
            }));
            setShowDispatchModal(true);
          }}
        />
      )}

      {activeTab === 'tippani' && (
        <EOfficeTippaniTab
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filteredTippanis={filteredTippanis}
          tippaniPagination={tippaniPagination}
          onSign={(id) => handleSignDocument(id, 'TIPPANI')}
          onVerify={handleVerify}
          onOpenPrint={handleOpenTippaniPrint}
        />
      )}

      {activeTab === 'signatures' && (
        <EOfficeSignaturesTab
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filteredSignatures={filteredSignatures}
          signaturePagination={signaturePagination}
          onVerify={handleVerify}
        />
      )}

      <EOfficeModals
        palikaName={palikaName}
        files={files}
        branches={branches}
        employees={employees}
        submitting={submitting}
        getBranchDefaultRecipient={getBranchDefaultRecipient}
        showDispatchModal={showDispatchModal}
        setShowDispatchModal={setShowDispatchModal}
        createFileInline={createFileInline}
        setCreateFileInline={setCreateFileInline}
        dispatchForm={dispatchForm}
        setDispatchForm={setDispatchForm}
        newFileForm={newFileForm}
        setNewFileForm={setNewFileForm}
        onSubmitMovement={submitMovement}
        showNewFileModal={showNewFileModal}
        setShowNewFileModal={setShowNewFileModal}
        onSubmitNewFile={submitNewFile}
        showVerifyModal={showVerifyModal}
        setShowVerifyModal={setShowVerifyModal}
        showTippaniModal={showTippaniModal}
        setShowTippaniModal={setShowTippaniModal}
        tippaniForm={tippaniForm}
        setTippaniForm={setTippaniForm}
        onSubmitTippani={submitTippani}
        printTippani={printTippani}
        setPrintTippani={setPrintTippani}
        printQrUrl={printQrUrl}
      />
    </div>
  );
}

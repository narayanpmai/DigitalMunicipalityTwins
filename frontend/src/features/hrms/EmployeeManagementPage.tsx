import React, { lazy, Suspense, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, apiClient, isPanchpokhariTenant } from '../../api/client';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useTenant } from '../../context/TenantContext';
import {
  Users,
  Search,
  Plus,
  Phone,
  Calendar,
  CheckCircle,
  Building,
  Upload,
  Trash2,
  Shield,
  Send,
  FileCheck,
  Download,
  Info,
  Edit,
  LayoutGrid,
  Table as TableIcon,
  BadgeCheck,
  RefreshCw,
  FileSpreadsheet,
  Award,
} from 'lucide-react';
import { exportEmployeesData } from '../../utils/exportUtils';
import { branchesApi, Branch } from '../../api/branches';
import { Pagination } from '../../components/common/Pagination';

const StaffPerformanceEvaluationPanel = lazy(() =>
  import('./components/StaffPerformanceEvaluationPanel').then((m) => ({
    default: m.StaffPerformanceEvaluationPanel,
  })),
);
import { usePagination } from '../../hooks/usePagination';

const EmployeeModals = lazy(() =>
  import('./components/EmployeeModals').then((m) => ({
    default: m.EmployeeModals,
  }))
);

export interface EmployeeDocument {
  id: string;
  title: string;
  type: string; // appointment_letter, ramana_patra, citizenship, academic, tor, training, property_return, other
  fileName: string;
  fileUrl: string;
  fileSize?: string;
  uploadedAtBs?: string;
  remarks?: string;
}

export interface Employee {
  id: string;
  employeeId: string;
  fullName: string;
  department: string;
  designation: string;
  employmentType: string;
  contactPhone: string;
  email: string;
  joinDateBs: string;
  status: string;
  photoUrl?: string;
  displayOrder?: number;
  isDepartmentHead?: boolean;
  isInformationOfficer?: boolean;
  isGrievanceOfficer?: boolean;

  // Personal Details
  citizenshipNo?: string;
  nationalIdNo?: string;
  dobBs?: string;
  gender?: string;
  bloodGroup?: string;
  permanentAddress?: string;
  temporaryAddress?: string;
  emergencyContact?: string;

  // Service & Post
  levelGrade?: string;
  serviceGroup?: string;
  branchCode?: string;

  // TOR
  employeeTor?: string;
  branchTor?: string;

  // Appointment
  appointmentDateBs?: string;
  appointmentLetterUrl?: string;
  appointmentLetterName?: string;

  // Transfer & Ramana
  serviceStatus?: string;
  transferTargetType?: string;
  transferTargetProvince?: string;
  transferTargetDistrict?: string;
  transferTargetPalika?: string;
  transferDateBs?: string;
  transferDecisionNo?: string;
  ramanaDateBs?: string;
  ramanaLetterUrl?: string;
  ramanaLetterName?: string;

  // Documents
  documents?: EmployeeDocument[];
}

export const EmployeeManagementPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const { tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [hrmsSection, setHrmsSection] = useState<'registry' | 'performance'>('registry');
  const [evalTargetEmployeeId, setEvalTargetEmployeeId] = useState<string | null>(null);

  // Lazy Modal States
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncStaff = async () => {
    const ok = await confirm({
      title: 'मुख्य पोर्टलबाट कर्मचारी सिंक',
      message: 'के तपाईं मुख्य पोर्टलका कर्मचारी विवरण (तस्बिर सहित) डेटाबेसमा अद्यावधिक/सिंक गर्न चाहनुहुन्छ?',
      confirmText: 'सिंक गर्नुहोस्',
      tone: 'primary',
    });
    if (!ok) return;
    setIsSyncing(true);
    try {
      const res = await api.post<any>('/employees/sync-from-old-portal', {});
      toast.success(res?.message || 'मुख्य पोर्टलबाट कर्मचारीहरू सफलतापूर्वक सिंक गरियो।');
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || e?.message || 'सिंक असफल भयो।');
    } finally {
      setIsSyncing(false);
    }
  };

  const [showImportModal, setShowImportModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState<{ open: boolean; employee: Employee | null }>({ open: false, employee: null });

  // Fetch Employees
  const { data: employees = [], isLoading } = useQuery<Employee[]>({
    queryKey: ['employees'],
    queryFn: async () => api.get<Employee[]>('/employees'),
  });

  // Fetch Branches for dynamic branch selection and TOR auto-population
  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ['branches'],
    queryFn: () => branchesApi.getAll(),
  });

  const handleOpenCreate = () => {
    setEditingEmployee(null);
    setShowFormModal(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setShowFormModal(true);
  };

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/employees/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      toast.success('कर्मचारी विवरण हटाइयो।');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'कर्मचारी विवरण हटाउन सकिएन।');
    }
  });

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: 'कर्मचारी अभिलेख हटाउनुहोस्',
      message: 'के तपाईं यो कर्मचारीको सम्पूर्ण अभिलेख हटाउन निश्चित हुनुहुन्छ?',
      confirmText: 'हटाउनुहोस्',
      tone: 'danger',
    });
    if (ok) {
      deleteMutation.mutate(id);
    }
  };

  // Filtered employees
  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      (emp.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.employeeId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.designation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.citizenshipNo || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = departmentFilter === 'all' || emp.department === departmentFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'transferred' && (emp.serviceStatus || '').includes('सरुवा')) ||
      (statusFilter === 'active' && !(emp.serviceStatus || '').includes('सरुवा'));
    return matchesSearch && matchesDept && matchesStatus;
  }).sort((a, b) => (a.displayOrder ?? 100) - (b.displayOrder ?? 100));

  const employeePagination = usePagination(
    filteredEmployees,
    20,
    `${searchTerm}-${departmentFilter}-${statusFilter}-${viewMode}`
  );

  const priorityMutation = useMutation({
    mutationFn: ({ id, displayOrder }: { id: string; displayOrder: number }) =>
      apiClient.patch(`/employees/${id}/priority`, { displayOrder }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'पदक्रम अद्यावधिक गर्न सकिएन।');
    },
  });

  const allDepts = Array.from(new Set([
    ...branches.map(b => b.name),
    ...employees.map(e => e.department),
  ])).filter(Boolean);

  const getServiceStatusBadge = (emp: Employee) => {
    const s = emp.serviceStatus || 'कार्यरत (Active)';
    if (s.includes('सरुवा')) {
      return {
        bg: '#fef2f2',
        text: '#dc2626',
        border: '#fecaca',
        label: `सरुवा भएको (${emp.transferTargetPalika || 'अन्य निकाय'})`,
        icon: <Send size={13} color="#dc2626" />,
      };
    }
    if (s.includes('काज')) {
      return {
        bg: '#eff6ff',
        text: '#2563eb',
        border: '#bfdbfe',
        label: 'काजमा',
        icon: <Building size={13} color="#2563eb" />,
      };
    }
    return {
      bg: '#f0fdf4',
      text: '#16a34a',
      border: '#bbf7d0',
      label: 'कार्यरत (Active)',
      icon: <CheckCircle size={13} color="#16a34a" />,
    };
  };

  const getPhotoSrc = (url?: string) => {
    if (!url) return null;
    return url;
  };


  return (
    <div style={{ width: '100%', boxSizing: 'border-box', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ background: '#eff6ff', width: '44px', height: '44px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #bfdbfe' }}>
              <Users size={26} color="#0284c7" />
            </div>
            कर्मचारी अभिलेख तथा व्यक्तिगत विवरण (HRMS)
          </h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.95rem' }}>
            कर्मचारीको व्यक्तिगत विवरण, व्यक्तिगत TOR, शाखाको TOR, नियुक्ति/रमना पत्र तथा कागजात व्यवस्थापन।
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => exportEmployeesData(filteredEmployees, 'xlsx')}
            style={{
              padding: '0.8rem 1.3rem',
              background: '#10b981',
              color: '#ffffff',
              borderRadius: '10px',
              border: '1px solid #059669',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 10px rgba(16, 185, 129, 0.25)',
              transition: 'all 0.2s',
            }}
            title="हालको खोज/फिल्टर अनुसार कर्मचारी लगत एक्सेल (.xlsx) मा डाउनलोड गर्नुहोस्"
          >
            <FileSpreadsheet size={18} /> एक्सेल (.xlsx) निर्यात
          </button>

          <button
            onClick={() => exportEmployeesData(filteredEmployees, 'csv')}
            style={{
              padding: '0.8rem 1.1rem',
              background: '#f8fafc',
              color: '#334155',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontWeight: 600,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.2s',
            }}
            title="CSV ढाँचामा डाउनलोड गर्नुहोस्"
          >
            <Download size={16} /> CSV
          </button>

          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            style={{
              padding: '0.8rem 1.25rem',
              background: '#EFF6FF',
              color: '#1E40AF',
              borderRadius: '10px',
              border: '1.5px solid #93C5FD',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.2s',
            }}
            title="Excel (.xlsx), CSV वा Attendance Report (sheet001.htm) बाट कर्मचारी आयात गर्नुहोस्"
          >
            <Upload size={17} /> Excel / Attendance आयात
          </button>

          {isPanchpokhari && (
          <button
            onClick={handleSyncStaff}
            disabled={isSyncing}
            style={{
              padding: '0.8rem 1.3rem',
              background: '#ffffff',
              color: '#0284c7',
              borderRadius: '10px',
              border: '1.5px solid #0284c7',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: isSyncing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              transition: 'all 0.2s',
            }}
            title="पालिकाको पुरानो आधिकारिक पोर्टल (old.panchpokharithangpalmun.gov.np) बाट कर्मचारी सिङ्क गर्नुहोस्"
          >
            <RefreshCw size={17} className={isSyncing ? 'animate-spin' : ''} />
            {isSyncing ? 'सिङ्क हुँदैछ...' : 'वेबसाइटबाट कर्मचारी सिङ्क'}
          </button>
          )}

          <button
            onClick={handleOpenCreate}
            style={{
              padding: '0.8rem 1.6rem',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#fff',
              borderRadius: '10px',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 14px rgba(2, 132, 199, 0.3)',
              transition: 'all 0.2s',
            }}
          >
            <Plus size={20} /> नयाँ कर्मचारी दर्ता फारम
          </button>
        </div>
      </div>

      {/* Top Section Switcher: Employee Registry vs Staff Performance Evaluation */}
      <div
        style={{
          display: 'flex',
          gap: '0.6rem',
          marginBottom: '1.5rem',
          background: '#F1F5F9',
          padding: '0.4rem',
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          width: 'fit-content',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setHrmsSection('registry')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.6rem 1.15rem',
            borderRadius: '9px',
            border: 'none',
            background: hrmsSection === 'registry' ? '#FFFFFF' : 'transparent',
            color: hrmsSection === 'registry' ? '#0284C7' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            boxShadow: hrmsSection === 'registry' ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none',
          }}
        >
          <Users size={17} /> कर्मचारी अभिलेख ({employees.length})
        </button>
        <button
          type="button"
          onClick={() => setHrmsSection('performance')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.6rem 1.15rem',
            borderRadius: '9px',
            border: 'none',
            background: hrmsSection === 'performance' ? '#FFFFFF' : 'transparent',
            color: hrmsSection === 'performance' ? '#0F4C81' : '#475569',
            fontWeight: 800,
            fontSize: '0.88rem',
            cursor: 'pointer',
            boxShadow: hrmsSection === 'performance' ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none',
          }}
        >
          <Award size={17} /> कार्यसम्पादन मूल्याङ्कन (७-दिने SLA • हाजिरी/पोशाक/आचरण • CAO)
        </button>
      </div>

      {hrmsSection === 'performance' ? (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <StaffPerformanceEvaluationPanel
            branches={allDepts}
            preselectedEmployeeId={evalTargetEmployeeId}
            onClearPreselectedEmployee={() => setEvalTargetEmployeeId(null)}
          />
        </Suspense>
      ) : (
        <>
      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ background: '#fff', padding: '1.4rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.03)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#0284c7' }} />
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>जम्मा कर्मचारी संख्या</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>{employees.length} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#64748b' }}>जना</span></div>
        </div>

        <div style={{ background: '#fff', padding: '1.4rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.03)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#16a34a' }} />
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#16a34a' }}>कार्यरत कर्मचारी</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#16a34a', marginTop: '0.35rem' }}>
            {employees.filter(e => !(e.serviceStatus || '').includes('सरुवा')).length} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#16a34a' }}>जना</span>
          </div>
        </div>

        <div style={{ background: '#fff', padding: '1.4rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.03)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#dc2626' }} />
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#dc2626' }}>सरुवा / रमना भएका</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#dc2626', marginTop: '0.35rem' }}>
            {employees.filter(e => (e.serviceStatus || '').includes('सरुवा')).length} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#dc2626' }}>जना</span>
          </div>
        </div>

        <div style={{ background: '#fff', padding: '1.4rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.03)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: '#8b5cf6' }} />
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#8b5cf6' }}>शाखा प्रमुखहरू (Dept Heads)</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#8b5cf6', marginTop: '0.35rem' }}>
            {employees.filter(e => e.isDepartmentHead).length} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#8b5cf6' }}>जना</span>
          </div>
        </div>
      </div>

      {/* Filters & View Switcher Bar */}
      <div style={{ background: '#fff', padding: '1.1rem 1.4rem', borderRadius: '14px', border: '1px solid #e2e8f0', marginBottom: '1.75rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', gap: '1rem', flex: '1 1 500px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 260px', position: 'relative' }}>
            <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="नाम, पद, नागरिकता वा कर्मचारी संकेत नं. खोज्नुहोस्..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', padding: '0.7rem 1rem 0.7rem 2.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.92rem', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            style={{ padding: '0.7rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.92rem', outline: 'none', background: '#fff', fontWeight: 600, color: '#334155' }}
          >
            <option value="all">सबै शाखाहरू ({allDepts.length})</option>
            {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '0.7rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.92rem', outline: 'none', background: '#fff', fontWeight: 600, color: '#334155' }}
          >
            <option value="all">सबै सेवा स्थिति</option>
            <option value="active">कार्यरत मात्र</option>
            <option value="transferred">सरुवा भएका मात्र</option>
          </select>
        </div>

        {/* View Mode Switcher */}
        <div style={{ display: 'flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <button
            onClick={() => setViewMode('grid')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.85rem',
              borderRadius: '6px',
              border: 'none',
              background: viewMode === 'grid' ? '#fff' : 'transparent',
              color: viewMode === 'grid' ? '#0284c7' : '#64748b',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            <LayoutGrid size={16} /> कार्ड
          </button>
          <button
            onClick={() => setViewMode('table')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.85rem',
              borderRadius: '6px',
              border: 'none',
              background: viewMode === 'table' ? '#fff' : 'transparent',
              color: viewMode === 'table' ? '#0284c7' : '#64748b',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            <TableIcon size={16} /> तालिका
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#64748b' }}>कर्मचारी विवरण लोड हुँदैछ...</div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW */
        <div style={{ backgroundColor: '#fff', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
              <tr>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155', width: '92px', textAlign: 'center' }}>पदक्रम</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155', width: '70px', textAlign: 'center' }}>फोटो</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155' }}>संकेत नं.</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155' }}>नाम थर</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155' }}>पद तथा तह</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155' }}>शाखा / महाशाखा</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155' }}>सम्पर्क नम्बर</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155' }}>अवस्था</th>
                <th style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#334155', textAlign: 'right' }}>कार्य</th>
              </tr>
            </thead>
            <tbody>
              {employeePagination.paginatedItems.map((emp) => {
                const photoSrc = getPhotoSrc(emp.photoUrl);
                const badge = getServiceStatusBadge(emp);

                return (
                  <tr key={emp.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.15s' }}>
                    <td style={{ padding: '0.75rem 0.65rem', textAlign: 'center' }}>
                      <input
                        type="number"
                        min={1}
                        defaultValue={emp.displayOrder ?? 100}
                        key={`${emp.id}-${emp.displayOrder ?? 100}`}
                        title="पदक्रम / प्राथमिकता (१ = प्रमुख प्रशासकीय अधिकृत)"
                        onBlur={(e) => {
                          const v = Math.max(1, parseInt(e.target.value, 10) || 100);
                          if (v !== (emp.displayOrder ?? 100)) {
                            priorityMutation.mutate({ id: emp.id, displayOrder: v });
                          }
                        }}
                        style={{
                          width: '62px',
                          textAlign: 'center',
                          padding: '0.3rem 0.35rem',
                          borderRadius: '7px',
                          border: (emp.displayOrder ?? 100) === 1 ? '1.5px solid #2460B9' : '1px solid #cbd5e1',
                          backgroundColor: (emp.displayOrder ?? 100) === 1 ? '#EFF6FF' : '#ffffff',
                          color: (emp.displayOrder ?? 100) === 1 ? '#1E40AF' : '#0f172a',
                          fontWeight: 800,
                          fontSize: '0.84rem',
                        }}
                      />
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                      {photoSrc && (
                        <img
                          src={photoSrc}
                          alt={emp.fullName}
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = 'none';
                            const fallback = (e.currentTarget as HTMLElement).nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = 'flex';
                          }}
                          style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
                        />
                      )}
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '50%',
                          backgroundColor: '#e0f2fe',
                          display: photoSrc ? 'none' : 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.15rem',
                          fontWeight: 700,
                          color: '#0284c7',
                          margin: '0 auto',
                          border: '2px solid #bae6fd',
                        }}
                      >
                        {emp.fullName?.trim().charAt(0) || 'क'}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', color: '#64748b', fontSize: '0.85rem', fontWeight: 600 }}>
                      <span style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: '6px' }}>{emp.employeeId}</span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                      {emp.fullName}
                      {emp.isDepartmentHead && (
                        <span style={{ marginLeft: '6px', fontSize: '0.7rem', background: '#ede9fe', color: '#6d28d9', padding: '2px 6px', borderRadius: '10px' }}>शाखा प्रमुख</span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <div style={{ fontWeight: 600, color: '#0284c7', fontSize: '0.9rem' }}>{emp.designation}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{emp.levelGrade || '—'}</div>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', color: '#334155', fontSize: '0.88rem' }}>{emp.department}</td>
                    <td style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.88rem' }}>{emp.contactPhone || '—'}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '3px 9px', borderRadius: '12px', fontSize: '0.78rem', fontWeight: 700, background: badge.bg, color: badge.text, border: `1px solid ${badge.border}` }}>
                        {badge.icon} {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                      <button
                        title="कार्यसम्पादन मूल्याङ्कन (कासमु)"
                        onClick={() => {
                          setEvalTargetEmployeeId(emp.id);
                          setHrmsSection('performance');
                        }}
                        style={{ background: '#eff6ff', border: '1px solid #bfdbfe', cursor: 'pointer', color: '#1d4ed8', padding: '6px 9px', borderRadius: '6px', marginRight: '0.4rem', fontWeight: 700, fontSize: '0.78rem' }}
                      >
                        <Award size={13} style={{ display: 'inline', marginRight: '3px' }} /> कासमु
                      </button>
                      <button
                        title="सम्पादन गर्नुहोस्"
                        onClick={() => handleOpenEdit(emp)}
                        style={{ background: '#f0f9ff', border: '1px solid #bae6fd', cursor: 'pointer', color: '#0284c7', padding: '6px 10px', borderRadius: '6px', marginRight: '0.4rem', fontWeight: 600, fontSize: '0.8rem' }}
                      >
                        <Edit size={14} style={{ display: 'inline', marginRight: '4px' }} /> सम्पादन
                      </button>
                      <button
                        title="हटाउनुहोस्"
                        onClick={() => handleDelete(emp.id)}
                        style={{ background: '#fef2f2', border: '1px solid #fecaca', cursor: 'pointer', color: '#ef4444', padding: '6px 8px', borderRadius: '6px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>कुनै कर्मचारी विवरण भेटिएन।</td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination
            currentPage={employeePagination.currentPage}
            totalPages={employeePagination.totalPages}
            totalItems={employeePagination.totalItems}
            pageSize={employeePagination.pageSize}
            startIndex={employeePagination.startIndex}
            endIndex={employeePagination.endIndex}
            onPageChange={employeePagination.setCurrentPage}
            onPageSizeChange={employeePagination.setPageSize}
          />
        </div>
      ) : (
        /* GRID CARDS VIEW */
        <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
          {employeePagination.paginatedItems.map((emp) => {
            const badge = getServiceStatusBadge(emp);
            const docCount = emp.documents?.length || 0;
            const photoSrc = getPhotoSrc(emp.photoUrl);

            return (
              <div
                key={emp.id}
                style={{
                  background: '#fff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                }}
              >
                {/* Top header */}
                <div style={{ padding: '1.25rem 1.4rem', borderBottom: '1px solid #f1f5f9', background: '#fafbfc', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '0.9rem', alignItems: 'center' }}>
                    {photoSrc && (
                      <img
                        src={photoSrc}
                        alt={emp.fullName}
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                          const fallback = (e.currentTarget as HTMLElement).nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2px solid #e2e8f0',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                        }}
                      />
                    )}
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
                        display: photoSrc ? 'none' : 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#0284c7',
                        fontSize: '1.4rem',
                        fontWeight: 800,
                        border: '2px solid #bae6fd',
                      }}
                    >
                      {emp.fullName?.trim().charAt(0) || 'क'}
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 0.2rem 0', fontSize: '1.12rem', fontWeight: 800, color: '#0f172a' }}>
                        {emp.fullName}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: '#0284c7', fontWeight: 700 }}>
                        {emp.designation} {emp.levelGrade && `• ${emp.levelGrade}`}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: (emp.displayOrder ?? 100) === 1 ? '#2460B9' : '#EFF6FF',
                        color: (emp.displayOrder ?? 100) === 1 ? '#ffffff' : '#1E40AF',
                        border: '1px solid #BFDBFE',
                      }}
                      title="पदक्रम प्राथमिकता"
                    >
                      पदक्रम #{emp.displayOrder ?? 100}
                    </span>
                    <span style={{ fontSize: '0.73rem', fontWeight: 700, padding: '2px 8px', borderRadius: '8px', background: '#f1f5f9', color: '#475569' }}>
                      {emp.employeeId}
                    </span>
                  </div>
                </div>

                {/* Status & Badges */}
                <div style={{ padding: '0.75rem 1.4rem', background: '#fff', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', borderBottom: '1px solid #f8fafc' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '3px 10px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      background: badge.bg,
                      color: badge.text,
                      border: `1px solid ${badge.border}`,
                    }}
                  >
                    {badge.icon} {badge.label}
                  </div>
                  {emp.isDepartmentHead && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '3px 9px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: '#ede9fe', color: '#6d28d9' }}>
                      <BadgeCheck size={13} /> शाखा प्रमुख
                    </div>
                  )}
                  {emp.isInformationOfficer && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '3px 9px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: '#eff6ff', color: '#1d4ed8' }}>
                      📢 सूचना अधिकारी
                    </div>
                  )}
                  {emp.isGrievanceOfficer && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '3px 9px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 700, background: '#fef3c7', color: '#b45309' }}>
                      🛡️ गुनासो अधिकारी
                    </div>
                  )}
                </div>

                {/* Body Info */}
                <div style={{ padding: '1.1rem 1.4rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: '#334155' }}>
                    <Building size={16} color="#64748b" />
                    <strong>शाखा:</strong> <span style={{ color: '#0f172a' }}>{emp.department}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: '#334155' }}>
                    <Phone size={16} color="#64748b" />
                    <strong>सम्पर्क:</strong> <span>{emp.contactPhone || 'उपलब्ध छैन'}</span>
                  </div>
                  {emp.citizenshipNo && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem', color: '#475569' }}>
                      <Shield size={16} color="#64748b" />
                      <strong>नागरिकता:</strong> {emp.citizenshipNo}
                    </div>
                  )}
                  {emp.appointmentDateBs && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem', color: '#475569' }}>
                      <Calendar size={16} color="#64748b" />
                      <strong>नियुक्ति मिति:</strong> {emp.appointmentDateBs}
                    </div>
                  )}
                  {docCount > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#0284c7', background: '#f0f9ff', padding: '4px 10px', borderRadius: '6px', width: 'fit-content' }}>
                      <FileCheck size={14} /> <strong>कागजातहरू:</strong> {docCount} वटा सुरक्षित
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div style={{ background: '#f8fafc', padding: '0.85rem 1.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      onClick={() => handleOpenEdit(emp)}
                      style={{
                        background: '#fff',
                        border: '1px solid #cbd5e1',
                        padding: '0.45rem 0.85rem',
                        borderRadius: '8px',
                        color: '#0f172a',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                      }}
                    >
                      <Edit size={14} color="#0284c7" /> सम्पादन
                    </button>
                    <button
                      onClick={() => {
                        setEvalTargetEmployeeId(emp.id);
                        setHrmsSection('performance');
                      }}
                      style={{
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        padding: '0.45rem 0.75rem',
                        borderRadius: '8px',
                        color: '#1d4ed8',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Award size={14} /> कासमु
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => setShowRoleModal({ open: true, employee: emp })}
                      style={{ background: 'none', border: 'none', color: '#0284c7', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                    >
                      भूमिका
                    </button>
                    <button
                      onClick={() => handleDelete(emp.id)}
                      style={{ background: 'none', border: 'none', color: '#ef4444', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', padding: '2px 6px' }}
                    >
                      हटाउनुहोस्
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredEmployees.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem', background: '#fff', borderRadius: '16px', border: '1px dashed #cbd5e1', color: '#64748b' }}>
              कुनै कर्मचारी भेटिएन।
            </div>
          )}
        </div>
        <div style={{ marginTop: '1.25rem', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
          <Pagination
            currentPage={employeePagination.currentPage}
            totalPages={employeePagination.totalPages}
            totalItems={employeePagination.totalItems}
            pageSize={employeePagination.pageSize}
            startIndex={employeePagination.startIndex}
            endIndex={employeePagination.endIndex}
            onPageChange={employeePagination.setCurrentPage}
            onPageSizeChange={employeePagination.setPageSize}
          />
        </div>
        </>
      )}
        </>
      )}

      {(showFormModal || showRoleModal.open || showImportModal) && (
        <Suspense fallback={null}>
          <EmployeeModals
            branches={branches}
            showFormModal={showFormModal}
            editingEmployee={editingEmployee}
            onCloseFormModal={() => setShowFormModal(false)}
            showRoleModal={showRoleModal}
            onCloseRoleModal={() => setShowRoleModal({ open: false, employee: null })}
            showImportModal={showImportModal}
            onCloseImportModal={() => setShowImportModal(false)}
            getPhotoSrc={getPhotoSrc}
          />
        </Suspense>
      )}
      {confirmModal}
    </div>
  );
};

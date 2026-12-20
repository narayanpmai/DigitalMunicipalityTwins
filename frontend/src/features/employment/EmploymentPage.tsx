import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTenant } from '@/context/TenantContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { api } from '../../api/client';
import { usePagination } from '../../hooks/usePagination';
import {
  HardHat,
  Plus,
  Printer,
  CheckCircle,
  Users,
  Building,
  CreditCard,
  Clock,
  Briefcase,
  FileSpreadsheet,
  FolderGit2,
  DollarSign,
} from 'lucide-react';
import {
  SKILL_CATEGORIES,
  type AllocationFormState,
  type DemandFormState,
  type EmploymentSummary,
  type LabourDemand,
  type LogWorkFormState,
  type Project,
  type ProjectFormState,
  type WorkLog,
  type Worker,
  type WorkerFormState,
} from './employmentTypes';
import { EmploymentModals } from './EmploymentModals';
import {
  AttendanceTabPanel,
  DemandsTabPanel,
  PayrollTabPanel,
  ProjectsTabPanel,
  WorkersTabPanel,
} from './EmploymentTabPanels';

export const EmploymentPage: React.FC = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/app');
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  // Active Tab: workers | projects | attendance | payroll | demands
  const [activeTab, setActiveTab] = useState<'workers' | 'projects' | 'attendance' | 'payroll' | 'demands'>('workers');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('all');
  const [selectedWard, setSelectedWard] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Modals
  const [showAddWorkerModal, setShowAddWorkerModal] = useState(false);
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [showAddDemandModal, setShowAddDemandModal] = useState(false);
  const [showLogWorkModal, setShowLogWorkModal] = useState(false);
  const [allocateModalData, setAllocateModalData] = useState<Worker | null>(null);
  const [cardModalData, setCardModalData] = useState<Worker | null>(null);
  const [selectedWorkerForLog, setSelectedWorkerForLog] = useState<Worker | null>(null);

  // Forms
  const [workerForm, setWorkerForm] = useState({
    fullName: '',
    citizenshipNo: '',
    gender: 'पुरुष',
    phone: '',
    wardNumber: 1,
    tole: '',
    skillCategory: 'सामान्य निर्माण श्रमिक (General Construction)',
    skillLevel: 'सामान्य (Unskilled)',
    dailyWageRate: 850,
    guaranteedDaysAllocated: 100,
    bankName: 'नेपाल बैंक लि., भोताङ शाखा',
    bankAccountNo: '',
    pmepFiscalYear: '२०८१/०८२',
    notes: '',
  });

  const [projectForm, setProjectForm] = useState({
    title: '',
    ward_number: 1,
    tole_village: '',
    allocated_budget: 800000,
    target_person_days: 600,
    daily_wage_rate: 850,
    supervisor_name: '',
    supervisor_phone: '',
    status: 'सञ्चालनमा (In Progress)',
    fiscal_year: '२०८१/०८२',
    start_date_bs: '२०८१-०२-०१',
    end_date_bs: '२०८१-०५-३०',
  });

  const [demandForm, setDemandForm] = useState({
    employer_name: '',
    contact_person: '',
    contact_phone: '',
    ward_number: 1,
    skill_required: 'सामान्य निर्माण श्रमिक (General Construction)',
    required_count: 5,
    daily_wage_offered: 1000,
    work_duration_days: 30,
    status: 'माग दर्ता (Registered)',
  });

  const [logWorkForm, setLogWorkForm] = useState({
    days: 15,
    work_date_bs: '२०८१-०३-१५',
    remarks: 'कार्यस्थल हाजिरी अनुसार',
  });

  const [allocationForm, setAllocationForm] = useState({
    projectTitle: '',
    days: 30,
    dailyWageRate: 850,
  });

  // 1. Fetch Workers
  const { data: workers = [], isLoading: isWorkersLoading } = useQuery<Worker[]>({
    queryKey: ['employment-workers'],
    queryFn: async () => {
      const res: any = await api.get('/employment');
      return res.data || res || [];
    },
  });

  // 2. Fetch Summary
  const { data: summary } = useQuery<EmploymentSummary>({
    queryKey: ['employment-summary'],
    queryFn: async () => {
      const res: any = await api.get('/employment/summary');
      return res.data || res || {};
    },
  });

  // 3. Fetch Projects
  const { data: projects = [], isLoading: isProjectsLoading } = useQuery<Project[]>({
    queryKey: ['employment-projects'],
    queryFn: async () => {
      const res: any = await api.get('/employment/projects');
      return res.data || res || [];
    },
  });

  // 4. Fetch Work Logs
  const { data: workLogs = [], isLoading: isLogsLoading } = useQuery<WorkLog[]>({
    queryKey: ['employment-work-logs'],
    queryFn: async () => {
      const res: any = await api.get('/employment/work-logs');
      return res.data || res || [];
    },
  });

  // 5. Fetch Labour Demands
  const { data: demands = [], isLoading: isDemandsLoading } = useQuery<LabourDemand[]>({
    queryKey: ['employment-demands'],
    queryFn: async () => {
      const res: any = await api.get('/employment/demands');
      return res.data || res || [];
    },
  });

  // ── MUTATIONS ───────────────────────────────────────────────

  // Add Worker
  const createWorkerMutation = useMutation({
    mutationFn: async (data: any) => api.post('/employment', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-workers'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
      setShowAddWorkerModal(false);
      setWorkerForm({
        fullName: '',
        citizenshipNo: '',
        gender: 'पुरुष',
        phone: '',
        wardNumber: 1,
        tole: '',
        skillCategory: 'सामान्य निर्माण श्रमिक (General Construction)',
        skillLevel: 'सामान्य (Unskilled)',
        dailyWageRate: 850,
        guaranteedDaysAllocated: 100,
        bankName: 'नेपाल बैंक लि., भोताङ शाखा',
        bankAccountNo: '',
        pmepFiscalYear: '२०८१/०८२',
        notes: '',
      });
    },
  });

  // Allocate Worker
  const allocateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.put(`/employment/${id}/allocate`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-workers'] });
      queryClient.invalidateQueries({ queryKey: ['employment-projects'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
      setAllocateModalData(null);
    },
  });

  // Log Work Days
  const logWorkMutation = useMutation({
    mutationFn: async ({ id, days, work_date_bs, remarks }: { id: string; days: number; work_date_bs: string; remarks: string }) => {
      return api.put(`/employment/${id}/log-work?days=${days}&work_date_bs=${work_date_bs}&remarks=${encodeURIComponent(remarks)}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-workers'] });
      queryClient.invalidateQueries({ queryKey: ['employment-work-logs'] });
      queryClient.invalidateQueries({ queryKey: ['employment-projects'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
      setShowLogWorkModal(false);
      setSelectedWorkerForLog(null);
    },
  });

  // Disburse Work Log Payout
  const disburseMutation = useMutation({
    mutationFn: async (logId: string) => {
      return api.put(`/employment/work-logs/${logId}/disburse`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-work-logs'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
    },
  });

  // Add Project
  const createProjectMutation = useMutation({
    mutationFn: async (data: any) => api.post('/employment/projects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-projects'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
      setShowAddProjectModal(false);
    },
  });

  // Add Labour Demand
  const createDemandMutation = useMutation({
    mutationFn: async (data: any) => api.post('/employment/demands', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-demands'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
      setShowAddDemandModal(false);
    },
  });

  // Delete Worker
  const deleteWorkerMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/employment/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employment-workers'] });
      queryClient.invalidateQueries({ queryKey: ['employment-summary'] });
    },
  });

  // Client-Side Excel Export
  const handleExportClientExcel = async () => {
    const XLSX = await import('xlsx');
    const wsData = workers.map((w, idx) => ({
      'क्र.सं.': idx + 1,
      'श्रमिक संकेत नं': w.workerId || w.worker_id,
      'श्रमिकको नाम': w.fullName || w.full_name,
      'नागरिकता नं': w.citizenshipNo || w.citizenship_no || '-',
      'लिङ्ग': w.gender || 'पुरुष',
      'वडा नं': w.wardNumber || w.ward_number,
      'टोल / गाउँ': w.tole || w.toleVillage || w.tole_village || '-',
      'सम्पर्क फोन': w.phone || w.contactPhone || w.contact_phone || '-',
      'सीप वर्ग': w.skillCategory || w.skill_category,
      'दैनिक ज्याला दर (रु.)': w.dailyWageRate || w.daily_wage_rate || 850,
      'काम गरेको दिन': w.totalDaysWorked || w.total_days_worked || 0,
      'कुल भुक्तानी भएको ज्याला (रु.)': w.totalWagePaid || w.total_wage_paid || 0,
      'खटाइएको आयोजना': w.allocatedProject || w.allocated_project || 'खटाउन बाँकी',
      'बैंकको नाम': w.bankName || w.bank_name || '-',
      'बैंक खाता नं': w.bankAccountNo || w.bank_account_no || '-',
      'अवस्था': w.status || 'सूचीकृत'
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'श्रम_बैंक_श्रमिक_लगत');
    XLSX.writeFile(wb, `Paanchpokhari_Labour_Bank_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Filtered Workers
  const filteredWorkers = workers.filter((w) => {
    const name = (w.fullName || w.full_name || '').toLowerCase();
    const idStr = (w.workerId || w.worker_id || '').toLowerCase();
    const cit = (w.citizenshipNo || w.citizenship_no || '').toLowerCase();
    const phone = (w.phone || w.contactPhone || w.contact_phone || '').toLowerCase();
    const term = searchTerm.toLowerCase();

    const matchSearch = name.includes(term) || idStr.includes(term) || cit.includes(term) || phone.includes(term);
    const skill = w.skillCategory || w.skill_category || '';
    const matchSkill = selectedSkill === 'all' || skill === selectedSkill;
    const ward = w.wardNumber || w.ward_number || 1;
    const matchWard = selectedWard === 'all' || ward === Number(selectedWard);
    const st = w.status || '';
    const matchStatus = selectedStatus === 'all' || st.includes(selectedStatus);

    return matchSearch && matchSkill && matchWard && matchStatus;
  });

  const workerPagination = usePagination(
    filteredWorkers,
    20,
    `${searchTerm}-${selectedSkill}-${selectedWard}-${selectedStatus}`
  );

  return (
    <div style={{ padding: '1.5rem', minHeight: '100vh', background: '#f8fafc', color: '#0f172a' }}>
      
      {/* ── HEADER BANNER (Official Nepal Gov) ────────────────────── */}
      <div
        className="gov-hero-banner gov-hero-banner--navy"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
            <span style={{
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.28)',
              padding: '0.2rem 0.65rem',
              borderRadius: '20px',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.4px'
            }}>
              श्रम, रोजगार तथा सामाजिक सुरक्षा मन्त्रालय (MoLESS)
            </span>
          </div>

          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0 0 0.35rem 0', lineHeight: 1.25, color: '#ffffff' }}>
            रोजगार सेवा केन्द्र तथा स्थानीय श्रम बैंक (ESC & Labour Bank)
          </h1>
          <p style={{ margin: 0, opacity: 0.92, fontSize: '0.875rem', maxWidth: '820px', lineHeight: 1.5, color: '#DBEAFE' }}>
            रोजगारीको हकसम्बन्धी ऐन, २०७५ बमोजिम १०० दिने न्यूनतम रोजगारी प्रत्याभूति, सीपयुक्त स्थानीय श्रम बैंक र प्रत्यक्ष ज्याला भुक्तानी प्रणाली।
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => window.print()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.65rem 1.1rem',
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.28)',
              borderRadius: '8px',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              transition: 'all 0.2s'
            }}
          >
            <Printer size={16} /> भरपाई प्रिन्ट
          </button>

          {isAdmin && (
            <button
              onClick={handleExportClientExcel}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.65rem 1.1rem',
                background: '#15803D',
                border: '1px solid #166534',
                borderRadius: '8px',
                color: '#fff',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.85rem',
                transition: 'all 0.2s'
              }}
            >
              <FileSpreadsheet size={16} /> एक्सेल निर्यात (.xlsx)
            </button>
          )}

          <button
            onClick={() => setShowAddWorkerModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.65rem 1.2rem',
              background: '#DC143C',
              border: '1px solid #B91C1C',
              borderRadius: '8px',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.85rem',
              transition: 'all 0.2s'
            }}
          >
            <Plus size={16} /> नयाँ श्रमिक सूचीकरण
          </button>
        </div>
      </div>

      {/* ── KPI CARDS ────────────────────────────────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        {/* KPI 1 */}
        <div style={{
          background: '#fff',
          padding: '1.25rem',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>कुल सूचीकृत जनशक्ति</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#065f46', marginTop: '0.2rem' }}>
              {summary?.totalRegistered || workers.length || 0} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>जना</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600, marginTop: '0.15rem' }}>
              श्रम बैंकमा आवद्ध सीपयुक्त नागरिक
            </div>
          </div>
          <div style={{ background: '#ecfdf5', color: '#047857', padding: '0.85rem', borderRadius: '12px' }}>
            <Users size={26} />
          </div>
        </div>

        {/* KPI 2 */}
        <div style={{
          background: '#fff',
          padding: '1.25rem',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>आयोजनामा परिचालित श्रमिक</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1e40af', marginTop: '0.2rem' }}>
              {summary?.totalDeployed || 0} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>जना</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 600, marginTop: '0.15rem' }}>
              पूर्वाधार निर्माणमा खटिएका
            </div>
          </div>
          <div style={{ background: '#eff6ff', color: '#1e40af', padding: '0.85rem', borderRadius: '12px' }}>
            <HardHat size={26} />
          </div>
        </div>

        {/* KPI 3 */}
        <div style={{
          background: '#fff',
          padding: '1.25rem',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>१०० दिन रोजगारी सम्पन्न</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#16a34a', marginTop: '0.2rem' }}>
              {summary?.guaranteed100DaysCompleted || 0} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>जना</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: '0.15rem' }}>
              पूर्ण रोजगारी ग्यारेन्टी प्राप्त
            </div>
          </div>
          <div style={{ background: '#f0fdf4', color: '#16a34a', padding: '0.85rem', borderRadius: '12px' }}>
            <CheckCircle size={26} />
          </div>
        </div>

        {/* KPI 4 */}
        <div style={{
          background: '#fff',
          padding: '1.25rem',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>सिर्जना भएको श्रम-दिन</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706', marginTop: '0.2rem' }}>
              {summary?.totalPersonDaysGenerated || 0} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>दिन</span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 600, marginTop: '0.15rem' }}>
              ८ वटै वडामा मानव-दिन
            </div>
          </div>
          <div style={{ background: '#fffbeb', color: '#d97706', padding: '0.85rem', borderRadius: '12px' }}>
            <Clock size={26} />
          </div>
        </div>

        {/* KPI 5 */}
        <div style={{
          background: '#fff',
          padding: '1.25rem',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>कुल ज्याला भुक्तानी रकम</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f766e', marginTop: '0.2rem' }}>
              रु. {(summary?.totalWageDisbursedNPR || 0).toLocaleString('ne-NP')}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 600, marginTop: '0.15rem' }}>
              प्रत्यक्ष बैंक खाता निकासा
            </div>
          </div>
          <div style={{ background: '#f0fdfa', color: '#0f766e', padding: '0.85rem', borderRadius: '12px' }}>
            <CreditCard size={26} />
          </div>
        </div>
      </div>

      {/* ── Official Nepal Gov 5-Column Tabs ───────────────────────── */}
      <div className="gov-tab-dock gov-tab-dock--5" role="tablist" aria-label="रोजगार सेवा केन्द्र खण्डहरू" style={{ marginBottom: '1.5rem' }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'workers'}
          onClick={() => setActiveTab('workers')}
          className={`gov-tab-btn${activeTab === 'workers' ? ' active' : ''}`}
        >
          <Users size={16} />
          <span>स्थानीय श्रम बैंक ({workers.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'projects'}
          onClick={() => setActiveTab('projects')}
          className={`gov-tab-btn${activeTab === 'projects' ? ' active' : ''}`}
        >
          <FolderGit2 size={16} />
          <span>रोजगारी आयोजना ({projects.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'attendance'}
          onClick={() => setActiveTab('attendance')}
          className={`gov-tab-btn${activeTab === 'attendance' ? ' active' : ''}`}
        >
          <Clock size={16} />
          <span>कार्य दिन र हाजिरी ({workLogs.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'payroll'}
          onClick={() => setActiveTab('payroll')}
          className={`gov-tab-btn${activeTab === 'payroll' ? ' active' : ''}`}
        >
          <CreditCard size={16} />
          <span>ज्याला भुक्तानी भरपाई</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'demands'}
          onClick={() => setActiveTab('demands')}
          className={`gov-tab-btn${activeTab === 'demands' ? ' active' : ''}`}
        >
          <Briefcase size={16} />
          <span>श्रम माग र मिलान ({demands.length})</span>
        </button>
      </div>

      {/* ── TAB 1: WORKERS ── */}
      {activeTab === 'workers' && (
        <WorkersTabPanel
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedSkill={selectedSkill}
          setSelectedSkill={setSelectedSkill}
          selectedWard={selectedWard}
          setSelectedWard={setSelectedWard}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          isWorkersLoading={isWorkersLoading}
          filteredWorkers={filteredWorkers}
          workerPagination={workerPagination}
          onLogWork={(w) => {
            setSelectedWorkerForLog(w);
            setShowLogWorkModal(true);
          }}
          onAllocate={(w, form) => {
            setAllocateModalData(w);
            setAllocationForm(form);
          }}
          onOpenCard={setCardModalData}
          onDeleteWorker={async (w) => {
            if (
              await confirm({
                title: 'श्रमिक लगत हटाउने पुष्टि',
                message: `${w.fullName || w.full_name} को श्रमिक लगत मेटाउन निश्चित हुनुहुन्छ?`,
                tone: 'danger',
                confirmText: 'मेटाउनुहोस्',
              })
            ) {
              deleteWorkerMutation.mutate(w.id);
            }
          }}
        />
      )}

      {/* ── TAB 2: PMEP PROJECTS ── */}
      {activeTab === 'projects' && (
        <ProjectsTabPanel
          projects={projects}
          onOpenAddProject={() => setShowAddProjectModal(true)}
        />
      )}

      {/* ── TAB 3: WORK DAYS & ATTENDANCE LOG ── */}
      {activeTab === 'attendance' && (
        <AttendanceTabPanel
          workLogs={workLogs}
          isLogsLoading={isLogsLoading}
          onAddLog={() => {
            if (workers.length > 0) {
              setSelectedWorkerForLog(workers[0]);
              setShowLogWorkModal(true);
            }
          }}
          onDisburse={(logId) => disburseMutation.mutate(logId)}
        />
      )}

      {/* ── TAB 4: PAYROLL & DISBURSEMENT ── */}
      {activeTab === 'payroll' && <PayrollTabPanel workers={workers} />}

      {/* ── TAB 5: DEMANDS & MATCHING ── */}
      {activeTab === 'demands' && (
        <DemandsTabPanel
          demands={demands}
          onOpenAddDemand={() => setShowAddDemandModal(true)}
        />
      )}

      <EmploymentModals
        palikaName={palikaName}
        projects={projects}
        showAddWorkerModal={showAddWorkerModal}
        setShowAddWorkerModal={setShowAddWorkerModal}
        workerForm={workerForm}
        setWorkerForm={setWorkerForm}
        createWorkerMutation={createWorkerMutation}
        showLogWorkModal={showLogWorkModal}
        setShowLogWorkModal={setShowLogWorkModal}
        selectedWorkerForLog={selectedWorkerForLog}
        logWorkForm={logWorkForm}
        setLogWorkForm={setLogWorkForm}
        logWorkMutation={logWorkMutation}
        allocateModalData={allocateModalData}
        setAllocateModalData={setAllocateModalData}
        allocationForm={allocationForm}
        setAllocationForm={setAllocationForm}
        allocateMutation={allocateMutation}
        showAddProjectModal={showAddProjectModal}
        setShowAddProjectModal={setShowAddProjectModal}
        projectForm={projectForm}
        setProjectForm={setProjectForm}
        createProjectMutation={createProjectMutation}
        showAddDemandModal={showAddDemandModal}
        setShowAddDemandModal={setShowAddDemandModal}
        demandForm={demandForm}
        setDemandForm={setDemandForm}
        createDemandMutation={createDemandMutation}
        cardModalData={cardModalData}
        setCardModalData={setCardModalData}
      />
      {confirmModal}
    </div>
  );
};

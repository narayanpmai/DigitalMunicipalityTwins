import React, { Suspense, lazy, useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTenant } from '../../context/TenantContext';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import {
  Shield,
  Users,
  Layers,
  CheckCircle2,
  Plus,
  Activity,
  X,
  Edit2,
  Building2,
  ShieldCheck,
  FileText,
  Clock,
  Search,
  Check,
  UserCheck,
  HeartPulse,
  Database,
  FileSpreadsheet,
  CalendarRange,
} from 'lucide-react';
import { ROLE_DEFINITIONS } from '../super-admin/SuperAdminPage';
import { branchesApi, type Branch } from '../../api/branches';
import { usersApi, type User as ApiUser } from '../../api/users';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';

const UserActionModal = lazy(() =>
  import('./UserActionModal').then((m) => ({ default: m.UserActionModal }))
);
const SecurityAuditPage = lazy(() =>
  import('../security-audit/SecurityAuditPage').then((m) => ({ default: m.SecurityAuditPage }))
);
const BackupManagement = lazy(() =>
  import('./BackupManagement').then((m) => ({ default: m.BackupManagement }))
);
const DataExportCenter = lazy(() =>
  import('./DataExportCenter').then((m) => ({ default: m.DataExportCenter }))
);
const FiscalYearManagement = lazy(() =>
  import('./FiscalYearManagement').then((m) => ({ default: m.FiscalYearManagement }))
);
const AdminSecondaryTabs = lazy(() =>
  import('./AdminSecondaryTabs').then((m) => ({ default: m.AdminSecondaryTabs }))
);

type AdminTab = 'users' | 'wards' | 'branches' | 'rti' | 'audit' | 'permissions' | 'backup' | 'export' | 'fiscal-year';

const VALID_ADMIN_TABS: readonly AdminTab[] = [
  'users',
  'branches',
  'rti',
  'permissions',
  'wards',
  'audit',
  'backup',
  'export',
  'fiscal-year',
];

const normalizeAdminTab = (tab?: string | null): AdminTab | undefined =>
  tab && (VALID_ADMIN_TABS as readonly string[]).includes(tab) ? (tab as AdminTab) : undefined;

interface AdminTabItem {
  id: AdminTab;
  label: string;
  subtitle: string;
  accent: string;
  tint: string;
  icon: React.ReactNode;
}

const ADMIN_TAB_ROW_1: AdminTabItem[] = [
  {
    id: 'users',
    label: 'प्रयोगकर्ता तथा भूमिका',
    subtitle: 'Users & Roles',
    accent: '#2563eb',
    tint: '#eff6ff',
    icon: <Users size={18} />,
  },
  {
    id: 'branches',
    label: 'शाखा तथा महाशाखा',
    subtitle: 'Branches & Units',
    accent: '#4f46e5',
    tint: '#eef2ff',
    icon: <Building2 size={18} />,
  },
  {
    id: 'rti',
    label: 'सूचना माग (RTI अधिकारी)',
    subtitle: 'RTI Management',
    accent: '#0284c7',
    tint: '#e0f2fe',
    icon: <FileText size={18} />,
  },
  {
    id: 'permissions',
    label: 'अधिकार व्यवस्थापन',
    subtitle: 'Permissions Matrix',
    accent: '#7c3aed',
    tint: '#f3e8ff',
    icon: <ShieldCheck size={18} />,
  },
  {
    id: 'wards',
    label: 'वडा प्रोफाइल कन्फिगरेसन',
    subtitle: 'Ward Configuration',
    accent: '#d97706',
    tint: '#fef3c7',
    icon: <Layers size={18} />,
  },
];

const ADMIN_TAB_ROW_2: AdminTabItem[] = [
  {
    id: 'audit',
    label: 'अडिट तथा सुरक्षा लग',
    subtitle: 'Audit & Security Log',
    accent: '#0f766e',
    tint: '#ccfbf1',
    icon: <Activity size={18} />,
  },
  {
    id: 'backup',
    label: 'डाटाबेस ब्याकअप',
    subtitle: 'PostgreSQL Backup',
    accent: '#334155',
    tint: '#f1f5f9',
    icon: <Database size={18} />,
  },
  {
    id: 'export',
    label: 'डाटा निर्यात केन्द्र',
    subtitle: 'Data Export Center',
    accent: '#059669',
    tint: '#d1fae5',
    icon: <FileSpreadsheet size={18} />,
  },
  {
    id: 'fiscal-year',
    label: 'आर्थिक वर्ष व्यवस्थापन',
    subtitle: 'Fiscal Year Setup',
    accent: '#1d4ed8',
    tint: '#dbeafe',
    icon: <CalendarRange size={18} />,
  },
];

interface AdminConsolePageProps {
  defaultTab?: AdminTab;
}

export const AdminConsolePage: React.FC<AdminConsolePageProps> = ({ defaultTab }) => {
  const queryClient = useQueryClient();
  const { tenantId, settings } = useTenant();
  const { confirm, confirmModal } = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = normalizeAdminTab(searchParams.get('tab'));

  const [activeTab, setActiveTab] = useState<AdminTab>(
    urlTab || normalizeAdminTab(defaultTab) || 'users'
  );

  useEffect(() => {
    if (urlTab && urlTab !== activeTab) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const { data: realUsers = [], isLoading: isLoadingUsers } = useQuery<ApiUser[]>({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll(),
  });

  const toggleUserActiveMutation = useMutation({
    mutationFn: (id: string) => usersApi.toggleActive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: () => {
      toast.error('स्थिति परिवर्तन गर्न असफल भयो।');
    }
  });

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const handleOpenUserModal = (user?: any) => {
    setEditingUser(user || null);
    setUserModalOpen(true);
  };

  // User Management State & Category Filters
  const [userCategoryFilter, setUserCategoryFilter] = useState<'all' | 'pending' | 'health' | 'staff' | 'public'>('all');
  const [userSearchTerm, setUserSearchTerm] = useState('');

  const healthRoles = ['health_officer', 'medical_officer', 'lab_technician', 'pharmacist'];
  const pendingUsers = useMemo(() => realUsers.filter(u => !(u.isActive ?? (u as any).is_active)), [realUsers]);
  const healthUsers = useMemo(() => realUsers.filter(u => healthRoles.includes(u.role || '')), [realUsers]);
  const publicUsers = useMemo(() => realUsers.filter(u => u.role?.startsWith('public_')), [realUsers]);
  const staffUsers = useMemo(() => realUsers.filter(u => !u.role?.startsWith('public_') && !healthRoles.includes(u.role || '')), [realUsers]);

  const filteredUsers = useMemo(() => {
    return realUsers.filter(u => {
      const active = (u.isActive ?? (u as any).is_active) ?? true;
      if (userCategoryFilter === 'pending' && active) return false;
      if (userCategoryFilter === 'health' && !healthRoles.includes(u.role || '')) return false;
      if (userCategoryFilter === 'public' && !u.role?.startsWith('public_')) return false;
      if (userCategoryFilter === 'staff' && (u.role?.startsWith('public_') || healthRoles.includes(u.role || ''))) return false;

      if (userSearchTerm.trim()) {
        const q = userSearchTerm.toLowerCase();
        const matchName = (u.fullName || (u as any).full_name || '').toLowerCase().includes(q);
        const matchEmail = (u.email || '').toLowerCase().includes(q);
        const matchRole = (u.role || '').toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchRole) return false;
      }
      return true;
    });
  }, [realUsers, userCategoryFilter, userSearchTerm]);

  const userPagination = usePagination(filteredUsers, 20, `${userCategoryFilter}-${userSearchTerm}`);


  const { data: userModalBranches = [] } = useQuery<Branch[]>({
    queryKey: ['branches', 'all'],
    queryFn: () => branchesApi.getAll('all'),
    enabled: userModalOpen,
  });

  const handleSelectTab = (tabId: AdminTab) => {
    setActiveTab(tabId);
    setSearchParams(tabId === 'users' ? {} : { tab: tabId }, { replace: true });
  };

  const renderTabButton = (tab: AdminTabItem) => {
    const isActive = activeTab === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => handleSelectTab(tab.id)}
        className={`admin-tab-card ${isActive ? 'is-active' : ''}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          padding: '0.68rem 0.8rem',
          borderRadius: '11px',
          border: isActive ? `1.5px solid ${tab.accent}` : '1.5px solid #e2e8f0',
          background: isActive
            ? `linear-gradient(135deg, ${tab.accent} 0%, #19478C 145%)`
            : '#ffffff',
          color: isActive ? '#ffffff' : '#0f172a',
          cursor: 'pointer',
          textAlign: 'left',
          position: 'relative',
          minWidth: 0,
          transition: 'all 0.16s ease',
          boxShadow: isActive
            ? `0 6px 16px -4px ${tab.accent}55`
            : '0 1px 3px rgba(15, 23, 42, 0.04)',
        }}
      >
        <span
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '9px',
            backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : tab.tint,
            color: isActive ? '#ffffff' : tab.accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {tab.icon}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 700,
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {tab.label}
          </span>
          <span
            style={{
              display: 'block',
              fontSize: '0.69rem',
              fontWeight: 500,
              marginTop: '2px',
              opacity: isActive ? 0.88 : 0.65,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {tab.subtitle}
          </span>
        </span>
        {tab.id === 'users' && pendingUsers.length > 0 && (
          <span
            style={{
              backgroundColor: isActive ? '#ffffff' : '#ef4444',
              color: isActive ? '#dc2626' : '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: '999px',
              flexShrink: 0,
              boxShadow: '0 1px 4px rgba(239, 68, 68, 0.35)',
            }}
          >
            {pendingUsers.length} पेन्डिङ
          </span>
        )}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <style>{`
        .admin-tabs-shell {
          background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 0.75rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
        }
        .admin-tabs-row-5 {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 0.6rem;
        }
        .admin-tabs-row-4 {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 0.6rem;
        }
        .admin-tab-card:not(.is-active):hover {
          border-color: #94a3b8 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(15, 23, 42, 0.08) !important;
        }
        @media (max-width: 1180px) {
          .admin-tabs-row-5,
          .admin-tabs-row-4 {
            grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={24} color="var(--primary)" />
            <span>भूमिका, अधिकार तथा प्रशासनिक नियन्त्रण केन्द्र</span>
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            कर्मचारी भूमिका, शाखा र अधिकार व्यवस्थापन, वडा कन्फिगरेसन, सुरक्षा अडिट, ब्याकअप तथा आर्थिक वर्ष नियन्त्रण
          </p>
        </div>

        <span className="dt-badge dt-badge-info">
          Tenant: {tenantId}
        </span>
      </div>

      {/* 2-Line Structured Tabs */}
      <div className="admin-tabs-shell">
        <div className="admin-tabs-row-5">
          {ADMIN_TAB_ROW_1.map(renderTabButton)}
        </div>
        <div className="admin-tabs-row-4">
          {ADMIN_TAB_ROW_2.map(renderTabButton)}
        </div>
      </div>

      {/* Tab 2: Users Management & Approvals */}
      {activeTab === 'users' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Stat Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#eff6ff', color: '#2563eb' }}>
                <Users size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>जम्मा प्रयोगकर्ता खाता</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{realUsers.length} जना</div>
              </div>
            </div>

            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#f0fdf4', color: '#16a34a' }}>
                <CheckCircle2 size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>सक्रिय खाताहरू (Active)</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{realUsers.filter(u => (u.isActive ?? (u as any).is_active)).length} जना</div>
              </div>
            </div>

            <div className="dt-card" style={{
              padding: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              border: pendingUsers.length > 0 ? '2px solid #fca5a5' : '1px solid var(--border-color)',
              backgroundColor: pendingUsers.length > 0 ? '#fff5f5' : 'var(--bg-card)',
            }}>
              <div style={{
                padding: '0.75rem',
                borderRadius: '12px',
                background: pendingUsers.length > 0 ? '#fee2e2' : '#f8fafc',
                color: pendingUsers.length > 0 ? '#dc2626' : '#64748b'
              }}>
                <Clock size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: pendingUsers.length > 0 ? '#b91c1c' : 'var(--text-muted)', fontWeight: pendingUsers.length > 0 ? 700 : 400 }}>
                  अनुमोदन पर्खिरहेका (Pending)
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: pendingUsers.length > 0 ? '#dc2626' : 'inherit' }}>
                  {pendingUsers.length} जना
                </div>
              </div>
            </div>

            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#ffe4e6', color: '#be123c' }}>
                <HeartPulse size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>स्वास्थ्य तथा अस्पताल जनशक्ति</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{healthUsers.length} जना</div>
              </div>
            </div>

            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#faf5ff', color: '#9333ea' }}>
                <UserCheck size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>सार्वजनिक/नागरिक दर्ता</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{publicUsers.length} जना</div>
              </div>
            </div>
          </div>

          {/* Category Filter Pills & Search Controls */}
          <div className="dt-card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', width: '280px' }}>
                <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="dt-input"
                  style={{ paddingLeft: '32px' }}
                  placeholder="नाम, इमेल वा भूमिका खोज्नुहोस्..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                />
              </div>

              <button
                onClick={() => setUserCategoryFilter('all')}
                className={`dt-btn ${userCategoryFilter === 'all' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                सबै ({realUsers.length})
              </button>

              <button
                onClick={() => setUserCategoryFilter('pending')}
                className={`dt-btn ${userCategoryFilter === 'pending' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{
                  fontSize: '0.85rem',
                  borderColor: pendingUsers.length > 0 ? '#f87171' : undefined,
                  color: userCategoryFilter !== 'pending' && pendingUsers.length > 0 ? '#dc2626' : undefined,
                  fontWeight: pendingUsers.length > 0 ? 700 : 500
                }}
              >
                ⏳ स्वीकृति पर्खिरहेका ({pendingUsers.length})
              </button>

              <button
                onClick={() => setUserCategoryFilter('health')}
                className={`dt-btn ${userCategoryFilter === 'health' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{
                  fontSize: '0.85rem',
                  borderColor: userCategoryFilter === 'health' ? '#be123c' : undefined,
                  backgroundColor: userCategoryFilter === 'health' ? '#be123c' : undefined,
                  color: userCategoryFilter === 'health' ? '#ffffff' : '#be123c',
                  fontWeight: healthUsers.length > 0 ? 700 : 500
                }}
              >
                🏥 स्वास्थ्य/अस्पताल जनशक्ति ({healthUsers.length})
              </button>

              <button
                onClick={() => setUserCategoryFilter('staff')}
                className={`dt-btn ${userCategoryFilter === 'staff' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                🏛️ पालिका कर्मचारी ({staffUsers.length})
              </button>

              <button
                onClick={() => setUserCategoryFilter('public')}
                className={`dt-btn ${userCategoryFilter === 'public' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                👥 सार्वजनिक नागरिक ({publicUsers.length})
              </button>
            </div>

            <button className="dt-btn dt-btn-primary" onClick={() => handleOpenUserModal()}>
              <Plus size={16} />
              <span>नयाँ कर्मचारी खाता थप्नुहोस्</span>
            </button>
          </div>

          {/* Users Table */}
          <div className="dt-table-wrapper">
            <div className="dt-responsive-table-wrapper">
              <table className="dt-table">
                <thead>
                  <tr>
                    <th>नाम र प्रयोगकर्ता विवरण</th>
                    <th>इमेल ठेगाना</th>
                    <th>खाता प्रकार / भूमिका (Role)</th>
                    <th>खाता स्थिति</th>
                    <th style={{ textAlign: 'right' }}>प्रमाणीकरण तथा कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingUsers ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem' }}>प्रयोगकर्ताहरू लोड हुँदैछन्...</td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                        कुनै प्रयोगकर्ता फेला परेन।
                      </td>
                    </tr>
                  ) : userPagination.paginatedItems.map((u) => {
                    const roleDef = ROLE_DEFINITIONS.find(r => r.value === u.role);
                    const isPublicRole = u.role?.startsWith('public_');

                    const userIsActive = (u.isActive !== undefined ? u.isActive : (u as any).is_active) ?? true;
                    const userName = u.fullName || (u as any).full_name || '';

                    return (
                      <tr key={u.id} style={{ backgroundColor: !userIsActive ? '#fffbeb' : undefined }}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                            {userName}
                          </div>
                          {isPublicRole && (
                            <span style={{ fontSize: '0.72rem', color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                              🌐 अनलाइन दर्ता भएको खाता
                            </span>
                          )}
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.88rem' }}>{u.email}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <span
                              className="dt-badge"
                              style={{
                                backgroundColor: roleDef?.bg || '#f1f5f9',
                                color: roleDef?.color || '#334155',
                                border: `1px solid ${roleDef?.border || '#cbd5e1'}`,
                                fontWeight: 600,
                                fontSize: '0.8rem'
                              }}
                            >
                              {roleDef?.label || u.role}
                            </span>
                            {(u.wardNumber || (u as any).ward_number) && (
                              <span
                                className="dt-badge"
                                style={{
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8',
                                  border: '1px solid #bfdbfe',
                                  fontWeight: 700,
                                  fontSize: '0.74rem'
                                }}
                              >
                                वडा नं. {u.wardNumber || (u as any).ward_number}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {userIsActive ? (
                            <span className="dt-badge dt-badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={12} /> सक्रिय (Active)
                            </span>
                          ) : (
                            <span className="dt-badge" style={{
                              backgroundColor: '#fee2e2',
                              color: '#991b1b',
                              border: '1px solid #fecaca',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <Clock size={12} /> पेन्डिङ अनुमोदन
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', alignItems: 'center' }}>
                          {!userIsActive ? (
                            <button
                              onClick={() => toggleUserActiveMutation.mutate(u.id)}
                              style={{
                                backgroundColor: '#10b981',
                                color: '#ffffff',
                                border: 'none',
                                padding: '0.4rem 0.85rem',
                                borderRadius: '8px',
                                fontWeight: 700,
                                fontSize: '0.8rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                cursor: 'pointer',
                                boxShadow: '0 2px 4px rgba(16, 185, 129, 0.25)',
                                transition: 'background-color 0.2s'
                              }}
                              disabled={toggleUserActiveMutation.isPending}
                              title="यो खातालाई तत्काल अनुमोदन गरी सक्रिय गर्नुहोस्"
                            >
                              <CheckCircle2 size={14} /> अनुमोदन गर्नुहोस् (Approve)
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleUserActiveMutation.mutate(u.id)}
                              className="dt-btn dt-btn-outline"
                              style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#dc2626', borderColor: '#fca5a5' }}
                              disabled={toggleUserActiveMutation.isPending}
                              title="यो खातालाई अस्थायी रूपमा निष्क्रिय/निलम्बन गर्नुहोस्"
                            >
                              <X size={13} /> निलम्बन
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenUserModal(u)}
                            className="dt-btn dt-btn-outline"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                            title="खाता विवरण सम्पादन गर्नुहोस्"
                          >
                            <Edit2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={userPagination.currentPage}
              totalPages={userPagination.totalPages}
              totalItems={userPagination.totalItems}
              pageSize={userPagination.pageSize}
              startIndex={userPagination.startIndex}
              endIndex={userPagination.endIndex}
              onPageChange={userPagination.setCurrentPage}
              onPageSizeChange={userPagination.setPageSize}
            />
          </div>
        </div>
      )}

      {/* Tab 3: Wards Management */}

      {(activeTab === 'wards' ||
        activeTab === 'branches' ||
        activeTab === 'rti' ||
        activeTab === 'permissions') && (
        <Suspense fallback={null}>
          <AdminSecondaryTabs
            activeTab={activeTab}
            confirm={confirm}
            userPagination={userPagination}
          />
        </Suspense>
      )}

      {activeTab === 'audit' && (
        <div style={{ marginTop: '0.5rem' }}>
          <Suspense fallback={null}>
            <SecurityAuditPage />
          </Suspense>
        </div>
      )}

      {activeTab === 'backup' && (
        <Suspense fallback={null}>
          <BackupManagement />
        </Suspense>
      )}

      {activeTab === 'export' && (
        <Suspense fallback={null}>
          <DataExportCenter />
        </Suspense>
      )}

      {activeTab === 'fiscal-year' && (
        <Suspense fallback={null}>
          <FiscalYearManagement />
        </Suspense>
      )}

      {userModalOpen && (
        <Suspense fallback={null}>
          <UserActionModal
            isOpen={userModalOpen}
            user={editingUser}
            branches={userModalBranches}
            onClose={() => setUserModalOpen(false)}
          />
        </Suspense>
      )}
      {confirmModal}
    </div>
  );
};

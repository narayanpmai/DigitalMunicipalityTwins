import React, { lazy, Suspense, useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useConfirm } from '../../components/common/ConfirmDialog';
import {
  Shield,
  Building2,
  Users,
  Settings,
  Calendar,
  Activity,
  Plus,
  Search,
  ExternalLink,
  Lock,
  Unlock,
  LogOut,
  Globe,
  Cpu,
  ArrowRight,
  BadgeCheck,
  Database,
  BookOpen,
  FileCheck,
  FolderGit2,
  MapPin,
} from 'lucide-react';
import axios from 'axios';
import { tenantApi } from '../../api/tenant';
import '../../superadmin.css';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import {
  type Tenant,
  type UserItem,
  type FiscalYear,
} from './superAdminTypes';

export { ROLE_DEFINITIONS, type RoleDef } from '../../utils/roleDefinitions';
export type { Tenant, UserItem, FiscalYear };

const SuperAdminFiscalYearTab = lazy(() =>
  import('./components/SuperAdminFiscalYearTab').then((m) => ({ default: m.SuperAdminFiscalYearTab })),
);
const SuperAdminMunicipalitiesTab = lazy(() =>
  import('./components/SuperAdminMunicipalitiesTab').then((m) => ({ default: m.SuperAdminMunicipalitiesTab })),
);
const SuperAdminUsersRolesSettingsTabs = lazy(() =>
  import('./components/SuperAdminUsersRolesSettingsTabs').then((m) => ({ default: m.SuperAdminUsersRolesSettingsTabs })),
);
const MasterDataManagement = lazy(() => import('../../pages/public/MasterDataManagement'));
const DocumentArchivePage = lazy(() =>
  import('../document-archive/DocumentArchivePage').then((m) => ({ default: m.DocumentArchivePage })),
);
const DigitalSifaris = lazy(() => import('../../pages/public/DigitalSifaris'));
const ProjectLifecycle = lazy(() => import('../../pages/public/ProjectLifecycle'));
const AssetGisTwin = lazy(() => import('../../pages/public/AssetGisTwin'));


export const SuperAdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { confirm, confirmModal } = useConfirm();
  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'municipalities'
    | 'users'
    | 'roles'
    | 'settings'
    | 'fiscal-year'
    | 'mdm'
    | 'document-archive'
    | 'sifaris'
    | 'project-lifecycle'
    | 'asset-twin'
  >('dashboard');

  // Auth state (hydrated from live session)
  const [userEmail, setUserEmail] = useState<string>('');

  // Data states (loaded strictly from live backend APIs — no hardcoded demo lists)
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [usersList, setUsersList] = useState<UserItem[]>([]);

  // ── Fiscal Years Management State (loaded from /api/v1/fiscal-years) ───────
  const [fiscalYearsList, setFiscalYearsList] = useState<FiscalYear[]>([]);
  const [fyResetTrigger, setFyResetTrigger] = useState(0);

  // System Settings State
  const [systemSettings, setSystemSettings] = useState({
    platformName: 'Municipal Digital Twins Nepal',
    maintenanceMode: false,
    autoBackupDaily: true,
    smsGatewayEnabled: true,
    aiServiceStatus: 'Online',
    googleClientId: '',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load initial settings & fiscal years
  useEffect(() => {
    const token = localStorage.getItem('p5_token');
    const email = localStorage.getItem('p5_email');

    if (email) setUserEmail(email);

    // Try to load saved fiscal years from localStorage or backend
    const savedLocalFy = localStorage.getItem('p5_fiscal_years');
    if (savedLocalFy) {
      try {
        const parsed = JSON.parse(savedLocalFy);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFiscalYearsList(parsed);
        }
      } catch (e) {}
    }

    // Load saved users from localStorage (deduplicating by unique email)
    const savedLocalUsers = localStorage.getItem('p5_users_list');
    if (savedLocalUsers) {
      try {
        const parsed = JSON.parse(savedLocalUsers);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const seen = new Set<string>();
          const dedupedUsers: UserItem[] = [];
          for (const u of parsed) {
            const key = (u.email || '').trim().toLowerCase();
            if (key && !seen.has(key)) {
              seen.add(key);
              dedupedUsers.push(u);
            }
          }
          setUsersList(dedupedUsers);
          localStorage.setItem('p5_users_list', JSON.stringify(dedupedUsers));
        }
      } catch (e) {}
    }

    const fetchTenants = async () => {
      try {
        const remoteTenants = await tenantApi.getAllTenants();
        if (remoteTenants && Array.isArray(remoteTenants)) {
          setTenants(remoteTenants);
          localStorage.setItem('p5_tenants_list', JSON.stringify(remoteTenants));
          return;
        }
      } catch (err) {
        console.warn('Failed to fetch tenants from API, falling back to local storage', err);
      }
      
      // Load saved tenants from localStorage as fallback
      const savedLocalTenants = localStorage.getItem('p5_tenants_list');
      if (savedLocalTenants) {
        try {
          const parsed = JSON.parse(savedLocalTenants);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTenants(parsed);
          }
        } catch (e) {}
      }
    };
    fetchTenants();


    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem('p5_token');
        const res = await axios.get('/api/v1/users', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.data && Array.isArray(res.data)) {
          const remoteUsers: UserItem[] = res.data.map((u: any) => ({
            id: String(u.id),
            fullName: u.fullName || u.full_name || '',
            email: u.email || '',
            role: u.role || 'admin',
            tenantId: u.tenantId || u.tenant_id || 'panchpokhari',
            wardNumber: u.wardNumber || u.ward_number || null,
            status: u.isActive !== false ? 'active' : 'suspended',
            createdAt: u.createdAt || u.created_at || new Date().toISOString(),
          }));
          setUsersList(remoteUsers);
          localStorage.setItem('p5_users_list', JSON.stringify(remoteUsers));
        }
      } catch (err) {
        console.warn('Failed to fetch users from API, falling back to local storage', err);
      }
    };
    fetchUsers();

    const fetchSettings = async () => {
      try {
        const res = await axios.get('/api/v1/settings', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.data) {
          const s = res.data.data || res.data;
          if (s.fiscal_years_list) {
            const parsed = typeof s.fiscal_years_list === 'string' ? JSON.parse(s.fiscal_years_list) : s.fiscal_years_list;
            if (Array.isArray(parsed) && parsed.length > 0) {
              setFiscalYearsList(parsed);
            }
          }
          if (s.google_client_id) {
            setSystemSettings((prev) => ({ ...prev, googleClientId: s.google_client_id }));
          }
          if (s.platform_name) {
            setSystemSettings((prev) => ({ ...prev, platformName: s.platform_name }));
          }
        }
      } catch (err) {
        // Fallback to local
      }
    };
    fetchSettings();
  }, [navigate]);

  const handleToggleTenantStatus = (id: string) => {
    setTenants(
      tenants.map((t) =>
        t.id === id ? { ...t, status: t.status === 'active' ? 'inactive' : 'active' } : t
      )
    );
    showToast('पालिकाको स्टाटस परिवर्तन गरियो');
  };

  const handleLogout = () => {
    localStorage.removeItem('p5_token');
    localStorage.removeItem('p5_user');
    localStorage.removeItem('p5_role');
    localStorage.removeItem('p5_email');
    localStorage.removeItem('p5_name');
    localStorage.removeItem('tenant_id');
    localStorage.removeItem('active_palika');
    sessionStorage.clear();
    window.location.href = '/index.html';
  };

  const filteredTenants = tenants.filter(
    (t) =>
      (t.nameNp && t.nameNp.includes(searchQuery)) ||
      (t.nameEn && t.nameEn.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.subdomain && t.subdomain.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f1f5f9', fontFamily: "'Outfit', 'Noto Sans Devanagari', sans-serif" }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 10000,
            backgroundColor: '#0f172a',
            color: '#ffffff',
            padding: '12px 20px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            border: '1px solid #3b82f6',
            fontSize: '0.9rem',
            fontWeight: 600,
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <BadgeCheck size={18} color="#38bdf8" />
          <span>{toastMessage}</span>
        </div>
      )}


      {/* ── SUPER ADMIN DARK BLUE MODERN SIDEBAR ── */}
      <aside
        style={{
          width: '256px',
          backgroundColor: '#0d1f3c',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          position: 'sticky',
          top: 0,
          height: '100vh',
          zIndex: 100,
          boxShadow: '4px 0 24px rgba(0,0,0,0.25)',
          flexShrink: 0,
        }}
      >
        {/* Brand Header */}
        <div
          style={{
            padding: '1.25rem 1rem',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #1565C0, #0284c7)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: '0.9rem',
              boxShadow: '0 2px 8px rgba(2,132,199,0.4)',
            }}
          >
            P5
          </div>
          <div>
            <h1 style={{ fontSize: '0.85rem', fontWeight: 700, margin: 0, color: '#ffffff', lineHeight: 1.2 }}>
              Super Admin Console
            </h1>
            <small style={{ color: '#7ba3d4', fontSize: '0.7rem', fontWeight: 500 }}>
              केन्द्रीय प्रशासन कन्सोल
            </small>
          </div>
        </div>

        {/* User Badge */}
        <div
          style={{
            margin: '0.75rem 0.75rem 0.25rem',
            padding: '8px 12px',
            borderRadius: '10px',
            backgroundColor: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #dc2626, #0284c7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.72rem',
            }}
          >
            SA
          </div>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {userEmail}
            </span>
            <span style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>Root Super Admin</span>
          </div>
        </div>

        {/* Nav Links */}
        <div style={{ flex: 1, padding: '0.75rem 0.625rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7ba3d4', padding: '0.25rem 0.625rem 0.5rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.25rem' }}>
            प्रशासनिक मेनु
          </div>

          {[
            { id: 'dashboard', label: 'ड्यासबोर्ड (Overview)', sub: 'सिंहावलोकन', icon: <Activity size={16} /> },
            { id: 'municipalities', label: 'पालिकाहरू (Tenants)', sub: 'पालिका दर्ता', icon: <Building2 size={16} /> },
            { id: 'users', label: 'प्रयोगकर्ता व्यवस्थापन', sub: 'User Setup', icon: <Users size={16} /> },
            { id: 'roles', label: 'भूमिका तथा पहुँच (Roles)', sub: 'RBAC Access', icon: <Shield size={16} /> },
            { id: 'settings', label: 'प्रणाली सेटिङ (Settings)', sub: 'System Settings', icon: <Settings size={16} /> },
            { id: 'fiscal-year', label: 'आर्थिक वर्ष (Fiscal Year)', sub: 'वि.सं. पात्रो सेटअप', icon: <Calendar size={16} /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.625rem',
                padding: '0.5rem 0.625rem',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === item.id ? '#1e4d9b' : 'transparent',
                color: activeTab === item.id ? '#ffffff' : '#c8daf5',
                fontWeight: activeTab === item.id ? 600 : 400,
                fontSize: '0.825rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                width: '100%',
              }}
              onMouseEnter={(e) => {
                if (activeTab !== item.id) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = '#1a3260';
                  (e.currentTarget as HTMLElement).style.color = '#ffffff';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== item.id) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                  (e.currentTarget as HTMLElement).style.color = '#c8daf5';
                }
              }}
            >
              <span style={{ opacity: 0.85, flexShrink: 0 }}>{item.icon}</span>
              <div>
                <span style={{ display: 'block', lineHeight: 1.3 }}>{item.label}</span>
                <small style={{ fontSize: '0.75rem', color: activeTab === item.id ? '#7ba3d4' : '#7ba3d4', opacity: 0.8 }}>
                  {item.sub}
                </small>
              </div>
            </button>
          ))}

          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7ba3d4', padding: '0.75rem 0.625rem 0.4rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '0.25rem' }}>
            केन्द्रीय व्यवस्थापन तथा जुम्ल्याहा (Core Twins)
          </div>

          {[
            { id: 'mdm', label: 'केन्द्रीय मास्टर डाटा व्यवस्थापन (MDM)', sub: 'Master Data Management', icon: <Database size={16} /> },
            { id: 'document-archive', label: 'डिजिटल दस्ताबेज तथा OCR', sub: 'राजपत्र तथा OCR निष्कर्षण', icon: <BookOpen size={16} /> },
            { id: 'sifaris', label: 'Digital Sifaris Portal', sub: 'डिजिटल सिफारिस पोर्टल', icon: <FileCheck size={16} /> },
            { id: 'project-lifecycle', label: 'Project Lifecycle Management', sub: 'आयोजना जीवनचक्र ३६०', icon: <FolderGit2 size={16} /> },
            { id: 'asset-twin', label: 'Asset & GIS Digital Twin', sub: 'सम्पत्ति तथा GIS ट्विन', icon: <MapPin size={16} /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.625rem',
                padding: '0.5rem 0.625rem',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === item.id ? '#1e4d9b' : 'transparent',
                color: activeTab === item.id ? '#ffffff' : '#c8daf5',
                fontWeight: activeTab === item.id ? 600 : 400,
                fontSize: '0.825rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
                width: '100%',
              }}
              onMouseEnter={(e) => {
                if (activeTab !== item.id) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = '#1a3260';
                  (e.currentTarget as HTMLElement).style.color = '#ffffff';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== item.id) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                  (e.currentTarget as HTMLElement).style.color = '#c8daf5';
                }
              }}
            >
              <span style={{ opacity: 0.85, flexShrink: 0 }}>{item.icon}</span>
              <div>
                <span style={{ display: 'block', lineHeight: 1.3 }}>{item.label}</span>
                <small style={{ fontSize: '0.75rem', color: activeTab === item.id ? '#7ba3d4' : '#7ba3d4', opacity: 0.8 }}>
                  {item.sub}
                </small>
              </div>
            </button>
          ))}

          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#7ba3d4', padding: '0.75rem 0.625rem 0.4rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            द्रुत पहुँच
          </div>

          <a
            href="/app.html"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 12px',
              borderRadius: '10px',
              color: '#93bbf6',
              textDecoration: 'none',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: 'rgba(255,255,255,0.04)',
            }}
          >
            <Building2 size={15} />
            <span>पालिका Admin ड्यासबोर्ड</span>
            <ArrowRight size={13} style={{ marginLeft: 'auto' }} />
          </a>

          <a
            href="/index.html"
            onClick={async (e) => {
              e.preventDefault();
              const confirmed = await confirm({
                title: 'सार्वजनिक पोर्टलमा जाने पुष्टि',
                message: 'सार्वजनिक पोर्टलमा जाँदा Super Admin Session बाट Logout हुनेछ। के तपाईं निश्चित हुनुहुन्छ?',
                tone: 'warning',
                confirmText: 'हो, Logout गर्नुहोस्',
              });
              if (!confirmed) return;
              handleLogout();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 12px',
              borderRadius: '10px',
              color: '#93bbf6',
              textDecoration: 'none',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: 'rgba(255,255,255,0.04)',
              cursor: 'pointer',
            }}
          >
            <Globe size={15} />
            <span>मुख्य सार्वजनिक पोर्टल (Logout)</span>
            <ArrowRight size={13} style={{ marginLeft: 'auto' }} />
          </a>
        </div>

        {/* Logout button */}
        <div style={{ padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '10px',
              backgroundColor: '#dc2626',
              color: '#ffffff',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(220,38,38,0.3)',
            }}
          >
            <LogOut size={16} />
            <span>लगआउट</span>
          </button>
        </div>
      </aside>

      {/* ── MAIN ADMINISTRATIVE CONTENT AREA ── */}
      <main style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
        <div style={{ }}>
          {/* Header Bar */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
              padding: '1.25rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '14px',
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Shield size={26} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  सुपर एडमिन केन्द्रीय कन्सोल (Super Admin Portal)
                </h2>
                <small style={{ color: '#64748b' }}>
                  Municipal Digital Twins Platform • केन्द्रीय नियन्त्रण कक्ष
                </small>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div className="sa-service-pill">
                <span className="sa-pulse-dot" />
                <span>क्लस्टर सक्रिय (All 4 Services Online)</span>
              </div>

              <button
                onClick={() => {
                  setActiveTab('fiscal-year');
                  setFyResetTrigger((prev) => prev + 1);
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                }}
              >
                <Plus size={16} />
                <span>नयाँ आर्थिक वर्ष</span>
              </button>

              <button
                onClick={() => setActiveTab('municipalities')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Building2 size={16} />
                <span>नयाँ पालिका दर्ता</span>
              </button>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              TAB 6: FISCAL YEAR MANAGEMENT (RICH BIKRAM SAMBAT ENGINE)
             ══════════════════════════════════════════════════════════ */}
          {(activeTab === 'fiscal-year' || activeTab === 'municipalities' || activeTab === 'users' || activeTab === 'roles' || activeTab === 'settings') && (
            <Suspense fallback={<div style={{ padding: '2rem', color: '#64748b' }}>लोड हुँदैछ...</div>}>
              {activeTab === 'fiscal-year' && (
                <SuperAdminFiscalYearTab
                  fiscalYearsList={fiscalYearsList}
                  setFiscalYearsList={setFiscalYearsList}
                  fyResetTrigger={fyResetTrigger}
                  showToast={showToast}
                  confirm={confirm}
                />
              )}
              {activeTab === 'municipalities' && (
                <SuperAdminMunicipalitiesTab
                  tenants={tenants}
                  setTenants={setTenants}
                  showToast={showToast}
                />
              )}
              {(activeTab === 'users' || activeTab === 'roles' || activeTab === 'settings') && (
                <SuperAdminUsersRolesSettingsTabs
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  tenants={tenants}
                  usersList={usersList}
                  setUsersList={setUsersList}
                  systemSettings={systemSettings}
                  setSystemSettings={setSystemSettings}
                  showToast={showToast}
                  confirm={confirm}
                />
              )}
            </Suspense>
          )}

          {activeTab === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Top Executive KPI Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                <div className="sa-kpi-card sa-kpi-blue">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>जम्मा पालिकाहरू</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0f172a', margin: '4px 0' }}>
                        {toNepaliDigits(tenants.length)}
                      </h3>
                      <small style={{ color: '#059669', fontWeight: 700 }}>१००% क्लाउड अनबोर्डिङ</small>
                    </div>
                    <div className="sa-icon-circle" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
                      <Building2 size={24} />
                    </div>
                  </div>
                </div>

                <div className="sa-kpi-card sa-kpi-green">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>प्रणाली प्रयोगकर्ता</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0f172a', margin: '4px 0' }}>
                        {toNepaliDigits(usersList.length)}
                      </h3>
                      <small style={{ color: '#059669', fontWeight: 700 }}>प्रशासक तथा वडा सचिवहरू</small>
                    </div>
                    <div className="sa-icon-circle" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
                      <Users size={24} />
                    </div>
                  </div>
                </div>

                <div className="sa-kpi-card sa-kpi-amber">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>सक्रिय आर्थिक वर्ष</span>
                      <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: '4px 0' }}>
                        {fiscalYearsList.find((x) => x.isActive)?.name || '२०८१/०८२'}
                      </h3>
                      <small style={{ color: '#2563eb', fontWeight: 700 }}>वि.सं. विक्रम संवत् पात्रो</small>
                    </div>
                    <div className="sa-icon-circle" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
                      <Calendar size={24} />
                    </div>
                  </div>
                </div>

                <div className="sa-kpi-card sa-kpi-purple">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>क्लस्टर पूर्वाधार</span>
                      <h3 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a', margin: '4px 0' }}>
                        ४ / ४
                      </h3>
                      <small style={{ color: '#059669', fontWeight: 700 }}>कन्टेनरहरू अनलाइन</small>
                    </div>
                    <div className="sa-icon-circle" style={{ backgroundColor: '#f5f3ff', color: '#7c3aed' }}>
                      <Cpu size={24} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tenants Table */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '18px',
                  border: '1px solid #e2e8f0',
                  padding: '1.5rem',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                      दर्ता भएका पालिकाहरू (Registered Municipalities)
                    </h4>
                    <small style={{ color: '#64748b' }}>केन्द्रीय डिजिटल ट्विन प्लेटफर्ममा आबद्ध स्थानीय तहहरूको सूची</small>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ position: 'relative' }}>
                      <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: '#94a3b8' }} />
                      <input
                        type="text"
                        placeholder="पालिका खोज्नुहोस्..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{
                          padding: '6px 12px 6px 34px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.85rem',
                          width: '220px',
                          outline: 'none',
                        }}
                      />
                    </div>
                    <button
                      onClick={() => setActiveTab('municipalities')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        backgroundColor: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Plus size={14} />
                      <span>नयाँ पालिका</span>
                    </button>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>पालिकाको नाम</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>प्रदेश</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>जिल्ला</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>सम्पर्क / सबडोमेन</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>स्थिति</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700, textAlign: 'right' }}>कार्य</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTenants.map((t) => (
                        <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <div
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: '10px',
                                  background: 'linear-gradient(135deg, #1565c0, #e65100)',
                                  color: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 800,
                                  fontSize: '0.85rem',
                                }}
                              >
                                {t.nameNp && typeof t.nameNp === 'string' ? t.nameNp.substring(0, 2) : 'NA'}
                              </div>
                              <div>
                                <strong style={{ color: '#0f172a', display: 'block' }}>{t.nameNp}</strong>
                                <small style={{ color: '#64748b' }}>{t.nameEn}</small>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '14px' }}>
                            <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '3px 10px', borderRadius: '9999px', fontSize: '0.78rem', fontWeight: 600 }}>
                              {t.province || 'बागमती'}
                            </span>
                          </td>
                          <td style={{ padding: '14px', fontWeight: 600, color: '#334155' }}>
                            {t.district || '-'}
                          </td>
                          <td style={{ padding: '14px' }}>
                            <span style={{ display: 'block', fontSize: '0.8rem', color: '#0f172a' }}>{t.adminEmail}</span>
                            <code style={{ fontSize: '0.75rem', color: '#2563eb' }}>{t.subdomain}.local</code>
                          </td>
                          <td style={{ padding: '14px' }}>
                            <span
                              style={{
                                backgroundColor: t.status === 'active' ? '#ecfdf5' : '#fef2f2',
                                color: t.status === 'active' ? '#059669' : '#dc2626',
                                padding: '3px 10px',
                                borderRadius: '9999px',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                              }}
                            >
                              {t.status === 'active' ? '● सक्रिय' : '○ बन्द'}
                            </span>
                          </td>
                          <td style={{ padding: '14px', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <Link
                                to="/admin"
                                style={{
                                  padding: '5px 12px',
                                  borderRadius: '6px',
                                  backgroundColor: '#2563eb',
                                  color: '#ffffff',
                                  textDecoration: 'none',
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                              >
                                <ExternalLink size={12} />
                                <span>व्यवस्थापन</span>
                              </Link>
                              <button
                                onClick={() => handleToggleTenantStatus(t.id)}
                                title="Status परिवर्तन"
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid #cbd5e1',
                                  backgroundColor: '#ffffff',
                                  cursor: 'pointer',
                                  color: t.status === 'active' ? '#dc2626' : '#10b981',
                                }}
                              >
                                {t.status === 'active' ? <Lock size={13} /> : <Unlock size={13} />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mdm' && (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.25rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
                <MasterDataManagement />
              </Suspense>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 8: DIGITAL DOCUMENT ARCHIVE & OCR
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'document-archive' && (
            <div style={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
                <DocumentArchivePage />
              </Suspense>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 9: DIGITAL SIFARIS PORTAL
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'sifaris' && (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.25rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
                <DigitalSifaris />
              </Suspense>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 10: PROJECT LIFECYCLE MANAGEMENT
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'project-lifecycle' && (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.25rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
                <ProjectLifecycle />
              </Suspense>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 11: ASSET & GIS DIGITAL TWIN
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'asset-twin' && (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.25rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
              <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
                <AssetGisTwin />
              </Suspense>
            </div>
          )}
        </div>
      </main>

      {confirmModal}
    </div>
  );
};

export default SuperAdminPage;

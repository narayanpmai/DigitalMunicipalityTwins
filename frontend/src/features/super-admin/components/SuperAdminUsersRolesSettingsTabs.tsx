import React, { lazy, Suspense, useEffect, useState } from 'react';
import axios from 'axios';
import {
  Users,
  Settings,
  Plus,
  Search,
  AlertCircle,
  Trash2,
  Lock,
  Unlock,
  ArrowRight,
  Key,
  UserCheck,
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  Database,
} from 'lucide-react';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import { ROLE_DEFINITIONS } from '../../../utils/roleDefinitions';
import { type ConfirmOptions } from '../../../components/common/ConfirmDialog';
import {
  type Tenant,
  type UserItem,
  type SuperAdminTab,
  type SystemSettingsState,
} from '../superAdminTypes';

const BackupManagement = lazy(() =>
  import('../../admin/BackupManagement').then((m) => ({ default: m.BackupManagement })),
);
const DataExportCenter = lazy(() =>
  import('../../admin/DataExportCenter').then((m) => ({ default: m.DataExportCenter })),
);

interface SuperAdminUsersRolesSettingsTabsProps {
  activeTab: 'users' | 'roles' | 'settings';
  setActiveTab: (tab: SuperAdminTab) => void;
  tenants: Tenant[];
  usersList: UserItem[];
  setUsersList: React.Dispatch<React.SetStateAction<UserItem[]>>;
  systemSettings: SystemSettingsState;
  setSystemSettings: React.Dispatch<React.SetStateAction<SystemSettingsState>>;
  showToast: (msg: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

export const SuperAdminUsersRolesSettingsTabs: React.FC<SuperAdminUsersRolesSettingsTabsProps> = ({
  activeTab,
  setActiveTab,
  tenants,
  usersList,
  setUsersList,
  systemSettings,
  setSystemSettings,
  showToast,
  confirm,
}) => {
  // Role Assignment & Multi-Tenant User Management States
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [userTenantFilter, setUserTenantFilter] = useState<string>('all');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [userSearchQuery, setUserSearchQuery] = useState<string>('');
  const [showAllPalikaStaff, setShowAllPalikaStaff] = useState<boolean>(false);

  useEffect(() => {
    if (tenants.length > 0) {
      setNewUser((prev) => (prev.tenantId ? prev : { ...prev, tenantId: tenants[0].subdomain || tenants[0].id }));
    }
  }, [tenants]);


  // New User Form State
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'admin',
    tenantId: '',
    wardNumber: 1,
  });
  const [showNewUserPassword, setShowNewUserPassword] = useState<boolean>(false);
  const [editUserPassword, setEditUserPassword] = useState<string>('');
  const [showEditPassword, setShowEditPassword] = useState<boolean>(false);


  // Helper functions for roles and tenants
  const getRoleInfo = (r: string) => {
    return (
      ROLE_DEFINITIONS.find((x) => x.value === r) || {
        value: r,
        label: r.toUpperCase(),
        color: '#475569',
        bg: '#f1f5f9',
        border: '#cbd5e1',
        desc: '',
      }
    );
  };

  const getTenantName = (tId?: string) => {
    if (!tId || tId === 'all') return 'सबै पालिका (केन्द्रीय Root)';
    const found = tenants.find((t) => t.id === tId || t.subdomain === tId);
    return found ? found.nameNp : tId;
  };

  // User & Multi-Tenant Role Handlers
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.email || !newUser.fullName) {
      showToast('कृपया नाम र इमेल अनिवार्य भर्नुहोस्');
      return;
    }

    const trimmedEmail = newUser.email.trim().toLowerCase();
    // 1. Enforce unique email check on existing users
    const isDuplicate = usersList.some(
      (u) => (u.email || '').trim().toLowerCase() === trimmedEmail
    );
    if (isDuplicate) {
      showToast(`⚠️ यो इमेल (${newUser.email}) पहिले नै दर्ता भइसकेको छ! एउटा इमेलबाट एउटा मात्र प्रयोगकर्ता बनाउन मिल्छ।`);
      return;
    }

    const pwd = newUser.password.trim();
    if (!pwd || pwd.length < 6) {
      showToast('कृपया कम्तीमा ६ अक्षरको पासवर्ड राख्नुहोस्');
      return;
    }
    const u: UserItem = {
      id: `u-${Date.now()}`,
      fullName: newUser.fullName,
      email: trimmedEmail,
      role: newUser.role,
      tenantId: newUser.role === 'super_admin' ? 'all' : newUser.tenantId,
      wardNumber: newUser.role === 'ward_user' ? Number(newUser.wardNumber) || 1 : undefined,
      status: 'active',
    };

    // Sync with backend /api/v1/users if online
    const token = localStorage.getItem('p5_token');
    try {
      await axios.post(
        '/api/v1/users',
        {
          fullName: newUser.fullName,
          email: trimmedEmail,
          password: pwd,
          role: newUser.role,
          tenantId: u.tenantId,
          wardNumber: u.wardNumber,
          isActive: true,
        },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
    } catch (err: any) {
      if (err.response?.status === 409 || err.response?.data?.message?.includes('already registered')) {
        showToast(`⚠️ यो इमेल (${newUser.email}) पहिले नै डाटाबेसमा दर्ता भइसकेको छ!`);
        return; // Halt: do not create duplicate
      }
    }

    const updated = [u, ...usersList.filter((x) => (x.email || '').trim().toLowerCase() !== trimmedEmail)];
    setUsersList(updated);
    localStorage.setItem('p5_users_list', JSON.stringify(updated));
    setNewUser({ fullName: '', email: '', password: '', role: 'admin', tenantId: 'panchpokhari', wardNumber: 1 });
    setShowNewUserPassword(false);
    showToast(`नयाँ प्रयोगकर्ता "${u.fullName}" (${getRoleInfo(u.role).label}) सफलतापूर्वक थपियो!`);
  };

  const handleUpdateUserRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (editUserPassword.trim()) {
      if (editUserPassword.trim().length < 6) {
        showToast('नयाँ पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ!');
        return;
      }
      const token = localStorage.getItem('p5_token');
      try {
        await axios.put(
          `/api/v1/users/${editingUser.id}`,
          {
            password: editUserPassword.trim(),
            role: editingUser.role,
            tenantId: editingUser.tenantId,
            wardNumber: editingUser.wardNumber,
            isActive: editingUser.status === 'active',
          },
          { headers: token ? { Authorization: `Bearer ${token}` } : {} }
        );
      } catch (err) {
        // Offline fallback
      }
    }

    const updated = usersList.map((u) => (u.id === editingUser.id ? editingUser : u));
    setUsersList(updated);
    localStorage.setItem('p5_users_list', JSON.stringify(updated));
    showToast(
      editUserPassword.trim()
        ? `प्रयोगकर्ता "${editingUser.fullName}" को भूमिका तथा पासवर्ड सुरक्षित गरियो!`
        : `प्रयोगकर्ता "${editingUser.fullName}" को भूमिका तथा पालिका अद्यावधिक गरियो!`
    );
    setEditingUser(null);
    setEditUserPassword('');
    setShowEditPassword(false);
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (id === 'u1') {
      showToast('केन्द्रीय सुपर एडमिनलाई मेटाउन सकिँदैन!');
      return;
    }
    if (!(await confirm({ title: 'प्रयोगकर्ता हटाउने पुष्टि', message: `के तपाईं प्रयोगकर्ता "${name}" हटाउन निश्चित हुनुहुन्छ?`, tone: 'danger', confirmText: 'हटाउनुहोस्' }))) return;
    const updated = usersList.filter((u) => u.id !== id);
    setUsersList(updated);
    localStorage.setItem('p5_users_list', JSON.stringify(updated));
    showToast(`प्रयोगकर्ता ${name} हटाइयो`);
  };

  const handleToggleUserStatus = (id: string) => {
    const updated = usersList.map((u) =>
      u.id === id ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u
    );
    setUsersList(updated);
    localStorage.setItem('p5_users_list', JSON.stringify(updated));
    showToast('प्रयोगकर्ताको पहुँच परिवर्तन गरियो');
  };

  const filteredUsers = (() => {
    const seenEmails = new Set<string>();
    return usersList.filter((u) => {
      const normEmail = (u.email || '').trim().toLowerCase();
      if (seenEmails.has(normEmail)) return false;
      seenEmails.add(normEmail);

      const q = userSearchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        (u.fullName && u.fullName.toLowerCase().includes(q)) ||
        normEmail.includes(q) ||
        (u.role && u.role.toLowerCase().includes(q));
      const matchesTenant =
        userTenantFilter === 'all' ||
        (userTenantFilter === 'super_admin' && (u.tenantId === 'all' || u.role === 'super_admin')) ||
        u.tenantId === userTenantFilter;
      const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      const isAdminLevel = ['admin', 'it_admin', 'super_admin'].includes((u.role || '').toLowerCase());
      const matchesScope = showAllPalikaStaff || userRoleFilter !== 'all' || isAdminLevel;
      return matchesSearch && matchesTenant && matchesRole && matchesScope;
    });
  })();


  return (
    <>
          {activeTab === 'users' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(330px, 400px) 1fr', gap: '1.5rem' }}>
              {/* LEFT CARD: Add User & Assign Role */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.25rem' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <UserCheck size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      नयाँ प्रयोगकर्ता थप्नुहोस्
                    </h4>
                    <small style={{ color: '#64748b' }}>पालिका छान्नुहोस् र भूमिका (Role) तोक्नुहोस्</small>
                  </div>
                </div>

                <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      पुरा नाम (Full Name) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. राम बहादुर थापा"
                      value={newUser.fullName}
                      onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      इमेल ठेगाना (Email) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="user@palikamun.gov.np"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: (newUser.email.trim() && usersList.some((u) => (u.email || '').trim().toLowerCase() === newUser.email.trim().toLowerCase()))
                          ? '1px solid #ef4444'
                          : '1px solid #cbd5e1',
                        backgroundColor: (newUser.email.trim() && usersList.some((u) => (u.email || '').trim().toLowerCase() === newUser.email.trim().toLowerCase()))
                          ? '#fef2f2'
                          : '#ffffff',
                        fontSize: '0.88rem',
                      }}
                    />
                    {newUser.email.trim() && usersList.some((u) => (u.email || '').trim().toLowerCase() === newUser.email.trim().toLowerCase()) && (
                      <small style={{ color: '#dc2626', fontSize: '0.74rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                        <AlertCircle size={13} />
                        <span>यो इमेल पहिले नै दर्ता भइसकेको छ। कृपया अर्को फरक इमेल राख्नुहोस्।</span>
                      </small>
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                        लगइन पासवर्ड (Password) *
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const generated = 'Palika@' + Math.floor(1000 + Math.random() * 9000);
                          setNewUser({ ...newUser, password: generated });
                          setShowNewUserPassword(true);
                          showToast(`स्वतः सुरक्षित पासवर्ड सिर्जना भयो: ${generated}`);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#2563eb',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Key size={12} />
                        <span>स्वतः पासवर्ड बनाउनुहोस्</span>
                      </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showNewUserPassword ? 'text' : 'password'}
                        required
                        placeholder="पासवर्ड राख्नुहोस् (उदा. Palika@2025!)"
                        value={newUser.password}
                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                        style={{ width: '100%', padding: '8px 36px 8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewUserPassword(!showNewUserPassword)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                          padding: '4px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                        title={showNewUserPassword ? 'पासवर्ड लुकाउनुहोस्' : 'पासवर्ड देखाउनुहोस्'}
                      >
                        {showNewUserPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <small style={{ display: 'block', marginTop: '3px', fontSize: '0.72rem', color: '#64748b' }}>
                      कम्तीमा ६ अक्षर लामो हुनुपर्छ। यो पासवर्ड प्रयोगकर्ताले लगइन गर्दा प्रयोग गर्नेछन्।
                    </small>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      सम्बन्धित स्थानीय तह (Tenant / पालिका) *
                    </label>
                    <select
                      value={newUser.tenantId}
                      onChange={(e) => setNewUser({ ...newUser, tenantId: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                    >
                      <option value="panchpokhari">पाँचपोखरी थाङपाल गाउँपालिका</option>
                      <option value="helambu">हेलम्बु गाउँपालिका</option>
                      <option value="melamchi">मेलम्ची नगरपालिका</option>
                      {tenants
                        .filter((t) => !['panchpokhari', 'helambu', 'melamchi'].includes(t.id))
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nameNp}
                          </option>
                        ))}
                      <option value="all">केन्द्रीय प्रशासन (All Tenants / Super Admin)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      तोकिने भूमिका (Role Assignment) *
                    </label>
                    <select
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                    >
                      {ROLE_DEFINITIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <small style={{ display: 'block', marginTop: '4px', fontSize: '0.72rem', color: '#64748b' }}>
                      {getRoleInfo(newUser.role).desc}
                    </small>
                  </div>

                  {newUser.role === 'ward_user' && (
                    <div style={{ backgroundColor: '#f0fdf4', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#15803d', marginBottom: '4px' }}>
                        वडा नम्बर (Ward Number) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={32}
                        value={newUser.wardNumber}
                        onChange={(e) => setNewUser({ ...newUser, wardNumber: parseInt(e.target.value) || 1 })}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #86efac', fontSize: '0.85rem' }}
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    style={{
                      padding: '11px',
                      borderRadius: '8px',
                      backgroundColor: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 700,
                      cursor: 'pointer',
                      marginTop: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
                    }}
                  >
                    <Plus size={16} />
                    <span>प्रयोगकर्ता थप्नुहोस् र Role तोक्नुहोस्</span>
                  </button>
                </form>
              </div>

              {/* RIGHT CARD: Users List & Role Actions */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
                {/* Header with Search & Filter */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                      प्रणाली प्रयोगकर्ता तथा भूमिका व्यवस्थापन
                    </h4>
                    <small style={{ color: '#64748b' }}>
                      डिफल्ट रूपमा पालिका प्रशासक (Palika Admin) मात्र देखाइन्छ। वडा/शाखा कर्मचारीहरू Palika Admin भित्रै व्यवस्थापन गरिन्छ।
                    </small>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 700, backgroundColor: '#eff6ff', padding: '4px 10px', borderRadius: '9999px' }}>
                    जम्मा: {filteredUsers.length} प्रयोगकर्ता
                  </span>
                </div>

                {/* Filters Row */}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', flex: '1 1 200px' }}>
                    <Search size={15} style={{ position: 'absolute', left: '10px', top: '9px', color: '#94a3b8' }} />
                    <input
                      type="text"
                      placeholder="नाम वा इमेल खोज्नुहोस्..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '6px 12px 6px 32px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.82rem',
                      }}
                    />
                  </div>

                  <select
                    value={userTenantFilter}
                    onChange={(e) => setUserTenantFilter(e.target.value)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <option value="all">सबै पालिकाहरू (All Tenants)</option>
                    <option value="panchpokhari">पाँचपोखरी थाङपाल</option>
                    <option value="helambu">हेलम्बु गाउँपालिका</option>
                    <option value="melamchi">मेलम्ची नगरपालिका</option>
                    {tenants
                      .filter((t) => !['panchpokhari', 'helambu', 'melamchi'].includes(t.subdomain || t.id))
                      .map((t) => (
                        <option key={t.id} value={t.subdomain || t.id}>
                          {t.nameNp}
                        </option>
                      ))}
                    <option value="super_admin">केन्द्रीय Root Admin</option>
                  </select>

                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.82rem',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <option value="all">पालिका एडमिन मात्र (Default)</option>
                    {ROLE_DEFINITIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: showAllPalikaStaff ? '#eff6ff' : '#f8fafc',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: showAllPalikaStaff ? '#1d4ed8' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={showAllPalikaStaff}
                      onChange={(e) => setShowAllPalikaStaff(e.target.checked)}
                    />
                    <span>सबै कर्मचारी देखाउनुहोस्</span>
                  </label>
                </div>

                {/* Users Table */}
                <div style={{ overflowX: 'auto' }}>
                  <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                        <th style={{ padding: '10px 12px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>प्रयोगकर्ता</th>
                        <th style={{ padding: '10px 12px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>पालिका (Tenant)</th>
                        <th style={{ padding: '10px 12px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>तोकिएको भूमिका</th>
                        <th style={{ padding: '10px 12px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>वडा</th>
                        <th style={{ padding: '10px 12px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>स्थिति</th>
                        <th style={{ padding: '10px 12px', borderBottom: '2px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>कार्य</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>
                            कुनै प्रयोगकर्ता भेटिएन।
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const roleInfo = getRoleInfo(u.role);
                          return (
                            <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px' }}>
                                <strong style={{ color: '#0f172a', display: 'block' }}>{u.fullName}</strong>
                                <small style={{ color: '#64748b' }}>{u.email}</small>
                              </td>

                              <td style={{ padding: '12px' }}>
                                <span
                                  style={{
                                    backgroundColor: u.tenantId === 'all' || u.role === 'super_admin' ? '#f5f3ff' : '#f0fdf4',
                                    color: u.tenantId === 'all' || u.role === 'super_admin' ? '#7c3aed' : '#15803d',
                                    border: `1px solid ${u.tenantId === 'all' || u.role === 'super_admin' ? '#ddd6fe' : '#bbf7d0'}`,
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {getTenantName(u.tenantId)}
                                </span>
                              </td>

                              <td style={{ padding: '12px' }}>
                                <span
                                  title={roleInfo.desc}
                                  style={{
                                    backgroundColor: roleInfo.bg,
                                    color: roleInfo.color,
                                    border: `1px solid ${roleInfo.border}`,
                                    padding: '3px 10px',
                                    borderRadius: '9999px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <ShieldCheck size={12} />
                                  <span>{roleInfo.label}</span>
                                </span>
                              </td>

                              <td style={{ padding: '12px', fontWeight: 600, color: '#475569' }}>
                                {u.wardNumber ? `वडा नं ${u.wardNumber}` : '-'}
                              </td>

                              <td style={{ padding: '12px' }}>
                                <span
                                  style={{
                                    color: u.status === 'active' ? '#059669' : '#dc2626',
                                    backgroundColor: u.status === 'active' ? '#ecfdf5' : '#fef2f2',
                                    padding: '2px 8px',
                                    borderRadius: '9999px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  {u.status === 'active' ? '● सक्रिय' : '○ निष्क्रिय'}
                                </span>
                              </td>

                              <td style={{ padding: '12px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                  {/* Assign Role / Edit Button */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingUser({ ...u });
                                      setEditUserPassword('');
                                      setShowEditPassword(false);
                                    }}
                                    title="भूमिका वा पासवर्ड परिवर्तन गर्नुहोस्"
                                    style={{
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      border: '1px solid #93c5fd',
                                      backgroundColor: '#eff6ff',
                                      color: '#1d4ed8',
                                      fontSize: '0.75rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                  >
                                    <Key size={13} />
                                    <span>Role / Password</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserStatus(u.id)}
                                    title={u.status === 'active' ? 'खाता निष्क्रिय गर्नुहोस्' : 'खाता सक्रिय गर्नुहोस्'}
                                    style={{
                                      padding: '5px 8px',
                                      borderRadius: '6px',
                                      border: '1px solid #cbd5e1',
                                      backgroundColor: '#fff',
                                      color: u.status === 'active' ? '#dc2626' : '#059669',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {u.status === 'active' ? <Lock size={13} /> : <Unlock size={13} />}
                                  </button>

                                  {u.id !== 'u1' && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteUser(u.id, u.fullName)}
                                      title="प्रयोगकर्ता हटाउनुहोस्"
                                      style={{
                                        padding: '5px 8px',
                                        borderRadius: '6px',
                                        border: '1px solid #fecaca',
                                        backgroundColor: '#fff',
                                        color: '#dc2626',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <Trash2 size={13} />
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
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              TAB 4: ROLES & RBAC PERMISSION MATRIX
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'roles' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Top Banner with Quick Assign Role Action */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '18px',
                  padding: '1.25rem 1.5rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ backgroundColor: '#2563eb', color: '#fff', padding: '2px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 800 }}>
                      MULTI-TENANT RBAC
                    </span>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                      भूमिका तथा पहुँच नियन्त्रण (RBAC Matrix)
                    </h3>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569', maxWidth: '750px' }}>
                    यो तालिकाले प्रत्येक भूमिका (Role) लाई प्लेटफर्मका विभिन्न मोड्युलहरूमा प्राप्त अधिकार देखाउँछ। कुनै पनि प्रयोगकर्ता वा कर्मचारीलाई भूमिका तोक्न तलको बटन थिच्नुहोस्।
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '10px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(37,99,235,0.3)',
                  }}
                >
                  <Key size={16} />
                  <span>प्रयोगकर्तालाई भूमिका तोक्नुहोस् (Assign Role)</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              {/* Role Distribution Summary Badges */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                {[
                  { role: 'super_admin', label: 'Super Admin', count: usersList.filter((u) => u.role === 'super_admin').length, color: '#dc2626', bg: '#fef2f2' },
                  { role: 'admin', label: 'Palika Admin', count: usersList.filter((u) => u.role === 'admin').length, color: '#2563eb', bg: '#eff6ff' },
                  { role: 'cao', label: 'CAO (प्रशासकीय अधिकृत)', count: usersList.filter((u) => u.role === 'cao').length, color: '#7c3aed', bg: '#f5f3ff' },
                  { role: 'planning_officer', label: 'Planning Officer', count: usersList.filter((u) => u.role === 'planning_officer').length, color: '#059669', bg: '#ecfdf5' },
                  { role: 'ward_user', label: 'Ward Users (वडा)', count: usersList.filter((u) => u.role === 'ward_user').length, color: '#0891b2', bg: '#ecfeff' },
                ].map((item) => (
                  <div
                    key={item.role}
                    onClick={() => {
                      setUserRoleFilter(item.role);
                      setActiveTab('users');
                    }}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '14px',
                      padding: '14px',
                      border: '1px solid #e2e8f0',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>{item.label}</span>
                      <h4 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '2px 0 0', color: item.color }}>
                        {toNepaliDigits(item.count)} जना
                      </h4>
                    </div>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: item.bg, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <UserCheck size={18} />
                    </div>
                  </div>
                ))}
              </div>

              {/* RBAC Matrix Table */}
              <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      मोड्युल अनुसार अधिकार तालिका (Permission Matrix)
                    </h4>
                    <small style={{ color: '#64748b' }}>कुन भूमिकाले कुन मोड्युलमा के-के कार्य गर्न सक्छन् भन्ने विवरण</small>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>मोड्युल / सेवा</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>Super Admin</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>Palika Admin</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>CAO (प्रशासकीय)</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>Planning (योजना)</th>
                        <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>Ward User (वडा)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { mod: 'नागरिक बडापत्र तथा ई-सिफारिस', sa: 'Full Access', pa: 'Palika Level', cao: 'Approve/Sign', po: 'Manage', wu: 'Ward Only' },
                        { mod: 'दर्ता तथा चलानी प्रणाली', sa: 'Full Access', pa: 'Palika Level', cao: 'Approve/Sign', po: 'Manage', wu: 'Ward Only' },
                        { mod: 'योजना तथा कार्यक्रम व्यवस्थापन', sa: 'Full Access', pa: 'Palika Level', cao: 'Approve/Sign', po: 'Full Manage', wu: '-' },
                        { mod: 'राजस्व, कर तथा दस्तुर संकलन', sa: 'Full Access', pa: 'Palika Level', cao: 'Approve/Audit', po: 'View Reports', wu: 'Ward Entry' },
                        { mod: 'विपद् व्यवस्थापन तथा SMS गेटवे', sa: 'Full Access', pa: 'Palika Level', cao: 'Broadcast Sign', po: '-', wu: 'Ward Alert' },
                        { mod: 'स्वास्थ्य, शिक्षा तथा सामाजिक अभिलेख', sa: 'Full Access', pa: 'Palika Level', cao: 'Approve/Sign', po: 'Manage', wu: 'Ward Only' },
                        { mod: 'GIS नक्सा तथा सेन्सर स्ट्रिम', sa: 'Full Access', pa: 'Palika Level', cao: 'Approve/Sign', po: 'Manage', wu: '-' },
                        { mod: 'प्रणाली सेटिङ तथा आर्थिक वर्ष', sa: 'Full Access', pa: '-', cao: '-', po: '-', wu: '-' },
                      ].map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '14px', fontWeight: 700, color: '#0f172a' }}>{row.mod}</td>
                          <td style={{ padding: '14px', color: '#059669', fontWeight: 700 }}>
                            <span style={{ backgroundColor: '#ecfdf5', padding: '2px 8px', borderRadius: '6px' }}>{row.sa}</span>
                          </td>
                          <td style={{ padding: '14px', color: row.pa !== '-' ? '#059669' : '#94a3b8', fontWeight: 600 }}>
                            {row.pa !== '-' ? <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: '6px' }}>{row.pa}</span> : '-'}
                          </td>
                          <td style={{ padding: '14px', color: row.cao !== '-' ? '#7c3aed' : '#94a3b8', fontWeight: 600 }}>
                            {row.cao !== '-' ? <span style={{ backgroundColor: '#f5f3ff', color: '#7c3aed', padding: '2px 8px', borderRadius: '6px' }}>{row.cao}</span> : '-'}
                          </td>
                          <td style={{ padding: '14px', color: row.po !== '-' ? '#059669' : '#94a3b8', fontWeight: 600 }}>
                            {row.po !== '-' ? <span style={{ backgroundColor: '#ecfdf5', color: '#059669', padding: '2px 8px', borderRadius: '6px' }}>{row.po}</span> : '-'}
                          </td>
                          <td style={{ padding: '14px', color: row.wu !== '-' ? '#0891b2' : '#94a3b8', fontWeight: 600 }}>
                            {row.wu !== '-' ? <span style={{ backgroundColor: '#ecfeff', color: '#0891b2', padding: '2px 8px', borderRadius: '6px' }}>{row.wu}</span> : '-'}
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

          {/* ══════════════════════════════════════════════════════════
              TAB 5: SYSTEM SETTINGS
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
                  केन्द्रीय प्रणाली सेटिङ (Global System Settings)
                </h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.5rem' }}>
                  क्लाउड पूर्वाधार, SMS गेटवे तथा प्लेटफर्म ब्रान्डिङ
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '650px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      प्लेटफर्म ब्रान्डिङ नाम
                    </label>
                    <input
                      type="text"
                      value={systemSettings.platformName}
                      onChange={(e) => setSystemSettings({ ...systemSettings, platformName: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                      Google OAuth Web Client ID (नागरिक पोर्टल Google Login का लागि)
                    </label>
                    <input
                      type="text"
                      placeholder="1234567890-xxxxxxxx.apps.googleusercontent.com"
                      value={systemSettings.googleClientId}
                      onChange={(e) => setSystemSettings({ ...systemSettings, googleClientId: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontSize: '0.84rem' }}
                    />
                    <small style={{ color: '#64748b', fontSize: '0.74rem' }}>
                      Google Cloud Console मा `https://digitaltwin.smartptrm.com` का लागि बनाइएको Web Client ID यहाँ राख्दा नागरिक पोर्टलमा सिधै Google बाट Activate बटन चल्छ।
                    </small>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                    <div>
                      <strong style={{ fontSize: '0.88rem', display: 'block', color: '#0f172a' }}>आपतकालीन SMS गेटवे (NTC / Sparrow SMS)</strong>
                      <small style={{ color: '#64748b' }}>विपद् पूर्वसूचनाको नागरिक प्रसारणका लागि जडित गेटवे</small>
                    </div>
                    <span style={{ color: '#059669', fontWeight: 700, fontSize: '0.82rem' }}>सक्रिय</span>
                  </div>

                  <button
                    onClick={async () => {
                      const token = localStorage.getItem('p5_token');
                      try {
                        await axios.post(
                          '/api/v1/settings/bulk',
                          {
                            platform_name: systemSettings.platformName,
                            google_client_id: systemSettings.googleClientId.trim(),
                          },
                          { headers: token ? { Authorization: `Bearer ${token}` } : {} }
                        );
                        showToast('प्रणाली सेटिङ तथा Google Client ID सफलतापूर्वक सुरक्षित गरियो!');
                      } catch {
                        showToast('सेटिङ सुरक्षित गर्न सकिएन (Admin अनुमति आवश्यक)।');
                      }
                    }}
                    style={{
                      padding: '10px 24px',
                      backgroundColor: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '9999px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      alignSelf: 'flex-start',
                      boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                    }}
                  >
                    सेटिङ सुरक्षित गर्नुहोस्
                  </button>
                </div>
              </div>

              {/* Full Database Backup & Disaster Recovery Module */}
              <Suspense fallback={<div style={{ padding: '1rem', color: '#64748b' }}>लोड हुँदैछ...</div>}>
                <BackupManagement />

                {/* Centralized Municipal Data Export Hub */}
                <div style={{ marginTop: '2rem' }}>
                  <DataExportCenter />
                </div>
              </Suspense>
            </div>
          )}


      {/* ── ROLE ASSIGNMENT & TENANT EDIT MODAL ── */}
      {editingUser && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
          onClick={() => setEditingUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '2rem',
              width: '100%',
              maxWidth: '520px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e2e8f0',
              animation: 'fadeIn 0.15s ease-out',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    backgroundColor: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Key size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                    भूमिका तथा पहुँच परिवर्तन (Assign Role)
                  </h3>
                  <small style={{ color: '#64748b' }}>Multi-Tenant Role & Municipality Setup</small>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateUserRole} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {/* User Identity Info */}
              <div style={{ backgroundColor: '#f8fafc', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  प्रयोगकर्ता विवरण
                </span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                  <strong style={{ fontSize: '0.95rem', color: '#0f172a' }}>{editingUser.fullName}</strong>
                  <span style={{ fontSize: '0.8rem', color: '#475569' }}>{editingUser.email}</span>
                </div>
              </div>

              {/* Municipality (Tenant) Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  सम्बन्धित स्थानीय तह (Municipality / Tenant) *
                </label>
                <select
                  value={editingUser.tenantId || 'panchpokhari'}
                  onChange={(e) => setEditingUser({ ...editingUser, tenantId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.88rem',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <option value="panchpokhari">पाँचपोखरी थाङपाल गाउँपालिका</option>
                  <option value="helambu">हेलम्बु गाउँपालिका</option>
                  <option value="melamchi">मेलम्ची नगरपालिका</option>
                  {tenants
                    .filter((t) => !['panchpokhari', 'helambu', 'melamchi'].includes(t.id))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nameNp}
                      </option>
                    ))}
                  <option value="all">केन्द्रीय प्रशासन (All Tenants / Super Admin)</option>
                </select>
                <small style={{ display: 'block', marginTop: '3px', fontSize: '0.72rem', color: '#64748b' }}>
                  यो प्रयोगकर्ता कुन पालिकाको डेटाबेसमा सिमित रहनेछ भन्ने निर्धारण गर्नुहोस्
                </small>
              </div>

              {/* Role Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  तोकिने भूमिका (Role Assignment) *
                </label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.88rem',
                    backgroundColor: '#ffffff',
                  }}
                >
                  {ROLE_DEFINITIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <div
                  style={{
                    marginTop: '6px',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    backgroundColor: getRoleInfo(editingUser.role).bg,
                    border: `1px solid ${getRoleInfo(editingUser.role).border}`,
                    color: getRoleInfo(editingUser.role).color,
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  {getRoleInfo(editingUser.role).desc}
                </div>
              </div>

              {/* Ward Number (if Ward User) */}
              {editingUser.role === 'ward_user' && (
                <div style={{ backgroundColor: '#f0fdf4', padding: '10px 14px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#15803d', marginBottom: '4px' }}>
                    वडा नम्बर (Ward Number) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    value={editingUser.wardNumber || 1}
                    onChange={(e) => setEditingUser({ ...editingUser, wardNumber: parseInt(e.target.value) || 1 })}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: '6px',
                      border: '1px solid #86efac',
                      fontSize: '0.88rem',
                    }}
                  />
                </div>
              )}

              {/* Status Toggle */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  खाता स्थिति (Account Status)
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600, color: '#059669' }}>
                    <input
                      type="radio"
                      name="status"
                      checked={editingUser.status === 'active'}
                      onChange={() => setEditingUser({ ...editingUser, status: 'active' })}
                    />
                    सक्रिय (Active)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 600, color: '#dc2626' }}>
                    <input
                      type="radio"
                      name="status"
                      checked={editingUser.status === 'inactive'}
                      onChange={() => setEditingUser({ ...editingUser, status: 'inactive' })}
                    />
                    निष्क्रिय (Disabled)
                  </label>
                </div>
              </div>

              {/* Reset / Change Password Field */}
              <div style={{ backgroundColor: '#fffbeb', padding: '12px 14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#92400e', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Key size={14} />
                    <span>पासवर्ड रिसेट गर्नुहोस् (Reset / Change Password)</span>
                  </label>
                  <span style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600 }}>ऐच्छिक (खाली छोडे पुरानै रहनेछ)</span>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    placeholder="नयाँ पासवर्ड राख्नुहोस् (परिवर्तन नगर्ने भए खाली छोड्नुहोस्)"
                    value={editUserPassword}
                    onChange={(e) => setEditUserPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 36px 8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #fcd34d',
                      fontSize: '0.88rem',
                      backgroundColor: '#ffffff',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword(!showEditPassword)}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#92400e',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title={showEditPassword ? 'पासवर्ड लुकाउनुहोस्' : 'पासवर्ड देखाउनुहोस्'}
                  >
                    {showEditPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <small style={{ display: 'block', marginTop: '3px', fontSize: '0.72rem', color: '#78350f' }}>
                  यस प्रयोगकर्ताको लगइन पासवर्ड बदल्न चाहेमा मात्र यहाँ नयाँ पासवर्ड लेख्नुहोस् (कम्तीमा ६ अक्षर)।
                </small>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                  }}
                >
                  भूमिका अद्यावधिक गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  );
};

export default SuperAdminUsersRolesSettingsTabs;

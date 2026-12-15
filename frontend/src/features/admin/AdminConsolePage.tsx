import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTenant } from '../../context/TenantContext';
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
  Phone,
  Mail,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  Trash2,
  ExternalLink,
  UserCheck,
  UserX,
  AlertCircle,
  UserPlus,
  HeartPulse,
  Database,
  FileSpreadsheet,
  CalendarRange,
  RefreshCw,
} from 'lucide-react';
import { ROLE_DEFINITIONS } from '../super-admin/SuperAdminPage';
import { api } from '../../api/client';
import { representativesApi } from '../../api/representatives';
import { branchesApi, type Branch } from '../../api/branches';
import { rtiApi, type RtiRequest, type RtiStatus } from '../../api/rti';
import { usersApi, type User as ApiUser, type Role as ApiRole } from '../../api/users';
import { UserActionModal } from './UserActionModal';
import { SecurityAuditPage } from '../security-audit/SecurityAuditPage';
import { BackupManagement } from './BackupManagement';
import { DataExportCenter } from './DataExportCenter';
import { FiscalYearManagement } from './FiscalYearManagement';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';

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
      alert('स्थिति परिवर्तन गर्न असफल भयो।');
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

  // Branches State & API Query
  const navigate = useNavigate();
  const [branchTypeFilter, setBranchTypeFilter] = useState<'all' | 'palika' | 'ward'>('all');
  const [branchSearch, setBranchSearch] = useState('');
  const [expandedBranchId, setExpandedBranchId] = useState<string | null>(null);

  const { data: branches = [], isLoading: isLoadingBranches } = useQuery<Branch[]>({
    queryKey: ['branches', branchTypeFilter],
    queryFn: () => branchesApi.getAll(branchTypeFilter),
  });

  const branchMatrixPagination = usePagination(branches, 10, branchTypeFilter);

  const { data: branchEOfficeSummary } = useQuery<{ branches: Array<{ branchName: string; activeFilesCount: number; incomingMovementsCount: number; unreadCount: number }> }>({
    queryKey: ['eoffice-branch-summary'],
    queryFn: () => api.get('/e-office/branch-summary'),
  });

  // RTI (Right to Information) State & API Query
  const [rtiStatusFilter, setRtiStatusFilter] = useState<string>('all');
  const [rtiSearch, setRtiSearch] = useState('');
  const [selectedRti, setSelectedRti] = useState<RtiRequest | null>(null);
  const [rtiActionNotes, setRtiActionNotes] = useState('');
  const [rtiAttachmentUrl, setRtiAttachmentUrl] = useState('');
  const [rtiStatusUpdate, setRtiStatusUpdate] = useState<RtiStatus>('pending');

  const { data: rtiRequests = [], isLoading: isLoadingRti } = useQuery<RtiRequest[]>({
    queryKey: ['rtiRequests', rtiStatusFilter],
    queryFn: () => rtiApi.getAll(rtiStatusFilter),
  });

  // Complete Features / Modules Matrix (5-Layer Digital Twin)
  const FEATURES = [
    { id: 'f_executive', name: 'कार्यपालिका कमान्ड ड्यासवोर्ड (Executive BI)' },
    { id: 'f_dashboard', name: 'दैनिक कार्यसञ्चालन (Overview)' },
    { id: 'f_progress', name: 'प्रगति तथा अनुगमन प्रतिवेदन (Progress Reports)' },
    { id: 'f_ai', name: 'एआई पालिका सहायक (AI Municipal Copilot)' },
    { id: 'f_mdm', name: 'मास्टर डाटा व्यवस्थापन (MDM Core Foundation)' },
    { id: 'f_master', name: 'घरधुरी तथा जनसांख्यिकी ३६० (Household Demographics)' },
    { id: 'f_eoffice', name: 'एकीकृत ई-अफिस तथा टिप्पणी (E-Office Tippani)' },
    { id: 'f_darta', name: 'दर्ता तथा चलानी अभिलेख (Darta Chalani)' },
    { id: 'f_digital_sifaris', name: 'डिजिटल सिफारिस प्रणाली (Digital Sifaris 40+)' },
    { id: 'f_portal', name: 'नागरिक सेवा पोर्टल (Citizen 360)' },
    { id: 'f_charter', name: 'नागरिक बडापत्र (Citizen Charter)' },
    { id: 'f_recruitment', name: 'खुला अनलाइन दरखास्त तथा पदपूर्ति (e-Recruitment)' },
    { id: 'f_open_training', name: 'खुला नागरिक तालिम पोर्टल (Open Training)' },
    { id: 'f_hrms', name: 'कर्मचारी अभिलेख तथा कार्यभार (HRMS & Tasks)' },
    { id: 'f_judicial', name: 'न्यायिक समिति तथा मेलमिलाप (Judicial)' },
    { id: 'f_project_lifecycle', name: 'सम्पूर्ण आयोजना जीवनचक्र ३६० (Project Lifecycle)' },
    { id: 'f_planning', name: 'वार्षिक योजना तथा कार्यक्रम (Planning & LMBIS)' },
    { id: 'f_procurement', name: 'ई-बोलपत्र तथा सार्वजनिक खरिद (Procurement)' },
    { id: 'f_assets', name: 'जिन्सी तथा सम्पत्ति व्यवस्थापन (Assets / PAMS)' },
    { id: 'f_employment', name: 'रोजगार सेवा केन्द्र (Employment / PMEP)' },
    { id: 'f_ebps', name: 'डिजिटल नक्सा पास (e-BPS Building Permit)' },
    { id: 'f_asset_twin', name: '३डी/जीआईएस डिजिटल ट्विन (3D GIS Asset Twin)' },
    { id: 'f_gis', name: 'डिजिटल क्याडास्ट्रल नक्सा (GIS Map)' },
    { id: 'f_vital', name: 'सामाजिक सुरक्षा तथा घटना दर्ता (SSIS)' },
    { id: 'f_revenue', name: 'स्थानीय राजस्व तथा कर (e-Tax)' },
    { id: 'f_business', name: 'व्यवसाय दर्ता तथा नियमन (Business Registration)' },
    { id: 'f_grievance', name: 'नागरिक गुनासो व्यवस्थापन (Grievance Redressal)' },
    { id: 'f_disaster', name: 'विपद् जोखिम व्यवस्थापन (Disaster Risk Twin)' },
    { id: 'f_education', name: 'शिक्षा तथा विद्यालय व्यवस्थापन (Education IEMIS)' },
    { id: 'f_health', name: 'स्वास्थ्य सेवा व्यवस्थापन (Health HMIS)' },
    { id: 'f_agriculture', name: 'कृषि तथा कृषक प्रोफाइल (Agriculture & Farmer Twin)' },
    { id: 'f_tourism', name: 'पर्यटन तथा सम्पदा (Tourism & Cultural Twin)' },
    { id: 'f_library', name: 'डिजिटल पुस्तकालय (Digital Library)' },
    { id: 'f_museum', name: 'सांस्कृतिक सङ्ग्रहालय (Cultural Museum)' },
    { id: 'f_social_audit', name: 'सामाजिक परीक्षण तथा सुशासन (Social Audit)' }
  ];

  // Map of Roles to assigned Feature IDs
  const { data: dbRoles = [], isLoading: isLoadingRoles } = useQuery<ApiRole[]>({
    queryKey: ['roles'],
    queryFn: async () => {
      const roles = await usersApi.getRoles();
      if (Array.isArray(roles) && roles.length > 0) {
        try {
          localStorage.setItem('p5_role_permissions', JSON.stringify(roles));
        } catch { }
      }
      return roles;
    },
  });

  const updateRolePermissionsMutation = useMutation({
    mutationFn: ({ roleName, permissions }: { roleName: string; permissions: string[] }) =>
      usersApi.updateRolePermissions(roleName, permissions),
    onSuccess: (_savedRole, variables) => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      try {
        const cached = localStorage.getItem('p5_role_permissions');
        let list: any[] = cached ? JSON.parse(cached) : [];
        const idx = list.findIndex((r: any) => r.name === variables.roleName);
        if (idx >= 0) {
          list[idx].permissions = variables.permissions;
        } else {
          list.push({ name: variables.roleName, permissions: variables.permissions });
        }
        localStorage.setItem('p5_role_permissions', JSON.stringify(list));
      } catch { }
    },
    onError: (error) => {
      console.error('Failed to update role permissions:', error);
      alert('अनुमति अद्यावधिक गर्दा त्रुटि भयो।');
    }
  });

  const handleTogglePermission = (roleId: string, featureId: string) => {
    const role = dbRoles.find(r => r.name === roleId);
    if (!role) return;

    const currentPermissions = role.permissions || [];
    const updated = currentPermissions.includes(featureId)
      ? currentPermissions.filter(id => id !== featureId)
      : [...currentPermissions, featureId];

    updateRolePermissionsMutation.mutate({ roleName: roleId, permissions: updated });
  };

  // Live DB-backed Ward & Branch Feature Matrices (stored in PostgreSQL system_settings)
  const totalTenantWards = Math.max(1, Math.min(33, Number(settings?.total_wards || 8)));
  const wardNumbersList = useMemo(
    () => Array.from({ length: totalTenantWards }, (_, i) => i + 1),
    [totalTenantWards]
  );

  const { data: adminSettingsMap = {} } = useQuery<Record<string, string>>({
    queryKey: ['admin-feature-matrices', tenantId],
    queryFn: async () => {
      const res: any = await api.get('/settings');
      return (res && typeof res === 'object' && !Array.isArray(res)) ? (res.data || res) : {};
    },
  });

  const [wardFeatureMatrix, setWardFeatureMatrix] = useState<Record<string, number[]>>({});
  const [branchFeatureMatrix, setBranchFeatureMatrix] = useState<Record<string, string[]>>({});
  const [matrixSavedMsg, setMatrixSavedMsg] = useState<string>('');

  useEffect(() => {
    try {
      const rawWard = adminSettingsMap.ward_feature_matrix;
      if (rawWard) {
        const parsed = JSON.parse(rawWard);
        if (parsed && typeof parsed === 'object') setWardFeatureMatrix(parsed);
      } else {
        const defaults: Record<string, number[]> = {};
        FEATURES.slice(0, 8).forEach((f) => {
          defaults[f.id] = wardNumbersList;
        });
        setWardFeatureMatrix(defaults);
      }
    } catch {
      setWardFeatureMatrix({});
    }
    try {
      const rawBranch = adminSettingsMap.branch_feature_matrix;
      if (rawBranch) {
        const parsedB = JSON.parse(rawBranch);
        if (parsedB && typeof parsedB === 'object') setBranchFeatureMatrix(parsedB);
      } else {
        setBranchFeatureMatrix({});
      }
    } catch {
      setBranchFeatureMatrix({});
    }
  }, [adminSettingsMap.ward_feature_matrix, adminSettingsMap.branch_feature_matrix, totalTenantWards]);

  const saveFeatureMatrixMutation = useMutation({
    mutationFn: async ({ key, value, description }: { key: string; value: string; description: string }) =>
      api.post('/settings', { key, value, description }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feature-matrices', tenantId] });
      setMatrixSavedMsg('✓ सुविधा म्यापिङ डेटाबेसमा सुरक्षित गरियो');
      setTimeout(() => setMatrixSavedMsg(''), 2500);
    },
  });

  const handleToggleWardFeature = (featureId: string, wardNo: number) => {
    setWardFeatureMatrix((prev) => {
      const current = prev[featureId] || [];
      const nextWards = current.includes(wardNo)
        ? current.filter((w) => w !== wardNo)
        : [...current, wardNo].sort((a, b) => a - b);
      const next = { ...prev, [featureId]: nextWards };
      saveFeatureMatrixMutation.mutate({
        key: 'ward_feature_matrix',
        value: JSON.stringify(next),
        description: 'Ward-level module feature access matrix',
      });
      return next;
    });
  };

  const handleToggleBranchFeature = (branchId: string, featureId: string) => {
    setBranchFeatureMatrix((prev) => {
      const current = prev[branchId] || [];
      const nextFeatures = current.includes(featureId)
        ? current.filter((f) => f !== featureId)
        : [...current, featureId];
      const next = { ...prev, [branchId]: nextFeatures };
      saveFeatureMatrixMutation.mutate({
        key: 'branch_feature_matrix',
        value: JSON.stringify(next),
        description: 'Branch-level module feature assignment matrix',
      });
      return next;
    });
  };

  const resetBranchDefaultsMutation = useMutation({
    mutationFn: () => usersApi.resetBranchDefaults(),
    onSuccess: (roles) => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
      try {
        if (Array.isArray(roles) && roles.length > 0) {
          localStorage.setItem('p5_role_permissions', JSON.stringify(roles));
        }
      } catch { }
      setMatrixSavedMsg('✓ सबै भूमिकालाई सम्बन्धित शाखाको मात्र अधिकार (Branch-Only) मा रिसेट गरियो');
      setTimeout(() => setMatrixSavedMsg(''), 3500);
    },
    onError: () => {
      alert('शाखागत मानक रिसेट गर्दा त्रुटि भयो।');
    }
  });

  const handleResetBranchDefaults = () => {
    if (!window.confirm('के तपाईं सबै भूमिकाहरूलाई सम्बन्धित शाखाको मात्र अधिकार (Branch-Only) मा रिसेट गर्न चाहनुहुन्छ? त्यसपछि कुनै विशेष (Specific) सुविधा दिनुपरेमा तलको कोठामा टिक लगाउन सक्नुहुन्छ।')) return;
    resetBranchDefaultsMutation.mutate();
  };

  const handleGrantAllPermissions = () => {
    if (!window.confirm('के तपाईं निश्चित हुनुहुन्छ? यसले सबै भूमिकाहरूलाई सबै सुविधाहरूको पहुँच दिनेछ।')) return;

    ROLE_DEFINITIONS.filter(r => r.value !== 'super_admin' && r.value !== 'it_admin').forEach(role => {
      updateRolePermissionsMutation.mutate({ roleName: role.value, permissions: FEATURES.map(f => f.id) });
    });
  };

  const handleRevokeAllPermissions = () => {
    if (!window.confirm('के तपाईं निश्चित हुनुहुन्छ? यसले सबै भूमिकाहरूबाट सबै सुविधाहरूको पहुँच हटाउनेछ।')) return;

    ROLE_DEFINITIONS.filter(r => r.value !== 'super_admin' && r.value !== 'it_admin').forEach(role => {
      updateRolePermissionsMutation.mutate({ roleName: role.value, permissions: [] });
    });
  };

  const handleToggleRoleAllPermissions = (roleId: string) => {
    const role = dbRoles.find(r => r.name === roleId);
    const currentPermissions = role?.permissions || [];
    // If they already have all permissions, clear them; otherwise grant all
    const permissions = currentPermissions.length === FEATURES.length ? [] : FEATURES.map(f => f.id);
    updateRolePermissionsMutation.mutate({ roleName: roleId, permissions });
  };

  const handleToggleFeatureAllRoles = (featureId: string) => {
    const validRoles = ROLE_DEFINITIONS.filter(r => r.value !== 'super_admin' && r.value !== 'it_admin');

    // Check if every valid role already has this feature
    const allHaveIt = validRoles.every(role => {
      const dbRole = dbRoles.find(r => r.name === role.value);
      return dbRole ? (dbRole.permissions || []).includes(featureId) : false;
    });

    // Update each role
    validRoles.forEach(role => {
      const dbRole = dbRoles.find(r => r.name === role.value);
      const currentPermissions = dbRole ? (dbRole.permissions || []) : [];

      let updated: string[];
      if (allHaveIt) {
        // revoke from all
        updated = currentPermissions.filter(id => id !== featureId);
      } else {
        // grant to all
        updated = currentPermissions.includes(featureId) ? currentPermissions : [...currentPermissions, featureId];
      }
      updateRolePermissionsMutation.mutate({ roleName: role.value, permissions: updated });
    });
  };

  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Partial<Branch> | null>(null);
  const [responsibilitiesText, setResponsibilitiesText] = useState('');

  // Dynamic Master Data Lookups for Branch Head & Ward Chair Assignment
  const { data: hrmsEmployees = [] } = useQuery<any[]>({
    queryKey: ['employees', 'lookup'],
    queryFn: () => api.get<any[]>('/employees'),
    enabled: branchModalOpen,
  });

  const { data: allRepresentatives = [] } = useQuery<any[]>({
    queryKey: ['representatives', 'lookup'],
    queryFn: () => representativesApi.getAll(),
    enabled: branchModalOpen,
  });

  const handleOpenBranchModal = (branch?: Branch) => {
    if (branch) {
      setEditingBranch(branch);
      setResponsibilitiesText(branch.rolesAndResponsibilities ? branch.rolesAndResponsibilities.join('\n') : '');
    } else {
      setEditingBranch({
        name: '',
        code: '',
        type: 'palika',
        wardNumber: undefined,
        headEmployeeName: '',
        contactPhone: '',
        email: '',
        isInformationOfficerBranch: false,
        isGrievanceOfficerBranch: false,
        status: 'active',
      });
      setResponsibilitiesText('');
    }
    setBranchModalOpen(true);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch || !editingBranch.name) return;

    const parsedRoles = responsibilitiesText
      .split('\n')
      .map(r => r.trim())
      .filter(r => r.length > 0);

    const payload: Partial<Branch> = {
      ...editingBranch,
      rolesAndResponsibilities: parsedRoles,
    };

    try {
      if (editingBranch.id) {
        await branchesApi.update(editingBranch.id, payload);
      } else {
        await branchesApi.create(payload);
      }
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['official-branches'] });
      queryClient.invalidateQueries({ queryKey: ['action-plans'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['representatives'] });
      setBranchModalOpen(false);
    } catch (err) {
      alert('शाखा सुरक्षित गर्दा समस्या आयो।');
    }
  };

  const handleDeleteBranch = async (id: string, name: string) => {
    if (!window.confirm(`के तपाईं निश्चित हुनुहुन्छ "${name}" शाखा हटाउन चाहनुहुन्छ?`)) return;
    try {
      await branchesApi.remove(id);
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      queryClient.invalidateQueries({ queryKey: ['official-branches'] });
      queryClient.invalidateQueries({ queryKey: ['action-plans'] });
    } catch (err) {
      alert('शाखा हटाउन सकिएन।');
    }
  };

  const handleOpenRtiModal = (rti: RtiRequest) => {
    setSelectedRti(rti);
    setRtiActionNotes(rti.actionTakenNotes || '');
    setRtiAttachmentUrl(rti.attachmentUrl || '');
    setRtiStatusUpdate(rti.status);
  };

  const handleSaveRtiAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRti) return;
    try {
      await rtiApi.update(selectedRti.id, {
        actionTakenNotes: rtiActionNotes,
        attachmentUrl: rtiAttachmentUrl,
        status: rtiStatusUpdate,
      });
      queryClient.invalidateQueries({ queryKey: ['rtiRequests'] });
      setSelectedRti(null);
      alert('सूचना मागको कारबाही/निर्णय सफलतापूर्वक अद्यावधिक भयो!');
    } catch (err) {
      alert('अद्यावधिक गर्दा त्रुटि भयो।');
    }
  };

  // Mock Audit Log
  const [auditLogs] = useState([
    { id: 'al1', action: 'कृषि अनुदान वितरण अद्यावधिक', user: 'admin@p5digital.local', module: 'Agriculture', time: '१० मिनेट अगाडि', status: 'success' },
    { id: 'al2', action: 'नयाँ प्रयोगकर्ता खाता सिर्जना (वडा सचिव)', user: 'cao@panchpokhari.gov.np', module: 'User Auth', time: '१ घण्टा अगाडि', status: 'success' },
    { id: 'al3', action: 'डिजिटल बडापत्र दस्तुर संशोधन', user: 'admin@p5digital.local', module: 'Citizen Charter', time: '३ घण्टा अगाडि', status: 'success' },
  ]);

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
      {activeTab === 'wards' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
            <table className="dt-table">
              <thead>
                <tr>
                  <th>वडा नं.</th>
                  <th>वडा केन्द्र / स्थान</th>
                  <th>स्थिति</th>
                  <th>कर्मचारी संख्या</th>
                  <th style={{ textAlign: 'right' }}>कार्य</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                  <tr key={w}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>वडा नं. {w}</td>
                    <td>वडा कार्यालय (पाँचपोखरी थाङपाल)</td>
                    <td><span className="dt-badge dt-badge-success">सक्रिय</span></td>
                    <td>५ जना</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="dt-btn dt-btn-outline" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                        कन्फिगर
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Branches Management */}
      {activeTab === 'branches' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Stat Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#eff6ff', color: '#2563eb' }}>
                <Building2 size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>जम्मा शाखा तथा कार्यालय</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{branches.length} वटा</div>
              </div>
            </div>

            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#f0fdf4', color: '#16a34a' }}>
                <ShieldCheck size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>पालिका स्तरका शाखाहरू</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{branches.filter(b => b.type === 'palika').length} वटा</div>
              </div>
            </div>

            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#faf5ff', color: '#9333ea' }}>
                <Layers size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>वडा कार्यालयहरू</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{branches.filter(b => b.type === 'ward').length} वटा</div>
              </div>
            </div>

            <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ padding: '0.75rem', borderRadius: '12px', background: '#fffbeb', color: '#d97706' }}>
                <FileText size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>विशेष अधिकारी तोकिएको</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#b45309' }}>सूचना & गुनासो अधिकृत</div>
              </div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="dt-card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', width: '280px' }}>
                <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="dt-input"
                  style={{ paddingLeft: '32px' }}
                  placeholder="शाखा वा जिम्मेवारी खोज्नुहोस्..."
                  value={branchSearch}
                  onChange={(e) => setBranchSearch(e.target.value)}
                />
              </div>

              <button
                onClick={() => setBranchTypeFilter('all')}
                className={`dt-btn ${branchTypeFilter === 'all' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                सबै शाखाहरू
              </button>
              <button
                onClick={() => setBranchTypeFilter('palika')}
                className={`dt-btn ${branchTypeFilter === 'palika' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                पालिका स्तर (Palika)
              </button>
              <button
                onClick={() => setBranchTypeFilter('ward')}
                className={`dt-btn ${branchTypeFilter === 'ward' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                वडा कार्यालय (Ward)
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                className="dt-btn dt-btn-outline"
                style={{ fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', borderColor: '#059669', color: '#047857', backgroundColor: '#ECFDF5' }}
                onClick={async () => {
                  try {
                    const res = await branchesApi.syncModules();
                    queryClient.invalidateQueries({ queryKey: ['branches'] });
                    queryClient.invalidateQueries({ queryKey: ['official-branches'] });
                    queryClient.invalidateQueries({ queryKey: ['action-plans'] });
                    queryClient.invalidateQueries({ queryKey: ['employees'] });
                    alert(
                      `आधिकारिक शाखा सिङ्क सफल भयो!\nआधिकारिक शाखा संख्या: ${res.officialBranchCount}\nअद्यावधिक गरिएका अभिलेख: ${res.totalUpdatedRows} वटा`
                    );
                  } catch (err) {
                    console.error('Failed to sync official branches', err);
                    alert('मोड्युलहरूमा शाखा सिङ्क गर्दा समस्या आयो।');
                  }
                }}
                title="यहाँ दर्ता भएका आधिकारिक शाखा नामहरूलाई वार्षिक कार्ययोजना, खरिद योजना, दर्ता/चलानी, परिपत्र, कर्मचारी लगायत सबै मोड्युलमा एकरूप (SSOT) बनाउनुहोस्"
              >
                <CheckCircle2 size={14} />
                <span>सबै मोड्युलमा शाखा सिङ्क (SSOT)</span>
              </button>

              <button
                className="dt-btn dt-btn-outline"
                style={{ fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                onClick={async () => {
                  try {
                    await branchesApi.seedDefault();
                    queryClient.invalidateQueries({ queryKey: ['branches'] });
                    queryClient.invalidateQueries({ queryKey: ['official-branches'] });
                  } catch (err) {
                    console.error('Failed to seed default branches', err);
                  }
                }}
                title="नेपाल सरकार तथा पालिका मानक शाखाहरू तथा वडा कार्यालयहरू स्वतः लोड गर्नुहोस्"
              >
                <RefreshCw size={14} />
                <span>मानक शाखाहरू लोड गर्नुहोस्</span>
              </button>

              <button className="dt-btn dt-btn-primary" onClick={() => handleOpenBranchModal()}>
                <Plus size={16} />
                <span>नयाँ शाखा थप्नुहोस्</span>
              </button>
            </div>
          </div>

          {/* Branches Table */}
          <div className="dt-table-wrapper">
            <div className="dt-responsive-table-wrapper">
              <table className="dt-table">
                <thead>
                  <tr>
                    <th>शाखा / महाशाखाको नाम</th>
                    <th>प्रकार र कोड</th>
                    <th>शाखा प्रमुख / सम्पर्क</th>
                    <th>तोकिएका विशेष भूमिका</th>
                    <th>कार्यक्षेत्र (Roles & Responsibilities)</th>
                    <th>ई-अफिस फाइलहरू</th>
                    <th>स्थिति</th>
                    <th style={{ textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingBranches ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '3rem' }}>शाखाहरू लोड हुँदैछन्...</td>
                    </tr>
                  ) : branches.filter(b => {
                    if (!branchSearch.trim()) return true;
                    const q = branchSearch.toLowerCase();
                    return (
                      b.name.toLowerCase().includes(q) ||
                      (b.code && b.code.toLowerCase().includes(q)) ||
                      (b.headEmployeeName && b.headEmployeeName.toLowerCase().includes(q)) ||
                      (b.rolesAndResponsibilities && b.rolesAndResponsibilities.some(r => r.toLowerCase().includes(q)))
                    );
                  }).length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        कुनै शाखा फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    branches
                      .filter(b => {
                        if (!branchSearch.trim()) return true;
                        const q = branchSearch.toLowerCase();
                        return (
                          b.name.toLowerCase().includes(q) ||
                          (b.code && b.code.toLowerCase().includes(q)) ||
                          (b.headEmployeeName && b.headEmployeeName.toLowerCase().includes(q)) ||
                          (b.rolesAndResponsibilities && b.rolesAndResponsibilities.some(r => r.toLowerCase().includes(q)))
                        );
                      })
                      .map((b) => {
                        const isExpanded = expandedBranchId === b.id;
                        const eoInfo = branchEOfficeSummary?.branches?.find((x) => x.branchName === b.name);
                        return (
                          <React.Fragment key={b.id}>
                            <tr>
                              <td>
                                <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{b.name}</div>
                                {b.description && (
                                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    {b.description}
                                  </div>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                  <span className="dt-badge dt-badge-info" style={{ alignSelf: 'flex-start' }}>
                                    {b.type === 'palika' ? 'पालिका स्तर (Palika)' : `वडा नं. ${b.wardNumber || '-'} कार्यालय`}
                                  </span>
                                  {b.code && (
                                    <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#64748b' }}>
                                      CODE: {b.code}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td>
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{b.headEmployeeName || 'तोकिएको छैन'}</div>
                                  {b.contactPhone && (
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <Phone size={11} /> {b.contactPhone}
                                    </div>
                                  )}
                                  {b.email && (
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <Mail size={11} /> {b.email}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  {b.isInformationOfficerBranch && (
                                    <span className="dt-badge" style={{ backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', fontSize: '0.72rem' }}>
                                      📢 सूचना अधिकारी (RTI)
                                    </span>
                                  )}
                                  {b.isGrievanceOfficerBranch && (
                                    <span className="dt-badge" style={{ backgroundColor: '#e0e7ff', color: '#3730a3', border: '1px solid #c7d2fe', fontSize: '0.72rem' }}>
                                      🛡️ गुनासो सुन्ने अधिकारी
                                    </span>
                                  )}
                                  {!b.isInformationOfficerBranch && !b.isGrievanceOfficerBranch && (
                                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>-</span>
                                  )}
                                </div>
                              </td>
                              <td>
                                {b.rolesAndResponsibilities && b.rolesAndResponsibilities.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedBranchId(isExpanded ? null : b.id)}
                                    className="dt-btn dt-btn-outline"
                                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                  >
                                    {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                    <span>{b.rolesAndResponsibilities.length} मुख्य जिम्मेवारी</span>
                                  </button>
                                ) : (
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>विवरण थप भएको छैन</span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b21a8', background: '#faf5ff', padding: '2px 8px', borderRadius: '6px', border: '1px solid #e9d5ff' }}>
                                    फाइल: {eoInfo?.activeFilesCount ?? 0} {eoInfo && eoInfo.unreadCount > 0 ? `(${eoInfo.unreadCount} नयाँ)` : ''}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/app/e-office?branch=${encodeURIComponent(b.name)}`)}
                                    style={{ background: 'none', border: 'none', padding: 0, color: '#0284c7', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                                  >
                                    फाइल हेर्नुहोस् →
                                  </button>
                                </div>
                              </td>
                              <td>
                                <span className={`dt-badge ${b.status === 'active' ? 'dt-badge-success' : 'dt-badge-danger'}`}>
                                  {b.status === 'active' ? 'सक्रिय' : 'निष्क्रिय'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                  <button
                                    onClick={() => handleOpenBranchModal(b)}
                                    className="dt-btn dt-btn-outline"
                                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                  >
                                    <Edit2 size={12} />
                                    सम्पादन
                                  </button>
                                  <button
                                    onClick={() => handleDeleteBranch(b.id, b.name)}
                                    className="dt-btn dt-btn-outline"
                                    style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', color: '#dc2626', borderColor: '#fca5a5' }}
                                    title="शाखा हटाउनुहोस्"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expanded Responsibilities Row */}
                            {isExpanded && b.rolesAndResponsibilities && (
                              <tr style={{ background: '#f8fafc' }}>
                                <td colSpan={8} style={{ padding: '1rem 1.5rem', borderLeft: '4px solid var(--primary)' }}>
                                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>
                                    स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुसार {b.name} का मुख्य काम, कर्तव्य र जिम्मेवारीहरू:
                                  </div>
                                  <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.82rem', color: '#475569', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.35rem' }}>
                                    {b.rolesAndResponsibilities.map((resp, rIdx) => (
                                      <li key={rIdx} style={{ lineHeight: 1.4 }}>
                                        {resp}
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                  )}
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

      {/* Tab: RTI (Right to Information) Management */}
      {activeTab === 'rti' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Statutory Officer Banner */}
          <div className="dt-card" style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)', color: '#ffffff', padding: '1.5rem', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                  <FileText size={22} color="#93c5fd" />
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                    सूचनाको हक सम्बन्धी ऐन, २०६४ अनुसार सूचना माग तथा व्यवस्थापन
                  </h2>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#bfdbfe', margin: 0, maxWidth: '800px', lineHeight: 1.5 }}>
                  सार्वजनिक निकायमा नागरिकबाट प्राप्त हुने सम्पूर्ण सूचना मागका निवेदनहरू सिधै <strong>सूचना अधिकारी</strong> समक्ष पेश हुन्छन्। कानुनी रूपमा निवेदन दर्ता भएको मितिले <strong>१५ दिनभित्र</strong> माग बमोजिमको सूचना उपलब्ध गराउनुपर्ने बाध्यात्मक व्यवस्था छ।
                </p>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.15)', backdropFilter: 'blur(4px)', padding: '0.75rem 1.25rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.25)' }}>
                <div style={{ fontSize: '0.75rem', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
                  तोकिएको सूचना अधिकारी (Information Officer)
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: '2px' }}>
                  श्री कुमार बस्नेत (सम्पर्क / WhatsApp: ९८५१२७८५३०)
                </div>
                <div style={{ fontSize: '0.8rem', color: '#e0e7ff', marginTop: '2px' }}>
                  प्रशासन शाखा | विपद्/IT फोकल: नारायण क्षेत्री (९८६४११२९५५)
                </div>
              </div>
            </div>
          </div>

          {/* RTI Status Filter & Search */}
          <div className="dt-card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', width: '280px' }}>
                <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="dt-input"
                  style={{ paddingLeft: '32px' }}
                  placeholder="दर्ता नं., निवेदक वा विषय खोज्नुहोस्..."
                  value={rtiSearch}
                  onChange={(e) => setRtiSearch(e.target.value)}
                />
              </div>

              <button
                onClick={() => setRtiStatusFilter('all')}
                className={`dt-btn ${rtiStatusFilter === 'all' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                सबै ({rtiRequests.length})
              </button>
              <button
                onClick={() => setRtiStatusFilter('pending')}
                className={`dt-btn ${rtiStatusFilter === 'pending' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                नयाँ दर्ता (Pending)
              </button>
              <button
                onClick={() => setRtiStatusFilter('in_progress')}
                className={`dt-btn ${rtiStatusFilter === 'in_progress' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                प्रक्रियामा (In Progress)
              </button>
              <button
                onClick={() => setRtiStatusFilter('info_provided')}
                className={`dt-btn ${rtiStatusFilter === 'info_provided' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.85rem' }}
              >
                सूचना उपलब्ध गराइएको (Resolved)
              </button>
            </div>
          </div>

          {/* RTI Requests Table */}
          <div className="dt-table-wrapper">
            <div className="dt-responsive-table-wrapper">
              <table className="dt-table">
                <thead>
                  <tr>
                    <th>दर्ता नं. र विषय</th>
                    <th>निवेदकको विवरण</th>
                    <th>माग गरिएको सूचनाको विवरण</th>
                    <th>दर्ता मिति र कानुनी म्याद (१५ दिन)</th>
                    <th>जिम्मेवार अधिकृत</th>
                    <th>स्थिति</th>
                    <th style={{ textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingRti ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '3rem' }}>सूचना मागका निवेदनहरू लोड हुँदैछन्...</td>
                    </tr>
                  ) : rtiRequests.filter(r => {
                    if (!rtiSearch.trim()) return true;
                    const q = rtiSearch.toLowerCase();
                    return (
                      r.requestNo.toLowerCase().includes(q) ||
                      r.applicantName.toLowerCase().includes(q) ||
                      r.subject.toLowerCase().includes(q) ||
                      r.requestedInformation.toLowerCase().includes(q)
                    );
                  }).length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        कुनै सूचना मागको निवेदन फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    rtiRequests
                      .filter(r => {
                        if (!rtiSearch.trim()) return true;
                        const q = rtiSearch.toLowerCase();
                        return (
                          r.requestNo.toLowerCase().includes(q) ||
                          r.applicantName.toLowerCase().includes(q) ||
                          r.subject.toLowerCase().includes(q) ||
                          r.requestedInformation.toLowerCase().includes(q)
                        );
                      })
                      .map((r) => (
                        <tr key={r.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{r.subject}</div>
                            <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--primary)', marginTop: '2px' }}>
                              दर्ता नं.: {r.requestNo} (टोकन: {r.trackingToken})
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{r.applicantName}</div>
                            {r.applicantPhone && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.applicantPhone}</div>}
                            {r.applicantAddress && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{r.applicantAddress}</div>}
                          </td>
                          <td style={{ maxWidth: '280px' }}>
                            <div style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {r.requestedInformation}
                            </div>
                            {r.purpose && (
                              <div style={{ fontSize: '0.72rem', color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                                प्रयोजन: {r.purpose}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ fontSize: '0.82rem' }}>दर्ता: <strong>{r.filingDateBs || '-'}</strong></div>
                            <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                              <Clock size={12} /> म्याद: {r.legalDeadlineBs || '१५ दिनभित्र'}
                            </div>
                          </td>
                          <td>
                            <span className="dt-badge" style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                              {r.assignedOfficer}
                            </span>
                          </td>
                          <td>
                            {r.status === 'info_provided' && (
                              <span className="dt-badge dt-badge-success">सूचना उपलब्ध गराइएको</span>
                            )}
                            {r.status === 'in_progress' && (
                              <span className="dt-badge dt-badge-info">प्रक्रियामा</span>
                            )}
                            {r.status === 'pending' && (
                              <span className="dt-badge dt-badge-warning">नयाँ दर्ता</span>
                            )}
                            {r.status === 'rejected' && (
                              <span className="dt-badge dt-badge-danger">अस्वीकृत</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              onClick={() => handleOpenRtiModal(r)}
                              className="dt-btn dt-btn-primary"
                              style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                              <Edit2 size={12} />
                              <span>सम्बोधन / जवाफ</span>
                            </button>
                          </td>
                        </tr>
                      ))
                  )}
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

      {/* Tab 4: Audit Logs */}
      {activeTab === 'audit' && (
        <div style={{ marginTop: '0.5rem' }}>
          <SecurityAuditPage />
        </div>
      )}

      {/* Tab: Permissions Management */}
      {activeTab === 'permissions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>भूमिका र मोड्युल पहुँच (Role-Based Access Matrix)</h3>
                  <span style={{ fontSize: '0.75rem', backgroundColor: '#e2e8f0', color: '#475569', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                    अटो-सेभ हुन्छ
                  </span>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
                  प्रत्येक शाखालाई आफ्नो सम्बन्धित क्षेत्रको मात्र अधिकार दिइएको छ। कुनै भूमिकामा <strong>विशेष (Specific) अतिरिक्त सुविधा</strong> दिनुपरेमा मात्र तलको कोठामा टिक लगाउनुहोस् — साइडबार र पृष्ठ पहुँच स्वतः अद्यावधिक हुन्छ।
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  onClick={handleResetBranchDefaults}
                  disabled={resetBranchDefaultsMutation.isPending}
                  className="dt-btn dt-btn-primary"
                  style={{ fontSize: '0.82rem', padding: '0.45rem 0.85rem', backgroundColor: '#2460B9', borderColor: '#19478C' }}
                  title="प्रत्येक भूमिकालाई सम्बन्धित शाखाको मात्र अधिकारमा रिसेट गर्नुहोस्"
                >
                  <RefreshCw size={14} /> शाखागत मानक लागू (Branch-Only)
                </button>
                <button
                  onClick={handleGrantAllPermissions}
                  className="dt-btn dt-btn-primary"
                  style={{ fontSize: '0.82rem', padding: '0.45rem 0.8rem', backgroundColor: '#059669', borderColor: '#059669' }}
                >
                  <CheckCircle2 size={14} /> सबैलाई सबै पहुँच
                </button>
                <button
                  onClick={handleRevokeAllPermissions}
                  className="dt-btn dt-btn-outline"
                  style={{ fontSize: '0.82rem', padding: '0.45rem 0.8rem', color: '#dc2626', borderColor: '#dc2626' }}
                >
                  <X size={14} /> सबै हटाउनुहोस्
                </button>
              </div>
            </div>

            <div className="dt-responsive-table-wrapper" style={{ maxHeight: '600px', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, minWidth: '800px' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                  <tr>
                    <th style={{ position: 'sticky', left: 0, zIndex: 11, padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700 }}>सुविधाहरू (Features)</th>
                    {ROLE_DEFINITIONS.filter(r => r.value !== 'super_admin' && r.value !== 'it_admin').map(role => {
                      const dbRole = dbRoles.find(r => r.name === role.value);
                      const hasAllPermissions = dbRole ? (dbRole.permissions || []).length === FEATURES.length : false;
                      return (
                        <th key={role.value} style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700, verticalAlign: 'bottom' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.8rem', lineHeight: '1.2' }}>{role.label.split(' (')[0]}</span>
                            <input
                              type="checkbox"
                              checked={hasAllPermissions}
                              onChange={() => handleToggleRoleAllPermissions(role.value)}
                              title="यस भूमिकालाई सबै पहुँच दिनुहोस्/हटाउनुहोस्"
                              style={{ width: '1rem', height: '1rem', cursor: 'pointer', accentColor: 'var(--primary)' }}
                            />
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {FEATURES.map((feature, idx) => {
                    const validRoles = ROLE_DEFINITIONS.filter(r => r.value !== 'super_admin' && r.value !== 'it_admin');
                    const hasAllRoles = validRoles.every(role => {
                      const dbRole = dbRoles.find(r => r.name === role.value);
                      return dbRole ? (dbRole.permissions || []).includes(feature.id) : false;
                    });

                    return (
                      <tr key={feature.id} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                        <td style={{ position: 'sticky', left: 0, zIndex: 5, padding: '0.75rem', fontSize: '0.9rem', fontWeight: 600, color: '#334155', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc', borderBottom: '1px solid #f1f5f9', borderRight: '1px solid #e2e8f0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                              type="checkbox"
                              checked={hasAllRoles}
                              onChange={() => handleToggleFeatureAllRoles(feature.id)}
                              title="सबै भूमिकाहरूमा यो सुविधा दिनुहोस्/हटाउनुहोस्"
                              style={{ width: '1rem', height: '1rem', cursor: 'pointer', accentColor: 'var(--primary)' }}
                            />
                            <span>{feature.name}</span>
                          </div>
                        </td>
                        {validRoles.map(role => {
                          const dbRole = dbRoles.find(r => r.name === role.value);
                          const hasPermission = dbRole ? (dbRole.permissions || []).includes(feature.id) : false;
                          return (
                            <td key={role.value} style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '1px solid #f1f5f9' }}>
                              <input
                                type="checkbox"
                                checked={hasPermission}
                                onChange={() => handleTogglePermission(role.value, feature.id)}
                                style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer', accentColor: 'var(--primary)' }}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

          </div>

          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>वडा अनुसार सुविधा व्यवस्थापन (Ward-Based Feature Mapping)</h3>
                <span style={{ fontSize: '0.7rem', backgroundColor: '#dcfce7', color: '#15803d', padding: '0.2rem 0.55rem', borderRadius: '4px', fontWeight: 700, border: '1px solid #bbf7d0' }}>
                  ✓ Live DB सक्रिय
                </span>
              </div>
              {matrixSavedMsg && (
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#15803d', backgroundColor: '#f0fdf4', padding: '4px 10px', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                  {matrixSavedMsg}
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
              कुन-कुन वडाहरूले प्रणालीको कुन सुविधा प्रयोग गर्न पाउने भन्ने नियन्त्रण गर्नुहोस् (परिवर्तन स्वतः PostgreSQL डेटाबेसमा सुरक्षित हुन्छ)।
            </p>
            <div className="dt-responsive-table-wrapper" style={{ maxHeight: '480px', overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 5 }}>
                  <tr>
                    <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700 }}>सुविधाहरू (Features)</th>
                    {wardNumbersList.map(ward => (
                      <th key={ward} style={{ padding: '0.75rem', textAlign: 'center', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700 }}>वडा {ward}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {FEATURES.map((feature, idx) => (
                    <tr key={feature.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                      <td style={{ padding: '0.75rem', fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>{feature.name}</td>
                      {wardNumbersList.map(ward => {
                        const checked = (wardFeatureMatrix[feature.id] || []).includes(ward);
                        return (
                          <td key={ward} style={{ padding: '0.75rem', textAlign: 'center' }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleWardFeature(feature.id, ward)}
                              style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer', accentColor: 'var(--primary)' }}
                              title={`वडा ${ward} का लागि ${feature.name} ${checked ? 'निष्क्रिय' : 'सक्रिय'} गर्नुहोस्`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', overflowX: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>शाखा अनुसार सुविधा व्यवस्थापन (Branch-Based Feature Mapping)</h3>
              <span style={{ fontSize: '0.7rem', backgroundColor: '#dcfce7', color: '#15803d', padding: '0.2rem 0.55rem', borderRadius: '4px', fontWeight: 700, border: '1px solid #bbf7d0' }}>
                ✓ Live DB सक्रिय
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
              पालिकाका शाखाहरूलाई उनीहरूको कार्यक्षेत्र अनुसार प्रणालीका मोड्युलहरू असाइन गर्नुहोस् (चिप्समा क्लिक गरी सक्रिय/निष्क्रिय गर्नुहोस्)।
            </p>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700, width: '240px' }}>शाखा / महाशाखा</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', borderBottom: '2px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', fontWeight: 700 }}>तोकिएका सुविधाहरू (Assigned Features)</th>
                  </tr>
                </thead>
                <tbody>
                  {branchMatrixPagination.paginatedItems.map((branch, idx) => {
                    const assigned = branchFeatureMatrix[String(branch.id)] || [];
                    return (
                      <tr key={branch.id} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                        <td style={{ padding: '0.75rem', fontSize: '0.9rem', fontWeight: 600, color: '#334155', verticalAlign: 'top' }}>{branch.name}</td>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {FEATURES.map(f => {
                              const active = assigned.includes(f.id);
                              return (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => handleToggleBranchFeature(String(branch.id), f.id)}
                                  style={{
                                    padding: '4px 10px',
                                    borderRadius: '999px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
                                    backgroundColor: active ? '#eff6ff' : '#ffffff',
                                    color: active ? '#1d4ed8' : '#64748b',
                                  }}
                                >
                                  {active ? '✓ ' : '+ '}{f.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={branchMatrixPagination.currentPage}
              totalPages={branchMatrixPagination.totalPages}
              totalItems={branchMatrixPagination.totalItems}
              pageSize={branchMatrixPagination.pageSize}
              startIndex={branchMatrixPagination.startIndex}
              endIndex={branchMatrixPagination.endIndex}
              onPageChange={branchMatrixPagination.setCurrentPage}
              onPageSizeChange={branchMatrixPagination.setPageSize}
            />
          </div>
        </div>
      )}

      {/* Tab 8: Database Backup & Recovery */}
      {activeTab === 'backup' && (
        <BackupManagement />
      )}

      {/* Tab 9: Centralized Data Export Center */}
      {activeTab === 'export' && (
        <DataExportCenter />
      )}

      {/* Tab 10: Fiscal Year Setup */}
      {activeTab === 'fiscal-year' && (
        <FiscalYearManagement />
      )}

      {/* Add/Edit User Modal */}
      <UserActionModal
        isOpen={userModalOpen}
        user={editingUser}
        branches={branches}
        onClose={() => setUserModalOpen(false)}
      />

      {/* Add/Edit Branch Modal */}
      {branchModalOpen && editingBranch && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '620px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
          }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#ffffff', zIndex: 2 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
                {editingBranch.id ? 'शाखा विवरण तथा जिम्मेवारी सम्पादन' : 'नयाँ शाखा सिर्जना गर्नुहोस्'}
              </h3>
              <button onClick={() => setBranchModalOpen(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '0.25rem' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <form onSubmit={handleSaveBranch} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>शाखा/महाशाखाको नाम *</label>
                    <input
                      type="text"
                      required
                      placeholder="उदा. स्वास्थ्य तथा जनसंख्या शाखा"
                      value={editingBranch.name || ''}
                      onChange={(e) => setEditingBranch({ ...editingBranch, name: e.target.value })}
                      className="dt-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>सङ्केत (Code)</label>
                    <input
                      type="text"
                      placeholder="उदा. HEALTH"
                      value={editingBranch.code || ''}
                      onChange={(e) => setEditingBranch({ ...editingBranch, code: e.target.value.toUpperCase() })}
                      className="dt-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>प्रकार (Type) *</label>
                    <select
                      value={editingBranch.type || 'palika'}
                      onChange={(e) => setEditingBranch({ ...editingBranch, type: e.target.value as 'palika' | 'ward' })}
                      className="dt-input"
                    >
                      <option value="palika">पालिका स्तर (Palika Level)</option>
                      <option value="ward">वडा स्तर (Ward Level)</option>
                    </select>
                  </div>

                  {editingBranch.type === 'ward' ? (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>सम्बन्धित वडा नं. *</label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="8"
                        placeholder="वडा नम्बर (१-८)"
                        value={editingBranch.wardNumber || ''}
                        onChange={(e) => setEditingBranch({ ...editingBranch, wardNumber: parseInt(e.target.value) || undefined })}
                        className="dt-input"
                      />
                    </div>
                  ) : (
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>स्थिति</label>
                      <select
                        value={editingBranch.status || 'active'}
                        onChange={(e) => setEditingBranch({ ...editingBranch, status: e.target.value as 'active' | 'inactive' })}
                        className="dt-input"
                      >
                        <option value="active">सक्रिय (Active)</option>
                        <option value="inactive">निष्क्रिय (Inactive)</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Dynamic Master Data Dropdowns (Single Source of Truth) */}
                {editingBranch.type === 'palika' ? (
                  <div style={{ background: '#f0f9ff', padding: '0.85rem', borderRadius: '10px', border: '1px solid #bae6fd' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 700, color: '#0369a1', marginBottom: '0.4rem' }}>
                      <Users size={16} />
                      <span>कर्मचारी अभिलेख (HRMS) बाट शाखा प्रमुख चयन गर्नुहोस्:</span>
                    </label>
                    <select
                      value={editingBranch.headEmployeeId || ''}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const emp = hrmsEmployees.find(x => x.id === selectedId);
                        if (emp) {
                          setEditingBranch({
                            ...editingBranch,
                            headEmployeeId: emp.id,
                            headEmployeeName: emp.fullName || emp.full_name || editingBranch.headEmployeeName,
                            contactPhone: emp.contactPhone || emp.contact_phone || editingBranch.contactPhone,
                            email: emp.email || editingBranch.email,
                          });
                        } else {
                          setEditingBranch({
                            ...editingBranch,
                            headEmployeeId: undefined,
                          });
                        }
                      }}
                      className="dt-input"
                      style={{ background: '#ffffff', borderColor: '#7dd3fc', fontSize: '0.88rem' }}
                    >
                      <option value="">-- HRMS कर्मचारी सूचीबाट छान्नुहोस् (वा तल विवरण भर्नुहोस्) --</option>
                      {hrmsEmployees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.fullName || emp.full_name} ({emp.designation || 'कर्मचारी'} - {emp.department || 'सामान्य प्रशासन'})
                        </option>
                      ))}
                    </select>
                    <div style={{ fontSize: '0.74rem', color: '#0284c7', marginTop: '4px' }}>
                      💡 HRMS बाट छान्दा शाखा प्रमुखको नाम, पद, फोन र इमेल स्वतः सेट हुन्छ।
                    </div>
                  </div>
                ) : (
                  <div style={{ background: '#faf5ff', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e9d5ff' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 700, color: '#7e22ce', marginBottom: '0.4rem' }}>
                      <ShieldCheck size={16} />
                      <span>जनप्रतिनिधि व्यवस्थापनबाट वडा अध्यक्ष चयन गर्नुहोस्:</span>
                    </label>
                    <select
                      value={editingBranch.headEmployeeId || ''}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const rep = allRepresentatives.find(x => x.id === selectedId);
                        if (rep) {
                          setEditingBranch({
                            ...editingBranch,
                            headEmployeeId: rep.id,
                            headEmployeeName: `${rep.name} (वडा अध्यक्ष)`,
                            contactPhone: rep.phone || editingBranch.contactPhone,
                            email: rep.email || editingBranch.email,
                          });
                        } else {
                          setEditingBranch({
                            ...editingBranch,
                            headEmployeeId: undefined,
                          });
                        }
                      }}
                      className="dt-input"
                      style={{ background: '#ffffff', borderColor: '#d8b4fe', fontSize: '0.88rem' }}
                    >
                      <option value="">-- जनप्रतिनिधि सूचीबाट छान्नुहोस् (वा तल विवरण भर्नुहोस्) --</option>
                      {allRepresentatives
                        .filter(r => !editingBranch.wardNumber || r.wardNo === editingBranch.wardNumber || r.ward_no === editingBranch.wardNumber)
                        .map(rep => (
                          <option key={rep.id} value={rep.id}>
                            {rep.name} ({rep.designation || 'वडा अध्यक्ष'}{rep.wardNo ? ` - वडा नं. ${rep.wardNo}` : ''})
                          </option>
                        ))}
                    </select>
                    <div style={{ fontSize: '0.74rem', color: '#9333ea', marginTop: '4px' }}>
                      💡 जनप्रतिनिधिबाट छान्दा वडा अध्यक्षको नाम, फोन र इमेल स्वतः सेट हुन्छ।
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                      {editingBranch.type === 'ward' ? 'वडा अध्यक्ष / प्रमुखको नाम' : 'शाखा प्रमुखको नाम'}
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. सीता शर्मा (अधिकृत)"
                      value={editingBranch.headEmployeeName || ''}
                      onChange={(e) => setEditingBranch({ ...editingBranch, headEmployeeName: e.target.value })}
                      className="dt-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>सम्पर्क फोन / मोबाइल</label>
                    <input
                      type="text"
                      placeholder="उदा. ०११-६९०१२३"
                      value={editingBranch.contactPhone || ''}
                      onChange={(e) => setEditingBranch({ ...editingBranch, contactPhone: e.target.value })}
                      className="dt-input"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>आधिकारिक इमेल</label>
                  <input
                    type="email"
                    placeholder="उदा. branch@panchpokhari.gov.np"
                    value={editingBranch.email || ''}
                    onChange={(e) => setEditingBranch({ ...editingBranch, email: e.target.value })}
                    className="dt-input"
                  />
                </div>

                {/* Designated Special Roles Checkboxes */}
                <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>
                    तोकिएका विशेष कानुनी जिम्मेवारी (Special Statutory Roles):
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', color: '#334155' }}>
                      <input
                        type="checkbox"
                        checked={!!editingBranch.isInformationOfficerBranch}
                        onChange={(e) => setEditingBranch({ ...editingBranch, isInformationOfficerBranch: e.target.checked })}
                      />
                      <span>📢 <strong>सूचना अधिकारी (Information Officer)</strong> यसै शाखामा तोकिएको छ (सूचनाको हक ऐन, २०६४)</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', color: '#334155' }}>
                      <input
                        type="checkbox"
                        checked={!!editingBranch.isGrievanceOfficerBranch}
                        onChange={(e) => setEditingBranch({ ...editingBranch, isGrievanceOfficerBranch: e.target.checked })}
                      />
                      <span>🛡️ <strong>गुनासो सुन्ने अधिकारी (Grievance Officer)</strong> यसै शाखामा तोकिएको छ (सुशासन ऐन, २०६४)</span>
                    </label>
                  </div>
                </div>

                {/* Roles & Responsibilities list textarea */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                    स्थानीय तहको Role and Responsibilities अनुसारका मुख्य जिम्मेवारीहरू (प्रत्येक लाइनमा एउटा)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="उदा.&#10;मातृ तथा नवजात शिशु सुरक्षा कार्यक्रम सञ्चालन&#10;नियमित खोप तथा महामारी नियन्त्रण व्यवस्थापन&#10;औषधी आपूर्ति र स्वास्थ्य चौकीहरूको अनुगमन"
                    value={responsibilitiesText}
                    onChange={(e) => setResponsibilitiesText(e.target.value)}
                    className="dt-input"
                    style={{ resize: 'vertical', fontSize: '0.85rem' }}
                  />
                  <small style={{ color: '#64748b' }}>स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुसारका बुँदाहरू खुलाउनुहोस्।</small>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button type="button" onClick={() => setBranchModalOpen(false)} className="dt-btn dt-btn-outline">
                    रद्द गर्नुहोस्
                  </button>
                  <button type="submit" className="dt-btn dt-btn-primary">
                    सुरक्षित गर्नुहोस्
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* RTI Action Modal for Information Officer */}
      {selectedRti && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999,
          padding: '1rem',
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '580px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                  सूचना माग निवेदन सम्बोधन (सूचना अधिकारी)
                </h3>
                <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace', marginTop: '2px' }}>
                  दर्ता नं: {selectedRti.requestNo}
                </div>
              </div>
              <button onClick={() => setSelectedRti(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Application Details summary */}
              <div style={{ background: '#eff6ff', padding: '1rem', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1e40af' }}>{selectedRti.subject}</div>
                <div style={{ fontSize: '0.8rem', color: '#334155', marginTop: '4px' }}>
                  <strong>निवेदक:</strong> {selectedRti.applicantName} ({selectedRti.applicantPhone || 'फोन उपलब्ध छैन'})
                </div>
                <div style={{ fontSize: '0.8rem', color: '#334155', marginTop: '2px' }}>
                  <strong>माग गरिएको सूचना:</strong> {selectedRti.requestedInformation}
                </div>
                {selectedRti.purpose && (
                  <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px', fontStyle: 'italic' }}>
                    <strong>प्रयोजन:</strong> {selectedRti.purpose}
                  </div>
                )}
                <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600, marginTop: '6px' }}>
                  कानुनी म्याद: दर्ता {selectedRti.filingDateBs || '-'} | १५ दिने अन्तिम मिति: {selectedRti.legalDeadlineBs || '-'}
                </div>
              </div>

              {/* Action Form */}
              <form onSubmit={handleSaveRtiAction} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                    कारबाहीको स्थिति (Status) *
                  </label>
                  <select
                    className="dt-input"
                    value={rtiStatusUpdate}
                    onChange={(e) => setRtiStatusUpdate(e.target.value as RtiStatus)}
                  >
                    <option value="pending">नयाँ दर्ता (Pending)</option>
                    <option value="in_progress">प्रक्रियामा / सूचना संकलन हुँदै (In Progress)</option>
                    <option value="info_provided">सूचना उपलब्ध गराइएको (Information Provided)</option>
                    <option value="rejected">अस्वीकृत / कानुन बमोजिम नमिल्ने (Rejected)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                    सूचना अधिकारीको आदेश / निर्णय तथा टिपोट *
                  </label>
                  <textarea
                    required
                    rows={4}
                    className="dt-input"
                    style={{ resize: 'vertical' }}
                    placeholder="माग गरिएको सूचना उपलब्ध गराउने सम्बन्धमा गरिएको निर्णय वा व्यहोरा खुलाउनुहोस्..."
                    value={rtiActionNotes}
                    onChange={(e) => setRtiActionNotes(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                    प्रमाणित सूचना फाइल वा डिजिटल कागजातको लिङ्क (Attachment URL)
                  </label>
                  <input
                    type="text"
                    className="dt-input"
                    placeholder="उदा. /documents/rti-response-2081-001.pdf"
                    value={rtiAttachmentUrl}
                    onChange={(e) => setRtiAttachmentUrl(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button type="button" onClick={() => setSelectedRti(null)} className="dt-btn dt-btn-outline">
                    रद्द गर्नुहोस्
                  </button>
                  <button type="submit" className="dt-btn dt-btn-primary">
                    निर्णय तथा जवाफ सुरक्षित गर्नुहोस्
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

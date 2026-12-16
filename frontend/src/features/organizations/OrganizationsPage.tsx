import React, { lazy, Suspense, useState, useMemo } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery } from '@tanstack/react-query';
import { organizationsApi } from '../../api/organizations';
import type { Organization, OrgType, OrgStatus, CommitteeMember, OrgRenewal, OrgAgreement, OrgProgram, OrgAudit } from '../../types/organization';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { getTypeLabel, getStatusBadge } from './organizationHelpers';
import {
  Building,
  Search,
  Plus,
  RefreshCw,
  Phone,
  MapPin,
  FileCheck,
  Users,
  FileText,
  Printer,
  Eye,
  Layers,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';

const OrganizationsSecondaryTabs = lazy(() =>
  import('./components/OrganizationsSecondaryTabs').then((m) => ({ default: m.OrganizationsSecondaryTabs })),
);
const OrganizationsModals = lazy(() =>
  import('./components/OrganizationsModals').then((m) => ({ default: m.OrganizationsModals })),
);

type ActiveTab = 'directory' | 'renewals' | 'members' | 'agreements' | 'programs' | 'audits';

export const OrganizationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('directory');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<OrgType | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<OrgStatus | 'all'>('all');
  const [selectedWard, setSelectedWard] = useState<number | 'all'>('all');

  // Modals state
  const [selectedOrgForView, setSelectedOrgForView] = useState<Organization | null>(null);
  const [modalSubTab, setModalSubTab] = useState<'profile' | 'members' | 'renewals' | 'agreements' | 'audits'>('profile');
  const [showAddOrgModal, setShowAddOrgModal] = useState(false);
  const [showAddRenewalModal, setShowAddRenewalModal] = useState(false);
  const [showAddAgreementModal, setShowAddAgreementModal] = useState(false);

  const orgsQueryKey = ['organizations', selectedType, selectedStatus, selectedWard] as const;

  // Data Query with dynamic local fallback
  const {
    data: organizationsData = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: orgsQueryKey,
    queryFn: async () => {
      try {
        const res = await organizationsApi.getAll({
          type: selectedType,
          status: selectedStatus,
          wardNo: selectedWard,
        });
        if (Array.isArray(res) && res.length > 0) return res;
      } catch (e) {
        console.warn('API error, falling back to local dataset:', e);
      }
      const fallbackMod = await import('../../organizations-data.json');
      return (fallbackMod.default as any[]) || [];
    },
    staleTime: 1000 * 60 * 5,
  });

  // Normalized safe organizations list
  const safeOrganizations: Organization[] = useMemo(() => {
    const list = Array.isArray(organizationsData) ? organizationsData : [];
    return list.map((item: any) => ({
      ...item,
      wardNo: item.wardNo || item.wardNumber || 3,
      executiveHead: item.executiveHead || item.chairperson || '-',
      panNo: item.panNo || item.pan || '-',
      committeeMembers: item.committeeMembers || item.members || [],
      renewals: item.renewals || [],
      agreements: item.agreements || [],
      programs: item.programs || [],
      audits: item.audits || [],
    }));
  }, [organizationsData]);
  // Client-side search & filtering
  const filteredOrganizations = useMemo(() => {
    return safeOrganizations.filter((org) => {
      const matchesType = selectedType === 'all' || org.type === selectedType;
      const matchesStatus = selectedStatus === 'all' || org.status === selectedStatus;
      const matchesWard = selectedWard === 'all' || Number(org.wardNo) === Number(selectedWard);

      let matchesSearch = true;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        matchesSearch =
          (org.name?.toLowerCase().includes(term) ?? false) ||
          (org.nameEn?.toLowerCase().includes(term) ?? false) ||
          (org.registrationNo?.toLowerCase().includes(term) ?? false) ||
          (org.executiveHead?.toLowerCase().includes(term) ?? false) ||
          (org.sector?.toLowerCase().includes(term) ?? false);
      }
      return matchesType && matchesStatus && matchesWard && matchesSearch;
    });
  }, [safeOrganizations, selectedType, selectedStatus, selectedWard, searchTerm]);

  const orgPagination = usePagination(
    filteredOrganizations,
    20,
    `${selectedType}-${selectedStatus}-${selectedWard}-${searchTerm}`
  );

  // Aggregate Lists for sub-tabs
  const allRenewals = useMemo(() => {
    const list: Array<OrgRenewal & { orgName: string; orgId: string; wardNo?: number }> = [];
    filteredOrganizations.forEach((org) => {
      if (org.renewals && Array.isArray(org.renewals)) {
        org.renewals.forEach((r) => {
          list.push({ ...r, orgName: org.name, orgId: org.id, wardNo: org.wardNo });
        });
      }
    });
    return list;
  }, [filteredOrganizations]);

  const allMembers = useMemo(() => {
    const list: Array<CommitteeMember & { orgName: string; orgId: string }> = [];
    filteredOrganizations.forEach((org) => {
      if (org.committeeMembers && Array.isArray(org.committeeMembers)) {
        org.committeeMembers.forEach((m) => {
          list.push({ ...m, orgName: org.name, orgId: org.id });
        });
      }
    });
    return list;
  }, [filteredOrganizations]);

  const allAgreements = useMemo(() => {
    const list: Array<OrgAgreement & { orgName: string; orgId: string; wardNo?: number }> = [];
    filteredOrganizations.forEach((org) => {
      if (org.agreements && Array.isArray(org.agreements)) {
        org.agreements.forEach((a) => {
          list.push({ ...a, orgName: org.name, orgId: org.id, wardNo: org.wardNo });
        });
      }
    });
    return list;
  }, [filteredOrganizations]);

  const allPrograms = useMemo(() => {
    const list: Array<OrgProgram & { orgName: string; orgId: string }> = [];
    filteredOrganizations.forEach((org) => {
      if (org.programs && Array.isArray(org.programs)) {
        org.programs.forEach((p) => {
          list.push({ ...p, orgName: org.name, orgId: org.id });
        });
      }
    });
    return list;
  }, [filteredOrganizations]);

  const allAudits = useMemo(() => {
    const list: Array<OrgAudit & { orgName: string; orgId: string }> = [];
    filteredOrganizations.forEach((org) => {
      if (org.audits && Array.isArray(org.audits)) {
        org.audits.forEach((au) => {
          list.push({ ...au, orgName: org.name, orgId: org.id });
        });
      }
    });
    return list;
  }, [filteredOrganizations]);

  // Overall KPIs
  const stats = useMemo(() => {
    const total = safeOrganizations.length;
    const active = safeOrganizations.filter((o) => o.status === 'active').length;
    const renewedThisFy = safeOrganizations.filter((o) =>
      o.renewals?.some((r) => r.fiscalYear === '2080/081')
    ).length;

    let totalAgreements = 0;
    let totalBudget = 0;
    safeOrganizations.forEach((o) => {
      if (o.agreements) {
        totalAgreements += o.agreements.length;
        o.agreements.forEach((a) => (totalBudget += Number(a.totalBudget || 0)));
      }
    });

    return { total, active, renewedThisFy, totalAgreements, totalBudget };
  }, [safeOrganizations]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)',
          color: '#ffffff',
          borderRadius: '16px',
          padding: '2rem',
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'rgba(255,255,255,0.12)', padding: '0.35rem 0.85rem', borderRadius: '9999px', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
              <ShieldCheck size={14} color="#818cf8" />
              <span>Dolphin-Trap System Integrated • स्थानीय सरकार सञ्चालन ऐन २०७४</span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
              संघसंस्था तथा गैरसरकारी संस्था व्यवस्थापन प्रणाली
            </h1>
            <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)', margin: '0.5rem 0 0 0', maxWidth: '820px', lineHeight: 1.5 }}>
              पाँचपोखरी थाङपाल गाउँपालिकामा दर्ता तथा सूचिकृत गैरसरकारी संस्था (NGOs), क्लब, महिला सहकारी, सामुदायिक समूह तथा साझेदार निकायहरूको एकीकृत प्रोफाइल, वार्षिक नवीकरण, कार्यसमिति, द्विपक्षीय सम्झौता (MoU), बजेट परिचालन र प्रगति अभिलेख प्रणाली।
            </p>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              onClick={() => refetch()}
              className="dt-btn dt-btn-outline"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }}
              disabled={isFetching}
              title="रिफ्रेस गर्नुहोस्"
            >
              <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} />
              <span>रिफ्रेस</span>
            </button>
            <button
              onClick={() => setShowAddRenewalModal(true)}
              className="dt-btn"
              style={{ backgroundColor: '#f59e0b', color: '#ffffff', fontWeight: 600 }}
            >
              <FileCheck size={15} />
              <span>नयाँ नवीकरण</span>
            </button>
            <button
              onClick={() => setShowAddAgreementModal(true)}
              className="dt-btn"
              style={{ backgroundColor: '#0284c7', color: '#ffffff', fontWeight: 600 }}
            >
              <FileText size={15} />
              <span>सम्झौता दर्ता</span>
            </button>
            <button
              onClick={() => setShowAddOrgModal(true)}
              className="dt-btn"
              style={{ backgroundColor: '#4338ca', color: '#ffffff', fontWeight: 700 }}
            >
              <Plus size={16} />
              <span>नयाँ संस्था दर्ता</span>
            </button>
          </div>
        </div>

        {/* Top 5 KPI Metrics Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginTop: '0.5rem' }}>
          <div style={{ backgroundColor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', padding: '1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)' }}>कुल दर्ता संस्था</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#fcd34d' }}>{stats.total}</div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>गाउँपालिकामा सूचिकृत</div>
          </div>

          <div style={{ backgroundColor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', padding: '1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)' }}>सक्रिय संस्थाहरू</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#34d399' }}>{stats.active}</div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>नियमित सञ्चालित</div>
          </div>

          <div style={{ backgroundColor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', padding: '1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)' }}>नवीकृत (२०८०/८१)</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#60a5fa' }}>{stats.renewedThisFy}</div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>चालु आ.व. मा प्रमाणित</div>
          </div>

          <div style={{ backgroundColor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', padding: '1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)' }}>साझेदारी सम्झौता (MoU)</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#a78bfa' }}>{stats.totalAgreements}</div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>पालिका संयुक्त आयोजना</div>
          </div>

          <div style={{ backgroundColor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', padding: '1rem' }}>
            <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)' }}>परिचालित साझेदारी बजेट</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fbbf24' }}>
              रु. {stats.totalBudget.toLocaleString('en-IN')}/-
            </div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>विकास तथा लक्षित कार्यक्रम</div>
          </div>
        </div>
      </div>

      {/* ── Ultra-Premium Segmented Tab Navigation ─────────────────── */}
      <div
        style={{
          background: '#f8fafc',
          borderRadius: '20px',
          border: '1px solid #e2e8f0',
          padding: '12px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.02)',
          alignItems: 'stretch'
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', flex: 1 }}>
          {[
            { id: 'directory', label: `संस्था निर्देशिका (${filteredOrganizations.length})`, desc: 'Directory', icon: <Building size={20} /> },
            { id: 'renewals', label: `वार्षिक नवीकरण (${allRenewals.length})`, desc: 'Renewals', icon: <FileCheck size={20} /> },
            { id: 'members', label: `कार्यसमिति पदाधिकारी (${allMembers.length})`, desc: 'Committee', icon: <Users size={20} /> },
            { id: 'agreements', label: `द्विपक्षीय सम्झौता (${allAgreements.length})`, desc: 'MoU Agreements', icon: <FileText size={20} /> },
            { id: 'programs', label: `कार्यक्रम तथा बजेट (${allPrograms.length})`, desc: 'Programs & Budget', icon: <Layers size={20} /> },
            { id: 'audits', label: `साधारण सभा तथा अडिट (${allAudits.length})`, desc: 'Audits', icon: <BookOpen size={20} /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                style={{
                  flex: '1 1 200px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: '12px',
                  padding: '12px 18px',
                  borderRadius: '14px',
                  border: isActive ? '1.5px solid rgba(59, 130, 246, 0.4)' : '1.5px solid transparent',
                  background: isActive 
                    ? 'linear-gradient(145deg, #ffffff 0%, #f0f9ff 100%)' 
                    : '#ffffff',
                  color: isActive ? '#1e40af' : '#475569',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: isActive
                    ? '0 6px 16px rgba(59, 130, 246, 0.12), 0 2px 4px rgba(59, 130, 246, 0.04)'
                    : '0 2px 6px rgba(0,0,0,0.03)',
                  outline: 'none',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.06)';
                    e.currentTarget.style.color = '#0f172a';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)';
                    e.currentTarget.style.color = '#475569';
                    e.currentTarget.style.borderColor = 'transparent';
                  }
                }}
              >
                {isActive && (
                  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px', background: '#3b82f6', borderRadius: '4px 0 0 4px' }} />
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', zIndex: 1, width: '100%' }}>
                  <span style={{ 
                    color: isActive ? '#2563eb' : '#64748b', 
                    display: 'flex', 
                    alignItems: 'center',
                    background: isActive ? '#dbeafe' : '#f1f5f9',
                    padding: '8px',
                    borderRadius: '10px',
                    transition: 'all 0.3s'
                  }}>
                    {tab.icon}
                  </span>
                  <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '14px', fontWeight: isActive ? 700 : 600 }}>{tab.label}</span>
                    <span style={{ fontSize: '11px', color: isActive ? '#3b82f6' : '#94a3b8', fontWeight: 500, marginTop: '2px' }}>
                      {tab.desc}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        
        <button
          onClick={() => window.print()}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '12px 24px',
            borderRadius: '14px',
            border: '1.5px solid #e2e8f0',
            background: '#ffffff',
            color: '#475569',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
          }}
          title="प्रिन्ट गर्नुहोस्"
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.06)';
            e.currentTarget.style.borderColor = '#cbd5e1';
            e.currentTarget.style.color = '#0f172a';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)';
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.color = '#475569';
          }}
        >
          <Printer size={20} />
          <span>प्रिन्ट</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="dt-card" style={{ padding: '0.85rem 1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ flex: '1 1 240px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="dt-input"
            style={{ paddingLeft: '32px' }}
            placeholder="संस्थाको नाम, दर्ता नं., अध्यक्ष वा कार्यक्षेत्र खोज्नुहोस्..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="dt-select"
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as OrgType | 'all')}
          style={{ width: '160px' }}
        >
          <option value="all">सबै संस्था प्रकार</option>
          <option value="ngo">गैर-सरकारी संस्था (NGO)</option>
          <option value="cooperative">सहकारी संस्था</option>
          <option value="club">युवा/खेलकुद क्लब</option>
          <option value="community">सामुदायिक संस्था</option>
          <option value="private">निजी/कम्पनी</option>
        </select>

        <select
          className="dt-select"
          value={selectedWard}
          onChange={(e) => setSelectedWard(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          style={{ width: '130px' }}
        >
          <option value="all">सबै वडा</option>
          {getTenantWardNumbers().map((w) => (
            <option key={w} value={w}>वडा नं. {w}</option>
          ))}
        </select>

        <select
          className="dt-select"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as OrgStatus | 'all')}
          style={{ width: '140px' }}
        >
          <option value="all">सबै स्थिति</option>
          <option value="active">सक्रिय (Active)</option>
          <option value="expired">नवीकरण बाँकी</option>
          <option value="pending">प्रक्रियामा</option>
        </select>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: ORGANIZATIONS DIRECTORY
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'directory' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr>
                <th>संस्थाको नाम / ठेगाना</th>
                <th>प्रकार</th>
                <th>दर्ता नं. र मिति</th>
                <th>नेतृत्व / अध्यक्ष</th>
                <th>सम्पर्क विवरण</th>
                <th>कार्यक्षेत्र (Sector)</th>
                <th>नवीकरण स्थिति</th>
                <th>स्थिति</th>
                <th style={{ textAlign: 'right' }}>कार्य</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem' }}>
                    <RefreshCw size={20} className="animate-spin" />
                    <span style={{ marginLeft: '8px' }}>डेटा लोड हुँदैछ...</span>
                  </td>
                </tr>
              ) : filteredOrganizations.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    कुनै पनि संस्था फेला परेन।
                  </td>
                </tr>
              ) : (
                orgPagination.paginatedItems.map((org) => {
                  const typeInfo = getTypeLabel(org.type);
                  const latestRenewal = org.renewals && org.renewals[0] ? org.renewals[0].fiscalYear : 'अनविज्ञ';

                  return (
                    <tr key={org.id || org.registrationNo}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{org.name}</div>
                        {org.nameEn && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{org.nameEn}</div>}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          <MapPin size={12} />
                          <span>वडा नं. {org.wardNo}, {org.address || 'पाँचपोखरी थाङपाल'}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`dt-badge ${typeInfo.badge}`}>{typeInfo.label}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{org.registrationNo}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>दर्ता: {org.registrationDate || '-'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{org.executiveHead}</div>
                        {org.panNo && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>PAN: {org.panNo}</div>}
                      </td>
                      <td>
                        {org.phone && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.78rem' }}>
                            <Phone size={12} color="var(--primary)" />
                            <a href={`tel:${org.phone}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                              {org.phone}
                            </a>
                          </div>
                        )}
                        {org.email && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{org.email}</div>}
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{org.sector || '-'}</span>
                      </td>
                      <td>
                        <span className="dt-badge dt-badge-success" style={{ fontSize: '0.72rem' }}>
                          आ.व. {latestRenewal}
                        </span>
                      </td>
                      <td>{getStatusBadge(org.status)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => {
                            setSelectedOrgForView(org);
                            setModalSubTab('profile');
                          }}
                          className="dt-btn dt-btn-outline"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                        >
                          <Eye size={13} />
                          <span>विवरण</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
</div>
        <Pagination
          currentPage={orgPagination.currentPage}
          totalPages={orgPagination.totalPages}
          totalItems={orgPagination.totalItems}
          pageSize={orgPagination.pageSize}
          startIndex={orgPagination.startIndex}
          endIndex={orgPagination.endIndex}
          onPageChange={orgPagination.setCurrentPage}
          onPageSizeChange={orgPagination.setPageSize}
        />
        </div>
      )}

      {activeTab !== 'directory' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <OrganizationsSecondaryTabs
            activeTab={activeTab}
            allRenewals={allRenewals}
            allMembers={allMembers}
            allAgreements={allAgreements}
            allPrograms={allPrograms}
            allAudits={allAudits}
          />
        </Suspense>
      )}

      {(selectedOrgForView || showAddOrgModal || showAddRenewalModal || showAddAgreementModal) && (
        <Suspense fallback={null}>
          <OrganizationsModals
            safeOrganizations={safeOrganizations}
            queryKey={orgsQueryKey}
            selectedOrgForView={selectedOrgForView}
            setSelectedOrgForView={setSelectedOrgForView}
            modalSubTab={modalSubTab}
            setModalSubTab={setModalSubTab}
            showAddOrgModal={showAddOrgModal}
            setShowAddOrgModal={setShowAddOrgModal}
            showAddRenewalModal={showAddRenewalModal}
            setShowAddRenewalModal={setShowAddRenewalModal}
            showAddAgreementModal={showAddAgreementModal}
            setShowAddAgreementModal={setShowAddAgreementModal}
          />
        </Suspense>
      )}
    </div>
  );
};

export default OrganizationsPage;

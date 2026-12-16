import React, { lazy, Suspense, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  BarChart2,
  CheckCircle,
  ChevronRight,
  Cpu,
  DollarSign,
  Globe,
  HardDrive,
  Key,
  Monitor,
  Network,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
  Wifi,
} from 'lucide-react';
import { api } from '../../api/client';
import { useConfirm } from '../../components/common/ConfirmDialog';
import './it-branch.css';
import {
  type BudgetItem,
  type CyberLog,
  type DigitalService,
  formatNPR,
  getNetworkDeviceIcon,
  getPriorityClass,
  getSeverityClass,
  getStatusBadge,
  type ITAsset,
  type ITModalType,
  type ITStaff,
  type ITSummary,
  type ITTabType,
  type NetworkDevice,
  type SoftwareLicense,
  type SupportTicket,
} from './itBranchTypes';

const ITBranchSecondaryTabs = lazy(() =>
  import('./components/ITBranchSecondaryTabs').then((m) => ({ default: m.ITBranchSecondaryTabs })),
);
const ITBranchModals = lazy(() =>
  import('./components/ITBranchModals').then((m) => ({ default: m.ITBranchModals })),
);

function useItListQuery<T>(queryKey: string, path: string) {
  return useQuery<T[]>({
    queryKey: [queryKey],
    queryFn: async () => {
      const res: any = await api.get(`/it-branch/${path}`);
      return res.data || res || [];
    },
  });
}

export const ITBranchPage: React.FC = () => {
  const { confirm, confirmModal } = useConfirm();
  const confirmDelete = async (message: string, onAccepted: () => void) => {
    const ok = await confirm({
      title: 'हटाउने पुष्टि गर्नुहोस्',
      message,
      confirmText: 'हटाउनुहोस्',
      tone: 'danger',
    });
    if (ok) onAccepted();
  };

  const [activeTab, setActiveTab] = useState<ITTabType>('overview');
  const [showModal, setShowModal] = useState<ITModalType>(null);
  const [, setDetailItem] = useState<any>(null);
  const [, setShowDetailModal] = useState(false);

  const [editingAsset, setEditingAsset] = useState<ITAsset | null>(null);
  const [showEditAssetModal, setShowEditAssetModal] = useState(false);

  const [editingLicense, setEditingLicense] = useState<SoftwareLicense | null>(null);
  const [showEditLicenseModal, setShowEditLicenseModal] = useState(false);

  const [editingTicket, setEditingTicket] = useState<SupportTicket | null>(null);
  const [showEditTicketModal, setShowEditTicketModal] = useState(false);

  const [editingNetwork, setEditingNetwork] = useState<NetworkDevice | null>(null);
  const [showEditNetworkModal, setShowEditNetworkModal] = useState(false);

  const [editingService, setEditingService] = useState<DigitalService | null>(null);
  const [showEditServiceModal, setShowEditServiceModal] = useState(false);

  const [editingCyber, setEditingCyber] = useState<CyberLog | null>(null);
  const [showEditCyberModal, setShowEditCyberModal] = useState(false);

  const [editingBudget, setEditingBudget] = useState<BudgetItem | null>(null);
  const [showEditBudgetModal, setShowEditBudgetModal] = useState(false);

  const [editingStaff, setEditingStaff] = useState<ITStaff | null>(null);
  const [showEditStaffModal, setShowEditStaffModal] = useState(false);

  const { data: summary, refetch: refetchSummary } = useQuery<ITSummary>({
    queryKey: ['it-summary'],
    queryFn: async () => {
      const res: any = await api.get('/it-branch/summary');
      return res.data || res;
    },
  });

  const { data: assets = [], refetch: refetchAssets } = useItListQuery<ITAsset>('it-assets', 'assets');
  const { data: licenses = [] } = useItListQuery<SoftwareLicense>('it-licenses', 'licenses');
  const { data: tickets = [], refetch: refetchTickets } = useItListQuery<SupportTicket>('it-tickets', 'tickets');
  const { data: networkDevices = [] } = useItListQuery<NetworkDevice>('it-network', 'network');
  const { data: services = [] } = useItListQuery<DigitalService>('it-services', 'services');
  const { data: cyberLogs = [], refetch: refetchCyber } = useItListQuery<CyberLog>('it-cyber-logs', 'cyber-logs');
  const { data: budgetItems = [] } = useItListQuery<BudgetItem>('it-budget', 'budget');
  const { data: staff = [] } = useItListQuery<ITStaff>('it-staff', 'staff');

  const hasOpenModal = Boolean(
    showModal ||
      (showEditAssetModal && editingAsset) ||
      (showEditLicenseModal && editingLicense) ||
      (showEditTicketModal && editingTicket) ||
      (showEditNetworkModal && editingNetwork) ||
      (showEditServiceModal && editingService) ||
      (showEditCyberModal && editingCyber) ||
      (showEditBudgetModal && editingBudget) ||
      (showEditStaffModal && editingStaff),
  );

  const renderOverview = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="it-quick-stats">
        <div className="it-quick-stat">
          <div className="it-quick-stat-num" style={{ color: '#06b6d4' }}>{summary?.assets.total ?? assets.length}</div>
          <div className="it-quick-stat-label">कुल IT उपकरण</div>
        </div>
        <div className="it-quick-stat">
          <div className="it-quick-stat-num" style={{ color: '#10b981' }}>{summary?.tickets.resolved ?? tickets.filter((t) => t.status.includes('समाधान')).length}</div>
          <div className="it-quick-stat-label">समाधान भएका टिकेट</div>
        </div>
        <div className="it-quick-stat">
          <div className="it-quick-stat-num" style={{ color: '#6366f1' }}>{summary?.digital_services.avg_uptime_percent ?? 99.0}%</div>
          <div className="it-quick-stat-label">औसत अपटाइम</div>
        </div>
        <div className="it-quick-stat">
          <div className="it-quick-stat-num" style={{ color: '#f59e0b' }}>{summary?.budget.utilization_percent ?? 0}%</div>
          <div className="it-quick-stat-label">बजेट उपयोग</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        <div className="it-card">
          <div className="it-card-header">
            <h3 className="it-card-title"><AlertCircle size={18} color="#f59e0b" /> खुला सहायता अनुरोधहरू</h3>
            <button className="it-btn it-btn-ghost it-btn-sm" onClick={() => setActiveTab('tickets')}>सबै हेर्नुहोस् <ChevronRight size={14} /></button>
          </div>
          <div className="it-cyber-list">
            {tickets.filter((t) => !t.status.includes('समाधान')).slice(0, 5).map((t) => (
              <div key={t.id} className="it-cyber-item">
                <div className={`it-cyber-severity-dot ${getPriorityClass(t.priority).replace('it-priority-', 'it-sev-')}`} style={{ background: t.priority.includes('अत्यावश्यक') ? '#f43f5e' : t.priority.includes('उच्च') ? '#f59e0b' : '#06b6d4' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--it-text)' }}>{t.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--it-text-muted)', marginTop: '0.2rem' }}>
                    {t.ticket_no} · {t.raised_by} · {t.category}
                  </div>
                </div>
                <div>{getStatusBadge(t.status)}</div>
              </div>
            ))}
            {tickets.filter((t) => !t.status.includes('समाधान')).length === 0 && (
              <div className="it-empty"><CheckCircle size={36} className="it-empty-icon" /><div className="it-empty-title">कुनै खुला टिकेट छैन</div></div>
            )}
          </div>
        </div>

        <div className="it-card">
          <div className="it-card-header">
            <h3 className="it-card-title"><Wifi size={18} color="#06b6d4" /> नेटवर्क उपकरण स्थिति</h3>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span className="it-badge it-badge-active"><span className="it-pulse" /> {summary?.network.online ?? networkDevices.filter((n) => n.status.includes('अनलाइन')).length} Online</span>
              {(summary?.network.offline ?? networkDevices.filter((n) => n.status.includes('अफलाइन')).length) > 0 && (
                <span className="it-badge it-badge-critical">{summary?.network.offline} Offline</span>
              )}
            </div>
          </div>
          <div style={{ padding: '0.5rem 0' }}>
            {networkDevices.slice(0, 5).map((n) => (
              <div key={n.id} className="it-cyber-item">
                <div className={`it-device-icon ${n.status.includes('अफलाइन') ? 'it-device-icon-offline' : 'it-device-icon-online'}`} style={{ width: 36, height: 36, borderRadius: 8 }}>
                  {getNetworkDeviceIcon(n.device_type, 16)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{n.device_name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--it-text-muted)' }}>{n.device_type} · <span className="it-device-ip">{n.ip_address}</span></div>
                </div>
                {getStatusBadge(n.status)}
              </div>
            ))}
          </div>
        </div>

        <div className="it-card">
          <div className="it-card-header">
            <h3 className="it-card-title"><Shield size={18} color="#f43f5e" /> साइबर घटनाहरू</h3>
            <button className="it-btn it-btn-ghost it-btn-sm" onClick={() => setActiveTab('cyber')}>सबै हेर्नुहोस् <ChevronRight size={14} /></button>
          </div>
          <div className="it-cyber-list">
            {cyberLogs.slice(0, 5).map((c) => (
              <div key={c.id} className="it-cyber-item">
                <div className={`it-cyber-severity-dot ${getSeverityClass(c.severity)}`} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{c.log_type}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--it-text-muted)', marginTop: '0.15rem' }}>{c.target_system || '—'} · {c.detected_at_bs}</div>
                </div>
                {c.resolved
                  ? <span className="it-badge it-badge-active"><CheckCircle size={11} /> समाधान</span>
                  : <span className="it-badge it-badge-critical"><AlertCircle size={11} /> विचाराधीन</span>
                }
              </div>
            ))}
          </div>
        </div>

        <div className="it-card">
          <div className="it-card-header">
            <h3 className="it-card-title"><Globe size={18} color="#6366f1" /> डिजिटल सेवाहरू — अपटाइम</h3>
            <span style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 700 }}>⬆ {summary?.digital_services.avg_uptime_percent ?? 99.0}% औसत</span>
          </div>
          <div style={{ padding: '0.75rem 0' }}>
            {services.map((s) => {
              const up = s.uptime_percent ?? 99;
              const fillClass = up < 90 ? 'critical' : up < 97 ? 'warn' : '';
              return (
                <div key={s.id} style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid #f1f5f9' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.83rem' }}>{s.service_name}</div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: up >= 99 ? '#10b981' : up >= 97 ? '#f59e0b' : '#f43f5e' }}>{up}%</div>
                  </div>
                  <div className="it-uptime-bar-wrap">
                    <div className="it-uptime-bar-bg">
                      <div className={`it-uptime-bar-fill ${fillClass}`} style={{ width: `${up}%` }} />
                    </div>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--it-text-muted)', marginTop: '0.3rem' }}>
                    {s.service_type} · {s.monthly_users?.toLocaleString() ?? '—'} मासिक प्रयोगकर्ता
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="it-card" style={{ gridColumn: '1 / -1' }}>
          <div className="it-card-header">
            <h3 className="it-card-title"><BarChart2 size={18} color="#06b6d4" /> बजेट खर्च स्थिति — आ.व. {summary?.budget.fiscal_year ?? '२०८१/०८२'}</h3>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.8rem' }}>
              <span>कुल बजेट: <strong style={{ color: '#06b6d4' }}>{formatNPR(summary?.budget.total_allocated)}</strong></span>
              <span>खर्च: <strong style={{ color: '#f59e0b' }}>{formatNPR(summary?.budget.total_spent)}</strong></span>
              <span>उपयोग: <strong style={{ color: '#10b981' }}>{summary?.budget.utilization_percent}%</strong></span>
            </div>
          </div>
          <div>
            {budgetItems.map((b) => {
              const pct = b.budget_allocated > 0 ? Math.round((b.budget_spent / b.budget_allocated) * 100) : 0;
              const fillClass = pct > 90 ? 'over-90' : pct > 60 ? 'over-60' : '';
              return (
                <div key={b.id} className="it-budget-item">
                  <div className="it-budget-item-header">
                    <div className="it-budget-head">{b.head}</div>
                    <div className="it-budget-amounts">{formatNPR(b.budget_spent)} / <strong>{formatNPR(b.budget_allocated)}</strong> ({pct}%)</div>
                  </div>
                  <div className="it-budget-bar-bg">
                    <div className={`it-budget-bar-fill ${fillClass}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="it-page">
      <div className="it-hero">
        <div className="it-hero-grid-bg" />
        <div className="it-hero-icon-bg"><Monitor size={320} /></div>

        <div className="it-hero-content">
          <div>
            <div className="it-hero-badge-group">
              <span className="it-hero-badge"><Sparkles size={13} /> स्थानीय तह — सूचना प्रविधि शाखा</span>
              <span className="it-hero-badge it-hero-badge-variant">आ.व. {summary?.budget.fiscal_year ?? '२०८१/०८२'}</span>
            </div>
            <h1 className="it-hero-title">
              <Cpu size={34} color="#67e8f9" />
              <span className="it-hero-title-highlight">सूचना प्रविधि</span> शाखा प्रणाली
            </h1>
            <p className="it-hero-desc">
              पाँचपोखरी थाङपाल गाउँपालिका — IT उपकरण, सफ्टवेयर इजाजत, सहायता टिकेट, नेटवर्क निगरानी, डिजिटल सेवा र साइबर सुरक्षा एकीकृत व्यवस्थापन प्रणाली
            </p>
          </div>
          <div className="it-hero-actions">
            <button className="it-btn it-btn-outline" onClick={() => { refetchSummary(); refetchAssets(); refetchTickets(); refetchCyber(); }}>
              <RefreshCw size={15} /> ताजा गर्नुहोस्
            </button>
            <button className="it-btn it-btn-cyan" onClick={() => setActiveTab('tickets')}>
              <AlertCircle size={15} /> सहायता अनुरोध
            </button>
            <button className="it-btn it-btn-indigo" onClick={() => setActiveTab('assets')}>
              <Plus size={15} /> उपकरण दर्ता
            </button>
          </div>
        </div>

        <div className="it-stats-grid">
          <div className="it-stat-card">
            <div className="it-stat-label">IT उपकरण<Monitor size={14} color="#67e8f9" /></div>
            <div className="it-stat-value it-c-cyan">{summary?.assets.total ?? assets.length}</div>
            <div className="it-stat-sub it-c-emerald">सक्रिय: {summary?.assets.active ?? assets.filter((a) => a.status.includes('सक्रिय')).length}</div>
          </div>
          <div className="it-stat-card">
            <div className="it-stat-label">खुला टिकेट<AlertCircle size={14} color="#fde68a" /></div>
            <div className="it-stat-value it-c-amber">{summary?.tickets.open ?? tickets.filter((t) => t.status.includes('खुला')).length}</div>
            <div className="it-stat-sub it-c-rose">Critical: {summary?.tickets.critical ?? 0}</div>
          </div>
          <div className="it-stat-card">
            <div className="it-stat-label">नेटवर्क Online<Wifi size={14} color="#67e8f9" /></div>
            <div className="it-stat-value it-c-cyan">{summary?.network.online ?? networkDevices.filter((n) => n.status.includes('अनलाइन')).length}</div>
            <div className="it-stat-sub it-c-rose">Offline: {summary?.network.offline ?? 0}</div>
          </div>
          <div className="it-stat-card">
            <div className="it-stat-label">Digital Services<Globe size={14} color="#a5b4fc" /></div>
            <div className="it-stat-value it-c-indigo">{summary?.digital_services.active ?? services.length}</div>
            <div className="it-stat-sub it-c-cyan">Uptime: {summary?.digital_services.avg_uptime_percent}%</div>
          </div>
          <div className="it-stat-card">
            <div className="it-stat-label">साइबर घटना<Shield size={14} color="#fda4af" /></div>
            <div className="it-stat-value it-c-rose">{summary?.cybersecurity.total_incidents ?? cyberLogs.length}</div>
            <div className="it-stat-sub it-c-amber">विचाराधीन: {summary?.cybersecurity.unresolved ?? 0}</div>
          </div>
          <div className="it-stat-card">
            <div className="it-stat-label">बजेट उपयोग<TrendingUp size={14} color="#6ee7b7" /></div>
            <div className="it-stat-value it-c-emerald">{summary?.budget.utilization_percent ?? 0}%</div>
            <div className="it-stat-sub it-c-violet">बाँकी: {formatNPR((summary?.budget.total_allocated ?? 0) - (summary?.budget.total_spent ?? 0))}</div>
          </div>
        </div>
      </div>

      <div className="it-tabs-container" role="tablist">
        <div className="it-tabs-row-1">
          {[
            { id: 'overview', label: 'अवलोकन ड्यासबोर्ड', subtitle: 'Executive IT Overview', icon: <BarChart2 size={20} />, badge: 'BI & Ops', theme: 'theme-blue' },
            { id: 'assets', label: 'IT उपकरण लगत', subtitle: 'Hardware Assets', icon: <HardDrive size={20} />, badge: `${summary?.assets.total ?? assets.length} उपकरण`, theme: 'theme-cyan' },
            { id: 'licenses', label: 'सफ्टवेयर इजाजत', subtitle: 'Software Licenses', icon: <Key size={20} />, badge: `${licenses.length} इजाजत`, theme: 'theme-indigo' },
            { id: 'tickets', label: 'Helpdesk टिकेट', subtitle: 'Support & Tickets', icon: <AlertCircle size={20} />, badge: `${tickets.filter((t) => !t.status.includes('समाधान')).length} खुला`, badgeWarn: tickets.filter((t) => !t.status.includes('समाधान')).length > 0, theme: 'theme-amber' },
            { id: 'services', label: 'डिजिटल सेवाहरू', subtitle: 'Digital Systems & Apps', icon: <Globe size={20} />, badge: `${services.length} प्रणाली`, theme: 'theme-emerald' },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`it-tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`it-tab-card ${tab.theme} ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id as ITTabType)}
            >
              <div className="it-tab-icon-box">{tab.icon}</div>
              <div className="it-tab-text-box">
                <div className="it-tab-title-line">
                  <span className="it-tab-title">{tab.label}</span>
                  {tab.badge && (
                    <span className={`it-tab-badge-pill ${tab.badgeWarn ? 'warn' : ''}`}>{tab.badge}</span>
                  )}
                </div>
                <span className="it-tab-subtitle">{tab.subtitle}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="it-tabs-row-2">
          {[
            { id: 'network', label: 'नेटवर्क पूर्वाधार', subtitle: 'Network & Devices', icon: <Network size={20} />, badge: `${networkDevices.length} डिभाइस`, theme: 'theme-teal' },
            { id: 'cyber', label: 'साइबर सुरक्षा लग', subtitle: 'Threats & Incidents', icon: <Shield size={20} />, badge: `${cyberLogs.filter((c) => !c.resolved).length} विचाराधीन`, badgeWarn: cyberLogs.filter((c) => !c.resolved).length > 0, theme: 'theme-rose' },
            { id: 'budget', label: 'IT बजेट तथा खर्च', subtitle: 'Budget & Procurement', icon: <DollarSign size={20} />, badge: `${summary?.budget.utilization_percent ?? 0}% उपयोग`, theme: 'theme-violet' },
            { id: 'staff', label: 'प्राविधिक जनशक्ति', subtitle: 'IT Officers & Staff', icon: <Users size={20} />, badge: `${staff.length} कर्मचारी`, theme: 'theme-slate' },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`it-tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`it-tab-card ${tab.theme} ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id as ITTabType)}
            >
              <div className="it-tab-icon-box">{tab.icon}</div>
              <div className="it-tab-text-box">
                <div className="it-tab-title-line">
                  <span className="it-tab-title">{tab.label}</span>
                  {tab.badge && (
                    <span className={`it-tab-badge-pill ${tab.badgeWarn ? 'warn' : ''}`}>{tab.badge}</span>
                  )}
                </div>
                <span className="it-tab-subtitle">{tab.subtitle}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel">
        {activeTab === 'overview' ? (
          renderOverview()
        ) : (
          <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
            <ITBranchSecondaryTabs
              key={activeTab}
              activeTab={activeTab}
              summary={summary}
              assets={assets}
              licenses={licenses}
              tickets={tickets}
              networkDevices={networkDevices}
              services={services}
              cyberLogs={cyberLogs}
              budgetItems={budgetItems}
              staff={staff}
              setShowModal={setShowModal}
              confirmDelete={confirmDelete}
              onViewDetail={(item) => { setDetailItem(item); setShowDetailModal(true); }}
              onEditAsset={(a) => { setEditingAsset(a); setShowEditAssetModal(true); }}
              onEditLicense={(l) => { setEditingLicense(l); setShowEditLicenseModal(true); }}
              onEditTicket={(t) => { setEditingTicket(t); setShowEditTicketModal(true); }}
              onEditNetwork={(n) => { setEditingNetwork(n); setShowEditNetworkModal(true); }}
              onEditService={(s) => { setEditingService(s); setShowEditServiceModal(true); }}
              onEditCyber={(c) => { setEditingCyber(c); setShowEditCyberModal(true); }}
              onEditBudget={(b) => { setEditingBudget(b); setShowEditBudgetModal(true); }}
              onEditStaff={(s) => { setEditingStaff(s); setShowEditStaffModal(true); }}
            />
          </Suspense>
        )}
      </div>

      {hasOpenModal && (
        <Suspense fallback={null}>
          <ITBranchModals
            showModal={showModal}
            setShowModal={setShowModal}
            editingAsset={editingAsset}
            setEditingAsset={setEditingAsset}
            showEditAssetModal={showEditAssetModal}
            setShowEditAssetModal={setShowEditAssetModal}
            editingLicense={editingLicense}
            setEditingLicense={setEditingLicense}
            showEditLicenseModal={showEditLicenseModal}
            setShowEditLicenseModal={setShowEditLicenseModal}
            editingTicket={editingTicket}
            setEditingTicket={setEditingTicket}
            showEditTicketModal={showEditTicketModal}
            setShowEditTicketModal={setShowEditTicketModal}
            editingNetwork={editingNetwork}
            setEditingNetwork={setEditingNetwork}
            showEditNetworkModal={showEditNetworkModal}
            setShowEditNetworkModal={setShowEditNetworkModal}
            editingService={editingService}
            setEditingService={setEditingService}
            showEditServiceModal={showEditServiceModal}
            setShowEditServiceModal={setShowEditServiceModal}
            editingCyber={editingCyber}
            setEditingCyber={setEditingCyber}
            showEditCyberModal={showEditCyberModal}
            setShowEditCyberModal={setShowEditCyberModal}
            editingBudget={editingBudget}
            setEditingBudget={setEditingBudget}
            showEditBudgetModal={showEditBudgetModal}
            setShowEditBudgetModal={setShowEditBudgetModal}
            editingStaff={editingStaff}
            setEditingStaff={setEditingStaff}
            showEditStaffModal={showEditStaffModal}
            setShowEditStaffModal={setShowEditStaffModal}
          />
        </Suspense>
      )}
      {confirmModal}
    </div>
  );
};

export default ITBranchPage;

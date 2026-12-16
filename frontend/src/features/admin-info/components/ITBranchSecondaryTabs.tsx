import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Database,
  DollarSign,
  Edit2,
  Eye,
  FileText,
  Globe,
  HardDrive,
  Key,
  MapPin,
  Network,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Star,
  Terminal,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../../../api/client';
import {
  type BudgetItem,
  type CyberLog,
  type DigitalService,
  formatNPR,
  getAssetIcon,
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
} from '../itBranchTypes';

export interface ITBranchSecondaryTabsProps {
  activeTab: Exclude<ITTabType, 'overview'>;
  summary?: ITSummary;
  assets: ITAsset[];
  licenses: SoftwareLicense[];
  tickets: SupportTicket[];
  networkDevices: NetworkDevice[];
  services: DigitalService[];
  cyberLogs: CyberLog[];
  budgetItems: BudgetItem[];
  staff: ITStaff[];
  setShowModal: React.Dispatch<React.SetStateAction<ITModalType>>;
  confirmDelete: (message: string, onAccepted: () => void) => void;
  onViewDetail: (item: any) => void;
  onEditAsset: (item: ITAsset) => void;
  onEditLicense: (item: SoftwareLicense) => void;
  onEditTicket: (item: SupportTicket) => void;
  onEditNetwork: (item: NetworkDevice) => void;
  onEditService: (item: DigitalService) => void;
  onEditCyber: (item: CyberLog) => void;
  onEditBudget: (item: BudgetItem) => void;
  onEditStaff: (item: ITStaff) => void;
}

export const ITBranchSecondaryTabs: React.FC<ITBranchSecondaryTabsProps> = ({
  activeTab,
  summary,
  assets,
  licenses,
  tickets,
  networkDevices,
  services,
  cyberLogs,
  budgetItems,
  staff,
  setShowModal,
  confirmDelete,
  onViewDetail,
  onEditAsset,
  onEditLicense,
  onEditTicket,
  onEditNetwork,
  onEditService,
  onEditCyber,
  onEditBudget,
  onEditStaff,
}) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const invalidate = (keys: string[]) => {
    keys.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
  };

  const useDeleteAction = (path: string, keys: string[], successMsg: string) =>
    useMutation({
      mutationFn: (id: string) => api.delete(`/it-branch/${path}/${id}`),
      onSuccess: () => {
        invalidate(keys);
        toast.success(successMsg);
      },
      onError: (e: any) => toast.error('हटाउन सकिएन: ' + (e?.response?.data?.detail || e.message)),
    });

  const deleteAssetMutation = useDeleteAction('assets', ['it-assets', 'it-summary'], 'IT उपकरण सफलतापूर्वक हटाइयो!');
  const deleteLicenseMutation = useDeleteAction('licenses', ['it-licenses', 'it-summary'], 'सफ्टवेयर इजाजत सफलतापूर्वक हटाइयो!');
  const deleteTicketMutation = useDeleteAction('tickets', ['it-tickets', 'it-summary'], 'टिकेट सफलतापूर्वक हटाइयो!');
  const deleteNetworkMutation = useDeleteAction('network', ['it-network', 'it-summary'], 'नेटवर्क उपकरण हटाइयो!');
  const deleteServiceMutation = useDeleteAction('services', ['it-services', 'it-summary'], 'डिजिटल सेवा हटाइयो!');
  const deleteCyberMutation = useDeleteAction('cyber-logs', ['it-cyber-logs', 'it-summary'], 'साइबर लग हटाइयो!');
  const deleteBudgetMutation = useDeleteAction('budget', ['it-budget', 'it-summary'], 'बजेट शीर्षक हटाइयो!');
  const deleteStaffMutation = useDeleteAction('staff', ['it-staff'], 'कर्मचारी हटाइयो!');

  const resolveTicketMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: any }) => api.put(`/it-branch/tickets/${id}/resolve`, notes),
    onSuccess: () => {
      invalidate(['it-tickets', 'it-summary']);
      toast.success('समस्या समाधान दर्ता भयो!');
    },
    onError: (e: any) => toast.error('समाधान दर्ता गर्न सकिएन: ' + (e?.response?.data?.detail || e.message)),
  });

  const resolveCyberMutation = useMutation({
    mutationFn: (id: string) => api.put(`/it-branch/cyber-logs/${id}/resolve`, {}),
    onSuccess: () => {
      invalidate(['it-cyber-logs', 'it-summary']);
      toast.success('साइबर घटना समाधान भयो!');
    },
    onError: (e: any) => toast.error('समाधान अद्यावधिक गर्न सकिएन: ' + (e?.response?.data?.detail || e.message)),
  });

  const filteredAssets = assets.filter((a) => {
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.asset_code.toLowerCase().includes(q) ||
      (a.assigned_to || '').toLowerCase().includes(q);
    const matchCat = categoryFilter === 'all' || a.category.toLowerCase().includes(categoryFilter.toLowerCase());
    const matchStatus = statusFilter === 'all' || a.status.includes(statusFilter);
    return matchQ && matchCat && matchStatus;
  });

  const filteredTickets = tickets.filter((t) => {
    const q = searchTerm.toLowerCase();
    const matchQ =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.raised_by.toLowerCase().includes(q) ||
      t.ticket_no.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || t.status.includes(statusFilter);
    const matchPri = priorityFilter === 'all' || t.priority.includes(priorityFilter);
    const matchCat = categoryFilter === 'all' || t.category.toLowerCase().includes(categoryFilter.toLowerCase());
    return matchQ && matchStatus && matchPri && matchCat;
  });

  const filteredLicenses = licenses.filter((l) => {
    const q = searchTerm.toLowerCase();
    return !q || l.software_name.toLowerCase().includes(q) || (l.vendor || '').toLowerCase().includes(q);
  });

  if (activeTab === 'assets') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title">
            <HardDrive size={20} color="#06b6d4" /> IT उपकरण भण्डार
            <span className="it-section-count">{filteredAssets.length} उपकरण</span>
          </h2>
          <button className="it-btn it-btn-cyan" onClick={() => setShowModal('asset')}>
            <Plus size={16} /> नयाँ उपकरण दर्ता
          </button>
        </div>
        <div className="it-toolbar">
          <div className="it-toolbar-group">
            <div className="it-search-wrapper">
              <Search size={16} className="it-search-icon" />
              <input id="it-asset-search" className="it-input" placeholder="खोज्नुहोस्: नाम, कोड, प्रयोगकर्ता..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <select id="it-asset-cat" className="it-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">सबै श्रेणी</option>
              <option value="Computer">Computer/Desktop</option>
              <option value="Laptop">Laptop</option>
              <option value="Printer">Printer</option>
              <option value="Server">Server</option>
              <option value="UPS">UPS</option>
              <option value="CCTV">CCTV/Camera</option>
              <option value="Network">Network Device</option>
            </select>
            <select id="it-asset-status" className="it-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">सबै अवस्था</option>
              <option value="सक्रिय">सक्रिय</option>
              <option value="मर्मत">मर्मत सुधार</option>
            </select>
          </div>
          <button className="it-btn it-btn-ghost" onClick={() => { setSearchTerm(''); setStatusFilter('all'); setCategoryFilter('all'); }}>
            <RefreshCw size={15} /> रिसेट
          </button>
        </div>
        <div className="it-grid-2">
          {filteredAssets.map((a) => (
            <div key={a.id} className="it-asset-card">
              <div className="it-asset-card-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div className="it-asset-icon-box">{getAssetIcon(a.category)}</div>
                  <div>
                    <div className="it-asset-code">{a.asset_code}</div>
                    <div style={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 600, marginTop: '0.2rem' }}>{a.category}</div>
                  </div>
                </div>
                {getStatusBadge(a.status)}
              </div>
              <div className="it-asset-card-body">
                <h3 className="it-asset-name">{a.name}</h3>
                {a.brand_model && (
                  <div className="it-asset-row">
                    <span className="it-asset-row-label">ब्राण्ड:</span>
                    <span className="it-asset-row-val">{a.brand_model}</span>
                  </div>
                )}
                <div className="it-asset-row">
                  <span className="it-asset-row-label">प्रयोगकर्ता:</span>
                  <span className="it-asset-row-val" style={{ color: '#0891b2', fontWeight: 700 }}>{a.assigned_to || '—'}</span>
                </div>
                <div className="it-asset-row">
                  <span className="it-asset-row-label">स्थान:</span>
                  <span className="it-asset-row-val">{a.location || '—'}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  {a.purchase_price && (
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '0.5rem' }}>
                      <div style={{ fontSize: '0.65rem', color: '#166534', fontWeight: 600 }}>खरिद मूल्य</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#065f46' }}>{formatNPR(a.purchase_price)}</div>
                    </div>
                  )}
                  {a.warranty_expiry_bs && (
                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '0.5rem' }}>
                      <div style={{ fontSize: '0.65rem', color: '#1d4ed8', fontWeight: 600 }}>वारेन्टी</div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e40af' }}>{a.warranty_expiry_bs}</div>
                    </div>
                  )}
                </div>
                {a.condition && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--it-text-muted)', fontWeight: 600 }}>अवस्था:</span>
                    <span className={`it-badge ${a.condition.includes('राम्रो') ? 'it-badge-active' : a.condition.includes('मर्मत') ? 'it-badge-repair' : 'it-badge-warn'}`}>{a.condition}</span>
                  </div>
                )}
              </div>
              <div className="it-asset-card-footer">
                <span style={{ fontSize: '0.72rem', color: 'var(--it-text-muted)' }}>क्र.: {a.serial_number || '—'}</span>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button className="it-icon-btn it-icon-btn-view" title="विवरण हेर्नुहोस्" onClick={() => onViewDetail(a)}><Eye size={14} /></button>
                  <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन गर्नुहोस्" onClick={() => onEditAsset(a)}><Edit2 size={14} /></button>
                  <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो उपकरण हटाउने?', () => deleteAssetMutation.mutate(a.id))}><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {filteredAssets.length === 0 && (
          <div className="it-empty"><HardDrive size={48} className="it-empty-icon" /><div className="it-empty-title">उपकरण फेला परेन</div><div className="it-empty-desc">खोज वा फिल्टर मिलाउनुहोस्</div></div>
        )}
      </div>
    );
  }

  if (activeTab === 'licenses') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title">
            <Key size={20} color="#818cf8" /> सफ्टवेयर इजाजत व्यवस्थापन
            <span className="it-section-count">{licenses.length}</span>
          </h2>
          <button className="it-btn it-btn-indigo" onClick={() => setShowModal('license')}>
            <Plus size={16} /> नयाँ इजाजत दर्ता
          </button>
        </div>
        <div className="it-toolbar">
          <div className="it-toolbar-group">
            <div className="it-search-wrapper">
              <Search size={16} className="it-search-icon" />
              <input id="it-lic-search" className="it-input" placeholder="सफ्टवेयर / विक्रेता खोज्नुहोस्..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="it-table-card">
          <div className="it-table-responsive">
            <table className="it-table">
              <thead>
                <tr>
                  <th>सफ्टवेयर</th>
                  <th>विक्रेता</th>
                  <th>प्रकार</th>
                  <th>Seats</th>
                  <th>वार्षिक शुल्क</th>
                  <th>म्याद सम्म</th>
                  <th>प्रयोगकर्ता</th>
                  <th>अवस्था</th>
                  <th>कारबाही</th>
                </tr>
              </thead>
              <tbody>
                {filteredLicenses.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--it-text)' }}>{l.software_name}</div>
                      {l.license_key && <div style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: 'var(--it-text-muted)' }}>{l.license_key.slice(0, 20)}...</div>}
                    </td>
                    <td style={{ color: 'var(--it-text-muted)' }}>{l.vendor || '—'}</td>
                    <td>
                      <span className={`it-badge ${l.license_type === 'Free/Open Source' ? 'it-badge-free' : 'it-badge-paid'}`}>
                        {l.license_type}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#0891b2' }}>{l.seats}</td>
                    <td style={{ fontWeight: 700, color: '#10b981' }}>{l.annual_cost ? formatNPR(l.annual_cost) : 'निःशुल्क'}</td>
                    <td style={{ color: l.expiry_date_bs ? '#f59e0b' : 'var(--it-text-muted)', fontWeight: l.expiry_date_bs ? 700 : 400 }}>
                      {l.expiry_date_bs || 'स्थायी'}
                    </td>
                    <td style={{ fontSize: '0.78rem' }}>{l.assigned_to || '—'}</td>
                    <td>{getStatusBadge(l.status)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.3rem' }}>
                        <button className="it-icon-btn it-icon-btn-view" title="विवरण हेर्नुहोस्" onClick={() => onViewDetail(l)}><Eye size={13} /></button>
                        <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन गर्नुहोस्" onClick={() => onEditLicense(l)}><Edit2 size={13} /></button>
                        <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो सफ्टवेयर इजाजत हटाउने?', () => deleteLicenseMutation.mutate(l.id))}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'tickets') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title">
            <AlertCircle size={20} color="#f59e0b" /> IT सहायता अनुरोध (Helpdesk)
            <span className="it-section-count">{filteredTickets.length}</span>
          </h2>
          <button className="it-btn it-btn-amber" onClick={() => setShowModal('ticket')}>
            <Plus size={16} /> नयाँ टिकेट खोल्नुहोस्
          </button>
        </div>
        <div className="it-toolbar">
          <div className="it-toolbar-group">
            <div className="it-search-wrapper">
              <Search size={16} className="it-search-icon" />
              <input id="it-tkt-search" className="it-input" placeholder="टिकेट नं, समस्या, व्यक्ति..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <select id="it-tkt-status" className="it-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">सबै अवस्था</option>
              <option value="खुला">खुला (Open)</option>
              <option value="प्रगति">प्रगतिमा</option>
              <option value="समाधान">समाधान भयो</option>
            </select>
            <select id="it-tkt-pri" className="it-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="all">सबै प्राथमिकता</option>
              <option value="अत्यावश्यक">अत्यावश्यक (Critical)</option>
              <option value="उच्च">उच्च (High)</option>
              <option value="मध्यम">मध्यम (Medium)</option>
              <option value="न्यून">न्यून (Low)</option>
            </select>
            <select id="it-tkt-cat" className="it-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="all">सबै श्रेणी</option>
              <option value="Hardware">Hardware</option>
              <option value="Software">Software</option>
              <option value="Network">Network</option>
              <option value="Email">Email</option>
              <option value="CCTV">CCTV</option>
            </select>
          </div>
          <button className="it-btn it-btn-ghost" onClick={() => { setSearchTerm(''); setStatusFilter('all'); setPriorityFilter('all'); setCategoryFilter('all'); }}>
            <RefreshCw size={15} /> रिसेट
          </button>
        </div>
        <div className="it-table-card">
          <div className="it-table-responsive">
            <table className="it-table">
              <thead>
                <tr>
                  <th>टिकेट नं</th>
                  <th>समस्या विवरण</th>
                  <th>श्रेणी</th>
                  <th>प्राथमिकता</th>
                  <th>उठाउने व्यक्ति</th>
                  <th>जिम्मेवार</th>
                  <th>दर्ता मिति</th>
                  <th>अवस्था</th>
                  <th>कारबाही</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0891b2', background: '#e0f9ff', padding: '0.15rem 0.45rem', borderRadius: 6, fontSize: '0.78rem' }}>
                        {t.ticket_no}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{t.title}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--it-text-muted)', marginTop: '0.15rem' }}>{t.description.slice(0, 60)}...</div>
                    </td>
                    <td>
                      <span className="it-badge it-badge-info">{t.category}</span>
                    </td>
                    <td>
                      <span className={getPriorityClass(t.priority)} style={{ fontWeight: 700, fontSize: '0.8rem' }}>
                        {t.priority.includes('अत्यावश्यक') ? '🔴 अत्यावश्यक' :
                         t.priority.includes('उच्च') ? '🟠 उच्च' :
                         t.priority.includes('मध्यम') ? '🔵 मध्यम' : '⚪ न्यून'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      <div style={{ fontWeight: 600 }}>{t.raised_by}</div>
                      <div style={{ color: 'var(--it-text-muted)', fontSize: '0.72rem' }}>{t.raised_department}</div>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: '#0891b2', fontWeight: 600 }}>{t.assigned_to || '—'}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--it-text-muted)' }}>{t.created_at_bs}</td>
                    <td>{getStatusBadge(t.status)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.3rem' }}>
                        <button className="it-icon-btn it-icon-btn-view" title="विवरण" onClick={() => onViewDetail(t)}><Eye size={13} /></button>
                        <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन गर्नुहोस्" onClick={() => onEditTicket(t)}><Edit2 size={13} /></button>
                        {!t.status.includes('समाधान') && (
                          <button className="it-icon-btn it-icon-btn-resolve" title="समाधान गर्नुहोस्" onClick={() => resolveTicketMutation.mutate({ id: t.id, notes: { notes: 'समस्या समाधान गरियो', resolved_at_bs: '२०८१-०५-१२' } })}>
                            <CheckCircle size={13} />
                          </button>
                        )}
                        <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('टिकेट हटाउने?', () => deleteTicketMutation.mutate(t.id))}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'network') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title">
            <Network size={20} color="#06b6d4" /> नेटवर्क तथा पूर्वाधार
            <span className="it-section-count">{networkDevices.length} उपकरण</span>
          </h2>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button className="it-btn it-btn-cyan" onClick={() => setShowModal('network')}>
              <Plus size={16} /> नयाँ उपकरण दर्ता
            </button>
            <span className="it-badge it-badge-active" style={{ padding: '0.4rem 0.8rem' }}>✔ {networkDevices.filter((n) => n.status.includes('अनलाइन')).length} Online</span>
            <span className="it-badge it-badge-critical" style={{ padding: '0.4rem 0.8rem' }}>✘ {networkDevices.filter((n) => n.status.includes('अफलाइन')).length} Offline</span>
          </div>
        </div>
        <div className="it-network-grid">
          {networkDevices.map((n) => (
            <div key={n.id} className={`it-network-card ${n.status.includes('अफलाइन') ? 'offline' : ''}`}>
              <div className={`it-device-icon ${n.status.includes('अफलाइन') ? 'it-device-icon-offline' : 'it-device-icon-online'}`}>
                {getNetworkDeviceIcon(n.device_type)}
              </div>
              <div style={{ flex: 1 }}>
                <div className="it-device-name">{n.device_name}</div>
                <div className="it-device-type">{n.device_type}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {n.ip_address && <div className="it-device-ip">📍 {n.ip_address}</div>}
                  {n.bandwidth_mbps && <span style={{ fontSize: '0.72rem', color: 'var(--it-text-muted)', fontWeight: 600 }}>⚡ {n.bandwidth_mbps} Mbps</span>}
                  {n.isp_provider && <span style={{ fontSize: '0.72rem', color: '#6366f1', fontWeight: 600 }}>📡 {n.isp_provider}</span>}
                </div>
                {n.location && <div style={{ fontSize: '0.72rem', color: 'var(--it-text-muted)', marginTop: '0.25rem' }}><MapPin size={11} style={{ display: 'inline', marginRight: 3 }} />{n.location}</div>}
                {n.remarks && <div style={{ fontSize: '0.72rem', color: n.status.includes('अफलाइन') ? '#dc2626' : 'var(--it-text-muted)', marginTop: '0.25rem', fontStyle: 'italic' }}>{n.remarks}</div>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', height: '100%', gap: '0.75rem' }}>
                {getStatusBadge(n.status)}
                <div style={{ display: 'flex', gap: '0.3rem' }}>
                  <button className="it-icon-btn it-icon-btn-view" title="विवरण" onClick={() => onViewDetail(n)}><Eye size={13} /></button>
                  <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन" onClick={() => onEditNetwork(n)}><Edit2 size={13} /></button>
                  <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो नेटवर्क उपकरण हटाउने?', () => deleteNetworkMutation.mutate(n.id))}><Trash2 size={13} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === 'services') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title">
            <Globe size={20} color="#6366f1" /> डिजिटल सेवाहरू तथा पोर्टलहरू
            <span className="it-section-count">{services.length} सेवा</span>
          </h2>
          <button className="it-btn it-btn-indigo" onClick={() => setShowModal('service')}>
            <Plus size={16} /> नयाँ डिजिटल सेवा दर्ता
          </button>
        </div>
        <div className="it-services-grid">
          {services.map((s) => {
            const up = s.uptime_percent ?? 99;
            const fillClass = up < 90 ? 'critical' : up < 97 ? 'warn' : '';
            return (
              <div key={s.id} className="it-service-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.75rem' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: '0.25rem' }}>{s.service_name}</div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="it-badge it-badge-info">{s.service_type}</span>
                      {getStatusBadge(s.status)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: up >= 99 ? '#10b981' : up >= 97 ? '#f59e0b' : '#f43f5e', lineHeight: 1 }}>{up}%</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--it-text-muted)', fontWeight: 600 }}>UPTIME</div>
                  </div>
                </div>
                <div className="it-uptime-bar-wrap">
                  <div className="it-uptime-bar-bg">
                    <div className={`it-uptime-bar-fill ${fillClass}`} style={{ width: `${up}%` }} />
                  </div>
                </div>
                <div className="it-detail-grid" style={{ marginTop: '0.85rem' }}>
                  {s.monthly_users && (
                    <div className="it-detail-item">
                      <div className="it-detail-label">मासिक प्रयोगकर्ता</div>
                      <div className="it-detail-val" style={{ color: '#06b6d4' }}>{s.monthly_users.toLocaleString()}</div>
                    </div>
                  )}
                  {s.responsible_officer && (
                    <div className="it-detail-item">
                      <div className="it-detail-label">जिम्मेवार अधिकारी</div>
                      <div className="it-detail-val">{s.responsible_officer}</div>
                    </div>
                  )}
                  {s.launch_date_bs && (
                    <div className="it-detail-item">
                      <div className="it-detail-label">सञ्चालन मिति</div>
                      <div className="it-detail-val">{s.launch_date_bs}</div>
                    </div>
                  )}
                  {s.url && (
                    <div className="it-detail-item" style={{ gridColumn: '1 / -1' }}>
                      <div className="it-detail-label">URL</div>
                      <div className="it-detail-val" style={{ color: '#6366f1', wordBreak: 'break-all' }}>{s.url}</div>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
                  {s.remarks ? <div style={{ fontSize: '0.75rem', color: 'var(--it-text-muted)', fontStyle: 'italic' }}>{s.remarks}</div> : <div />}
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    <button className="it-icon-btn it-icon-btn-view" title="विवरण" onClick={() => onViewDetail(s)}><Eye size={13} /></button>
                    <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन" onClick={() => onEditService(s)}><Edit2 size={13} /></button>
                    <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो सेवा हटाउने?', () => deleteServiceMutation.mutate(s.id))}><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'cyber') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title">
            <Shield size={20} color="#f43f5e" /> साइबर सुरक्षा घटना लग
            <span className="it-section-count">{cyberLogs.length} घटना</span>
          </h2>
          <button className="it-btn it-btn-rose" onClick={() => setShowModal('cyber')}>
            <Plus size={16} /> घटना दर्ता गर्नुहोस्
          </button>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <div className="it-quick-stat" style={{ minWidth: 140 }}>
            <div className="it-quick-stat-num" style={{ color: '#f43f5e', fontSize: '1.5rem' }}>{cyberLogs.length}</div>
            <div className="it-quick-stat-label">कुल घटनाहरू</div>
          </div>
          <div className="it-quick-stat" style={{ minWidth: 140 }}>
            <div className="it-quick-stat-num" style={{ color: '#10b981', fontSize: '1.5rem' }}>{cyberLogs.filter((c) => c.resolved).length}</div>
            <div className="it-quick-stat-label">समाधान भयो</div>
          </div>
          <div className="it-quick-stat" style={{ minWidth: 140 }}>
            <div className="it-quick-stat-num" style={{ color: '#f59e0b', fontSize: '1.5rem' }}>{cyberLogs.filter((c) => !c.resolved).length}</div>
            <div className="it-quick-stat-label">विचाराधीन</div>
          </div>
          <div className="it-quick-stat" style={{ minWidth: 140 }}>
            <div className="it-quick-stat-num" style={{ color: '#f43f5e', fontSize: '1.5rem' }}>{cyberLogs.filter((c) => c.severity.includes('अत्यावश्यक')).length}</div>
            <div className="it-quick-stat-label">Critical</div>
          </div>
        </div>
        <div className="it-table-card">
          <div className="it-table-responsive">
            <table className="it-table">
              <thead>
                <tr>
                  <th>गम्भीरता</th>
                  <th>घटना प्रकार</th>
                  <th>लक्ष्य प्रणाली</th>
                  <th>स्रोत IP</th>
                  <th>गरिएको कारबाही</th>
                  <th>पत्ता लागेको मिति</th>
                  <th>अवस्था</th>
                  <th>कारबाही</th>
                </tr>
              </thead>
              <tbody>
                {cyberLogs.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className={`it-cyber-severity-dot ${getSeverityClass(c.severity)}`} />
                        <span className={`it-badge ${c.severity.includes('अत्यावश्यक') ? 'it-badge-critical' : c.severity.includes('उच्च') ? 'it-badge-repair' : 'it-badge-warn'}`}>
                          {c.severity.split('(')[0].trim()}
                        </span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 700 }}>{c.log_type}</td>
                    <td style={{ fontSize: '0.8rem' }}>{c.target_system || '—'}</td>
                    <td><span style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#dc2626' }}>{c.source_ip || '—'}</span></td>
                    <td style={{ fontSize: '0.78rem', maxWidth: 200 }}>{c.action_taken || '—'}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--it-text-muted)' }}>{c.detected_at_bs}</td>
                    <td>
                      {c.resolved
                        ? <span className="it-badge it-badge-active"><CheckCircle size={11} /> समाधान</span>
                        : <span className="it-badge it-badge-critical"><AlertCircle size={11} /> विचाराधीन</span>
                      }
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.3rem' }}>
                        <button className="it-icon-btn it-icon-btn-view" title="विवरण" onClick={() => onViewDetail(c)}><Eye size={13} /></button>
                        <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन गर्नुहोस्" onClick={() => onEditCyber(c)}><Edit2 size={13} /></button>
                        {!c.resolved && (
                          <button className="it-icon-btn it-icon-btn-resolve" title="समाधान गर्नुहोस्" onClick={() => resolveCyberMutation.mutate(c.id)}>
                            <CheckCircle size={13} />
                          </button>
                        )}
                        <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो साइबर घटना लग हटाउने?', () => deleteCyberMutation.mutate(c.id))}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'budget') {
    return (
      <div>
        <div className="it-section-header">
          <h2 className="it-section-title"><DollarSign size={20} color="#10b981" /> IT बजेट व्यवस्थापन — आ.व. {summary?.budget.fiscal_year}</h2>
          <button className="it-btn it-btn-emerald" onClick={() => setShowModal('budget')}>
            <Plus size={16} /> नयाँ बजेट शीर्षक थप्नुहोस्
          </button>
        </div>
        <div className="it-card">
          <div className="it-card-header">
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.9rem' }}>
              <span>📊 कुल बजेट: <strong style={{ color: '#06b6d4' }}>{formatNPR(summary?.budget.total_allocated)}</strong></span>
              <span>💸 कुल खर्च: <strong style={{ color: '#f59e0b' }}>{formatNPR(summary?.budget.total_spent)}</strong></span>
              <span>✅ उपयोग: <strong style={{ color: '#10b981' }}>{summary?.budget.utilization_percent}%</strong></span>
              <span>💰 बाँकी: <strong style={{ color: '#6366f1' }}>{formatNPR((summary?.budget.total_allocated ?? 0) - (summary?.budget.total_spent ?? 0))}</strong></span>
            </div>
          </div>
          {budgetItems.map((b) => {
            const pct = b.budget_allocated > 0 ? Math.round((b.budget_spent / b.budget_allocated) * 100) : 0;
            const fillClass = pct > 90 ? 'over-90' : pct > 60 ? 'over-60' : '';
            return (
              <div key={b.id} className="it-budget-item">
                <div className="it-budget-item-header">
                  <div className="it-budget-head">{b.head}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div className="it-budget-amounts">
                      खर्च: <strong>{formatNPR(b.budget_spent)}</strong> / कुल: <strong>{formatNPR(b.budget_allocated)}</strong>
                      &nbsp;&nbsp;<span className={`it-badge ${pct > 90 ? 'it-badge-critical' : pct > 60 ? 'it-badge-warn' : 'it-badge-info'}`}>{pct}%</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन" onClick={() => onEditBudget(b)}><Edit2 size={13} /></button>
                      <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो बजेट शीर्षक हटाउने?', () => deleteBudgetMutation.mutate(b.id))}><Trash2 size={13} /></button>
                    </div>
                  </div>
                </div>
                <div className="it-budget-bar-bg" style={{ height: 10 }}>
                  <div className={`it-budget-bar-fill ${fillClass}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                {b.remarks && <div style={{ fontSize: '0.75rem', color: 'var(--it-text-muted)', marginTop: '0.35rem', fontStyle: 'italic' }}>{b.remarks}</div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // activeTab === 'staff'
  return (
    <div>
      <div className="it-section-header">
        <h2 className="it-section-title">
          <Users size={20} color="#06b6d4" /> IT शाखाको कर्मचारीहरू तथा जिम्मेवारी
          <span className="it-section-count">{staff.length} कर्मचारी</span>
        </h2>
        <button className="it-btn it-btn-cyan" onClick={() => setShowModal('staff')}>
          <Plus size={16} /> नयाँ कर्मचारी दर्ता
        </button>
      </div>

      <div className="it-staff-grid" style={{ marginBottom: '1.5rem' }}>
        {staff.map((s) => (
          <div key={s.id} className="it-staff-card">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.25rem' }}>
              <div className="it-staff-avatar">{s.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}</div>
              <div style={{ flex: 1 }}>
                <div className="it-staff-name">{s.name}</div>
                <div className="it-staff-designation">{s.designation}</div>
                <div className="it-staff-level">{s.level} · {s.qualifications}</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 8, padding: '0.6rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.2rem' }}>📞 सम्पर्क</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff' }}>{s.phone}</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 8, padding: '0.6rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.2rem' }}>📧 इमेल</div>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#67e8f9', wordBreak: 'break-all' }}>{s.email}</div>
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 700, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>जिम्मेवारीहरू</div>
              <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                {(Array.isArray(s.responsibilities) ? s.responsibilities : String(s.responsibilities || '').split(',')).filter(Boolean).map((r, i) => (
                  <span key={i} className="it-responsibility-chip"><Star size={10} />{r}</span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.85rem', paddingTop: '0.6rem', borderTop: '1px solid rgba(255,255,255,0.15)', justifyContent: 'flex-end' }}>
              <button className="it-icon-btn it-icon-btn-edit" title="सम्पादन" onClick={() => onEditStaff(s)}><Edit2 size={13} /></button>
              <button className="it-icon-btn it-icon-btn-delete" title="हटाउनुहोस्" onClick={() => confirmDelete('यो कर्मचारी विवरण हटाउने?', () => deleteStaffMutation.mutate(s.id))}><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>

      <div className="it-card">
        <div className="it-card-header">
          <h3 className="it-card-title"><Terminal size={18} color="#06b6d4" /> IT शाखाको काम, कर्तव्य र अधिकार</h3>
        </div>
        <div style={{ padding: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {[
            { icon: <HardDrive size={18} color="#06b6d4" />, title: 'IT पूर्वाधार व्यवस्थापन', desc: 'कम्प्युटर, सर्भर, नेटवर्क उपकरण, UPS, CCTV खरिद, संचालन तथा मर्मत' },
            { icon: <Shield size={18} color="#f43f5e" />, title: 'साइबर सुरक्षा', desc: 'Firewall, Antivirus, Data Backup, Unauthorized Access रोकथाम तथा Incident Response' },
            { icon: <Globe size={18} color="#6366f1" />, title: 'डिजिटल सेवा संचालन', desc: 'ई-सेवा पोर्टल, डिजिटल ट्विन, GIS, SMS प्रणाली संचालन तथा Uptime निगरानी' },
            { icon: <Key size={18} color="#f59e0b" />, title: 'सफ्टवेयर तथा इजाजत', desc: 'सफ्टवेयर खरिद, License नवीकरण, Antivirus अद्यावधिक, Open Source प्रयोग' },
            { icon: <Users size={18} color="#10b981" />, title: 'क्षमता विकास तथा प्रशिक्षण', desc: 'कर्मचारी IT प्रशिक्षण, साइबर जागरण, Digital Literacy, Help Desk सेवा' },
            { icon: <Database size={18} color="#8b5cf6" />, title: 'डेटा व्यवस्थापन', desc: 'Database Backup, Recovery, Data Privacy Policy, Record Management' },
            { icon: <FileText size={18} color="#0891b2" />, title: 'IT नीति तथा योजना', desc: 'IT Policy निर्माण, Strategic Plan, Annual IT Budget, Procurement Planning' },
            { icon: <Activity size={18} color="#f43f5e" />, title: 'प्रणाली अनुगमन', desc: 'Server Health, Network Monitoring, Alert System, Performance Tuning' },
          ].map((item, i) => (
            <div key={i} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: '#fff', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{item.icon}</div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{item.title}</div>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--it-text-muted)', lineHeight: 1.6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

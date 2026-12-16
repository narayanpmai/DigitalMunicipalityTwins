import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Bug,
  CheckCircle,
  DollarSign,
  Edit2,
  Globe,
  HardDrive,
  Key,
  Network,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../../api/client';
import type {
  BudgetItem,
  CyberLog,
  DigitalService,
  ITAsset,
  ITModalType,
  ITStaff,
  NetworkDevice,
  SoftwareLicense,
  SupportTicket,
} from '../itBranchTypes';

export interface ITBranchModalsProps {
  showModal: ITModalType;
  setShowModal: React.Dispatch<React.SetStateAction<ITModalType>>;
  editingAsset: ITAsset | null;
  setEditingAsset: React.Dispatch<React.SetStateAction<ITAsset | null>>;
  showEditAssetModal: boolean;
  setShowEditAssetModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingLicense: SoftwareLicense | null;
  setEditingLicense: React.Dispatch<React.SetStateAction<SoftwareLicense | null>>;
  showEditLicenseModal: boolean;
  setShowEditLicenseModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingTicket: SupportTicket | null;
  setEditingTicket: React.Dispatch<React.SetStateAction<SupportTicket | null>>;
  showEditTicketModal: boolean;
  setShowEditTicketModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingNetwork: NetworkDevice | null;
  setEditingNetwork: React.Dispatch<React.SetStateAction<NetworkDevice | null>>;
  showEditNetworkModal: boolean;
  setShowEditNetworkModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingService: DigitalService | null;
  setEditingService: React.Dispatch<React.SetStateAction<DigitalService | null>>;
  showEditServiceModal: boolean;
  setShowEditServiceModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingCyber: CyberLog | null;
  setEditingCyber: React.Dispatch<React.SetStateAction<CyberLog | null>>;
  showEditCyberModal: boolean;
  setShowEditCyberModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingBudget: BudgetItem | null;
  setEditingBudget: React.Dispatch<React.SetStateAction<BudgetItem | null>>;
  showEditBudgetModal: boolean;
  setShowEditBudgetModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingStaff: ITStaff | null;
  setEditingStaff: React.Dispatch<React.SetStateAction<ITStaff | null>>;
  showEditStaffModal: boolean;
  setShowEditStaffModal: React.Dispatch<React.SetStateAction<boolean>>;
}

export const ITBranchModals: React.FC<ITBranchModalsProps> = ({
  showModal,
  setShowModal,
  editingAsset,
  setEditingAsset,
  showEditAssetModal,
  setShowEditAssetModal,
  editingLicense,
  setEditingLicense,
  showEditLicenseModal,
  setShowEditLicenseModal,
  editingTicket,
  setEditingTicket,
  showEditTicketModal,
  setShowEditTicketModal,
  editingNetwork,
  setEditingNetwork,
  showEditNetworkModal,
  setShowEditNetworkModal,
  editingService,
  setEditingService,
  showEditServiceModal,
  setShowEditServiceModal,
  editingCyber,
  setEditingCyber,
  showEditCyberModal,
  setShowEditCyberModal,
  editingBudget,
  setEditingBudget,
  showEditBudgetModal,
  setShowEditBudgetModal,
  editingStaff,
  setEditingStaff,
  showEditStaffModal,
  setShowEditStaffModal,
}) => {
  const queryClient = useQueryClient();

  const [assetForm, setAssetForm] = useState({
    asset_code: '', name: '', category: 'Computer', brand_model: '', serial_number: '',
    purchase_date_bs: '२०८१-०४-०१', purchase_price: 0, warranty_expiry_bs: '',
    assigned_to: '', location: 'मुख्य कार्यालय', status: 'सक्रिय (Active)',
    condition: 'राम्रो (Good)', remarks: '',
  });
  const [ticketForm, setTicketForm] = useState({
    title: '', description: '', category: 'Hardware', priority: 'मध्यम (Medium)',
    raised_by: '', raised_department: '', assigned_to: 'कृष्ण बहादुर (IT Officer)',
    status: 'खुला (Open)', created_at_bs: '२०८१-०५-१२',
  });
  const [licenseForm, setLicenseForm] = useState({
    software_name: '', vendor: '', license_key: '', license_type: 'Paid', seats: 1,
    purchase_date_bs: '२०८१-०४-०१', expiry_date_bs: '', annual_cost: 0,
    assigned_to: '', status: 'सक्रिय (Active)', remarks: '',
  });
  const [cyberForm, setCyberForm] = useState({
    log_type: 'Firewall Block', severity: 'मध्यम (Medium)', source_ip: '',
    target_system: '', action_taken: '', detected_at_bs: '२०८१-०५-१२', resolved: false, remarks: '',
  });
  const [networkForm, setNetworkForm] = useState({
    device_name: '', device_type: 'Router', ip_address: '', mac_address: '',
    location: 'मुख्य कार्यालय', vlan: 'VLAN1', isp_provider: 'Nepal Telecom Fiber',
    bandwidth_mbps: 100, status: 'अनलाइन (Online)', last_checked_bs: '२०८१-०५-१२', remarks: '',
  });
  const [serviceForm, setServiceForm] = useState({
    service_name: '', service_type: 'Portal', url: '',
    responsible_officer: 'IT शाखा प्रमुख', launch_date_bs: '२०८१-०१-०१',
    status: 'सक्रिय (Active)', uptime_percent: 99.5, monthly_users: 250, remarks: '',
  });
  const [budgetForm, setBudgetForm] = useState({
    fiscal_year: '२०८१/०८२', head: '', budget_allocated: 100000, budget_spent: 0, remarks: '',
  });
  const [staffForm, setStaffForm] = useState({
    name: '', designation: '', level: 'अधिकृत छैठौं (6th)', qualifications: '',
    phone: '', email: '', join_date_bs: '२०८१-०१-०१', responsibilities: '',
  });

  const useCreate = (path: string, keys: string[], successMsg: string) =>
    useMutation({
      mutationFn: (data: any) => api.post(`/it-branch/${path}`, data),
      onSuccess: () => {
        keys.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
        setShowModal(null);
        toast.success(successMsg);
      },
      onError: (e: any) => toast.error('दर्ता गर्न सकिएन: ' + (e?.response?.data?.detail || e.message)),
    });

  const useUpdate = (path: string, keys: string[], successMsg: string, closeFn: () => void) =>
    useMutation({
      mutationFn: (data: any) => api.put(`/it-branch/${path}/${data.id}`, data),
      onSuccess: () => {
        keys.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
        closeFn();
        toast.success(successMsg);
      },
      onError: (e: any) => toast.error('अद्यावधिक गर्न सकिएन: ' + (e?.response?.data?.detail || e.message)),
    });

  const createAssetMutation = useCreate('assets', ['it-assets', 'it-summary'], 'IT उपकरण सफलतापूर्वक दर्ता भयो!');
  const updateAssetMutation = useUpdate('assets', ['it-assets', 'it-summary'], 'IT उपकरण विवरण सफलतापूर्वक अद्यावधिक भयो!', () => { setShowEditAssetModal(false); setEditingAsset(null); });

  const createLicenseMutation = useCreate('licenses', ['it-licenses', 'it-summary'], 'सफ्टवेयर इजाजत सफलतापूर्वक दर्ता भयो!');
  const updateLicenseMutation = useUpdate('licenses', ['it-licenses', 'it-summary'], 'सफ्टवेयर इजाजत सफलतापूर्वक अद्यावधिक भयो!', () => { setShowEditLicenseModal(false); setEditingLicense(null); });

  const createTicketMutation = useCreate('tickets', ['it-tickets', 'it-summary'], 'सहायता अनुरोध (Ticket) सफलतापूर्वक दर्ता भयो!');
  const updateTicketMutation = useUpdate('tickets', ['it-tickets', 'it-summary'], 'सहायता अनुरोध विवरण अद्यावधिक भयो!', () => { setShowEditTicketModal(false); setEditingTicket(null); });

  const createNetworkMutation = useCreate('network', ['it-network', 'it-summary'], 'नेटवर्क उपकरण दर्ता भयो!');
  const updateNetworkMutation = useUpdate('network', ['it-network', 'it-summary'], 'नेटवर्क उपकरण अद्यावधिक भयो!', () => { setShowEditNetworkModal(false); setEditingNetwork(null); });

  const createServiceMutation = useCreate('services', ['it-services', 'it-summary'], 'डिजिटल सेवा दर्ता भयो!');
  const updateServiceMutation = useUpdate('services', ['it-services', 'it-summary'], 'डिजिटल सेवा अद्यावधिक भयो!', () => { setShowEditServiceModal(false); setEditingService(null); });

  const createCyberLogMutation = useCreate('cyber-logs', ['it-cyber-logs', 'it-summary'], 'साइबर घटना लग दर्ता भयो!');
  const updateCyberMutation = useUpdate('cyber-logs', ['it-cyber-logs', 'it-summary'], 'साइबर घटना अद्यावधिक भयो!', () => { setShowEditCyberModal(false); setEditingCyber(null); });

  const createBudgetMutation = useCreate('budget', ['it-budget', 'it-summary'], 'बजेट शीर्षक सफलतापूर्वक दर्ता भयो!');
  const updateBudgetMutation = useUpdate('budget', ['it-budget', 'it-summary'], 'बजेट शीर्षक अद्यावधिक भयो!', () => { setShowEditBudgetModal(false); setEditingBudget(null); });

  const createStaffMutation = useCreate('staff', ['it-staff'], 'कर्मचारी सफलतापूर्वक दर्ता भयो!');
  const updateStaffMutation = useUpdate('staff', ['it-staff'], 'कर्मचारी विवरण अद्यावधिक भयो!', () => { setShowEditStaffModal(false); setEditingStaff(null); });

  return (
    <>
      {/* Add Asset Modal */}
      {showModal === 'asset' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><HardDrive size={20} /> नयाँ IT उपकरण दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-section-title"><Settings size={16} color="#06b6d4" /> आधारभूत जानकारी</div>
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">उपकरण कोड *</label>
                  <input className="it-form-input" value={assetForm.asset_code} onChange={(e) => setAssetForm((p) => ({ ...p, asset_code: e.target.value }))} placeholder="IT-COM-007" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">उपकरणको नाम *</label>
                  <input className="it-form-input" value={assetForm.name} onChange={(e) => setAssetForm((p) => ({ ...p, name: e.target.value }))} placeholder="Desktop Computer" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">श्रेणी *</label>
                  <select className="it-form-select" value={assetForm.category} onChange={(e) => setAssetForm((p) => ({ ...p, category: e.target.value }))}>
                    {['Computer', 'Laptop', 'Printer', 'Server', 'UPS', 'CCTV', 'Network Device', 'Other'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">ब्राण्ड / मोडेल</label>
                  <input className="it-form-input" value={assetForm.brand_model} onChange={(e) => setAssetForm((p) => ({ ...p, brand_model: e.target.value }))} placeholder="HP ProDesk 400 G9" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">Serial Number</label>
                  <input className="it-form-input" value={assetForm.serial_number} onChange={(e) => setAssetForm((p) => ({ ...p, serial_number: e.target.value }))} placeholder="SN-2081-..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खरिद मिति (BS)</label>
                  <input className="it-form-input" value={assetForm.purchase_date_bs} onChange={(e) => setAssetForm((p) => ({ ...p, purchase_date_bs: e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खरिद मूल्य (रू)</label>
                  <input className="it-form-input" type="number" value={assetForm.purchase_price} onChange={(e) => setAssetForm((p) => ({ ...p, purchase_price: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">वारेन्टी सम्म (BS)</label>
                  <input className="it-form-input" value={assetForm.warranty_expiry_bs} onChange={(e) => setAssetForm((p) => ({ ...p, warranty_expiry_bs: e.target.value }))} placeholder="२०८४-०४-०१" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्रयोगकर्ता / शाखा</label>
                  <input className="it-form-input" value={assetForm.assigned_to} onChange={(e) => setAssetForm((p) => ({ ...p, assigned_to: e.target.value }))} placeholder="लेखा शाखा — रमेश थापा" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">स्थान</label>
                  <input className="it-form-input" value={assetForm.location} onChange={(e) => setAssetForm((p) => ({ ...p, location: e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={assetForm.status} onChange={(e) => setAssetForm((p) => ({ ...p, status: e.target.value }))}>
                    <option>सक्रिय (Active)</option>
                    <option>मर्मत सुधार (Under Repair)</option>
                    <option>बिगारिएको (Out of Order)</option>
                    <option>अन्य शाखामा हस्तान्तरण</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था (Condition)</label>
                  <select className="it-form-select" value={assetForm.condition} onChange={(e) => setAssetForm((p) => ({ ...p, condition: e.target.value }))}>
                    <option>राम्रो (Good)</option>
                    <option>मर्मत आवश्यक (Needs Repair)</option>
                    <option>पुरानो (Aging)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत / टिप्पणी</label>
                <textarea className="it-form-textarea" value={assetForm.remarks} onChange={(e) => setAssetForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="थप विवरण..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-cyan" disabled={createAssetMutation.isPending} onClick={() => createAssetMutation.mutate(assetForm)}>
                {createAssetMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Ticket Modal */}
      {showModal === 'ticket' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><AlertCircle size={20} /> नयाँ IT सहायता अनुरोध</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-group">
                <label className="it-form-label">समस्याको शीर्षक *</label>
                <input className="it-form-input" value={ticketForm.title} onChange={(e) => setTicketForm((p) => ({ ...p, title: e.target.value }))} placeholder="जस्तै: Printer बन्द छ, Internet slow छ..." />
              </div>
              <div className="it-form-group">
                <label className="it-form-label">विस्तृत विवरण *</label>
                <textarea className="it-form-textarea" style={{ minHeight: 100 }} value={ticketForm.description} onChange={(e) => setTicketForm((p) => ({ ...p, description: e.target.value }))} placeholder="समस्याको पूर्ण विवरण लेख्नुहोस्..." />
              </div>
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">श्रेणी</label>
                  <select className="it-form-select" value={ticketForm.category} onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}>
                    {['Hardware', 'Software', 'Network', 'Email', 'Data', 'Printer', 'CCTV', 'Other'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्राथमिकता</label>
                  <select className="it-form-select" value={ticketForm.priority} onChange={(e) => setTicketForm((p) => ({ ...p, priority: e.target.value }))}>
                    <option>न्यून (Low)</option>
                    <option>मध्यम (Medium)</option>
                    <option>उच्च (High)</option>
                    <option>अत्यावश्यक (Critical)</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">उठाउने व्यक्ति *</label>
                  <input className="it-form-input" value={ticketForm.raised_by} onChange={(e) => setTicketForm((p) => ({ ...p, raised_by: e.target.value }))} placeholder="नाम थर..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">शाखा / विभाग</label>
                  <input className="it-form-input" value={ticketForm.raised_department} onChange={(e) => setTicketForm((p) => ({ ...p, raised_department: e.target.value }))} placeholder="प्रशासन शाखा..." />
                </div>
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-amber" disabled={createTicketMutation.isPending} onClick={() => createTicketMutation.mutate(ticketForm)}>
                {createTicketMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} टिकेट दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add License Modal */}
      {showModal === 'license' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Key size={20} /> नयाँ सफ्टवेयर इजाजत दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">सफ्टवेयरको नाम *</label>
                  <input className="it-form-input" value={licenseForm.software_name} onChange={(e) => setLicenseForm((p) => ({ ...p, software_name: e.target.value }))} placeholder="Microsoft Office 365..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">विक्रेता (Vendor)</label>
                  <input className="it-form-input" value={licenseForm.vendor} onChange={(e) => setLicenseForm((p) => ({ ...p, vendor: e.target.value }))} placeholder="Microsoft..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">License Key</label>
                  <input className="it-form-input" value={licenseForm.license_key} onChange={(e) => setLicenseForm((p) => ({ ...p, license_key: e.target.value }))} placeholder="XXXXX-XXXXX-..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्रकार</label>
                  <select className="it-form-select" value={licenseForm.license_type} onChange={(e) => setLicenseForm((p) => ({ ...p, license_type: e.target.value }))}>
                    <option>Paid</option>
                    <option>Free/Open Source</option>
                    <option>Freeware</option>
                    <option>Trial</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">Seats (प्रयोगकर्ता संख्या)</label>
                  <input className="it-form-input" type="number" value={licenseForm.seats} onChange={(e) => setLicenseForm((p) => ({ ...p, seats: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">वार्षिक शुल्क (रू)</label>
                  <input className="it-form-input" type="number" value={licenseForm.annual_cost} onChange={(e) => setLicenseForm((p) => ({ ...p, annual_cost: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खरिद मिति (BS)</label>
                  <input className="it-form-input" value={licenseForm.purchase_date_bs} onChange={(e) => setLicenseForm((p) => ({ ...p, purchase_date_bs: e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">म्याद सम्म (BS)</label>
                  <input className="it-form-input" value={licenseForm.expiry_date_bs} onChange={(e) => setLicenseForm((p) => ({ ...p, expiry_date_bs: e.target.value }))} placeholder="२०८२-०४-०१" />
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">प्रयोगकर्ता / शाखा</label>
                <input className="it-form-input" value={licenseForm.assigned_to} onChange={(e) => setLicenseForm((p) => ({ ...p, assigned_to: e.target.value }))} placeholder="सम्पूर्ण कर्मचारी..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-indigo" disabled={createLicenseMutation.isPending} onClick={() => createLicenseMutation.mutate(licenseForm)}>
                {createLicenseMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cyber Log Modal */}
      {showModal === 'cyber' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Shield size={20} /> साइबर घटना दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">घटना प्रकार *</label>
                  <select className="it-form-select" value={cyberForm.log_type} onChange={(e) => setCyberForm((p) => ({ ...p, log_type: e.target.value }))}>
                    {['Firewall Block', 'Virus Found', 'Unauthorized Access Attempt', 'Phishing Email', 'Data Breach', 'Policy Violation', 'Ransomware', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">गम्भीरता</label>
                  <select className="it-form-select" value={cyberForm.severity} onChange={(e) => setCyberForm((p) => ({ ...p, severity: e.target.value }))}>
                    <option>न्यून (Low)</option>
                    <option>मध्यम (Medium)</option>
                    <option>उच्च (High)</option>
                    <option>अत्यावश्यक (Critical)</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">स्रोत IP</label>
                  <input className="it-form-input" value={cyberForm.source_ip} onChange={(e) => setCyberForm((p) => ({ ...p, source_ip: e.target.value }))} placeholder="192.168.x.x" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">लक्ष्य प्रणाली</label>
                  <input className="it-form-input" value={cyberForm.target_system} onChange={(e) => setCyberForm((p) => ({ ...p, target_system: e.target.value }))} placeholder="Server / Portal / Desktop..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">पत्ता लागेको मिति (BS)</label>
                  <input className="it-form-input" value={cyberForm.detected_at_bs} onChange={(e) => setCyberForm((p) => ({ ...p, detected_at_bs: e.target.value }))} />
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">गरिएको कारबाही</label>
                <textarea className="it-form-textarea" value={cyberForm.action_taken} onChange={(e) => setCyberForm((p) => ({ ...p, action_taken: e.target.value }))} placeholder="IP blocked, Virus quarantined, Account locked..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-rose" disabled={createCyberLogMutation.isPending} onClick={() => createCyberLogMutation.mutate(cyberForm)}>
                {createCyberLogMutation.isPending ? <RefreshCw size={15} /> : <Bug size={15} />} घटना दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Network Device Modal */}
      {showModal === 'network' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Network size={20} /> नयाँ नेटवर्क उपकरण दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">उपकरणको नाम *</label>
                  <input className="it-form-input" value={networkForm.device_name} onChange={(e) => setNetworkForm((p) => ({ ...p, device_name: e.target.value }))} placeholder="Main Router / Core Switch..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">उपकरणको प्रकार *</label>
                  <select className="it-form-select" value={networkForm.device_type} onChange={(e) => setNetworkForm((p) => ({ ...p, device_type: e.target.value }))}>
                    {['Router', 'Switch', 'Access Point', 'Firewall', 'Server', 'Camera', 'NAS', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">IP Address</label>
                  <input className="it-form-input" value={networkForm.ip_address} onChange={(e) => setNetworkForm((p) => ({ ...p, ip_address: e.target.value }))} placeholder="10.0.0.1 / 192.168.1.1" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">MAC Address</label>
                  <input className="it-form-input" value={networkForm.mac_address} onChange={(e) => setNetworkForm((p) => ({ ...p, mac_address: e.target.value }))} placeholder="AA:BB:CC:DD:EE:FF" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">स्थान / कोठा</label>
                  <input className="it-form-input" value={networkForm.location} onChange={(e) => setNetworkForm((p) => ({ ...p, location: e.target.value }))} placeholder="मुख्य कार्यालय - IT Room" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">VLAN</label>
                  <input className="it-form-input" value={networkForm.vlan} onChange={(e) => setNetworkForm((p) => ({ ...p, vlan: e.target.value }))} placeholder="VLAN1 / Office / Guest" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">इन्टरनेट प्रदायक (ISP)</label>
                  <input className="it-form-input" value={networkForm.isp_provider} onChange={(e) => setNetworkForm((p) => ({ ...p, isp_provider: e.target.value }))} placeholder="Nepal Telecom Fiber / WorldLink" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">ब्यान्डविथ (Mbps)</label>
                  <input className="it-form-input" type="number" value={networkForm.bandwidth_mbps} onChange={(e) => setNetworkForm((p) => ({ ...p, bandwidth_mbps: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={networkForm.status} onChange={(e) => setNetworkForm((p) => ({ ...p, status: e.target.value }))}>
                    <option>अनलाइन (Online)</option>
                    <option>अफलाइन (Offline)</option>
                    <option>मर्मत सुधार (Under Repair)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत / टिप्पणी</label>
                <textarea className="it-form-textarea" value={networkForm.remarks} onChange={(e) => setNetworkForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="उपकरणको थप विवरण..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-cyan" disabled={createNetworkMutation.isPending} onClick={() => createNetworkMutation.mutate(networkForm)}>
                {createNetworkMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} उपकरण दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Digital Service Modal */}
      {showModal === 'service' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Globe size={20} /> नयाँ डिजिटल सेवा दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">सेवाको नाम *</label>
                  <input className="it-form-input" value={serviceForm.service_name} onChange={(e) => setServiceForm((p) => ({ ...p, service_name: e.target.value }))} placeholder="नागरिक ई-सेवा / डिजिटल ड्यासबोर्ड..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">सेवाको प्रकार</label>
                  <select className="it-form-select" value={serviceForm.service_type} onChange={(e) => setServiceForm((p) => ({ ...p, service_type: e.target.value }))}>
                    {['Portal', 'Mobile App', 'SMS', 'API', 'System', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="it-form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="it-form-label">URL / लिङ्क</label>
                  <input className="it-form-input" value={serviceForm.url} onChange={(e) => setServiceForm((p) => ({ ...p, url: e.target.value }))} placeholder="https://palika.gov.np/service" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">जिम्मेवार अधिकारी / शाखा</label>
                  <input className="it-form-input" value={serviceForm.responsible_officer} onChange={(e) => setServiceForm((p) => ({ ...p, responsible_officer: e.target.value }))} placeholder="IT शाखा प्रमुख..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">सञ्चालन मिति (BS)</label>
                  <input className="it-form-input" value={serviceForm.launch_date_bs} onChange={(e) => setServiceForm((p) => ({ ...p, launch_date_bs: e.target.value }))} placeholder="२०८१-०१-०१" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">औसत Uptime (%)</label>
                  <input className="it-form-input" type="number" step="0.1" value={serviceForm.uptime_percent} onChange={(e) => setServiceForm((p) => ({ ...p, uptime_percent: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">मासिक प्रयोगकर्ता संख्या</label>
                  <input className="it-form-input" type="number" value={serviceForm.monthly_users} onChange={(e) => setServiceForm((p) => ({ ...p, monthly_users: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={serviceForm.status} onChange={(e) => setServiceForm((p) => ({ ...p, status: e.target.value }))}>
                    <option>सक्रिय (Active)</option>
                    <option>विकासक्रममा (Under Development)</option>
                    <option>मर्मतमा (Under Maintenance)</option>
                    <option>स्थगित (Inactive)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत</label>
                <textarea className="it-form-textarea" value={serviceForm.remarks} onChange={(e) => setServiceForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="सेवा सम्बन्धी थप टिप्पणी..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-indigo" disabled={createServiceMutation.isPending} onClick={() => createServiceMutation.mutate(serviceForm)}>
                {createServiceMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} सेवा दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Budget Modal */}
      {showModal === 'budget' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><DollarSign size={20} /> नयाँ IT बजेट शीर्षक दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-group">
                <label className="it-form-label">आर्थिक वर्ष *</label>
                <input className="it-form-input" value={budgetForm.fiscal_year} onChange={(e) => setBudgetForm((p) => ({ ...p, fiscal_year: e.target.value }))} placeholder="२०८१/०८२" />
              </div>
              <div className="it-form-group">
                <label className="it-form-label">बजेट शीर्षक (Head / Title) *</label>
                <input className="it-form-input" value={budgetForm.head} onChange={(e) => setBudgetForm((p) => ({ ...p, head: e.target.value }))} placeholder="IT उपकरण खरिद / सफ्टवेयर नवीकरण..." />
              </div>
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">विनियोजित बजेट (रू) *</label>
                  <input className="it-form-input" type="number" value={budgetForm.budget_allocated} onChange={(e) => setBudgetForm((p) => ({ ...p, budget_allocated: +e.target.value }))} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खर्च भएको बजेट (रू)</label>
                  <input className="it-form-input" type="number" value={budgetForm.budget_spent} onChange={(e) => setBudgetForm((p) => ({ ...p, budget_spent: +e.target.value }))} />
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत</label>
                <textarea className="it-form-textarea" value={budgetForm.remarks} onChange={(e) => setBudgetForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="बजेट सम्बन्धी थप विवरण..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-emerald" disabled={createBudgetMutation.isPending} onClick={() => createBudgetMutation.mutate(budgetForm)}>
                {createBudgetMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} बजेट दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showModal === 'staff' && (
        <div className="it-modal-overlay" onClick={() => setShowModal(null)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Users size={20} /> नयाँ IT कर्मचारी दर्ता</h2>
              <button className="it-modal-close" onClick={() => setShowModal(null)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">कर्मचारीको नाम *</label>
                  <input className="it-form-input" value={staffForm.name} onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))} placeholder="नाम थर..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">पद / पदनाम *</label>
                  <input className="it-form-input" value={staffForm.designation} onChange={(e) => setStaffForm((p) => ({ ...p, designation: e.target.value }))} placeholder="सूचना प्रविधि अधिकृत / कम्प्युटर अपरेटर..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">तह / श्रेणी</label>
                  <input className="it-form-input" value={staffForm.level} onChange={(e) => setStaffForm((p) => ({ ...p, level: e.target.value }))} placeholder="अधिकृत छैठौं (6th) / सहायक पाँचौं..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">शैक्षिक योग्यता</label>
                  <input className="it-form-input" value={staffForm.qualifications} onChange={(e) => setStaffForm((p) => ({ ...p, qualifications: e.target.value }))} placeholder="BIT, CCNA, CTEVT..." />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">सम्पर्क फोन</label>
                  <input className="it-form-input" value={staffForm.phone} onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))} placeholder="९८XXXXXXXX" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">इमेल ठेगाना</label>
                  <input className="it-form-input" value={staffForm.email} onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))} placeholder="it@palika.gov.np" />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">नियुक्ति मिति (BS)</label>
                  <input className="it-form-input" value={staffForm.join_date_bs} onChange={(e) => setStaffForm((p) => ({ ...p, join_date_bs: e.target.value }))} placeholder="२०८०-०३-०१" />
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">जिम्मेवारीहरू (अल्पविराम &apos;,&apos; ले छुट्याउनुहोस्)</label>
                <textarea className="it-form-textarea" value={staffForm.responsibilities} onChange={(e) => setStaffForm((p) => ({ ...p, responsibilities: e.target.value }))} placeholder="IT Infrastructure, Cybersecurity, System Administration, Hardware Support..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowModal(null)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-cyan" disabled={createStaffMutation.isPending} onClick={() => createStaffMutation.mutate({ ...staffForm, responsibilities: staffForm.responsibilities.split(',').map((r) => r.trim()).filter(Boolean) })}>
                {createStaffMutation.isPending ? <RefreshCw size={15} /> : <Plus size={15} />} कर्मचारी दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Asset Modal */}
      {showEditAssetModal && editingAsset && (
        <div className="it-modal-overlay" onClick={() => setShowEditAssetModal(false)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> IT उपकरण सम्पादन: {editingAsset.asset_code}</h2>
              <button className="it-modal-close" onClick={() => setShowEditAssetModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">उपकरण कोड *</label>
                  <input className="it-form-input" value={editingAsset.asset_code} onChange={(e) => setEditingAsset({ ...editingAsset, asset_code: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">उपकरणको नाम *</label>
                  <input className="it-form-input" value={editingAsset.name} onChange={(e) => setEditingAsset({ ...editingAsset, name: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">श्रेणी</label>
                  <select className="it-form-select" value={editingAsset.category} onChange={(e) => setEditingAsset({ ...editingAsset, category: e.target.value })}>
                    {['Computer', 'Laptop', 'Printer', 'Server', 'UPS', 'CCTV', 'Network Device', 'Other'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">ब्राण्ड / मोडेल</label>
                  <input className="it-form-input" value={editingAsset.brand_model || ''} onChange={(e) => setEditingAsset({ ...editingAsset, brand_model: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">Serial Number</label>
                  <input className="it-form-input" value={editingAsset.serial_number || ''} onChange={(e) => setEditingAsset({ ...editingAsset, serial_number: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खरिद मिति (BS)</label>
                  <input className="it-form-input" value={editingAsset.purchase_date_bs || ''} onChange={(e) => setEditingAsset({ ...editingAsset, purchase_date_bs: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खरिद मूल्य (रू)</label>
                  <input className="it-form-input" type="number" value={editingAsset.purchase_price || 0} onChange={(e) => setEditingAsset({ ...editingAsset, purchase_price: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">वारेन्टी सम्म (BS)</label>
                  <input className="it-form-input" value={editingAsset.warranty_expiry_bs || ''} onChange={(e) => setEditingAsset({ ...editingAsset, warranty_expiry_bs: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्रयोगकर्ता / शाखा</label>
                  <input className="it-form-input" value={editingAsset.assigned_to || ''} onChange={(e) => setEditingAsset({ ...editingAsset, assigned_to: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">स्थान</label>
                  <input className="it-form-input" value={editingAsset.location || ''} onChange={(e) => setEditingAsset({ ...editingAsset, location: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={editingAsset.status} onChange={(e) => setEditingAsset({ ...editingAsset, status: e.target.value })}>
                    <option>सक्रिय (Active)</option>
                    <option>मर्मत सुधार (Under Repair)</option>
                    <option>बिगारिएको (Out of Order)</option>
                    <option>अन्य शाखामा हस्तान्तरण</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था (Condition)</label>
                  <select className="it-form-select" value={editingAsset.condition} onChange={(e) => setEditingAsset({ ...editingAsset, condition: e.target.value })}>
                    <option>राम्रो (Good)</option>
                    <option>मर्मत आवश्यक (Needs Repair)</option>
                    <option>पुरानो (Aging)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत / टिप्पणी</label>
                <textarea className="it-form-textarea" value={editingAsset.remarks || ''} onChange={(e) => setEditingAsset({ ...editingAsset, remarks: e.target.value })} />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditAssetModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-cyan" disabled={updateAssetMutation.isPending} onClick={() => updateAssetMutation.mutate(editingAsset)}>
                {updateAssetMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit License Modal */}
      {showEditLicenseModal && editingLicense && (
        <div className="it-modal-overlay" onClick={() => setShowEditLicenseModal(false)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> सफ्टवेयर इजाजत सम्पादन</h2>
              <button className="it-modal-close" onClick={() => setShowEditLicenseModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">सफ्टवेयरको नाम *</label>
                  <input className="it-form-input" value={editingLicense.software_name} onChange={(e) => setEditingLicense({ ...editingLicense, software_name: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">विक्रेता (Vendor)</label>
                  <input className="it-form-input" value={editingLicense.vendor || ''} onChange={(e) => setEditingLicense({ ...editingLicense, vendor: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">License Key</label>
                  <input className="it-form-input" value={editingLicense.license_key || ''} onChange={(e) => setEditingLicense({ ...editingLicense, license_key: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्रकार</label>
                  <select className="it-form-select" value={editingLicense.license_type} onChange={(e) => setEditingLicense({ ...editingLicense, license_type: e.target.value })}>
                    <option>Paid</option>
                    <option>Free/Open Source</option>
                    <option>Freeware</option>
                    <option>Trial</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">Seats</label>
                  <input className="it-form-input" type="number" value={editingLicense.seats} onChange={(e) => setEditingLicense({ ...editingLicense, seats: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">वार्षिक शुल्क (रू)</label>
                  <input className="it-form-input" type="number" value={editingLicense.annual_cost || 0} onChange={(e) => setEditingLicense({ ...editingLicense, annual_cost: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खरिद मिति (BS)</label>
                  <input className="it-form-input" value={editingLicense.purchase_date_bs || ''} onChange={(e) => setEditingLicense({ ...editingLicense, purchase_date_bs: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">म्याद सम्म (BS)</label>
                  <input className="it-form-input" value={editingLicense.expiry_date_bs || ''} onChange={(e) => setEditingLicense({ ...editingLicense, expiry_date_bs: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={editingLicense.status} onChange={(e) => setEditingLicense({ ...editingLicense, status: e.target.value })}>
                    <option>सक्रिय (Active)</option>
                    <option>म्याद सकिँदै (Expiring Soon)</option>
                    <option>म्याद सकिएको (Expired)</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्रयोगकर्ता / शाखा</label>
                  <input className="it-form-input" value={editingLicense.assigned_to || ''} onChange={(e) => setEditingLicense({ ...editingLicense, assigned_to: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditLicenseModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-indigo" disabled={updateLicenseMutation.isPending} onClick={() => updateLicenseMutation.mutate(editingLicense)}>
                {updateLicenseMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Ticket Modal */}
      {showEditTicketModal && editingTicket && (
        <div className="it-modal-overlay" onClick={() => setShowEditTicketModal(false)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> टिकेट सम्पादन: {editingTicket.ticket_no}</h2>
              <button className="it-modal-close" onClick={() => setShowEditTicketModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-group">
                <label className="it-form-label">समस्याको शीर्षक *</label>
                <input className="it-form-input" value={editingTicket.title} onChange={(e) => setEditingTicket({ ...editingTicket, title: e.target.value })} />
              </div>
              <div className="it-form-group">
                <label className="it-form-label">विस्तृत विवरण</label>
                <textarea className="it-form-textarea" style={{ minHeight: 90 }} value={editingTicket.description} onChange={(e) => setEditingTicket({ ...editingTicket, description: e.target.value })} />
              </div>
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">श्रेणी</label>
                  <select className="it-form-select" value={editingTicket.category} onChange={(e) => setEditingTicket({ ...editingTicket, category: e.target.value })}>
                    {['Hardware', 'Software', 'Network', 'Email', 'Data', 'Printer', 'CCTV', 'Other'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्राथमिकता</label>
                  <select className="it-form-select" value={editingTicket.priority} onChange={(e) => setEditingTicket({ ...editingTicket, priority: e.target.value })}>
                    <option>न्यून (Low)</option>
                    <option>मध्यम (Medium)</option>
                    <option>उच्च (High)</option>
                    <option>अत्यावश्यक (Critical)</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">उठाउने व्यक्ति</label>
                  <input className="it-form-input" value={editingTicket.raised_by} onChange={(e) => setEditingTicket({ ...editingTicket, raised_by: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">शाखा / विभाग</label>
                  <input className="it-form-input" value={editingTicket.raised_department || ''} onChange={(e) => setEditingTicket({ ...editingTicket, raised_department: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">जिम्मेवार व्यक्ति</label>
                  <input className="it-form-input" value={editingTicket.assigned_to || ''} onChange={(e) => setEditingTicket({ ...editingTicket, assigned_to: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={editingTicket.status} onChange={(e) => setEditingTicket({ ...editingTicket, status: e.target.value })}>
                    <option>खुला (Open)</option>
                    <option>प्रगतिमा (In Progress)</option>
                    <option>समाधान भयो (Resolved)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">समाधान टिप्पणी (Resolution Notes)</label>
                <textarea className="it-form-textarea" value={editingTicket.resolution_notes || ''} onChange={(e) => setEditingTicket({ ...editingTicket, resolution_notes: e.target.value })} placeholder="समस्या कसरी समाधान भयो..." />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditTicketModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-amber" disabled={updateTicketMutation.isPending} onClick={() => updateTicketMutation.mutate(editingTicket)}>
                {updateTicketMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Network Device Modal */}
      {showEditNetworkModal && editingNetwork && (
        <div className="it-modal-overlay" onClick={() => setShowEditNetworkModal(false)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> नेटवर्क उपकरण सम्पादन: {editingNetwork.device_name}</h2>
              <button className="it-modal-close" onClick={() => setShowEditNetworkModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">उपकरणको नाम *</label>
                  <input className="it-form-input" value={editingNetwork.device_name} onChange={(e) => setEditingNetwork({ ...editingNetwork, device_name: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">प्रकार</label>
                  <select className="it-form-select" value={editingNetwork.device_type} onChange={(e) => setEditingNetwork({ ...editingNetwork, device_type: e.target.value })}>
                    {['Router', 'Switch', 'Access Point', 'Firewall', 'Server', 'Camera', 'NAS', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">IP Address</label>
                  <input className="it-form-input" value={editingNetwork.ip_address || ''} onChange={(e) => setEditingNetwork({ ...editingNetwork, ip_address: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">MAC Address</label>
                  <input className="it-form-input" value={editingNetwork.mac_address || ''} onChange={(e) => setEditingNetwork({ ...editingNetwork, mac_address: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">स्थान / कोठा</label>
                  <input className="it-form-input" value={editingNetwork.location || ''} onChange={(e) => setEditingNetwork({ ...editingNetwork, location: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">VLAN</label>
                  <input className="it-form-input" value={editingNetwork.vlan || ''} onChange={(e) => setEditingNetwork({ ...editingNetwork, vlan: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">इन्टरनेट प्रदायक (ISP)</label>
                  <input className="it-form-input" value={editingNetwork.isp_provider || ''} onChange={(e) => setEditingNetwork({ ...editingNetwork, isp_provider: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">ब्यान्डविथ (Mbps)</label>
                  <input className="it-form-input" type="number" value={editingNetwork.bandwidth_mbps || 0} onChange={(e) => setEditingNetwork({ ...editingNetwork, bandwidth_mbps: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={editingNetwork.status} onChange={(e) => setEditingNetwork({ ...editingNetwork, status: e.target.value })}>
                    <option>अनलाइन (Online)</option>
                    <option>अफलाइन (Offline)</option>
                    <option>मर्मत सुधार (Under Repair)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत</label>
                <textarea className="it-form-textarea" value={editingNetwork.remarks || ''} onChange={(e) => setEditingNetwork({ ...editingNetwork, remarks: e.target.value })} />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditNetworkModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-cyan" disabled={updateNetworkMutation.isPending} onClick={() => updateNetworkMutation.mutate(editingNetwork)}>
                {updateNetworkMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Digital Service Modal */}
      {showEditServiceModal && editingService && (
        <div className="it-modal-overlay" onClick={() => setShowEditServiceModal(false)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> डिजिटल सेवा सम्पादन: {editingService.service_name}</h2>
              <button className="it-modal-close" onClick={() => setShowEditServiceModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">सेवाको नाम *</label>
                  <input className="it-form-input" value={editingService.service_name} onChange={(e) => setEditingService({ ...editingService, service_name: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">सेवा प्रकार</label>
                  <select className="it-form-select" value={editingService.service_type} onChange={(e) => setEditingService({ ...editingService, service_type: e.target.value })}>
                    {['Portal', 'Mobile App', 'SMS', 'API', 'System', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="it-form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="it-form-label">URL / लिङ्क</label>
                  <input className="it-form-input" value={editingService.url || ''} onChange={(e) => setEditingService({ ...editingService, url: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">जिम्मेवार अधिकारी / शाखा</label>
                  <input className="it-form-input" value={editingService.responsible_officer || ''} onChange={(e) => setEditingService({ ...editingService, responsible_officer: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">सञ्चालन मिति (BS)</label>
                  <input className="it-form-input" value={editingService.launch_date_bs || ''} onChange={(e) => setEditingService({ ...editingService, launch_date_bs: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">Uptime (%)</label>
                  <input className="it-form-input" type="number" step="0.1" value={editingService.uptime_percent || 99} onChange={(e) => setEditingService({ ...editingService, uptime_percent: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">मासिक प्रयोगकर्ता</label>
                  <input className="it-form-input" type="number" value={editingService.monthly_users || 0} onChange={(e) => setEditingService({ ...editingService, monthly_users: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">अवस्था</label>
                  <select className="it-form-select" value={editingService.status} onChange={(e) => setEditingService({ ...editingService, status: e.target.value })}>
                    <option>सक्रिय (Active)</option>
                    <option>विकासक्रममा (Under Development)</option>
                    <option>मर्मतमा (Under Maintenance)</option>
                    <option>स्थगित (Inactive)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत</label>
                <textarea className="it-form-textarea" value={editingService.remarks || ''} onChange={(e) => setEditingService({ ...editingService, remarks: e.target.value })} />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditServiceModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-indigo" disabled={updateServiceMutation.isPending} onClick={() => updateServiceMutation.mutate(editingService)}>
                {updateServiceMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Cyber Log Modal */}
      {showEditCyberModal && editingCyber && (
        <div className="it-modal-overlay" onClick={() => setShowEditCyberModal(false)}>
          <div className="it-modal" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> साइबर सुरक्षा घटना सम्पादन</h2>
              <button className="it-modal-close" onClick={() => setShowEditCyberModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">घटना प्रकार *</label>
                  <select className="it-form-select" value={editingCyber.log_type} onChange={(e) => setEditingCyber({ ...editingCyber, log_type: e.target.value })}>
                    {['Firewall Block', 'Virus Found', 'Unauthorized Access Attempt', 'Phishing Email', 'Data Breach', 'Policy Violation', 'Ransomware', 'Other'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">गम्भीरता</label>
                  <select className="it-form-select" value={editingCyber.severity} onChange={(e) => setEditingCyber({ ...editingCyber, severity: e.target.value })}>
                    <option>न्यून (Low)</option>
                    <option>मध्यम (Medium)</option>
                    <option>उच्च (High)</option>
                    <option>अत्यावश्यक (Critical)</option>
                  </select>
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">स्रोत IP</label>
                  <input className="it-form-input" value={editingCyber.source_ip || ''} onChange={(e) => setEditingCyber({ ...editingCyber, source_ip: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">लक्ष्य प्रणाली</label>
                  <input className="it-form-input" value={editingCyber.target_system || ''} onChange={(e) => setEditingCyber({ ...editingCyber, target_system: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">पत्ता लागेको मिति (BS)</label>
                  <input className="it-form-input" value={editingCyber.detected_at_bs || ''} onChange={(e) => setEditingCyber({ ...editingCyber, detected_at_bs: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">समाधान अवस्था</label>
                  <select className="it-form-select" value={editingCyber.resolved ? 'true' : 'false'} onChange={(e) => setEditingCyber({ ...editingCyber, resolved: e.target.value === 'true' })}>
                    <option value="false">विचाराधीन (Unresolved)</option>
                    <option value="true">समाधान भयो (Resolved)</option>
                  </select>
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">गरिएको कारबाही</label>
                <textarea className="it-form-textarea" value={editingCyber.action_taken || ''} onChange={(e) => setEditingCyber({ ...editingCyber, action_taken: e.target.value })} />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditCyberModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-rose" disabled={updateCyberMutation.isPending} onClick={() => updateCyberMutation.mutate(editingCyber)}>
                {updateCyberMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Budget Modal */}
      {showEditBudgetModal && editingBudget && (
        <div className="it-modal-overlay" onClick={() => setShowEditBudgetModal(false)}>
          <div className="it-modal" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> बजेट शीर्षक सम्पादन</h2>
              <button className="it-modal-close" onClick={() => setShowEditBudgetModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-group">
                <label className="it-form-label">आर्थिक वर्ष *</label>
                <input className="it-form-input" value={editingBudget.fiscal_year} onChange={(e) => setEditingBudget({ ...editingBudget, fiscal_year: e.target.value })} />
              </div>
              <div className="it-form-group">
                <label className="it-form-label">बजेट शीर्षक *</label>
                <input className="it-form-input" value={editingBudget.head} onChange={(e) => setEditingBudget({ ...editingBudget, head: e.target.value })} />
              </div>
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">विनियोजित बजेट (रू) *</label>
                  <input className="it-form-input" type="number" value={editingBudget.budget_allocated} onChange={(e) => setEditingBudget({ ...editingBudget, budget_allocated: +e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">खर्च रकम (रू)</label>
                  <input className="it-form-input" type="number" value={editingBudget.budget_spent} onChange={(e) => setEditingBudget({ ...editingBudget, budget_spent: +e.target.value })} />
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">कैफियत</label>
                <textarea className="it-form-textarea" value={editingBudget.remarks || ''} onChange={(e) => setEditingBudget({ ...editingBudget, remarks: e.target.value })} />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditBudgetModal(false)}>रद्द गर्नुहोस्</button>
              <button className="it-btn it-btn-emerald" disabled={updateBudgetMutation.isPending} onClick={() => updateBudgetMutation.mutate(editingBudget)}>
                {updateBudgetMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditStaffModal && editingStaff && (
        <div className="it-modal-overlay" onClick={() => setShowEditStaffModal(false)}>
          <div className="it-modal it-modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="it-modal-header">
              <h2 className="it-modal-title"><Edit2 size={20} /> कर्मचारी विवरण सम्पादन: {editingStaff.name}</h2>
              <button className="it-modal-close" onClick={() => setShowEditStaffModal(false)}><X size={16} /></button>
            </div>
            <div className="it-modal-body">
              <div className="it-form-grid-2">
                <div className="it-form-group">
                  <label className="it-form-label">कर्मचारीको नाम *</label>
                  <input className="it-form-input" value={editingStaff.name} onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">पद / पदनाम *</label>
                  <input className="it-form-input" value={editingStaff.designation} onChange={(e) => setEditingStaff({ ...editingStaff, designation: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">तह / श्रेणी</label>
                  <input className="it-form-input" value={editingStaff.level} onChange={(e) => setEditingStaff({ ...editingStaff, level: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">शैक्षिक योग्यता</label>
                  <input className="it-form-input" value={editingStaff.qualifications} onChange={(e) => setEditingStaff({ ...editingStaff, qualifications: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">सम्पर्क फोन</label>
                  <input className="it-form-input" value={editingStaff.phone} onChange={(e) => setEditingStaff({ ...editingStaff, phone: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">इमेल ठेगाना</label>
                  <input className="it-form-input" value={editingStaff.email} onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })} />
                </div>
                <div className="it-form-group">
                  <label className="it-form-label">नियुक्ति मिति (BS)</label>
                  <input className="it-form-input" value={editingStaff.join_date_bs} onChange={(e) => setEditingStaff({ ...editingStaff, join_date_bs: e.target.value })} />
                </div>
              </div>
              <div className="it-form-group">
                <label className="it-form-label">जिम्मेवारीहरू (अल्पविराम &apos;,&apos; ले छुट्याउनुहोस्)</label>
                <textarea
                  className="it-form-textarea"
                  value={Array.isArray(editingStaff.responsibilities) ? editingStaff.responsibilities.join(', ') : editingStaff.responsibilities}
                  onChange={(e) => setEditingStaff({ ...editingStaff, responsibilities: e.target.value.split(',').map((s: string) => s.trim()) })}
                />
              </div>
            </div>
            <div className="it-modal-footer">
              <button className="it-btn it-btn-ghost" onClick={() => setShowEditStaffModal(false)}>रद्द गर्नुहोस्</button>
              <button
                className="it-btn it-btn-cyan"
                disabled={updateStaffMutation.isPending}
                onClick={() => updateStaffMutation.mutate({
                  ...editingStaff,
                  responsibilities: Array.isArray(editingStaff.responsibilities)
                    ? editingStaff.responsibilities
                    : String(editingStaff.responsibilities).split(',').map((r: string) => r.trim()).filter(Boolean),
                })}
              >
                {updateStaffMutation.isPending ? <RefreshCw size={15} /> : <CheckCircle size={15} />} परिवर्तन सुरक्षित गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

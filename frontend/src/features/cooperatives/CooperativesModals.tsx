import React, { useEffect } from 'react';
import { Bell, Download, Printer, X } from 'lucide-react';
import {
  type Cooperative,
  type CooperativeNotice,
} from '../../api/cooperatives';

interface CooperativesModalsProps {
  isPublic: boolean;
  palikaName: string;
  palikaOfficeTitle: string;
  palikaAddress: string;
  totalWardsCount: number;
  cooperatives: Cooperative[];
  selectedCoop: Cooperative | null;
  setSelectedCoop: (c: Cooperative | null) => void;
  editingCoopId: string | null;
  setEditingCoopId: (id: string | null) => void;
  showRegisterModal: boolean;
  setShowRegisterModal: (v: boolean) => void;
  newCoopForm: any;
  setNewCoopForm: (f: any) => void;
  registerMutation: { isPending: boolean; mutate: (d: any) => void };
  updateMutation: { isPending: boolean; mutate: (v: { id: string; data: any }) => void };
  showFinancialModal: boolean;
  setShowFinancialModal: (v: boolean) => void;
  financialForm: any;
  setFinancialForm: (f: any) => void;
  submitFinancialMutation: { isPending: boolean; mutate: (d: any) => void };
  showInspectionModal: boolean;
  setShowInspectionModal: (v: boolean) => void;
  inspectionForm: any;
  setInspectionForm: (f: any) => void;
  submitInspectionMutation: { isPending: boolean; mutate: (d: any) => void };
  showNoticeModal: boolean;
  setShowNoticeModal: (v: boolean) => void;
  noticeForm: any;
  setNoticeForm: (f: any) => void;
  issueNoticeMutation: { isPending: boolean; mutate: (d: any) => void };
  selectedNoticeForPrint: CooperativeNotice | null;
  setSelectedNoticeForPrint: (n: CooperativeNotice | null) => void;
  showCopomisViewer: boolean;
  setShowCopomisViewer: (v: boolean) => void;
  onExportCopomis: () => void;
}

export const CooperativesModals: React.FC<CooperativesModalsProps> = ({
  isPublic,
  palikaName,
  palikaOfficeTitle,
  palikaAddress,
  totalWardsCount,
  cooperatives,
  selectedCoop,
  setSelectedCoop,
  editingCoopId,
  setEditingCoopId,
  showRegisterModal,
  setShowRegisterModal,
  newCoopForm,
  setNewCoopForm,
  registerMutation,
  updateMutation,
  showFinancialModal,
  setShowFinancialModal,
  financialForm,
  setFinancialForm,
  submitFinancialMutation,
  showInspectionModal,
  setShowInspectionModal,
  inspectionForm,
  setInspectionForm,
  submitInspectionMutation,
  showNoticeModal,
  setShowNoticeModal,
  noticeForm,
  setNoticeForm,
  issueNoticeMutation,
  selectedNoticeForPrint,
  setSelectedNoticeForPrint,
  showCopomisViewer,
  setShowCopomisViewer,
  onExportCopomis,
}) => {
  const hasAnyModal =
    showRegisterModal ||
    (showFinancialModal && Boolean(selectedCoop)) ||
    (showInspectionModal && Boolean(selectedCoop)) ||
    (showNoticeModal && Boolean(selectedCoop)) ||
    Boolean(selectedNoticeForPrint) ||
    (showCopomisViewer && !isPublic) ||
    (Boolean(selectedCoop) && !showFinancialModal && !showInspectionModal && !showNoticeModal);

  useEffect(() => {
    if (!hasAnyModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedNoticeForPrint) setSelectedNoticeForPrint(null);
      else if (showNoticeModal) setShowNoticeModal(false);
      else if (showInspectionModal) setShowInspectionModal(false);
      else if (showFinancialModal) setShowFinancialModal(false);
      else if (showCopomisViewer) setShowCopomisViewer(false);
      else if (showRegisterModal) {
        setShowRegisterModal(false);
        setEditingCoopId(null);
      } else if (selectedCoop) setSelectedCoop(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    hasAnyModal,
    selectedNoticeForPrint,
    showNoticeModal,
    showInspectionModal,
    showFinancialModal,
    showCopomisViewer,
    showRegisterModal,
    selectedCoop,
  ]);

  return (
    <>
      {showRegisterModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#fff',
              width: '100%',
              maxWidth: '650px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: '12px',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
                {editingCoopId ? 'सहकारी संस्था विवरण सम्पादन फारम' : 'नयाँ सहकारी संस्था दर्ता फारम'}
              </h3>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => {
                  setShowRegisterModal(false);
                  setEditingCoopId(null);
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editingCoopId) {
                  updateMutation.mutate({ id: editingCoopId, data: newCoopForm });
                } else {
                  registerMutation.mutate(newCoopForm);
                }
              }}
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', fontSize: '13px' }}
            >
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>संस्थाको पूरा नाम (नेपालीमा) *</label>
                <input
                  type="text"
                  required
                  placeholder="उदा. इन्द्रायणी कृषि सहकारी संस्था लि."
                  value={newCoopForm.name}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>सहकारीको प्रकार *</label>
                <select
                  value={newCoopForm.coop_type}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, coop_type: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  <option value="बचत तथा ऋण">बचत तथा ऋण</option>
                  <option value="कृषि">कृषि</option>
                  <option value="दुग्ध">दुग्ध</option>
                  <option value="बहुउद्देश्यीय">बहुउद्देश्यीय</option>
                  <option value="उपभोक्ता">उपभोक्ता</option>
                  <option value="जडीबुटी तथा फलफूल">जडीबुटी तथा फलफूल</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>मुख्य कार्यालय वडा नं *</label>
                <select
                  value={newCoopForm.ward_number}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, ward_number: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  {Array.from({ length: totalWardsCount }, (_, i) => i + 1).map((w) => (
                    <option key={w} value={w}>
                      वडा नं {w}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>टोल तथा ठेगाना</label>
                <input
                  type="text"
                  placeholder="उदा. मुख्य बजार टोल"
                  value={newCoopForm.tole_address}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, tole_address: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>अध्यक्षको नाम</label>
                <input
                  type="text"
                  value={newCoopForm.chairperson_name}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, chairperson_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>अध्यक्षको सम्पर्क नं</label>
                <input
                  type="text"
                  value={newCoopForm.chairperson_phone}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, chairperson_phone: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>शेयर पुँजी (रू)</label>
                <input
                  type="number"
                  value={newCoopForm.share_capital}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, share_capital: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>कुल बचत निक्षेप (रू)</label>
                <input
                  type="number"
                  value={newCoopForm.total_deposit}
                  onChange={(e) => setNewCoopForm({ ...newCoopForm, total_deposit: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div
                style={{
                  gridColumn: 'span 2',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  marginTop: '14px',
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: '14px',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowRegisterModal(false);
                    setEditingCoopId(null);
                  }}
                  style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={registerMutation.isPending || updateMutation.isPending}
                  style={{ padding: '8px 20px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {editingCoopId
                    ? updateMutation.isPending
                      ? 'अद्यावधिक हुँदैछ...'
                      : 'परिवर्तन सुरक्षित गर्नुहोस्'
                    : registerMutation.isPending
                    ? 'दर्ता हुँदैछ...'
                    : 'दर्ता सम्पन्न गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFinancialModal && selectedCoop && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#fff',
              width: '100%',
              maxWidth: '650px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: '12px',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>वित्तीय फाँटवारी तथा PEARLS विवरण प्रविष्टि</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                  {selectedCoop.name} ({selectedCoop.registration_no})
                </p>
              </div>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowFinancialModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitFinancialMutation.mutate(financialForm);
              }}
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', fontSize: '13px' }}
            >
              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>आर्थिक वर्ष</label>
                <input
                  type="text"
                  value={financialForm.fiscal_year}
                  onChange={(e) => setFinancialForm({ ...financialForm, fiscal_year: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>अवधि (Period)</label>
                <input
                  type="text"
                  value={financialForm.period_name}
                  onChange={(e) => setFinancialForm({ ...financialForm, period_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>कुल बचत निक्षेप (Deposits) *</label>
                <input
                  type="number"
                  required
                  value={financialForm.total_deposits}
                  onChange={(e) => setFinancialForm({ ...financialForm, total_deposits: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>नगद तथा बैंक मौज्दात (Liquid Assets) *</label>
                <input
                  type="number"
                  required
                  value={financialForm.liquid_assets}
                  onChange={(e) => setFinancialForm({ ...financialForm, liquid_assets: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>कुल ऋण लगानी (Loan Outstanding) *</label>
                <input
                  type="number"
                  required
                  value={financialForm.total_loans}
                  onChange={(e) => setFinancialForm({ ...financialForm, total_loans: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>भाखा नाघेको कर्जा (NPL) *</label>
                <input
                  type="number"
                  required
                  value={financialForm.non_performing_loans}
                  onChange={(e) => setFinancialForm({ ...financialForm, non_performing_loans: Number(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ gridColumn: 'span 2', background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
                <b>अनुमानित PEARLS सूचकाङ्क:</b>
                <div style={{ marginTop: '4px' }}>
                  - तरलता अनुपात: <b>{financialForm.total_deposits > 0 ? ((financialForm.liquid_assets / financialForm.total_deposits) * 100).toFixed(1) : 0}%</b> (मापदण्ड: १०-१५%)
                </div>
                <div style={{ marginTop: '2px' }}>
                  - खराब कर्जा दर (NPL): <b>{financialForm.total_loans > 0 ? ((financialForm.non_performing_loans / financialForm.total_loans) * 100).toFixed(1) : 0}%</b> (मापदण्ड: ५% भन्दा कम)
                </div>
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowFinancialModal(false)}
                  style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={submitFinancialMutation.isPending}
                  style={{ padding: '8px 20px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {submitFinancialMutation.isPending ? 'सुरक्षित गरिँदैछ...' : 'फाँटवारी प्रविष्टि सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showInspectionModal && selectedCoop && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div style={{ background: '#fff', width: '100%', maxWidth: '600px', borderRadius: '12px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>स्थलगत निरीक्षण प्रतिवेदन</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>{selectedCoop.name}</p>
              </div>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowInspectionModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitInspectionMutation.mutate(inspectionForm);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>निरीक्षण मिति (वि.सं.)</label>
                  <input
                    type="text"
                    value={inspectionForm.inspection_date_bs}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, inspection_date_bs: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>निरीक्षक अधिकृत</label>
                  <input
                    type="text"
                    value={inspectionForm.inspector_name}
                    onChange={(e) => setInspectionForm({ ...inspectionForm, inspector_name: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>प्रमुख कैफियत तथा निष्कर्ष (Findings)</label>
                <textarea
                  rows={3}
                  placeholder="लेखापरीक्षण, नगद मौज्दात, फाइल व्यवस्थापन र सन्दर्भ ब्याजदर पालनाको अवस्था..."
                  value={inspectionForm.findings_summary}
                  onChange={(e) => setInspectionForm({ ...inspectionForm, findings_summary: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>सुधारका लागि दिइएका निर्देशनहरू (Directives)</label>
                <textarea
                  rows={2}
                  placeholder="सुधार गर्नुपर्ने बुँदाहरू र म्याद..."
                  value={inspectionForm.directives_issued}
                  onChange={(e) => setInspectionForm({ ...inspectionForm, directives_issued: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowInspectionModal(false)}
                  style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={submitInspectionMutation.isPending}
                  style={{ padding: '8px 20px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {submitInspectionMutation.isPending ? 'दर्ता हुँदैछ...' : 'निरीक्षण प्रतिवेदन सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showNoticeModal && selectedCoop && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div style={{ background: '#fff', width: '100%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', borderRadius: '12px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Bell size={18} /> आधिकारिक नियामकीय निर्देशन तथा ताकेता पत्र
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                  पाने: {selectedCoop.name} (वडा नं {selectedCoop.ward_number})
                </p>
              </div>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowNoticeModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                issueNoticeMutation.mutate(noticeForm);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}
            >
              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>निर्देशनको प्रकार (Notice Type)</label>
                <select
                  value={noticeForm.notice_type}
                  onChange={(e) => setNoticeForm({ ...noticeForm, notice_type: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                >
                  <option value="तरलता सुधार तथा जोखिम न्यूनीकरण निर्देशन">तरलता सुधार तथा जोखिम न्यूनीकरण निर्देशन</option>
                  <option value="साधारण सभा (AGM) सम्पन्न गर्ने ताकेता">साधारण सभा (AGM) सम्पन्न गर्ने ताकेता</option>
                  <option value="लेखापरीक्षण प्रतिवेदन पेश गर्ने म्याद">लेखापरीक्षण प्रतिवेदन पेश गर्ने म्याद</option>
                  <option value="भाखा नाघेको कर्जा असुली निर्देशन">भाखा नाघेको कर्जा असुली निर्देशन</option>
                  <option value="COPOMIS मा तथ्याङ्क प्रविष्टि गर्ने आदेश">COPOMIS मा तथ्याङ्क प्रविष्टि गर्ने आदेश</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>पत्रको मुख्य विषय (Title)</label>
                <input
                  type="text"
                  required
                  value={noticeForm.title}
                  onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>जारी मिति (वि.सं.)</label>
                  <input
                    type="text"
                    value={noticeForm.issue_date_bs}
                    onChange={(e) => setNoticeForm({ ...noticeForm, issue_date_bs: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>अनुपालन गर्ने अन्तिम म्याद</label>
                  <input
                    type="text"
                    value={noticeForm.deadline_date_bs}
                    onChange={(e) => setNoticeForm({ ...noticeForm, deadline_date_bs: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>पत्रको व्यहोरा (Notice Body)</label>
                <textarea
                  rows={3}
                  required
                  value={noticeForm.content}
                  onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>सुधारका निर्देशन बुँदाहरू</label>
                <textarea
                  rows={2}
                  value={noticeForm.directives}
                  onChange={(e) => setNoticeForm({ ...noticeForm, directives: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ background: '#f0fdf4', padding: '12px', borderRadius: '8px', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, color: '#166534' }}>अध्यक्षको मोबाइलमा SMS पठाउने</div>
                  <div style={{ fontSize: '11px', color: '#15803d' }}>
                    नम्बर: {noticeForm.recipient_phone || selectedCoop.chairperson_phone || 'फोन नम्बर उपलब्ध छैन'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={noticeForm.sms_sent}
                  onChange={(e) => setNoticeForm({ ...noticeForm, sms_sent: e.target.checked })}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowNoticeModal(false)}
                  style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={issueNoticeMutation.isPending}
                  style={{ padding: '8px 20px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {issueNoticeMutation.isPending ? 'जारी गरिँदैछ...' : 'ताकेता पत्र तथा SMS जारी गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedNoticeForPrint && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '20px',
          }}
        >
          <div style={{ background: '#fff', width: '100%', maxWidth: '720px', maxHeight: '90vh', overflowY: 'auto', borderRadius: '12px', padding: '36px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
            <div style={{ textAlign: 'center', borderBottom: '2px solid #b91c1c', paddingBottom: '16px', marginBottom: '20px' }}>
              <div style={{ fontSize: '13px', color: '#b91c1c', fontWeight: 600 }}>नेपाल सरकार</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#b91c1c' }}>{palikaName}</div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#1e3a8a' }}>{palikaOfficeTitle}</div>
              <div style={{ fontSize: '12px', color: '#475569' }}>{palikaAddress}</div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginTop: '6px' }}>सहकारी तथा उद्यम प्रवर्द्धन शाखा</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '16px', color: '#334155' }}>
              <div>
                पत्र संख्या: २०८१/८२
                <br />
                चलानी नं: <b>{selectedNoticeForPrint.notice_no}</b>
              </div>
              <div style={{ textAlign: 'right' }}>
                मिति: <b>{selectedNoticeForPrint.issue_date_bs}</b>
              </div>
            </div>

            <div style={{ fontSize: '14px', marginBottom: '16px' }}>
              <b>श्री सञ्चालक समिति / व्यवस्थापक</b>,
              <br />
              {cooperatives.find((c) => c.id === selectedNoticeForPrint.cooperative_id)?.name || 'सहकारी संस्था लि.'},
              <br />
              {palikaName}।
            </div>

            <div style={{ textAlign: 'center', fontSize: '15px', fontWeight: 700, textDecoration: 'underline', marginBottom: '16px', color: '#0f172a' }}>
              विषय: {selectedNoticeForPrint.title}
            </div>

            <div style={{ fontSize: '13px', lineHeight: 1.8, color: '#1e293b', marginBottom: '16px', textAlign: 'justify' }}>
              {selectedNoticeForPrint.content}
            </div>

            {selectedNoticeForPrint.directives && (
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '13px', lineHeight: 1.6, marginBottom: '20px' }}>
                <b>दिइएका निर्देशनहरू:</b>
                <div style={{ marginTop: '4px' }}>{selectedNoticeForPrint.directives}</div>
              </div>
            )}

            {selectedNoticeForPrint.deadline_date_bs && (
              <div style={{ fontSize: '13px', color: '#b91c1c', fontWeight: 600, marginBottom: '32px' }}>
                निर्देशन अनुपालनको अन्तिम म्याद: {selectedNoticeForPrint.deadline_date_bs} गतेभित्र।
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', textAlign: 'center', marginTop: '40px' }}>
              <div>
                <div style={{ borderBottom: '1px solid #334155', width: '180px', marginBottom: '6px' }}></div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>सहकारी अधिकृत</div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>{palikaName}</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '30px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <button
                type="button"
                onClick={() => setSelectedNoticeForPrint(null)}
                style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                <Printer size={15} /> पत्र प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {showCopomisViewer && !isPublic && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div style={{ background: '#fff', width: '100%', maxWidth: '700px', borderRadius: '12px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>COPOMIS JSON Export Payload</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>सहकारी विभागको मापदण्ड अनुरूप तयार गरिएको डेटा</p>
              </div>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setShowCopomisViewer(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ background: '#0f172a', color: '#38bdf8', padding: '16px', borderRadius: '8px', maxHeight: '350px', overflowY: 'auto', fontSize: '12px', fontFamily: 'monospace' }}>
              <pre style={{ margin: 0 }}>
                {JSON.stringify(
                  {
                    export_meta: {
                      schema: 'COPOMIS-V2.4',
                      municipality: palikaName,
                      timestamp: new Date().toISOString(),
                    },
                    records: cooperatives,
                  },
                  null,
                  2,
                )}
              </pre>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => setShowCopomisViewer(false)}
                style={{ padding: '8px 16px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                type="button"
                onClick={onExportCopomis}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', background: '#0f766e', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                <Download size={14} /> फाइल डाउनलोड गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedCoop && !showFinancialModal && !showInspectionModal && !showNoticeModal && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div style={{ background: '#fff', width: '100%', maxWidth: '600px', borderRadius: '12px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>{selectedCoop.name}</h3>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                  दर्ता नं: {selectedCoop.registration_no} | COPOMIS कोड: {selectedCoop.copomis_code || 'उपलब्ध छैन'}
                </div>
              </div>
              <button
                type="button"
                aria-label="बन्द गर्नुहोस्"
                onClick={() => setSelectedCoop(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
              <div><b>प्रकार:</b> {selectedCoop.coop_type}</div>
              <div><b>स्थान:</b> वडा नं {selectedCoop.ward_number}, {selectedCoop.tole_address}</div>
              <div><b>अध्यक्ष:</b> {selectedCoop.chairperson_name} ({selectedCoop.chairperson_phone || '-'})</div>
              <div><b>व्यवस्थापक:</b> {selectedCoop.manager_name} ({selectedCoop.manager_phone || '-'})</div>
              <div><b>कुल सदस्य:</b> {selectedCoop.total_members} (पु: {selectedCoop.total_members_male} | म: {selectedCoop.total_members_female})</div>
              <div><b>शेयर पुँजी:</b> रू {(Number(selectedCoop.share_capital) / 100000).toFixed(2)} लाख</div>
              <div><b>कुल बचत:</b> रू {(Number(selectedCoop.total_deposit) / 100000).toFixed(2)} लाख</div>
              <div><b>ऋण लगानी:</b> रू {(Number(selectedCoop.total_loan_outstanding) / 100000).toFixed(2)} लाख</div>
              <div>
                <b>तरलता अनुपात:</b>{' '}
                <span style={{ fontWeight: 600, color: selectedCoop.liquidity_ratio < 10 ? '#ef4444' : '#10b981' }}>
                  {selectedCoop.liquidity_ratio}%
                </span>
              </div>
              <div>
                <b>खराब कर्जा (NPL):</b>{' '}
                <span style={{ fontWeight: 600, color: selectedCoop.npl_ratio > 5 ? '#ef4444' : '#10b981' }}>
                  {selectedCoop.npl_ratio}%
                </span>
              </div>
              <div><b>जोखिम स्तर:</b> <span style={{ fontWeight: 600 }}>{selectedCoop.risk_level}</span></div>
              <div><b>अन्तिम AGM:</b> {selectedCoop.last_agm_date_bs || '-'}</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setSelectedCoop(null)}
                style={{ padding: '8px 18px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  FileText,
  Printer,
  BadgeCheck,
  Stethoscope,
  Syringe,
  X,
} from 'lucide-react';
import type {
  VetAiRecord,
  VetDiagnosisRecord,
  VetDistribution,
  VetMedicine,
  VetVaccinationRecord,
} from '../../../api/agriculture';
import {
  VET_SPECIES_OPTIONS,
  getTodayBsNepali,
  type VetHospitalBranding,
} from './vetConstants';

const ANIMAL_TYPES = VET_SPECIES_OPTIONS;

export interface VetMedicineModalsProps {
  branding: VetHospitalBranding;
  medicines: VetMedicine[];
  setToastMessage: React.Dispatch<React.SetStateAction<{ type: 'success' | 'error'; text: string } | null>>;

  showAddModal: boolean;
  setShowAddModal: React.Dispatch<React.SetStateAction<boolean>>;
  newMedicine: Partial<VetMedicine>;
  setNewMedicine: React.Dispatch<React.SetStateAction<Partial<VetMedicine>>>;
  addMedicineMutation: { mutate: (data: any) => void; isPending: boolean };

  showDistributeModal: boolean;
  setShowDistributeModal: React.Dispatch<React.SetStateAction<boolean>>;
  distributionData: Partial<VetDistribution>;
  setDistributionData: React.Dispatch<React.SetStateAction<Partial<VetDistribution>>>;
  distributeMutation: { mutate: (data: any) => void; isPending: boolean };

  showStockAdjustModal: VetMedicine | null;
  setShowStockAdjustModal: React.Dispatch<React.SetStateAction<VetMedicine | null>>;
  adjustType: 'add' | 'reduce';
  setAdjustType: React.Dispatch<React.SetStateAction<'add' | 'reduce'>>;
  adjustAmount: number;
  setAdjustAmount: React.Dispatch<React.SetStateAction<number>>;
  adjustStockMutation: {
    mutate: (args: { id: string; amount: number; type: 'add' | 'reduce' }) => void;
    isPending: boolean;
  };

  selectedSlipDist: VetDistribution | null;
  setSelectedSlipDist: React.Dispatch<React.SetStateAction<VetDistribution | null>>;

  showAiModal: boolean;
  setShowAiModal: React.Dispatch<React.SetStateAction<boolean>>;
  newAi: Partial<VetAiRecord>;
  setNewAi: React.Dispatch<React.SetStateAction<Partial<VetAiRecord>>>;
  addAiMutation: { mutate: (data: VetAiRecord) => void; isPending: boolean };

  showVaccineModal: boolean;
  setShowVaccineModal: React.Dispatch<React.SetStateAction<boolean>>;
  newVaccine: Partial<VetVaccinationRecord>;
  setNewVaccine: React.Dispatch<React.SetStateAction<Partial<VetVaccinationRecord>>>;
  addVaccineMutation: { mutate: (data: any) => void; isPending: boolean };

  showDiagnosisModal: boolean;
  setShowDiagnosisModal: React.Dispatch<React.SetStateAction<boolean>>;
  newDiagnosis: Partial<VetDiagnosisRecord>;
  setNewDiagnosis: React.Dispatch<React.SetStateAction<Partial<VetDiagnosisRecord>>>;
  addDiagnosisMutation: { mutate: (data: any) => void; isPending: boolean };

  selectedDiagnosisSlip: VetDiagnosisRecord | null;
  setSelectedDiagnosisSlip: React.Dispatch<React.SetStateAction<VetDiagnosisRecord | null>>;
}

/**
 * Lazy-loaded modals for VetMedicinePage (Medicine Stock/Distribution,
 * AI Breeding, Vaccination, Clinical Diagnosis, and Printable Slips).
 */
export const VetMedicineModals: React.FC<VetMedicineModalsProps> = ({
  branding,
  medicines,
  setToastMessage,
  showAddModal,
  setShowAddModal,
  newMedicine,
  setNewMedicine,
  addMedicineMutation,
  showDistributeModal,
  setShowDistributeModal,
  distributionData,
  setDistributionData,
  distributeMutation,
  showStockAdjustModal,
  setShowStockAdjustModal,
  adjustType,
  setAdjustType,
  adjustAmount,
  setAdjustAmount,
  adjustStockMutation,
  selectedSlipDist,
  setSelectedSlipDist,
  showAiModal,
  setShowAiModal,
  newAi,
  setNewAi,
  addAiMutation,
  showVaccineModal,
  setShowVaccineModal,
  newVaccine,
  setNewVaccine,
  addVaccineMutation,
  showDiagnosisModal,
  setShowDiagnosisModal,
  newDiagnosis,
  setNewDiagnosis,
  addDiagnosisMutation,
  selectedDiagnosisSlip,
  setSelectedDiagnosisSlip,
}) => {
  return (
    <>
      {/* MODAL 1: Add New Medicine */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '540px', width: '100%', padding: '1.75rem', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#0f172a' }}>
                  नयाँ भेटेरिनरी औषधि दर्ता
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  पालिका भेटेरिनरी केन्द्रीय भण्डारमा नयाँ औषधि प्रविष्टि
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMedicine.medicineName) return;
                addMedicineMutation.mutate(newMedicine as VetMedicine);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>औषधिको नाम (जेनेरिक / व्यापारिक नाम)</label>
                <input
                  type="text"
                  required
                  placeholder="जस्तै: आइभरमेक्टिन इन्जेक्सन (Ivermectin 1%)"
                  value={newMedicine.medicineName || ''}
                  onChange={e => setNewMedicine({ ...newMedicine, medicineName: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>ब्याच नम्बर</label>
                  <input
                    type="text"
                    placeholder="BATCH-2081-XX"
                    value={newMedicine.batchNumber || ''}
                    onChange={e => setNewMedicine({ ...newMedicine, batchNumber: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>इकाई (Unit)</label>
                  <select
                    value={newMedicine.unit || 'भाइल (Vials)'}
                    onChange={e => setNewMedicine({ ...newMedicine, unit: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }}
                  >
                    <option value="भाइल (Vials)">भाइल (Vials)</option>
                    <option value="ट्याब्लेट / बोलस">ट्याब्लेट / बोलस</option>
                    <option value="बोतल (Bottles/ML)">बोतल (Bottles/ML)</option>
                    <option value="पोका (Pkts/Grams)">पोका (Pkts/Grams)</option>
                    <option value="डोज (Doses)">डोज खोप (Doses)</option>
                  </select>
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>प्रारम्भिक मौज्दात संख्या</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newMedicine.stockQuantity || ''}
                    onChange={e => setNewMedicine({ ...newMedicine, stockQuantity: parseInt(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 900 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>म्याद सकिने मिति</label>
                  <input
                    type="date"
                    value={newMedicine.expiryDate || ''}
                    onChange={e => setNewMedicine({ ...newMedicine, expiryDate: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  disabled={addMedicineMutation.isPending}
                  style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#1e40af', color: '#ffffff', cursor: 'pointer', fontWeight: 800 }}
                >
                  {addMedicineMutation.isPending ? 'दर्ता हुँदैछ...' : 'औषधि सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Distribute to Farmer */}
      {showDistributeModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '560px', width: '100%', padding: '1.75rem', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#0f172a' }}>
                  कृषकलाई पशु औषधि वितरण
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  निःशुल्क वा अनुदानित औषधि वितरण तथा उपचार रेकर्ड
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDistributeModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!distributionData.farmerId || !distributionData.medicineId || !distributionData.quantityGiven) return;
                distributeMutation.mutate(distributionData as VetDistribution);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>कृषकको नाम वा घरधुरी संकेत / फोन</label>
                <input
                  type="text"
                  required
                  placeholder="जस्तै: राम बहादुर लामा (वडा नं. ३) / 9841..."
                  value={distributionData.farmerId || ''}
                  onChange={e => setDistributionData({ ...distributionData, farmerId: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>औषधि छान्नुहोस् (सक्रिय स्टकबाट)</label>
                <select
                  required
                  value={distributionData.medicineId || ''}
                  onChange={e => setDistributionData({ ...distributionData, medicineId: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }}
                >
                  <option value="">छान्नुहोस्...</option>
                  {medicines.filter(m => m.stockQuantity > 0).map(med => (
                    <option key={med.id} value={med.id}>
                      {med.medicineName} ({med.stockQuantity} {med.unit} मौज्दात)
                    </option>
                  ))}
                </select>
              </div>

              {/* Animal Type Chips */}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.4rem' }}>पशुको प्रकार (Animal Type):</label>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {ANIMAL_TYPES.map(an => {
                    const isSelected = distributionData.animalType === an.label;
                    return (
                      <button
                        key={an.label}
                        type="button"
                        onClick={() => setDistributionData({ ...distributionData, animalType: an.label })}
                        style={{
                          padding: '0.4rem 0.75rem',
                          borderRadius: '8px',
                          border: '1.5px solid',
                          borderColor: isSelected ? '#10b981' : '#cbd5e1',
                          backgroundColor: isSelected ? '#ecfdf5' : '#ffffff',
                          color: isSelected ? '#065f46' : '#475569',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {an.icon} {an.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>वितरण मात्रा (Quantity)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={distributionData.quantityGiven || ''}
                    onChange={e => setDistributionData({ ...distributionData, quantityGiven: parseInt(e.target.value) || 1 })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 900 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>वितरण मिति</label>
                  <input
                    type="date"
                    required
                    value={distributionData.distributedDate || ''}
                    onChange={e => setDistributionData({ ...distributionData, distributedDate: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>लक्षण तथा कैफियत (Symptoms & Remarks)</label>
                <input
                  type="text"
                  placeholder="जस्तै: खोरेत नियन्त्रण खोप, जुकाको औषधि..."
                  value={distributionData.remarks || ''}
                  onChange={e => setDistributionData({ ...distributionData, remarks: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowDistributeModal(false)}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  disabled={distributeMutation.isPending}
                  style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#10b981', color: '#ffffff', cursor: 'pointer', fontWeight: 800 }}
                >
                  {distributeMutation.isPending ? 'वितरण हुँदैछ...' : 'औषधि वितरण गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Stock Adjust Modal */}
      {showStockAdjustModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '440px', width: '100%', padding: '1.75rem', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 900, margin: 0, color: '#0f172a' }}>
                मौज्दात समायोजन (Stock Adjust)
              </h3>
              <button
                type="button"
                onClick={() => setShowStockAdjustModal(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ marginBottom: '1rem', padding: '0.85rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontWeight: 900, fontSize: '1rem', color: '#0f172a' }}>{showStockAdjustModal.medicineName}</div>
              <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>हालको मौज्दात: <strong>{showStockAdjustModal.stockQuantity} {showStockAdjustModal.unit}</strong></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>समायोजन प्रकार:</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setAdjustType('add')}
                    style={{
                      flex: 1,
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1.5px solid',
                      borderColor: adjustType === 'add' ? '#059669' : '#cbd5e1',
                      backgroundColor: adjustType === 'add' ? '#ecfdf5' : '#ffffff',
                      color: adjustType === 'add' ? '#065f46' : '#475569',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    + नयाँ मौज्दात थप (Stock In)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('reduce')}
                    style={{
                      flex: 1,
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1.5px solid',
                      borderColor: adjustType === 'reduce' ? '#dc2626' : '#cbd5e1',
                      backgroundColor: adjustType === 'reduce' ? '#fef2f2' : '#ffffff',
                      color: adjustType === 'reduce' ? '#991b1b' : '#475569',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    - मौज्दात कटौती (Deduce)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>मात्रा ({showStockAdjustModal.unit}):</label>
                <input
                  type="number"
                  min="1"
                  value={adjustAmount}
                  onChange={e => setAdjustAmount(parseInt(e.target.value) || 1)}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '1.1rem', fontWeight: 900 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowStockAdjustModal(null)}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
                >
                  रद्द
                </button>
                <button
                  type="button"
                  onClick={() => {
                    adjustStockMutation.mutate({
                      id: showStockAdjustModal.id,
                      amount: adjustAmount,
                      type: adjustType
                    });
                  }}
                  disabled={adjustStockMutation.isPending}
                  style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#1e40af', color: '#ffffff', cursor: 'pointer', fontWeight: 800 }}
                >
                  {adjustStockMutation.isPending ? 'अद्यावधिक हुँदैछ...' : 'मौज्दात अद्यावधिक गर्नुहोस्'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Printable Slip */}
      {selectedSlipDist && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '540px', width: '100%', padding: '2rem', backgroundColor: '#ffffff', borderRadius: '20px', boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: '#eff6ff', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={26} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1d4ed8' }}>{branding.officeTitle}</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>पशु स्वास्थ्य उपचार तथा औषधि वितरण पुर्जी</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlipDist(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={22} />
              </button>
            </div>

            <div
              id="printable-slip"
              style={{
                borderRadius: '12px',
                border: '2px solid #1e40af',
                padding: '1.4rem',
                backgroundColor: '#f8fafc',
                fontSize: '0.88rem',
                lineHeight: 1.75,
              }}
            >
              <div style={{ textAlign: 'center', borderBottom: '1.5px solid #cbd5e1', paddingBottom: '0.75rem', marginBottom: '0.85rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b' }}>{branding.province}</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#1e40af' }}>{branding.municipalityName}</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>{branding.vetCenterName}</div>
              </div>

              <div><strong>वितरण मिति:</strong> {selectedSlipDist.distributedDate ? new Date(selectedSlipDist.distributedDate).toLocaleDateString('ne-NP') : new Date().toLocaleDateString('ne-NP')}</div>
              <div><strong>कृषकको विवरण:</strong> {selectedSlipDist.farmerId}</div>
              <div><strong>पशुको प्रकार:</strong> {selectedSlipDist.animalType}</div>
              <div><strong>औषधिको नाम:</strong> {selectedSlipDist.medicine?.medicineName}</div>
              <div><strong>वितरित परिमाण:</strong> {selectedSlipDist.quantityGiven} {selectedSlipDist.medicine?.unit}</div>
              <div><strong>लक्षण / उपचार:</strong> {selectedSlipDist.remarks || 'नियमित पशु स्वास्थ्य परीक्षण'}</div>
              <div><strong>शुल्क:</strong> <span style={{ color: '#059669', fontWeight: 800 }}>निःशुल्क (गाउँपालिका अनुदान कार्यक्रम)</span></div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px dashed #cbd5e1' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>प्रमाणित: {new Date().toLocaleDateString('ne-NP')}</div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ borderBottom: '1px solid #0f172a', width: '130px', height: '32px', marginBottom: '3px' }}></div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800 }}>पशु प्राविधिकको हस्ताक्षर</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setSelectedSlipDist(null)}
                style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
              >
                बन्द
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#1e40af', color: '#ffffff', cursor: 'pointer', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Printer size={16} /> पुर्जी प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Register New AI (कृत्रिम गर्भाधान) */}
      {showAiModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '580px', width: '100%', padding: '1.75rem', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <BadgeCheck size={20} className="text-purple-600" />
                  नयाँ कृत्रिम गर्भाधान (AI) दर्ता फारम
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  सिमेन स्ट्र विवरण, पशु नश्ल तथा सम्भावित ब्याउने मिति प्रविष्टि
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAi.farmerName || !newAi.strawNumber) return;
                const newRecord: VetAiRecord = {
                  id: `AI-2081-${Math.floor(100 + Math.random() * 900)}`,
                  farmerName: newAi.farmerName || '',
                  contactPhone: newAi.contactPhone || '',
                  wardNumber: Number(newAi.wardNumber) || 1,
                  animalType: newAi.animalType || 'गाई (Cow)',
                  breed: newAi.breed || 'होलिस्टिन फ्रिजियन',
                  strawNumber: newAi.strawNumber || 'NLDB-001',
                  aiDateBs: newAi.aiDateBs || '२०८१/०६/१५',
                  expectedCalvingDateBs: newAi.expectedCalvingDateBs || '२०८२/०३/२५',
                  technicianName: newAi.technicianName || 'पशु प्राविधिक',
                  status: (newAi.status as any) || 'निरीक्षण बाँकी (Pending)',
                  remarks: newAi.remarks || ''
                };
                addAiMutation.mutate(newRecord);
                setShowAiModal(false);
                setToastMessage({ type: 'success', text: `नयाँ AI रेकर्ड (स्ट्र नं: ${newRecord.strawNumber}) सफलतापूर्वक दर्ता गरियो!` });
                setNewAi({
                  farmerName: '',
                  contactPhone: '',
                  wardNumber: 1,
                  animalType: 'गाई (Cow)',
                  breed: 'होलिस्टिन फ्रिजियन',
                  strawNumber: 'NLDB-',
                  aiDateBs: getTodayBsNepali(),
                  expectedCalvingDateBs: '',
                  technicianName: 'पशु प्राविधिक',
                  status: 'निरीक्षण बाँकी (Pending)',
                  remarks: ''
                });
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>कृषकको नाम</label>
                  <input
                    type="text"
                    required
                    placeholder="कृषकको पूरा नाम"
                    value={newAi.farmerName || ''}
                    onChange={e => setNewAi({ ...newAi, farmerName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>सम्पर्क मोबाइल नं.</label>
                  <input
                    type="text"
                    placeholder="९८xxxxxxxx"
                    value={newAi.contactPhone || ''}
                    onChange={e => setNewAi({ ...newAi, contactPhone: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>वडा नं.</label>
                  <select
                    value={newAi.wardNumber || 1}
                    onChange={e => setNewAi({ ...newAi, wardNumber: parseInt(e.target.value) || 1 })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    {getTenantWardNumbers().map(w => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>पशुको प्रकार</label>
                  <select
                    value={newAi.animalType || 'गाई (Cow)'}
                    onChange={e => setNewAi({ ...newAi, animalType: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    <option value="गाई (Cow)">🐄 गाई (Cow)</option>
                    <option value="भैंसी (Buffalo)">🐃 भैंसी (Buffalo)</option>
                    <option value="याक / चौँरी (Yak/Chauri)">🐂 याक / चौँरी</option>
                    <option value="बाख्रा (Goat)">🐐 बाख्रा (Goat)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>नश्ल / जात</label>
                  <input
                    type="text"
                    placeholder="जस्तै: HF 75%, मुर्रा"
                    value={newAi.breed || ''}
                    onChange={e => setNewAi({ ...newAi, breed: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>सिमेन स्ट्र नम्बर (Straw No.)</label>
                  <input
                    type="text"
                    required
                    placeholder="जस्तै: NLDB-HF-9812"
                    value={newAi.strawNumber || ''}
                    onChange={e => setNewAi({ ...newAi, strawNumber: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 800, color: '#7c3aed' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>गर्भाधान गराउने प्राविधिक</label>
                  <input
                    type="text"
                    placeholder="प्राविधिकको नाम"
                    value={newAi.technicianName || ''}
                    onChange={e => setNewAi({ ...newAi, technicianName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>गर्भाधान मिति (वि.सं.)</label>
                  <input
                    type="text"
                    placeholder="२०८१/०६/१५"
                    value={newAi.aiDateBs || ''}
                    onChange={e => setNewAi({ ...newAi, aiDateBs: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>अनुमानित ब्याउने मिति (वि.सं.)</label>
                  <input
                    type="text"
                    placeholder="२०८२/०३/२५ (~२८० दिन)"
                    value={newAi.expectedCalvingDateBs || ''}
                    onChange={e => setNewAi({ ...newAi, expectedCalvingDateBs: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700, color: '#b45309' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowAiModal(false)}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#7c3aed', color: '#ffffff', cursor: 'pointer', fontWeight: 800 }}
                >
                  AI दर्ता सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: Register New Vaccination (खोप दर्ता) */}
      {showVaccineModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '580px', width: '100%', padding: '1.75rem', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Syringe size={20} className="text-sky-600" />
                  पशुपन्छी खोप अभियान दर्ता फारम
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  रोग नियन्त्रण, इयर ट्याग र बुस्टर तालिका प्रविष्टि
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVaccineModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newVaccine.farmerName || !newVaccine.earTagNumber) return;
                const newRecord: VetVaccinationRecord = {
                  id: `VAC-2081-${Math.floor(100 + Math.random() * 900)}`,
                  vaccineName: newVaccine.vaccineName || 'पीपीआर (PPR) विरुद्धको खोप',
                  earTagNumber: newVaccine.earTagNumber || `${branding.tagPrefix}000`,
                  animalType: newVaccine.animalType || 'बाख्रा (Goat)',
                  farmerName: newVaccine.farmerName || '',
                  wardNumber: Number(newVaccine.wardNumber) || 1,
                  vaccinatedDateBs: newVaccine.vaccinatedDateBs || getTodayBsNepali(),
                  boosterDueDateBs: newVaccine.boosterDueDateBs || '',
                  batchNumber: newVaccine.batchNumber || 'VAC-B1',
                  technicianName: newVaccine.technicianName || 'खोप प्राविधिक',
                  status: (newVaccine.status as any) || 'सम्पन्न (Completed)'
                };
                addVaccineMutation.mutate(newRecord);
                setShowVaccineModal(false);
                setToastMessage({ type: 'success', text: `इयर ट्याग ${newRecord.earTagNumber} को खोप सफलतापूर्वक दर्ता गरियो!` });
                setNewVaccine({
                  vaccineName: 'पीपीआर (PPR) विरुद्धको खोप',
                  earTagNumber: branding.tagPrefix,
                  animalType: 'बाख्रा (Goat)',
                  farmerName: '',
                  wardNumber: 1,
                  vaccinatedDateBs: getTodayBsNepali(),
                  boosterDueDateBs: '',
                  batchNumber: 'VAC-',
                  technicianName: 'भेटेरिनरी जेटीए',
                  status: 'सम्पन्न (Completed)'
                });
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>खोपको नाम (Vaccine)</label>
                <select
                  value={newVaccine.vaccineName || 'पीपीआर (PPR) विरुद्धको खोप'}
                  onChange={e => setNewVaccine({ ...newVaccine, vaccineName: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }}
                >
                  <option value="पीपीआर (PPR) विरुद्धको खोप">पीपीआर (PPR) विरुद्धको खोप (बाख्रा/भेडा)</option>
                  <option value="खोरेत (FMD) रोग विरुद्धको खोप">खोरेत (FMD) रोग विरुद्धको खोप (गाई/भैंसी/बाख्रा)</option>
                  <option value="रेबिज (Anti-Rabies) खोप अभियान">रेबिज (Anti-Rabies) खोप (कुकुर/बिरालो/चौपाया)</option>
                  <option value="लम्पि स्किन (LSD) विरुद्धको खोप">लम्पि स्किन (LSD) विरुद्धको खोप (गाई/भैंसी)</option>
                  <option value="रानीखेत (Ranikhet / ND) खोप">रानीखेत (Ranikhet / ND) खोप (कुखुरा/हाँस)</option>
                </select>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>कर्ण नम्बर (Ear Tag No.)</label>
                  <input
                    type="text"
                    required
                    placeholder="NP-PKT-81-00214"
                    value={newVaccine.earTagNumber || ''}
                    onChange={e => setNewVaccine({ ...newVaccine, earTagNumber: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontFamily: 'monospace', fontWeight: 800 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>पशुको प्रकार</label>
                  <select
                    value={newVaccine.animalType || 'बाख्रा (Goat)'}
                    onChange={e => setNewVaccine({ ...newVaccine, animalType: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    <option value="बाख्रा (Goat)">🐐 बाख्रा (Goat)</option>
                    <option value="गाई (Cow)">🐄 गाई (Cow)</option>
                    <option value="भैंसी (Buffalo)">🐃 भैंसी (Buffalo)</option>
                    <option value="कुकुर (Canine)">🐕 कुकुर (Canine)</option>
                    <option value="चौँरी / याक">🐂 चौँरी / याक</option>
                    <option value="भेडा (Sheep)">🐑 भेडा (Sheep)</option>
                  </select>
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>कृषकको नाम</label>
                  <input
                    type="text"
                    required
                    placeholder="कृषकको नाम"
                    value={newVaccine.farmerName || ''}
                    onChange={e => setNewVaccine({ ...newVaccine, farmerName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>वडा नं.</label>
                  <select
                    value={newVaccine.wardNumber || 1}
                    onChange={e => setNewVaccine({ ...newVaccine, wardNumber: parseInt(e.target.value) || 1 })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    {getTenantWardNumbers().map(w => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>खोप मिति</label>
                  <input
                    type="text"
                    placeholder="२०८१/०६/१५"
                    value={newVaccine.vaccinatedDateBs || ''}
                    onChange={e => setNewVaccine({ ...newVaccine, vaccinatedDateBs: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>बुस्टर खोप मिति</label>
                  <input
                    type="text"
                    placeholder="२०८२/०६/१५"
                    value={newVaccine.boosterDueDateBs || ''}
                    onChange={e => setNewVaccine({ ...newVaccine, boosterDueDateBs: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>ब्याच नं.</label>
                  <input
                    type="text"
                    placeholder="PPR-B881"
                    value={newVaccine.batchNumber || ''}
                    onChange={e => setNewVaccine({ ...newVaccine, batchNumber: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>खोप लगाउने प्राविधिक / जेटीए</label>
                <input
                  type="text"
                  placeholder="प्राविधिकको नाम"
                  value={newVaccine.technicianName || ''}
                  onChange={e => setNewVaccine({ ...newVaccine, technicianName: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowVaccineModal(false)}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#0284c7', color: '#ffffff', cursor: 'pointer', fontWeight: 800 }}
                >
                  खोप दर्ता सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: Register Clinical Diagnosis (उपचार तथा पुर्जी) */}
      {showDiagnosisModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '600px', width: '100%', padding: '1.75rem', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Stethoscope size={20} className="text-emerald-600" />
                  नयाँ पशु स्वास्थ्य परीक्षण तथा डिजिटल पुर्जी (OPD)
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '2px' }}>
                  रोगको लक्षण, सम्भावित पहिचान र सिफारिस औषधि
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDiagnosisModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newDiagnosis.farmerName || !newDiagnosis.suspectedDisease) return;
                const newRecord: VetDiagnosisRecord = {
                  id: `DX-2081-${Math.floor(100 + Math.random() * 900)}`,
                  farmerName: newDiagnosis.farmerName || '',
                  wardNumber: Number(newDiagnosis.wardNumber) || 1,
                  animalType: newDiagnosis.animalType || 'गाई (Cow)',
                  symptoms: newDiagnosis.symptoms || '',
                  suspectedDisease: newDiagnosis.suspectedDisease || '',
                  prescribedMedicine: newDiagnosis.prescribedMedicine || '',
                  dosageInstructions: newDiagnosis.dosageInstructions || '',
                  doctorTechnician: newDiagnosis.doctorTechnician || 'पशु चिकित्सक',
                  dateBs: newDiagnosis.dateBs || '२०८१/०६/१५',
                  status: (newDiagnosis.status as any) || 'उपचार जारी (Under Treatment)'
                };
                addDiagnosisMutation.mutate(newRecord);
                setShowDiagnosisModal(false);
                setSelectedDiagnosisSlip(newRecord);
                setToastMessage({ type: 'success', text: `उपचार पुर्जी सफलतापूर्वक जारी गरियो!` });
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>कृषकको नाम</label>
                  <input
                    type="text"
                    required
                    placeholder="कृषकको नाम"
                    value={newDiagnosis.farmerName || ''}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, farmerName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>वडा नं.</label>
                  <select
                    value={newDiagnosis.wardNumber || 1}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, wardNumber: parseInt(e.target.value) || 1 })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    {getTenantWardNumbers().map(w => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>पशुको प्रकार</label>
                  <select
                    value={newDiagnosis.animalType || 'गाई (Cow)'}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, animalType: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    <option value="गाई (Cow)">🐄 गाई (Cow)</option>
                    <option value="भैंसी (Buffalo)">🐃 भैंसी (Buffalo)</option>
                    <option value="बाख्रा (Goat)">🐐 बाख्रा (Goat)</option>
                    <option value="चौँरी / याक">🐂 चौँरी / याक</option>
                    <option value="कुखुरा / हाँस">🐔 कुखुरा / हाँस</option>
                    <option value="कुकुर (Canine)">🐕 कुकुर (Canine)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>देखा परेका मुख्य लक्षणहरू (Clinical Symptoms)</label>
                <textarea
                  rows={2}
                  required
                  placeholder="जस्तै: उच्च ज्वरो, थुन कडा भएको, दुध फाटेको, दाना नखाएको..."
                  value={newDiagnosis.symptoms || ''}
                  onChange={e => setNewDiagnosis({ ...newDiagnosis, symptoms: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>सम्भावित रोग निदान (Tentative Diagnosis)</label>
                <input
                  type="text"
                  required
                  placeholder="जस्तै: म्यास्टाइटिस (Mastitis / थुनेलो) वा निमोनिया"
                  value={newDiagnosis.suspectedDisease || ''}
                  onChange={e => setNewDiagnosis({ ...newDiagnosis, suspectedDisease: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 800, color: '#b45309' }}
                />
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>सिफारिस औषधिहरू (Prescribed Rx)</label>
                  <input
                    type="text"
                    required
                    placeholder="जस्तै: अक्सिटेट्रासाइक्लिन + मेक्सिक्याम"
                    value={newDiagnosis.prescribedMedicine || ''}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, prescribedMedicine: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>मात्रा तथा सेवन विधि (Dosage & Route)</label>
                  <input
                    type="text"
                    placeholder="जस्तै: दैनिक १५ मिली ३ दिनसम्म"
                    value={newDiagnosis.dosageInstructions || ''}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, dosageInstructions: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>उपचार गर्ने पशु चिकित्सक / जेटीए</label>
                  <input
                    type="text"
                    value={newDiagnosis.doctorTechnician || ''}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, doctorTechnician: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.35rem' }}>परीक्षण मिति</label>
                  <input
                    type="text"
                    value={newDiagnosis.dateBs || ''}
                    onChange={e => setNewDiagnosis({ ...newDiagnosis, dateBs: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem', paddingTop: '0.85rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowDiagnosisModal(false)}
                  style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#ffffff', cursor: 'pointer', fontWeight: 800 }}
                >
                  पुर्जी जारी गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 8: Printable Clinical Diagnosis & OPD Prescription Slip */}
      {selectedDiagnosisSlip && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '580px', width: '100%', padding: '2rem', backgroundColor: '#ffffff', borderRadius: '20px', boxShadow: '0 30px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Stethoscope size={26} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669' }}>{branding.officeTitle}</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>पशु स्वास्थ्य उपचार पुर्जी (OPD Prescription)</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDiagnosisSlip(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={22} />
              </button>
            </div>

            <div
              id="printable-diagnosis-slip"
              style={{
                borderRadius: '12px',
                border: '2px solid #059669',
                padding: '1.4rem',
                backgroundColor: '#f8fafc',
                fontSize: '0.88rem',
                lineHeight: 1.75,
              }}
            >
              <div style={{ textAlign: 'center', borderBottom: '1.5px solid #cbd5e1', paddingBottom: '0.75rem', marginBottom: '0.85rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b' }}>{branding.province}</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#065f46' }}>{branding.municipalityName}</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#047857' }}>{branding.vetCenterName}</div>
              </div>

              <div className="agri-grid-2" style={{ marginBottom: '0.5rem' }}>
                <div><strong>पुर्जी नं:</strong> {selectedDiagnosisSlip.id}</div>
                <div><strong>मिति:</strong> {selectedDiagnosisSlip.dateBs}</div>
                <div><strong>कृषकको नाम:</strong> {selectedDiagnosisSlip.farmerName}</div>
                <div><strong>स्थान:</strong> वडा नं. {selectedDiagnosisSlip.wardNumber}</div>
                <div><strong>पशुको विवरण:</strong> {selectedDiagnosisSlip.animalType}</div>
                <div><strong>उपचार अवस्था:</strong> <span style={{ color: '#047857', fontWeight: 700 }}>{selectedDiagnosisSlip.status}</span></div>
              </div>

              <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: '0.65rem', marginTop: '0.65rem' }}>
                <div><strong>देखा परेका लक्षण:</strong> {selectedDiagnosisSlip.symptoms}</div>
                <div><strong>रोग निदान (Diagnosis):</strong> <span style={{ color: '#b45309', fontWeight: 800 }}>{selectedDiagnosisSlip.suspectedDisease}</span></div>
              </div>

              <div style={{ borderTop: '1.5px solid #cbd5e1', paddingTop: '0.65rem', marginTop: '0.65rem', backgroundColor: '#f0fdf4', padding: '0.75rem', borderRadius: '8px' }}>
                <div style={{ fontWeight: 900, color: '#065f46', fontSize: '0.95rem', marginBottom: '4px' }}>Rx सिफारिस औषधि तथा प्रयोग विधि:</div>
                <div style={{ fontWeight: 800, color: '#0f172a' }}>💊 {selectedDiagnosisSlip.prescribedMedicine}</div>
                <div style={{ color: '#334155', fontSize: '0.85rem' }}>⏱️ {selectedDiagnosisSlip.dosageInstructions}</div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px dashed #cbd5e1' }}>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>शुल्क: निःशुल्क (पालिका सेवा)</div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ borderBottom: '1px solid #0f172a', width: '140px', height: '30px', marginBottom: '3px' }}></div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800 }}>{selectedDiagnosisSlip.doctorTechnician}</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setSelectedDiagnosisSlip(null)}
                style={{ padding: '0.6rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontWeight: 700 }}
              >
                बन्द
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ padding: '0.6rem 1.4rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#ffffff', cursor: 'pointer', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Printer size={16} /> पुर्जी प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

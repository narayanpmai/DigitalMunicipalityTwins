import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pill, X } from 'lucide-react';
import { sectoralApi } from '../../../api/sectoral';
import type { HealthFacility } from '../../../types/health';
import { getHealthMedCategories, getHealthUnits } from '../healthSettingsStorage';
import { useHealthTenant } from '../healthTenant';

export interface HealthMedicineModalProps {
  isOpen: boolean;
  onClose: () => void;
  safeFacilities: HealthFacility[];
}

export const HealthMedicineModal: React.FC<HealthMedicineModalProps> = ({
  isOpen,
  onClose,
  safeFacilities,
}) => {
  const queryClient = useQueryClient();
  const tenant = useHealthTenant();

  const initialMedicineForm = {
    medicineName: '',
    genericName: '',
    category: 'essential',
    healthFacilityName: tenant.hospitalName,
    wardNumber: 0,
    batchNo: '',
    unit: 'ट्याब्लेट',
    stockQuantity: 0,
    minimumRequiredStock: 0,
    expiryDate: '',
    status: 'sufficient',
  };
  const [medicineFormData, setMedicineFormData] = useState(initialMedicineForm);

  const createMedicineMutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createMedicine(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
      onClose();
      setMedicineFormData(initialMedicineForm);
    },
  });

  if (!isOpen) return null;
  const showMedicineModal = isOpen;

  return (
    <>
      {showMedicineModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.2rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#f0f9ff',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '8px', borderRadius: '8px' }}>
                  <Pill size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    नयाँ औषधि मौज्दात थप्नुहोस् (e-LMIS)
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: '#475569', margin: '2px 0 0 0' }}>
                    स्वास्थ्य चौकीका लागि निःशुल्क औषधि प्रविष्टि
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onClose()}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#475569' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMedicineMutation.mutate(medicineFormData);
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  औषधिको ब्रान्ड / नाम *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: Paracetamol 500mg, Amoxicillin 500mg"
                  className="dt-input"
                  value={medicineFormData.medicineName}
                  onChange={(e) => setMedicineFormData({ ...medicineFormData, medicineName: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    जेनेरिक नाम
                  </label>
                  <input
                    type="text"
                    placeholder="उदा: Paracetamol"
                    className="dt-input"
                    value={medicineFormData.genericName}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, genericName: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    वर्ग (Category)
                  </label>
                  <select
                    className="dt-input"
                    value={medicineFormData.category}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, category: e.target.value })}
                  >
                    {getHealthMedCategories().map((cat) => (
                      <option key={cat.id} value={(cat.name || cat.id || '').toLowerCase()}>
                        {cat.nameNepali}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    स्वास्थ्य संस्था
                  </label>
                  <select
                    className="dt-input"
                    value={medicineFormData.healthFacilityName}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, healthFacilityName: e.target.value })}
                  >
                    {safeFacilities.map((f) => (
                      <option key={f.id} value={f.nameNepali}>
                        {f.nameNepali} (वडा {f.wardNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    एकाइ (Unit)
                  </label>
                  <select
                    className="dt-input"
                    value={medicineFormData.unit}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, unit: e.target.value })}
                  >
                    {getHealthUnits().map((u) => (
                      <option key={u.id} value={u.nameNepali}>
                        {u.nameNepali} ({u.name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    मौज्दात संख्या (Quantity)
                  </label>
                  <input
                    type="number"
                    className="dt-input"
                    value={medicineFormData.stockQuantity}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, stockQuantity: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    म्याद सकिने मिति (Expiry)
                  </label>
                  <input
                    type="text"
                    className="dt-input"
                    placeholder="२०८३/०४/१५"
                    value={medicineFormData.expiryDate}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, expiryDate: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => onClose()}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createMedicineMutation.isPending}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {createMedicineMutation.isPending ? 'बचत हुँदैछ...' : '✓ मौज्दात सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

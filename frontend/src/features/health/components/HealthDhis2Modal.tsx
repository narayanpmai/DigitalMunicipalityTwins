import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { FileCheck2, FileCheck2 as CivicFileCheck2, X } from 'lucide-react';
import { sectoralApi } from '../../../api/sectoral';
import type { HealthFacility } from '../../../types/health';
import { MONTHS_NEPALI } from '../healthDisplay';
import { useHealthTenant } from '../healthTenant';

export interface HealthDhis2ModalProps {
  isOpen: boolean;
  onClose: () => void;
  safeFacilities: HealthFacility[];
  selectedWard: number;
}

export const HealthDhis2Modal: React.FC<HealthDhis2ModalProps> = ({
  isOpen,
  onClose,
  safeFacilities,
  selectedWard,
}) => {
  const queryClient = useQueryClient();
  const tenant = useHealthTenant();
  const [isAutoCalculatingDhis2, setIsAutoCalculatingDhis2] = useState(false);

  const initialDhis2Form = {
    fiscalYear: tenant.activeFiscalYear || '',
    monthNepali: MONTHS_NEPALI[new Date().getMonth() % 12] || '',
    healthFacilityName: tenant.hospitalName,
    wardNumber: 0,
    dhis2OrgUnitId: tenant.dhis2OrgUnitId,
    totalOpdVisits: 0,
    maleOpdVisits: 0,
    femaleOpdVisits: 0,
    emergencyVisits: 0,
    firstAncVisits: 0,
    fourAncProtocolVisits: 0,
    institutionalDeliveries: 0,
    pncVisits: 0,
    fullyImmunizedChildren: 0,
    growthMonitoredChildren: 0,
    diarrheaCases: 0,
    ariPneumoniaCases: 0,
    hypertensionDiabetesCases: 0,
    mentalHealthCases: 0,
    reportedBy: '',
    syncStatus: 'pending',
  };
  const [dhis2FormData, setDhis2FormData] = useState(initialDhis2Form);

  const createDhis2Mutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createDhis2Report(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-reports'] });
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-summary'] });
      onClose();
      setDhis2FormData(initialDhis2Form);
    },
  });

  if (!isOpen) return null;
  const showDhis2Modal = isOpen;

  return (
    <>
      {showDhis2Modal && (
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
              maxWidth: '800px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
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
                backgroundColor: '#fef2f2',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ backgroundColor: '#fee2e2', color: '#dc2626', padding: '8px', borderRadius: '8px' }}>
                  <FileCheck2 size={22} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    नेपाल सरकार DHIS2 / HMIS मासिक स्वास्थ्य प्रतिवेदन प्रविष्टि
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: '#475569', margin: '2px 0 0 0' }}>
                    स्वास्थ्य चौकी तथा प्राथमिक अस्पतालको मासिक सेवा प्रवाह तथ्याङ्क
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
                createDhis2Mutation.mutate(dhis2FormData);
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}
            >
              {/* SECTION 1: FACILITY & PERIOD */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#dc2626', marginBottom: '0.75rem' }}>
                  १. स्वास्थ्य संस्था र प्रतिवेदन अवधि
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                      स्वास्थ्य संस्थाको नाम
                    </label>
                    <select
                      className="dt-input"
                      value={dhis2FormData.healthFacilityName}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, healthFacilityName: e.target.value })}
                    >
                      {safeFacilities.map((f) => (
                        <option key={f.id} value={f.nameNepali}>
                          {f.nameNepali} (वडा {f.wardNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                      महिना (Month)
                    </label>
                    <select
                      className="dt-input"
                      value={dhis2FormData.monthNepali}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, monthNepali: e.target.value })}
                    >
                      {MONTHS_NEPALI.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                      आर्थिक वर्ष
                    </label>
                    <input
                      type="text"
                      className="dt-input"
                      value={dhis2FormData.fiscalYear}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, fiscalYear: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* 1-CLICK DHIS2 INDICATORS AUTO CALCULATOR */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  backgroundColor: '#ecfdf5',
                  borderRadius: '8px',
                  border: '1.5px solid #a7f3d0',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#065f46', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CivicFileCheck2 size={16} color="#059669" />
                    <span>अस्पतालको EHR तथ्याङ्कबाट स्वचालित हिसाब (1-Click Auto Calculate)</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '2px' }}>
                    वास्तविक बिरामी दर्ता, प्रसूति, खोप र ल्याब रेकर्डबाट DHIS2 सूचकहरू स्वतः भर्नुहोस्
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isAutoCalculatingDhis2}
                  onClick={async () => {
                    setIsAutoCalculatingDhis2(true);
                    try {
                      const calculated = await sectoralApi.autoCalculateDhis2Metrics({
                        fiscalYear: dhis2FormData.fiscalYear,
                        month: dhis2FormData.monthNepali,
                        ward: selectedWard,
                      });
                      setDhis2FormData((prev) => ({
                        ...prev,
                        totalOpdVisits: calculated.totalOpdVisits,
                        maleOpdVisits: calculated.maleOpdVisits,
                        femaleOpdVisits: calculated.femaleOpdVisits,
                        emergencyVisits: calculated.emergencyVisits,
                        firstAncVisits: calculated.firstAncVisits,
                        fourAncProtocolVisits: calculated.fourAncProtocolVisits,
                        institutionalDeliveries: calculated.institutionalDeliveries,
                        pncVisits: calculated.pncVisits,
                        fullyImmunizedChildren: calculated.fullyImmunizedChildren,
                        growthMonitoredChildren: calculated.growthMonitoredChildren,
                      }));
                      toast.success('अस्पतालको वास्तविक EHR तथ्याङ्कबाट DHIS2 सूचकहरू सफलतापूर्वक हिसाब गरी भरियो!');
                    } catch (err) {
                      toast.error('स्वचालित हिसाब गर्न सकिएन।');
                    } finally {
                      setIsAutoCalculatingDhis2(false);
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: isAutoCalculatingDhis2 ? 'not-allowed' : 'pointer',
                    opacity: isAutoCalculatingDhis2 ? 0.7 : 1,
                  }}
                >
                  <CivicFileCheck2 size={14} />
                  <span>{isAutoCalculatingDhis2 ? 'हिसाब गर्दै...' : 'स्वचालित हिसाब भर्नुहोस्'}</span>
                </button>
              </div>

              {/* SECTION 2: OPD SERVICES */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.75rem' }}>
                  २. बहिरङ्ग (OPD) तथा आकस्मिक सेवा
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      कुल OPD बिरामी
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.totalOpdVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, totalOpdVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      पुरुष (Male)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.maleOpdVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, maleOpdVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      महिला (Female)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.femaleOpdVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, femaleOpdVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      आकस्मिक (Emergency)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.emergencyVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, emergencyVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: MCH & SAFE MOTHERHOOD */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#15803d', marginBottom: '0.75rem' }}>
                  ३. सुरक्षित मातृत्व तथा प्रजनन स्वास्थ्य (MCH)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      १ पटक गर्भजाँच (1st ANC)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.firstAncVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, firstAncVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      ४ पटक प्रोटोकल जाँच
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.fourAncProtocolVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, fourAncProtocolVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      संस्थागत सुत्केरी
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.institutionalDeliveries}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, institutionalDeliveries: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      पूर्ण खोप बालबालिका
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.fullyImmunizedChildren}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, fullyImmunizedChildren: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: DISEASE SURVEILLANCE */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#b45309', marginBottom: '0.75rem' }}>
                  ४. महामारी तथा सर्भिलेन्स रोगहरू (Disease Surveillance)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      झाडापखाला (Diarrhea)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.diarrheaCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, diarrheaCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      निमोनिया / ARI
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.ariPneumoniaCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, ariPneumoniaCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      उच्च रक्तचाप / मधुमेह
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.hypertensionDiabetesCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, hypertensionDiabetesCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      मानसिक स्वास्थ्य समस्या
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.mentalHealthCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, mentalHealthCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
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
                  disabled={createDhis2Mutation.isPending}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {createDhis2Mutation.isPending ? 'बचत हुँदैछ...' : '✓ प्रतिवेदन प्रविष्टि गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { api } from '../../../api/client';
import { useTenant } from '../../../context/TenantContext';
import { NepaliDatePicker } from '../../../components/common/NepaliDatePicker';
import {
  X,
  QrCode,
  FileSpreadsheet,
  UploadCloud,
  AlertCircle,
  CheckCircle,
  ShieldCheck,
  CreditCard,
  Phone,
  Landmark,
} from 'lucide-react';
import {
  type VitalEvent,
  type Beneficiary,
  BENEFICIARY_CATEGORIES,
  CATEGORY_RATES,
  EVENT_TYPES,
} from '../vitalRegistrationTypes';

interface VitalRegistrationModalsProps {
  palikaName: string;
  palikaOfficeTitle: string;
  showAddBeneficiaryModal: boolean;
  setShowAddBeneficiaryModal: React.Dispatch<React.SetStateAction<boolean>>;
  viewBeneficiary: Beneficiary | null;
  setViewBeneficiary: React.Dispatch<React.SetStateAction<Beneficiary | null>>;
  showUploadModal: boolean;
  setShowUploadModal: React.Dispatch<React.SetStateAction<boolean>>;
  showAddModal: boolean;
  setShowAddModal: React.Dispatch<React.SetStateAction<boolean>>;
  certModalData: VitalEvent | null;
  setCertModalData: React.Dispatch<React.SetStateAction<VitalEvent | null>>;
}

export const VitalRegistrationModals: React.FC<VitalRegistrationModalsProps> = ({
  palikaName,
  palikaOfficeTitle,
  showAddBeneficiaryModal,
  setShowAddBeneficiaryModal,
  viewBeneficiary,
  setViewBeneficiary,
  showUploadModal,
  setShowUploadModal,
  showAddModal,
  setShowAddModal,
  certModalData,
  setCertModalData,
}) => {
  const queryClient = useQueryClient();
  const { settings } = useTenant();
  // Upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Event Form State
  const [formData, setFormData] = useState({
    eventType: 'जन्म दर्ता (Birth Registration)',
    personName: '',
    personNameEn: '',
    eventDateBs: '२०८१-०९-१४',
    eventDateAd: '',
    wardNumber: 1,
    informantName: '',
    informantCitizenshipNo: '',
    fatherOrHusbandName: '',
    motherName: '',
    remarks: '',
  });

  // Beneficiary Form State
  const [benForm, setBenForm] = useState({
    full_name: '',
    full_name_en: '',
    citizenship_or_nid_no: '',
    category: 'जेष्ठ नागरिक (६८ वर्ष माथि)',
    ward_number: 1,
    tole_village: '',
    gender: 'पुरुष',
    date_of_birth_bs: '२०१०-०१-०१',
    contact_phone: '',
    guardian_name: '',
    bank_name: 'नेपाल बैंक लि., भोताङ शाखा',
    bank_account_no: '',
    monthly_allowance_npr: 4000,
    status: 'सक्रिय',
    renewal_date_bs: '२०८१-०४-०१'
  });

  // Create Event Mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/vital-events', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vital-events'] });
      queryClient.invalidateQueries({ queryKey: ['vital-events-stats'] });
      setShowAddModal(false);
      setFormData({
        eventType: 'जन्म दर्ता (Birth Registration)',
        personName: '',
        personNameEn: '',
        eventDateBs: '२०८१-०९-१४',
        eventDateAd: '',
        wardNumber: 1,
        informantName: '',
        informantCitizenshipNo: '',
        fatherOrHusbandName: '',
        motherName: '',
        remarks: '',
      });
    },
  });

  // Create Beneficiary Mutation
  const createBeneficiaryMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/social-security/beneficiaries', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-security-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['social-security-summary'] });
      setShowAddBeneficiaryModal(false);
      setBenForm({
        full_name: '',
        full_name_en: '',
        citizenship_or_nid_no: '',
        category: 'जेष्ठ नागरिक (६८ वर्ष माथि)',
        ward_number: 1,
        tole_village: '',
        gender: 'पुरुष',
        date_of_birth_bs: '२०१०-०१-०१',
        contact_phone: '',
        guardian_name: '',
        bank_name: 'नेपाल बैंक लि., भोताङ शाखा',
        bank_account_no: '',
        monthly_allowance_npr: 4000,
        status: 'सक्रिय',
        renewal_date_bs: '२०८१-०४-०१'
      });
    },
  });

  // Handle SSIS File Upload
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadMsg({ type: 'error', text: 'कृपया पहिले SSIS को .xls वा .htm फाइल छान्नुहोस्।' });
      return;
    }
    setUploadLoading(true);
    setUploadMsg(null);
    try {
      const data = new FormData();
      data.append('file', uploadFile);
      const res: any = await api.post('/vital-events/import-ssis-report', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadMsg({ type: 'success', text: res?.data?.message || 'प्रतिवेदन सफलतापूर्वक आयात गरियो!' });
      queryClient.invalidateQueries({ queryKey: ['ssis-vital-report'] });
      queryClient.invalidateQueries({ queryKey: ['vital-events-stats'] });
      setTimeout(() => {
        setShowUploadModal(false);
        setUploadFile(null);
        setUploadMsg(null);
      }, 1500);
    } catch (err: any) {
      setUploadMsg({
        type: 'error',
        text: err?.response?.data?.detail || 'फाइल आयात गर्दा त्रुटि भयो। कृपया फाइल जाँच गरी पुनः प्रयास गर्नुहोस्।'
      });
    } finally {
      setUploadLoading(false);
    }
  };


  return (
    <>
      {showAddBeneficiaryModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '680px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={22} color="#1e40af" />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>
                  सामाजिक सुरक्षा भत्ता नयाँ लाभग्राही दर्ता
                </h2>
              </div>
              <button
                onClick={() => setShowAddBeneficiaryModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createBeneficiaryMutation.mutate(benForm);
              }}
            >
              {/* Category & Ward */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    भत्ताको प्रकार (Category)*
                  </label>
                  <select
                    value={benForm.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const rate = CATEGORY_RATES[cat] || 4000;
                      setBenForm({ ...benForm, category: cat, monthly_allowance_npr: rate });
                    }}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  >
                    {BENEFICIARY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    वडा नं.*
                  </label>
                  <select
                    value={benForm.ward_number}
                    onChange={(e) => setBenForm({ ...benForm, ward_number: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  >
                    {getTenantWardNumbers().map((w) => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Names */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    लाभग्राहीको पूरा नाम (नेपाली)*
                  </label>
                  <input
                    type="text"
                    required
                    value={benForm.full_name}
                    onChange={(e) => setBenForm({ ...benForm, full_name: e.target.value })}
                    placeholder="जस्तै: बुद्धिमान तामाङ"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Name in English
                  </label>
                  <input
                    type="text"
                    value={benForm.full_name_en}
                    onChange={(e) => setBenForm({ ...benForm, full_name_en: e.target.value })}
                    placeholder="BUDDHIMAN TAMANG"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
              </div>

              {/* Gender, DOB & Citizenship */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    लिङ्ग*
                  </label>
                  <select
                    value={benForm.gender}
                    onChange={(e) => setBenForm({ ...benForm, gender: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  >
                    <option value="पुरुष">पुरुष (Male)</option>
                    <option value="महिला">महिला (Female)</option>
                    <option value="अन्य">अन्य (Other)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    जन्म मिति (वि.सं.)
                  </label>
                  <input
                    type="text"
                    value={benForm.date_of_birth_bs}
                    onChange={(e) => setBenForm({ ...benForm, date_of_birth_bs: e.target.value })}
                    placeholder="२०१०-०१-०१"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    नागरिकता / NID नं.*
                  </label>
                  <input
                    type="text"
                    required
                    value={benForm.citizenship_or_nid_no}
                    onChange={(e) => setBenForm({ ...benForm, citizenship_or_nid_no: e.target.value })}
                    placeholder="२७-०१-७५-००१२४"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
              </div>

              {/* Tole & Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    टोल / गाउँ
                  </label>
                  <input
                    type="text"
                    value={benForm.tole_village}
                    onChange={(e) => setBenForm({ ...benForm, tole_village: e.target.value })}
                    placeholder="जस्तै: भोताङ, बाँसखर्क"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    सम्पर्क फोन
                  </label>
                  <input
                    type="text"
                    value={benForm.contact_phone}
                    onChange={(e) => setBenForm({ ...benForm, contact_phone: e.target.value })}
                    placeholder="९८४१००००००"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
              </div>

              {/* Bank Details & Monthly Rate */}
              <div style={{
                background: '#f8fafc',
                padding: '1rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                marginBottom: '1.25rem'
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f766e', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Landmark size={16} /> बैंक तथा भुक्तानी विवरण
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      बैंकको नाम
                    </label>
                    <input
                      type="text"
                      value={benForm.bank_name}
                      onChange={(e) => setBenForm({ ...benForm, bank_name: e.target.value })}
                      placeholder="नेपाल बैंक लि."
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      बैंक खाता नम्बर
                    </label>
                    <input
                      type="text"
                      value={benForm.bank_account_no}
                      onChange={(e) => setBenForm({ ...benForm, bank_account_no: e.target.value })}
                      placeholder="०४५०१२३४५६७००१"
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      मासिक भत्ता रकम (रु.)
                    </label>
                    <input
                      type="number"
                      value={benForm.monthly_allowance_npr}
                      onChange={(e) => setBenForm({ ...benForm, monthly_allowance_npr: Number(e.target.value) })}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none', fontWeight: 700, color: '#0f766e' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddBeneficiaryModal(false)}
                  style={{ padding: '0.6rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer' }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  disabled={createBeneficiaryMutation.isPending}
                  style={{ padding: '0.6rem 1.5rem', background: '#1e40af', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
                >
                  {createBeneficiaryMutation.isPending ? 'दर्ता हुँदैछ...' : 'लाभग्राही दर्ता गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: BENEFICIARY DETAIL CARD (लाभग्राही परिचय कार्ड) */}
      {/* ============================================================== */}
      {viewBeneficiary && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '540px',
            padding: '1.5rem',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ShieldCheck size={20} color="#1e40af" />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1e40af' }}>
                  सामाजिक सुरक्षा भत्ता लाभग्राही परिचय पत्र
                </h3>
              </div>
              <button
                onClick={() => setViewBeneficiary(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{
              border: '2px solid #1e40af',
              borderRadius: '12px',
              padding: '1.25rem',
              background: '#f8fafc',
              position: 'relative'
            }}>
              <div style={{ textAlign: 'center', borderBottom: '1px solid #bfdbfe', paddingBottom: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.8rem', color: '#dc2626', fontWeight: 700 }}>नेपाल सरकार</div>
                <div style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: 700 }}>गृह मन्त्रालय, राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग</div>
                <div style={{ fontSize: '1rem', color: '#1e40af', fontWeight: 800, marginTop: '0.15rem' }}>
                  {palikaName} · {palikaOfficeTitle}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>वडा नं. {viewBeneficiary.ward_number} कार्यालय{settings?.district ? `, ${settings.district}` : ''}</div>
                <div style={{
                  display: 'inline-block',
                  background: '#1e40af',
                  color: '#fff',
                  padding: '0.2rem 0.75rem',
                  borderRadius: '12px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginTop: '0.4rem'
                }}>
                  {viewBeneficiary.category}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '1rem' }}>
                <div style={{ fontSize: '0.85rem', lineHeight: '1.65' }}>
                  <div><strong>लाभग्राही नं:</strong> <span style={{ color: '#1e40af', fontWeight: 800 }}>{viewBeneficiary.beneficiary_id}</span></div>
                  <div><strong>नाम:</strong> <span style={{ fontWeight: 700 }}>{viewBeneficiary.full_name}</span> {viewBeneficiary.full_name_en && `(${viewBeneficiary.full_name_en})`}</div>
                  <div><strong>नागरिकता / NID:</strong> {viewBeneficiary.citizenship_or_nid_no || '-'}</div>
                  <div><strong>ठेगाना:</strong> वडा नं. {viewBeneficiary.ward_number}, {viewBeneficiary.tole_village || palikaName}</div>
                  <div><strong>बैंकको नाम:</strong> {viewBeneficiary.bank_name || '-'}</div>
                  <div><strong>खाता नम्बर:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{viewBeneficiary.bank_account_no || '-'}</span></div>
                  <div><strong>मासिक भत्ता:</strong> <span style={{ color: '#0f766e', fontWeight: 800 }}>रु. {(viewBeneficiary.monthly_allowance_npr || 0).toLocaleString('ne-NP')}</span> (त्रैमासिक रु. {((viewBeneficiary.monthly_allowance_npr || 0) * 3).toLocaleString('ne-NP')})</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '0.5rem' }}>
                  <QrCode size={70} color="#1e40af" />
                  <span style={{ fontSize: '0.62rem', color: '#64748b', marginTop: '0.25rem', textAlign: 'center' }}>SSIS QR प्रमाणीकरण</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px dashed #bfdbfe' }}>
                <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                  अवस्था: <strong style={{ color: '#15803d' }}>{viewBeneficiary.status}</strong> | आ.व. {viewBeneficiary.fiscal_year || '२०८१/०८२'}
                </div>
                <div style={{ textAlign: 'center', fontSize: '0.75rem' }}>
                  <div style={{ borderBottom: '1px solid #64748b', width: '110px', marginBottom: '0.2rem' }}></div>
                  पञ्जीकाधिकारी (वडा सचिव)
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => setViewBeneficiary(null)}
                style={{ padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                onClick={() => window.print()}
                style={{ padding: '0.5rem 1.25rem', background: '#1e40af', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
              >
                प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: UPLOAD SSIS FILE (घटना दर्ता एक्सेल आयात) */}
      {/* ============================================================== */}
      {showUploadModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '540px',
            padding: '1.75rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UploadCloud size={22} color="#0f766e" />
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>
                  SSIS घटना दर्ता प्रतिवेदन आयात (Import)
                </h2>
              </div>
              <button
                onClick={() => { setShowUploadModal(false); setUploadMsg(null); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit}>
              <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.5, marginTop: 0 }}>
                DoNIDCR / SSIS प्रणालीबाट डाउनलोड गरिएको <strong>GenderEventAndEventRegristrationReportParam (.xls)</strong> वा सम्बन्धित फाइल छान्नुहोस्। प्रणालीले स्वतः वडागत तथ्याङ्क अद्यावधिक गर्नेछ।
              </p>

              <div style={{
                border: '2px dashed #0f766e',
                borderRadius: '12px',
                padding: '2rem 1.5rem',
                textAlign: 'center',
                background: '#f0fdfa',
                marginBottom: '1.25rem',
                cursor: 'pointer'
              }}>
                <FileSpreadsheet size={40} color="#0f766e" style={{ margin: '0 auto 0.75rem' }} />
                <label style={{ display: 'block', cursor: 'pointer' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f766e' }}>
                    {uploadFile ? uploadFile.name : 'कम्प्युटरबाट .xls / .xlsx फाइल छान्नुहोस्'}
                  </span>
                  <input
                    type="file"
                    accept=".xls,.xlsx,.htm,.html"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setUploadFile(e.target.files[0]);
                        setUploadMsg(null);
                      }
                    }}
                    style={{ display: 'none' }}
                  />
                </label>
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '0.35rem' }}>
                  समर्थित ढाँचा: .xls, .xlsx, .htm (SSIS Reports)
                </span>
              </div>

              {uploadMsg && (
                <div style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: uploadMsg.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  color: uploadMsg.type === 'success' ? '#047857' : '#b91c1c',
                  border: `1px solid ${uploadMsg.type === 'success' ? '#a7f3d0' : '#fecaca'}`
                }}>
                  {uploadMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  <span>{uploadMsg.text}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  disabled={uploadLoading || !uploadFile}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: uploadLoading ? '#94a3b8' : '#0f766e',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    cursor: uploadLoading ? 'not-allowed' : 'pointer',
                    fontWeight: 700,
                    fontSize: '0.85rem'
                  }}
                >
                  {uploadLoading ? 'अपलोड हुँदैछ...' : 'आयात गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: ADD EVENT (व्यक्तिगत घटना दर्ता) */}
      {/* ============================================================== */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '620px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.5rem',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: '#1e293b' }}>
                नयाँ व्यक्तिगत घटना दर्ता (DoNIDCR फाराम)
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate(formData);
              }}
            >
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  घटनाको प्रकार*
                </label>
                <select
                  value={formData.eventType}
                  onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    व्यक्तिको नाम (नेपाली)*
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.personName}
                    onChange={(e) => setFormData({ ...formData, personName: e.target.value })}
                    placeholder="जस्तै: दावा तामाङ"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Name in English
                  </label>
                  <input
                    type="text"
                    value={formData.personNameEn}
                    onChange={(e) => setFormData({ ...formData, personNameEn: e.target.value })}
                    placeholder="DAWA TAMANG"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <NepaliDatePicker
                  label="घटना मिति (वि.सं.)"
                  required
                  value={formData.eventDateBs}
                  onChange={(bsDate, adDate) => setFormData({ ...formData, eventDateBs: bsDate, eventDateAd: adDate || '' })}
                  placeholder="उदा: २०८१-०९-१४"
                />
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    वडा नं.*
                  </label>
                  <select
                    value={formData.wardNumber}
                    onChange={(e) => setFormData({ ...formData, wardNumber: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  >
                    {getTenantWardNumbers().map((w) => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    बाबु / पतिको नाम
                  </label>
                  <input
                    type="text"
                    value={formData.fatherOrHusbandName}
                    onChange={(e) => setFormData({ ...formData, fatherOrHusbandName: e.target.value })}
                    placeholder="जस्तै: प्रेम बहादुर तामाङ"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    आमाको नाम
                  </label>
                  <input
                    type="text"
                    value={formData.motherName}
                    onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                    placeholder="जस्तै: फुर्वा माया तामाङ"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    सूचना दिने व्यक्ति (सूचक)*
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.informantName}
                    onChange={(e) => setFormData({ ...formData, informantName: e.target.value })}
                    placeholder="जस्तै: प्रेम बहादुर तामाङ (बाबु)"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    सूचकको नागरिकता नं
                  </label>
                  <input
                    type="text"
                    value={formData.informantCitizenshipNo}
                    onChange={(e) => setFormData({ ...formData, informantCitizenshipNo: e.target.value })}
                    placeholder="२३-०१-७२-०३४२१"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1.5px solid #cbd5e1', outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{ padding: '0.6rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  style={{ padding: '0.6rem 1.5rem', background: '#0f766e', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
                >
                  {createMutation.isPending ? 'दर्ता हुँदैछ...' : 'घटना दर्ता गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: VITAL EVENT CERTIFICATE (प्रमाणपत्र) */}
      {/* ============================================================== */}
      {certModalData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '560px',
            padding: '1.5rem',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0369a1' }}>
                व्यक्तिगत घटना दर्ता प्रमाणपत्र (DoNIDCR ढाँचा)
              </h3>
              <button
                onClick={() => setCertModalData(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{
              border: '2px solid #0284c7',
              borderRadius: '10px',
              padding: '1.25rem',
              background: '#f8fafc',
              position: 'relative'
            }}>
              <div style={{ textAlign: 'center', borderBottom: '1px solid #bae6fd', paddingBottom: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.8rem', color: '#dc2626', fontWeight: 700 }}>नेपाल सरकार</div>
                <div style={{ fontSize: '0.8rem', color: '#1e293b', fontWeight: 600 }}>गृह मन्त्रालय, राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग</div>
                <div style={{ fontSize: '1rem', color: '#0369a1', fontWeight: 700, marginTop: '0.2rem' }}>
                  {palikaName} · {palikaOfficeTitle}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569' }}>वडा नं. {certModalData.wardNumber} को कार्यालय</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#047857', marginTop: '0.25rem' }}>
                  {certModalData.eventType} प्रमाणपत्र
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '1rem' }}>
                <div style={{ fontSize: '0.85rem', lineHeight: '1.6' }}>
                  <div><strong>दर्ता नम्बर:</strong> <span style={{ color: '#0284c7', fontWeight: 700 }}>{certModalData.registrationNumber}</span></div>
                  <div><strong>सम्बन्धित व्यक्ति:</strong> {certModalData.personName}</div>
                  {certModalData.personNameEn && <div><strong>Name in English:</strong> {certModalData.personNameEn}</div>}
                  <div><strong>घटना मिति:</strong> {certModalData.eventDateBs}</div>
                  <div><strong>वडा नं:</strong> {certModalData.wardNumber}</div>
                  {certModalData.fatherOrHusbandName && <div><strong>बाबु / पतिको नाम:</strong> {certModalData.fatherOrHusbandName}</div>}
                  {certModalData.motherName && <div><strong>आमाको नाम:</strong> {certModalData.motherName}</div>}
                  <div><strong>सूचकको नाम:</strong> {certModalData.informantName}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', border: '1px solid #bae6fd', borderRadius: '8px', padding: '0.5rem' }}>
                  <QrCode size={64} color="#0284c7" />
                  <span style={{ fontSize: '0.65rem', color: '#475569', marginTop: '0.25rem', textAlign: 'center' }}>DoNIDCR प्रमाणीकरण</span>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px dashed #bae6fd' }}>
                <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                  अवस्था: <strong style={{ color: '#047857' }}>प्रमाणपत्र जारी (Issued)</strong>
                </div>
                <div style={{ textAlign: 'center', fontSize: '0.75rem' }}>
                  <div style={{ borderBottom: '1px solid #64748b', width: '120px', marginBottom: '0.2rem' }}></div>
                  स्थानीय पञ्जीकाधिकारी (वडा सचिव)
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => setCertModalData(null)}
                style={{ padding: '0.5rem 1rem', background: '#f1f5f9', border: '1.5px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                onClick={() => window.print()}
                style={{ padding: '0.5rem 1.25rem', background: '#0284c7', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer', fontWeight: 600 }}
              >
                प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

export default VitalRegistrationModals;

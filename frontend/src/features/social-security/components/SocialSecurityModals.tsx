import React, { useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useTenant } from '@/context/TenantContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Printer,
  X,
  QrCode,
} from 'lucide-react';
import { NepaliDatePicker } from '../../../components/common/NepaliDatePicker';
import {
  socialSecurityApi,
  Beneficiary,
  QuarterlyPayroll,
  LifeVerificationRecord,
  CATEGORY_RATES,
} from '../../../api/social-security';

export interface SocialSecurityModalsProps {
  beneficiaries: Beneficiary[];
  showAddModal: boolean;
  onCloseAddModal: () => void;
  cardModalData: Beneficiary | null;
  onCloseCardModal: () => void;
  payrollModalData: QuarterlyPayroll | null;
  onClosePayrollModal: () => void;
  showLifeVerifModal: boolean;
  onCloseLifeVerifModal: () => void;
  detailModalData: Beneficiary | null;
  onCloseDetailModal: () => void;
  onOpenCardFromDetail: (b: Beneficiary) => void;
}

export const SocialSecurityModals: React.FC<SocialSecurityModalsProps> = ({
  beneficiaries,
  showAddModal,
  onCloseAddModal,
  cardModalData,
  onCloseCardModal,
  payrollModalData,
  onClosePayrollModal,
  showLifeVerifModal,
  onCloseLifeVerifModal,
  detailModalData,
  onCloseDetailModal,
  onOpenCardFromDetail,
}) => {
  const queryClient = useQueryClient();
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const officeTitle = settings?.office_title || 'गाउँ/नगर कार्यपालिकाको कार्यालय';
  const defaultBranch = settings?.headquarters ? `${settings.headquarters} शाखा` : 'स्थानीय शाखा';

  const [formData, setFormData] = useState({
    fullName: '',
    fullNameEn: '',
    citizenshipNo: '',
    nationalIdNo: '',
    gender: 'महिला',
    dateOfBirthBs: '',
    wardNumber: 1,
    tole: '',
    phone: '',
    category: 'जेष्ठ नागरिक (६८ वर्ष माथि)',
    bankName: 'राष्ट्रिय वाणिज्य बैंक लि.',
    bankAccountNumber: '',
    bankBranch: defaultBranch,
    guardianName: '',
    guardianPhone: '',
  });

  const [lifeVerifForm, setLifeVerifForm] = useState({
    beneficiaryId: '',
    verificationMethod: 'बायोमेट्रिक (Biometric)' as LifeVerificationRecord['verificationMethod'],
    verifiedByOfficer: 'सुरेन्द्र श्रेष्ठ (वडा सचिव)',
    remarks: 'भौतिक तथा बायोमेट्रिक रुजु गरी चालु आव नवीकरण स्वीकृत गरियो।',
    biometricMatched: true,
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => socialSecurityApi.createBeneficiary(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['ssis-summary'] });
      onCloseAddModal();
      setFormData({
        fullName: '',
        fullNameEn: '',
        citizenshipNo: '',
        nationalIdNo: '',
        gender: 'महिला',
        dateOfBirthBs: '',
        wardNumber: 1,
        tole: '',
        phone: '',
        category: 'जेष्ठ नागरिक (६८ वर्ष माथि)',
        bankName: 'राष्ट्रिय वाणिज्य बैंक लि.',
        bankAccountNumber: '',
        bankBranch: 'थाङपालधाप शाखा',
        guardianName: '',
        guardianPhone: '',
      });
      toast.success('नयाँ सामाजिक सुरक्षा लाभग्राही सफलतापूर्वक दर्ता गरियो!');
    },
  });

  const lifeVerifMutation = useMutation({
    mutationFn: (data: typeof lifeVerifForm) => {
      const b = beneficiaries.find(
        (x) => x.beneficiaryId === data.beneficiaryId || x.id === data.beneficiaryId
      );
      return socialSecurityApi.recordLifeVerification({
        beneficiaryId: b?.beneficiaryId || data.beneficiaryId,
        fullName: b?.fullName || '',
        wardNumber: b?.wardNumber || 1,
        category: b?.category || '',
        verificationMethod: data.verificationMethod,
        verifiedByOfficer: data.verifiedByOfficer,
        remarks: data.remarks,
        biometricMatched: data.biometricMatched,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis-life-verifications'] });
      queryClient.invalidateQueries({ queryKey: ['ssis-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['ssis-summary'] });
      onCloseLifeVerifModal();
      toast.success('जीवन प्रमाणीकरण अभिलेख सफलतापूर्वक सुरक्षित भयो!');
    },
  });

  return (
    <>
      {/* MODAL 1: ADD BENEFICIARY */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '720px',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.25rem',
                borderBottom: '1.5px solid #f1f5f9',
                paddingBottom: '0.85rem',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: 800, margin: 0, color: '#1e3a8a' }}>
                  नयाँ सामाजिक सुरक्षा लाभग्राही दर्ता फारम
                </h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  गृह मन्त्रालय, राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग (DoNIDCR) मानक अनुरुप
                </p>
              </div>
              <button
                onClick={() => onCloseAddModal()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={22} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate(formData);
              }}
            >
              {/* Row 1: Full Names */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    लाभग्राहीको पूरा नाम (नेपालीमा)*
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="उदा: सुर्य बहादुर तामाङ"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    Full Name (English in BLOCK)*
                  </label>
                  <input
                    type="text"
                    value={formData.fullNameEn}
                    onChange={(e) => setFormData({ ...formData, fullNameEn: e.target.value.toUpperCase() })}
                    placeholder="SURYA BAHADUR TAMANG"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
              </div>

              {/* Row 2: Category */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                  भत्ताको वर्ग (Social Security Category)*
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    outline: 'none',
                    fontSize: '0.875rem',
                    background: '#fff',
                    fontWeight: 600,
                    color: '#1e3a8a',
                  }}
                >
                  {Object.keys(CATEGORY_RATES).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat} — (मासिक दर: रु. {CATEGORY_RATES[cat].toLocaleString('ne-NP')} | त्रैमासिक: रु.{' '}
                      {(CATEGORY_RATES[cat] * 3).toLocaleString('ne-NP')})
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 3: Citizenship, NID, Gender */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    नागरिकता / जन्म दर्ता नं.*
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.citizenshipNo}
                    onChange={(e) => setFormData({ ...formData, citizenshipNo: e.target.value })}
                    placeholder="२३-०१-७५-००१२३"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    राष्ट्रिय परिचयपत्र नं. (NID)
                  </label>
                  <input
                    type="text"
                    value={formData.nationalIdNo}
                    onChange={(e) => setFormData({ ...formData, nationalIdNo: e.target.value })}
                    placeholder="उदा: NID-98214401"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    लिङ्ग (Gender)*
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                      background: '#fff',
                    }}
                  >
                    <option value="महिला">महिला (Female)</option>
                    <option value="पुरुष">पुरुष (Male)</option>
                    <option value="अन्य">अन्य (Other)</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Ward, Tole, DOB BS */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    वडा नं.*
                  </label>
                  <select
                    value={formData.wardNumber}
                    onChange={(e) => setFormData({ ...formData, wardNumber: Number(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                      background: '#fff',
                    }}
                  >
                    {getTenantWardNumbers().map((w) => (
                      <option key={w} value={w}>
                        वडा नं. {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    गाउँ / टोलको नाम
                  </label>
                  <input
                    type="text"
                    value={formData.tole}
                    onChange={(e) => setFormData({ ...formData, tole: e.target.value })}
                    placeholder="उदा: थाङपालकोट"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <NepaliDatePicker
                  label="जन्म मिति (वि.सं.)*"
                  value={formData.dateOfBirthBs}
                  onChange={(bs) => setFormData({ ...formData, dateOfBirthBs: bs })}
                  placeholder="२०१२-०२-१४"
                />
              </div>

              {/* Row 5: Bank details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    बैंकको नाम*
                  </label>
                  <input
                    type="text"
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    placeholder="राष्ट्रिय वाणिज्य बैंक लि."
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    बैंक खाता नम्बर*
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.bankAccountNumber}
                    onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                    placeholder="१०९०१०००१२३४"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    शाखा (Branch)
                  </label>
                  <input
                    type="text"
                    value={formData.bankBranch}
                    onChange={(e) => setFormData({ ...formData, bankBranch: e.target.value })}
                    placeholder="थाङपालधाप शाखा"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
              </div>

              {/* Row 6: Guardian Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    संरक्षक / हकवालाको नाम (लागू हुने भएमा)
                  </label>
                  <input
                    type="text"
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    placeholder="उदा: दावा शेर्पा (छोरा)"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                    सम्पर्क फोन नम्बर
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="९८४१००००००"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      borderRadius: '8px',
                      border: '1.5px solid #cbd5e1',
                      outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  borderTop: '1.5px solid #f1f5f9',
                  paddingTop: '1rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => onCloseAddModal()}
                  style={{
                    padding: '0.65rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '8px',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  style={{
                    padding: '0.65rem 1.75rem',
                    background: '#10b981',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {createMutation.isPending ? 'दर्ता हुँदैछ...' : 'लाभग्राही दर्ता सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SMART IDENTITY CARD PRINT */}
      {cardModalData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '560px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#1e3a8a' }}>
                सामाजिक सुरक्षा डिजिटल परिचयपत्र (DoNIDCR मानक)
              </h3>
              <button
                onClick={() => onCloseCardModal()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Printable ID Container */}
            <div
              id="ssis-id-card-printable"
              style={{
                border: '2px solid #1e3a8a',
                borderRadius: '12px',
                padding: '1.25rem',
                background: 'linear-gradient(180deg, #ffffff 0%, #f0f7ff 100%)',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                position: 'relative',
              }}
            >
              {/* Card Header */}
              <div
                style={{
                  textAlign: 'center',
                  borderBottom: '2px solid #1e3a8a',
                  paddingBottom: '0.65rem',
                  marginBottom: '0.85rem',
                }}
              >
                <div style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 800, letterSpacing: '0.05em' }}>
                  नेपाल सरकार | गृह मन्त्रालय
                </div>
                <div style={{ fontSize: '0.8rem', color: '#1e293b', fontWeight: 700 }}>
                  राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग
                </div>
                <div style={{ fontSize: '1.05rem', color: '#1e3a8a', fontWeight: 800, marginTop: '0.15rem' }}>
                  {palikaName} — {officeTitle}
                </div>
                <div
                  style={{
                    display: 'inline-block',
                    background: '#1e3a8a',
                    color: '#fff',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '0.15rem 0.75rem',
                    borderRadius: '12px',
                    marginTop: '0.35rem',
                  }}
                >
                  सामाजिक सुरक्षा परिचयपत्र (SSIS SMART CARD)
                </div>
              </div>

              {/* Card Body */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '1rem' }}>
                <div style={{ fontSize: '0.85rem', lineHeight: '1.7', color: '#1e293b' }}>
                  <div>
                    <strong>संकेत नं (ID):</strong>{' '}
                    <span style={{ color: '#1e40af', fontWeight: 800 }}>{cardModalData.beneficiaryId}</span>
                  </div>
                  <div>
                    <strong>लाभग्राही:</strong> {cardModalData.fullName}
                  </div>
                  {cardModalData.fullNameEn && (
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{cardModalData.fullNameEn}</div>
                  )}
                  <div>
                    <strong>भत्ताको वर्ग:</strong> <span style={{ color: '#0369a1', fontWeight: 700 }}>{cardModalData.category}</span>
                  </div>
                  <div>
                    <strong>नागरिकता / जन्म दर्ता नं:</strong> {cardModalData.citizenshipNo}
                  </div>
                  <div>
                    <strong>ठेगाना:</strong> वडा नं. {cardModalData.wardNumber}, {cardModalData.tole || palikaName}
                  </div>
                  <div>
                    <strong>बैंक तथा खाता नं:</strong> {cardModalData.bankName} -{' '}
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{cardModalData.bankAccountNumber}</span>
                  </div>
                  <div>
                    <strong>त्रैमासिक दर:</strong>{' '}
                    <span style={{ color: '#047857', fontWeight: 800 }}>
                      रु. {Number(cardModalData.quarterlyAllowanceNPR || cardModalData.monthlyAllowanceNPR * 3).toLocaleString('ne-NP')}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#fff',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '10px',
                    padding: '0.5rem',
                  }}
                >
                  <QrCode size={70} color="#1e3a8a" />
                  <span style={{ fontSize: '0.625rem', color: '#64748b', marginTop: '0.25rem', textAlign: 'center', fontWeight: 600 }}>
                    DoNIDCR QR
                  </span>
                </div>
              </div>

              {/* Card Footer */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  marginTop: '1rem',
                  paddingTop: '0.65rem',
                  borderTop: '1px dashed #cbd5e1',
                  fontSize: '0.75rem',
                }}
              >
                <div>
                  जारी मिति: चालु आव {cardModalData.fiscalYear || '२०८१/०८२'}<br />
                  अवस्था: <strong style={{ color: '#047857' }}>{cardModalData.status || 'सक्रिय'}</strong>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ borderBottom: '1px solid #475569', width: '120px', marginBottom: '0.2rem' }} />
                  वडा सचिव / पञ्जीकाधिकारी
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => onCloseCardModal()}
                style={{
                  padding: '0.55rem 1.25rem',
                  background: '#f1f5f9',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#475569',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                onClick={() => window.print()}
                style={{
                  padding: '0.55rem 1.5rem',
                  background: '#2563eb',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                प्रिन्ट गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: OFFICIAL BANK ADVICE & PAYROLL SHEET */}
      {payrollModalData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '850px',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '2rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a' }}>
                आधिकारिक बैंक निकासा आदेश तथा भरपाई सिट (Bank Advice Slip)
              </h3>
              <button
                onClick={() => onClosePayrollModal()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Official Sheet Container */}
            <div
              id="bank-advice-sheet"
              style={{
                border: '1.5px solid #cbd5e1',
                padding: '2rem',
                borderRadius: '8px',
                background: '#fff',
                color: '#0f172a',
              }}
            >
              {/* Header Letterhead */}
              <div style={{ textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.85rem', color: '#dc2626', fontWeight: 800 }}>नेपाल सरकार</div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>गृह मन्त्रालय, राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#1e3a8a', margin: '0.2rem 0' }}>
                  पाँचपोखरी थाङपाल गाउँ कार्यपालिकाको कार्यालय
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>थाङपालधाप, सिन्धुपाल्चोक, बागमती प्रदेश</div>
                <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: '0.2rem' }}>
                  सामाजिक सुरक्षा तथा व्यक्तिगत घटना दर्ता शाखा
                </div>
              </div>

              {/* Meta Info */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                <div>
                  <strong>पत्र संख्या:</strong> २०८१/०८२<br />
                  <strong>चलानी नं:</strong> {payrollModalData.adviceLetterNo}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong>मिति:</strong> {payrollModalData.disbursementDateBs} वि.सं.<br />
                  <strong>किस्ता:</strong> {payrollModalData.quarter}
                </div>
              </div>

              {/* Bank Recipient */}
              <div style={{ fontSize: '0.9rem', marginBottom: '1rem', lineHeight: '1.6' }}>
                <strong>श्री शाखा प्रबन्धक ज्यू,</strong><br />
                {payrollModalData.bankName}, {payrollModalData.bankBranch}, सिन्धुपाल्चोक।
              </div>

              <div style={{ textAlign: 'center', fontSize: '1rem', fontWeight: 800, margin: '1rem 0', textDecoration: 'underline' }}>
                विषय: सामाजिक सुरक्षा भत्ता रकम प्रत्यक्ष बैंक खाता (DBT) मा जम्मा गरिदिने सम्बन्धमा।
              </div>

              <p style={{ fontSize: '0.875rem', lineHeight: '1.7', textAlign: 'justify' }}>
                प्रस्तुत विषयमा पाँचपोखरी थाङपाल गाउँपालिका अन्तर्गत आर्थिक वर्ष <strong>{payrollModalData.fiscalYear}</strong> को{' '}
                <strong>{payrollModalData.quarter}</strong> को सामाजिक सुरक्षा भत्ता बापत यस गाउँपालिकाका ८ वटै वडाका जम्मा{' '}
                <strong>{payrollModalData.totalBeneficiaries.toLocaleString('ne-NP')}</strong> जना योग्य लाभग्राहीहरूको तपसिल बमोजिमको कुल रकम{' '}
                <strong>रु. {payrollModalData.totalAmountNPR.toLocaleString('ne-NP')}</strong> (अक्षरेपी: {payrollModalData.totalAmountNPR.toLocaleString('ne-NP')} मात्र)
                यस कार्यालयको सामाजिक सुरक्षा भत्ता खाताबाट सम्बन्धित लाभग्राहीहरूको व्यक्तिगत बैंक खातामा दाखिला/जम्मा गरी सोको प्रतिवेदन उपलब्ध गराइदिनुहुन अनुरोध छ।
              </p>

              {/* Ward-wise Summary Table */}
              <div style={{ margin: '1.25rem 0' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.5rem', color: '#1e3a8a' }}>
                  तपसिल: वडागत लाभग्राही संख्या तथा निकासा रकम सारांश
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', border: '1px solid #cbd5e1' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                      <th style={{ padding: '0.5rem', border: '1px solid #cbd5e1' }}>क्र.सं.</th>
                      <th style={{ padding: '0.5rem', border: '1px solid #cbd5e1' }}>वडा नम्बर</th>
                      <th style={{ padding: '0.5rem', border: '1px solid #cbd5e1', textAlign: 'right' }}>लाभग्राही संख्या</th>
                      <th style={{ padding: '0.5rem', border: '1px solid #cbd5e1', textAlign: 'right' }}>निकासा रकम (रु.)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollModalData.wardWiseSummary.map((ws, idx) => (
                      <tr key={ws.wardNumber}>
                        <td style={{ padding: '0.45rem', border: '1px solid #cbd5e1', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '0.45rem', border: '1px solid #cbd5e1' }}>वडा नं. {ws.wardNumber}</td>
                        <td style={{ padding: '0.45rem', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                          {ws.beneficiaryCount.toLocaleString('ne-NP')}
                        </td>
                        <td style={{ padding: '0.45rem', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600 }}>
                          रु. {ws.amountNPR.toLocaleString('ne-NP')}
                        </td>
                      </tr>
                    ))}
                    <tr style={{ background: '#f8fafc', fontWeight: 800 }}>
                      <td colSpan={2} style={{ padding: '0.5rem', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                        जम्मा कुल योग (Total)
                      </td>
                      <td style={{ padding: '0.5rem', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                        {payrollModalData.totalBeneficiaries.toLocaleString('ne-NP')} जना
                      </td>
                      <td style={{ padding: '0.5rem', border: '1px solid #cbd5e1', textAlign: 'right', color: '#047857' }}>
                        रु. {payrollModalData.totalAmountNPR.toLocaleString('ne-NP')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Signoff Authorities */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginTop: '2.5rem', textAlign: 'center', fontSize: '0.825rem' }}>
                <div>
                  <div style={{ borderBottom: '1px solid #64748b', height: '40px', marginBottom: '0.4rem' }} />
                  <strong>पेश गर्ने (शाखा प्रमुख)</strong><br />
                  सामाजिक सुरक्षा तथा पञ्जीकरण शाखा
                </div>
                <div>
                  <div style={{ borderBottom: '1px solid #64748b', height: '40px', marginBottom: '0.4rem' }} />
                  <strong>जाँच गर्ने (लेखा अधिकृत)</strong><br />
                  आर्थिक प्रशासन शाखा
                </div>
                <div>
                  <div style={{ borderBottom: '1px solid #64748b', height: '40px', marginBottom: '0.4rem' }} />
                  <strong>सदर गर्ने (प्र.प्र.अ.)</strong><br />
                  प्रमुख प्रशासकीय अधिकृत
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => onClosePayrollModal()}
                style={{
                  padding: '0.6rem 1.25rem',
                  background: '#f1f5f9',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#475569',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                onClick={() => window.print()}
                style={{
                  padding: '0.6rem 1.5rem',
                  background: '#1e3a8a',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Printer size={16} /> बैंक निकासा आदेश प्रिन्ट
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: LIFE VERIFICATION RECORD */}
      {showLifeVerifModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '600px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a' }}>
                  वार्षिक जीवन प्रमाणीकरण दर्ता (Life Verification)
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  साउन-भदौ म्याद नवीकरण तथा बायोमेट्रिक औंठाछाप रुजु
                </p>
              </div>
              <button
                onClick={() => onCloseLifeVerifModal()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                lifeVerifMutation.mutate(lifeVerifForm);
              }}
            >
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                  प्रमाणीकरण गरिने लाभग्राही छान्नुहोस्*
                </label>
                <select
                  required
                  value={lifeVerifForm.beneficiaryId}
                  onChange={(e) => setLifeVerifForm({ ...lifeVerifForm, beneficiaryId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    outline: 'none',
                    fontSize: '0.875rem',
                    background: '#fff',
                  }}
                >
                  <option value="">-- लाभग्राही छान्नुहोस् --</option>
                  {beneficiaries
                    .filter((b) => b.status !== 'लगत कट्टा')
                    .map((b) => (
                      <option key={b.id} value={b.beneficiaryId}>
                        {b.fullName} ({b.beneficiaryId}) - वडा नं. {b.wardNumber} [{b.category}]
                      </option>
                    ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                  प्रमाणीकरण विधि (Verification Method)*
                </label>
                <select
                  value={lifeVerifForm.verificationMethod}
                  onChange={(e) =>
                    setLifeVerifForm({
                      ...lifeVerifForm,
                      verificationMethod: e.target.value as LifeVerificationRecord['verificationMethod'],
                    })
                  }
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    outline: 'none',
                    fontSize: '0.875rem',
                    background: '#fff',
                  }}
                >
                  <option value="बायोमेट्रिक (Biometric)">बायोमेट्रिक (Biometric - औंठाछाप मिलान)</option>
                  <option value="भौतिक उपस्थिति (Physical)">भौतिक उपस्थिति (वडा कार्यालयमा प्रत्यक्ष उपस्थिति)</option>
                  <option value="घरदैलो घुम्ती सेवा (Mobile)">घरदैलो घुम्ती सेवा (अशक्त/जेष्ठ नागरिक घरमै प्रमाणीकरण)</option>
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                  रुजु तथा प्रमाणीकरण गर्ने कर्मचारीको नाम*
                </label>
                <input
                  type="text"
                  required
                  value={lifeVerifForm.verifiedByOfficer}
                  onChange={(e) => setLifeVerifForm({ ...lifeVerifForm, verifiedByOfficer: e.target.value })}
                  placeholder="उदा: सुरेन्द्र श्रेष्ठ (वडा सचिव)"
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    outline: 'none',
                    fontSize: '0.875rem',
                  }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.825rem', fontWeight: 700, marginBottom: '0.35rem', color: '#334155' }}>
                  कैफियत तथा निर्णय
                </label>
                <textarea
                  rows={3}
                  value={lifeVerifForm.remarks}
                  onChange={(e) => setLifeVerifForm({ ...lifeVerifForm, remarks: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    outline: 'none',
                    fontSize: '0.875rem',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => onCloseLifeVerifModal()}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: '#f1f5f9',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '8px',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={lifeVerifMutation.isPending}
                  style={{
                    padding: '0.6rem 1.5rem',
                    background: '#047857',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lifeVerifMutation.isPending ? 'सुरक्षित हुँदैछ...' : 'प्रमाणीकरण स्वीकृत गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: BENEFICIARY DETAIL VIEW */}
      {detailModalData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '650px',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a' }}>
                  {detailModalData.fullName}
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  लाभग्राही संकेत: {detailModalData.beneficiaryId}
                </span>
              </div>
              <button
                onClick={() => onCloseDetailModal()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem', lineHeight: '1.8' }}>
              <div><strong>नागरिकता नं:</strong> {detailModalData.citizenshipNo}</div>
              <div><strong>NID नं:</strong> {detailModalData.nationalIdNo || '-'}</div>
              <div><strong>जन्म मिति (वि.सं.):</strong> {detailModalData.dateOfBirthBs || '-'}</div>
              <div><strong>लिङ्ग:</strong> {detailModalData.gender}</div>
              <div><strong>वडा नं:</strong> {detailModalData.wardNumber} ({detailModalData.tole || 'गाउँ'})</div>
              <div><strong>सम्पर्क फोन:</strong> {detailModalData.phone || '-'}</div>
              <div><strong>भत्ताको वर्ग:</strong> {detailModalData.category}</div>
              <div><strong>अवस्था:</strong> {detailModalData.status}</div>
              <div><strong>बैंक:</strong> {detailModalData.bankName}</div>
              <div><strong>खाता नं:</strong> {detailModalData.bankAccountNumber}</div>
              <div><strong>मासिक दर:</strong> रु. {detailModalData.monthlyAllowanceNPR.toLocaleString('ne-NP')}</div>
              <div><strong>त्रैमासिक दर:</strong> रु. {detailModalData.quarterlyAllowanceNPR.toLocaleString('ne-NP')}</div>
              <div><strong>संरक्षकको नाम:</strong> {detailModalData.guardianName || '-'}</div>
              <div><strong>अन्तिम प्रमाणीकरण:</strong> {detailModalData.lastLifeVerificationDateBs || '-'}</div>
              {detailModalData.dropoutReason && (
                <div style={{ gridColumn: '1 / -1', color: '#b91c1c' }}>
                  <strong>लगत कट्टा कारण:</strong> {detailModalData.dropoutReason} ({detailModalData.dropoutDateBs})
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '1rem' }}>
              <button
                onClick={() => onCloseDetailModal()}
                style={{
                  padding: '0.6rem 1.25rem',
                  background: '#f1f5f9',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '8px',
                  color: '#475569',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                बन्द गर्नुहोस्
              </button>
              <button
                onClick={() => {
                  const b = detailModalData;
                  onCloseDetailModal();
                  onOpenCardFromDetail(b);
                }}
                style={{
                  padding: '0.6rem 1.25rem',
                  background: '#1e3a8a',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <QrCode size={16} /> परिचयपत्र हेर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

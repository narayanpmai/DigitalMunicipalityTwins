import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { citizensApi, type CitizenRecord } from '../../../api/citizens';
import { CITIZEN_SERVICE_SECTORS } from '../../../utils/citizenServiceSectors';
import {
  Search,
  Clock,
  ShieldCheck,
  CheckCircle2,
  X,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  Info,
} from 'lucide-react';

export interface CitizenPortalModalsProps {
  palikaName: string;
  wardsList: Array<{ wardNo: number; name: string }>;
  isRegisterModalOpen: boolean;
  setIsRegisterModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isTrackModalOpen: boolean;
  setIsTrackModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedCitizen: CitizenRecord | null;
  setSelectedCitizen: React.Dispatch<React.SetStateAction<CitizenRecord | null>>;
  registrationSuccessData: CitizenRecord | null;
  setRegistrationSuccessData: React.Dispatch<React.SetStateAction<CitizenRecord | null>>;
}

export const CitizenPortalModals: React.FC<CitizenPortalModalsProps> = ({
  palikaName,
  wardsList,
  isRegisterModalOpen,
  setIsRegisterModalOpen,
  isTrackModalOpen,
  setIsTrackModalOpen,
  selectedCitizen,
  setSelectedCitizen,
  registrationSuccessData,
  setRegistrationSuccessData,
}) => {
  const queryClient = useQueryClient();
  const [trackingCodeInput, setTrackingCodeInput] = useState('');
  const [trackingResult, setTrackingResult] = useState<CitizenRecord | null | 'NOT_FOUND'>(null);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    fullNameEn: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    dobBs: '',
    bloodGroup: '',
    wardNumber: 1,
    tole: '',
    address: palikaName,
    phone: '',
    citizenshipNo: '',
    nationalId: '',
    occupation: '',
    targetedGroup: 'सामान्य',
    servicePurpose: CITIZEN_SERVICE_SECTORS[0],
    fatherName: '',
    motherName: '',
    spouseName: '',
  });

  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isTrackModalOpen) {
      setTrackingResult(null);
      setTrackingCodeInput('');
    }
  }, [isTrackModalOpen]);

  const registerMutation = useMutation({
    mutationFn: (newCitizen: Partial<CitizenRecord>) => citizensApi.publicRegister(newCitizen),
    onSuccess: (data) => {
      setRegistrationSuccessData(data);
      setIsRegisterModalOpen(false);
      setFormData({
        fullName: '',
        fullNameEn: '',
        gender: 'MALE',
        dobBs: '',
        bloodGroup: '',
        wardNumber: 1,
        tole: '',
        address: palikaName,
        phone: '',
        citizenshipNo: '',
        nationalId: '',
        occupation: '',
        targetedGroup: 'सामान्य',
        servicePurpose: CITIZEN_SERVICE_SECTORS[0],
        fatherName: '',
        motherName: '',
        spouseName: '',
      });
      setFormError('');
      queryClient.invalidateQueries({ queryKey: ['public-citizen-stats'] });
    },
    onError: (err: any) => {
      setFormError(err?.response?.data?.message || 'दर्ता गर्दा समस्या देखियो, कृपया फेरि प्रयास गर्नुहोला।');
    },
  });

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName.trim()) {
      setFormError('कृपया पूरा नाम (नेपालीमा) अनिवार्य भर्नुहोस्');
      return;
    }
    if (!formData.phone.trim()) {
      setFormError('सम्पर्क फोन नम्बर अनिवार्य छ');
      return;
    }
    if (!formData.wardNumber) {
      setFormError('कृपया वडा नम्बर छनोट गर्नुहोस्');
      return;
    }

    setFormError('');
    registerMutation.mutate(formData);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingCodeInput.trim()) return;
    setIsTrackingLoading(true);
    setTrackingResult(null);

    try {
      const res = await citizensApi.getAll(trackingCodeInput.trim());
      const match = res.find(
        (c) =>
          c.citizenCode?.toUpperCase() === trackingCodeInput.trim().toUpperCase() ||
          c.phone?.includes(trackingCodeInput.trim()) ||
          c.citizenshipNo?.includes(trackingCodeInput.trim())
      );
      if (match) {
        setTrackingResult(match);
      } else {
        setTrackingResult('NOT_FOUND');
      }
    } catch {
      setTrackingResult('NOT_FOUND');
    } finally {
      setIsTrackingLoading(false);
    }
  };

  return (
    <>
      {/* ── MODAL: ONLINE CITIZEN REGISTRATION ──────────────────── */}
      {isRegisterModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '720px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              border: '1px solid #e2e8f0',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.25rem 1.75rem',
                borderBottom: '1px solid #e2e8f0',
                background: 'linear-gradient(135deg, #0d1f3c, #1e3a8a)',
                color: '#ffffff',
                borderRadius: '16px 16px 0 0',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
                  नागरिक अनलाइन व्यक्तिगत लगत दर्ता
                </h3>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: '#cbd5e1' }}>
                  प्रविष्ट गरिएको विवरण वडा कार्यालयबाट प्रमाणीकरण भएपछि मात्र सार्वजनिक लगतमा प्रकाशन हुनेछ
                </p>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleRegisterSubmit} style={{ padding: '1.75rem' }}>
              {formError && (
                <div
                  style={{
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1.25rem',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <AlertTriangle size={18} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Section 1: Personal Info */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0369a1', borderBottom: '2px solid #e0f2fe', paddingBottom: '0.35rem', marginBottom: '1rem' }}>
                  १. व्यक्तिगत विवरण
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      पूरा नाम (नेपालीमा) <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="उदा: राम बहादुर श्रेष्ठ"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      Full Name (English)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ram Bahadur Shrestha"
                      value={formData.fullNameEn}
                      onChange={(e) => setFormData({ ...formData, fullNameEn: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      लिङ्ग <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem', backgroundColor: '#fff' }}
                    >
                      <option value="MALE">पुरुष (Male)</option>
                      <option value="FEMALE">महिला (Female)</option>
                      <option value="OTHER">अन्य (Other)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      जन्म मिति (वि.सं.)
                    </label>
                    <input
                      type="text"
                      placeholder="२०४०-०५-१२"
                      value={formData.dobBs}
                      onChange={(e) => setFormData({ ...formData, dobBs: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      रक्त समूह (Blood Group)
                    </label>
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem', backgroundColor: '#fff' }}
                    >
                      <option value="">छनोट गर्नुहोस्</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      लक्षित समूह / वर्ग
                    </label>
                    <select
                      value={formData.targetedGroup}
                      onChange={(e) => setFormData({ ...formData, targetedGroup: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem', backgroundColor: '#fff' }}
                    >
                      <option value="सामान्य">सामान्य नागरिक</option>
                      <option value="जेष्ठ नागरिक">जेष्ठ नागरिक</option>
                      <option value="एकल महिला">एकल महिला</option>
                      <option value="दलित">दलित समुदाय</option>
                      <option value="अपाङ्गता">अपाङ्गता भएको व्यक्ति</option>
                      <option value="बालबालिका">बालबालिका</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Address & Contact */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0369a1', borderBottom: '2px solid #e0f2fe', paddingBottom: '0.35rem', marginBottom: '1rem' }}>
                  २. ठेगाना तथा सम्पर्क विवरण
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      वडा नम्बर <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      value={formData.wardNumber}
                      onChange={(e) => setFormData({ ...formData, wardNumber: Number(e.target.value) })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem', backgroundColor: '#fff' }}
                    >
                      {wardsList.map((w) => (
                        <option key={w.wardNo} value={w.wardNo}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      टोल / गाउँको नाम
                    </label>
                    <input
                      type="text"
                      placeholder="उदा: बजार टोल, मुख्य चोक"
                      value={formData.tole}
                      onChange={(e) => setFormData({ ...formData, tole: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      सम्पर्क मोबाइल नं. <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="९८४१२३४५६७"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      नागरिकता नं. / राष्ट्रिय परिचयपत्र
                    </label>
                    <input
                      type="text"
                      placeholder="२७-०१-७५-१२३४५"
                      value={formData.citizenshipNo}
                      onChange={(e) => setFormData({ ...formData, citizenshipNo: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      पेशा / व्यवसाय
                    </label>
                    <input
                      type="text"
                      placeholder="कृषि, शिक्षक, व्यापार, अन्य"
                      value={formData.occupation}
                      onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      बाबु / आमा / पतिको नाम
                    </label>
                    <input
                      type="text"
                      placeholder="अभिभावकको नाम"
                      value={formData.fatherName}
                      onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}>
                      सेवा लिन चाहेको क्षेत्र / प्रयोजन <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <select
                      required
                      value={formData.servicePurpose}
                      onChange={(e) => setFormData({ ...formData, servicePurpose: e.target.value })}
                      style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem', backgroundColor: '#fff' }}
                    >
                      {CITIZEN_SERVICE_SECTORS.map((sec) => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.75rem',
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: '1.25rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={registerMutation.isPending}
                  style={{
                    padding: '0.65rem 1.5rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    cursor: registerMutation.isPending ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                  }}
                >
                  {registerMutation.isPending ? (
                    <>
                      <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} />
                      दर्ता हुँदैछ...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      आवेदन पेश गर्नुहोस्
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: REGISTRATION SUCCESS CONFIRMATION ────────────── */}
      {registrationSuccessData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '540px',
              width: '100%',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#dcfce7',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem auto',
              }}
            >
              <CheckCircle2 size={36} />
            </div>

            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
              नागरिक लगत दर्ता फारम प्राप्त भयो !
            </h3>

            <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 1.5rem 0' }}>
              तपाईंको विवरण सफलतापूर्वक अनलाइन प्रणालीमा दर्ता भएको छ । वडा कार्यालय वा पालिका प्रमाणीकरण अधिकृतबाट रुजु भइसकेपछि मात्र यो विवरण सार्वजनिक लगतमा देखिनेछ ।
            </p>

            {/* Generated Tracking Code Card */}
            <div
              style={{
                backgroundColor: '#f0f9ff',
                border: '2px dashed #0284c7',
                borderRadius: '12px',
                padding: '1.25rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: 600, marginBottom: '0.35rem' }}>
                तपाईंको दर्ता ट्र्याकिङ कोड (Citizen Code)
              </div>
              <div
                style={{
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  color: '#0d1f3c',
                  fontFamily: 'monospace',
                  letterSpacing: '0.05em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                }}
              >
                <span>{registrationSuccessData.citizenCode}</span>
                <button
                  onClick={() => handleCopyCode(registrationSuccessData.citizenCode || '')}
                  title="कोड कपी गर्नुहोस्"
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #bae6fd',
                    padding: '0.35rem 0.6rem',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.75rem',
                    color: '#0284c7',
                  }}
                >
                  {copiedCode ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                  {copiedCode ? 'कपी भयो' : 'कपी'}
                </button>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>
                कृपया यो कोड सुरक्षित राख्नुहोला । यसबाट तपाईंले प्रमाणीकरण स्थिति जाँच्न सक्नुहुन्छ ।
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={() => setRegistrationSuccessData(null)}
                style={{
                  padding: '0.65rem 1.5rem',
                  borderRadius: '8px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                सम्पन्न (Done)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: TRACK CITIZEN STATUS ─────────────────────────── */}
      {isTrackModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1050,
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                दर्ता स्थिति जाँच (Track Status)
              </h3>
              <button
                onClick={() => setIsTrackModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleTrackSubmit} style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                नागरिक कोड (Citizen Code) वा फोन नम्बर राख्नुहोस्:
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  required
                  placeholder="उदा: CIT-2081-0042 वा ९८४१२३४५६७"
                  value={trackingCodeInput}
                  onChange={(e) => setTrackingCodeInput(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  disabled={isTrackingLoading}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: isTrackingLoading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {isTrackingLoading ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Search size={16} />}
                  खोज्नुहोस्
                </button>
              </div>
            </form>

            {/* Tracking Result */}
            {trackingResult === 'NOT_FOUND' && (
              <div
                style={{
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '10px',
                  padding: '1.25rem',
                  textAlign: 'center',
                }}
              >
                <AlertTriangle size={28} color="#ef4444" style={{ margin: '0 auto 0.5rem auto' }} />
                <div style={{ fontWeight: 700, color: '#991b1b', marginBottom: '0.25rem' }}>
                  कुनै दर्ता रेकर्ड फेला परेन
                </div>
                <div style={{ fontSize: '0.8rem', color: '#b91c1c' }}>
                  कृपया तपाईंको कोड (उदा: CIT-2081-XXXX) वा फोन नम्बर सही छ कि छैन पुन: जाँच गर्नुहोस् ।
                </div>
              </div>
            )}

            {trackingResult && trackingResult !== 'NOT_FOUND' && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>दर्ता कोड:</div>
                    <div style={{ fontWeight: 800, color: '#0369a1', fontFamily: 'monospace', fontSize: '1.1rem' }}>
                      {trackingResult.citizenCode}
                    </div>
                  </div>

                  {/* Status Badge */}
                  {trackingResult.verificationStatus === 'VERIFIED' ? (
                    <span
                      style={{
                        backgroundColor: '#dcfce7',
                        color: '#15803d',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <CheckCircle2 size={14} />
                      प्रमाणीकृत (Verified)
                    </span>
                  ) : trackingResult.verificationStatus === 'REJECTED' ? (
                    <span
                      style={{
                        backgroundColor: '#fee2e2',
                        color: '#b91c1c',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <X size={14} />
                      अस्वीकृत (Rejected)
                    </span>
                  ) : (
                    <span
                      style={{
                        backgroundColor: '#fef3c7',
                        color: '#b45309',
                        padding: '0.35rem 0.75rem',
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <Clock size={14} />
                      प्रमाणीकरण प्रक्रियामा (Pending)
                    </span>
                  )}
                </div>

                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div>
                      <span style={{ color: '#64748b' }}>नाम:</span> <strong>{trackingResult.fullName}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>वडा नं.:</span> <strong>{trackingResult.wardNumber}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>लिङ्ग:</span> <strong>{trackingResult.gender}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#64748b' }}>दर्ता मिति:</span>{' '}
                      <strong>{trackingResult.createdAt ? new Date(trackingResult.createdAt).toLocaleDateString() : 'हालै'}</strong>
                    </div>
                  </div>

                  {trackingResult.verificationRemarks && (
                    <div style={{ backgroundColor: '#fff', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', marginTop: '0.5rem' }}>
                      <span style={{ color: '#64748b', fontSize: '0.75rem' }}>कैफियत / टिप्पणी:</span>
                      <div style={{ fontWeight: 600, color: '#334155' }}>{trackingResult.verificationRemarks}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL: VIEW CITIZEN DETAILS (READ-ONLY) ─────────────── */}
      {selectedCitizen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1050,
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '600px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                background: 'linear-gradient(135deg, #0d1f3c, #0284c7)',
                color: '#ffffff',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                  सार्वजनिक नागरिक प्रोफाइल
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1', fontFamily: 'monospace' }}>
                  {selectedCitizen.citizenCode || 'CIT-2081-XXXX'}
                </div>
              </div>
              <button
                onClick={() => setSelectedCitizen(null)}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  color: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>पूरा नाम (नेपाली)</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>{selectedCitizen.fullName}</div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Full Name (English)</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>{selectedCitizen.fullNameEn || '-'}</div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>ठेगाना (वडा र टोल)</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>
                    वडा नं. {selectedCitizen.wardNumber}, {selectedCitizen.tole || selectedCitizen.address || palikaName}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>लिङ्ग / जन्म मिति</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>
                    {selectedCitizen.gender === 'FEMALE' ? 'महिला' : selectedCitizen.gender === 'OTHER' ? 'अन्य' : 'पुरुष'}
                    {selectedCitizen.dobBs && ` (${selectedCitizen.dobBs})`}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>पेशा / व्यवसाय</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>{selectedCitizen.occupation || 'कृषि'}</div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>रक्त समूह</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a' }}>{selectedCitizen.bloodGroup || 'उल्लेख नभएको'}</div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>सम्पर्क नम्बर (सुरक्षित)</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', fontFamily: 'monospace' }}>
                    {selectedCitizen.phone || '९८४१***५६७'}
                  </div>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>नागरिकता / NID (सुरक्षित)</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#0f172a', fontFamily: 'monospace' }}>
                    {selectedCitizen.citizenshipNo || '२७-०१-***'}
                  </div>
                </div>
              </div>

              {/* Verified Certificate Note */}
              <div
                style={{
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  padding: '0.85rem',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  fontSize: '0.8rem',
                  color: '#065f46',
                }}
              >
                <ShieldCheck size={18} color="#059669" />
                <span>
                  यो लगत {palikaName} तथा वडा कार्यालयबाट प्रमाणित आधिकारिक नागरिक लगत हो ।
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button
                  onClick={() => setSelectedCitizen(null)}
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  बन्द गर्नुहोस्
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

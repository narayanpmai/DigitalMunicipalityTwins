import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  KeyRound,
  LogOut,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  BadgeCheck,
  UserCheck,
  UserPlus,
  Building2,
  Briefcase,
  AlertCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { authApi } from '../../api/auth';
import { citizensApi, type CitizenRecord } from '../../api/citizens';
import { fetchGoogleAuthConfig, loadGoogleIdentityScript } from '../../utils/googleAuth';
import { CITIZEN_SERVICE_SECTORS } from '../../utils/citizenServiceSectors';

interface CitizenActivationCardProps {
  palikaName: string;
  wardsList: Array<{ wardNo: number; name: string }>;
  onActivated?: (citizen: CitizenRecord | null) => void;
}

export const CitizenActivationCard: React.FC<CitizenActivationCardProps> = ({
  palikaName,
  wardsList,
  onActivated,
}) => {
  const { user, isAuthenticated, login, logout } = useAuth();
  const { tenantId } = useTenant();

  const [mode, setMode] = useState<'google' | 'quick' | 'login'>('google');
  const [googleConfig, setGoogleConfig] = useState<{ enabled: boolean; clientId: string; loaded: boolean }>({
    enabled: false,
    clientId: '',
    loaded: false,
  });
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const [myCitizen, setMyCitizen] = useState<CitizenRecord | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showOptionalQuick, setShowOptionalQuick] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  const firstWard = wardsList[0]?.wardNo || 1;

  // Quick activation form (used both for non-Google users & Google 1-step completion)
  const [quickForm, setQuickForm] = useState({
    fullName: '',
    phone: '',
    wardNumber: firstWard,
    gender: 'FEMALE' as 'MALE' | 'FEMALE' | 'OTHER',
    email: '',
    pinOrPassword: '',
    tole: '',
    citizenshipNo: '',
    servicePurpose: CITIZEN_SERVICE_SECTORS[0],
  });

  // Returning citizen mobile+PIN login
  const [loginForm, setLoginForm] = useState({
    identifier: '',
    secret: '',
  });

  // KYC update form inside active portal
  const [kycForm, setKycForm] = useState<Partial<CitizenRecord>>({});

  // Load Google Client ID config once
  useEffect(() => {
    let cancelled = false;
    fetchGoogleAuthConfig().then((cfg) => {
      if (!cancelled) {
        setGoogleConfig({ enabled: cfg.enabled, clientId: cfg.clientId, loaded: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync user's citizen profile whenever authenticated
  const refreshMyProfile = async () => {
    if (!isAuthenticated) {
      setMyCitizen(null);
      return;
    }
    setIsLoadingProfile(true);
    try {
      const res = await citizensApi.getMyProfile();
      setMyCitizen(res.citizen || null);
      if (res.citizen) {
        setKycForm(res.citizen);
        onActivated?.(res.citizen);
      } else if (res.user) {
        setQuickForm((prev) => ({
          ...prev,
          fullName: prev.fullName || res.user.fullName || '',
          phone: prev.phone || res.user.phone || '',
          wardNumber: res.user.wardNumber || firstWard,
          email: res.user.email || '',
        }));
      }
    } catch {
      setMyCitizen(null);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  useEffect(() => {
    refreshMyProfile();
  }, [isAuthenticated, tenantId]);

  // Render Google Sign-In button cleanly when in google tab and enabled
  useEffect(() => {
    if (isAuthenticated || mode !== 'google' || !googleConfig.enabled || !googleConfig.clientId) return;
    let cancelled = false;

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return;
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: googleConfig.clientId,
          callback: async (response: any) => {
            if (!response?.credential) return;
            setErrorMsg('');
            setIsSubmitting(true);
            try {
              const res = await authApi.googleLogin(response.credential, tenantId);
              login(res.user, res.accessToken);
              if (res.citizen) {
                setMyCitizen(res.citizen);
                setKycForm(res.citizen);
                onActivated?.(res.citizen);
                setSuccessMsg('Google Account मार्फत तपाईंको नागरिक पोर्टल सफलतापूर्वक Activate भयो!');
              } else {
                setSuccessMsg('Google लगइन सफल भयो! अब कृपया १-स्टेपमा वडा नं. र मोबाइल नं. पुष्टि गरी Activate गर्नुहोस्।');
              }
            } catch (err: any) {
              setErrorMsg(err?.response?.data?.detail || err?.message || 'Google बाट लगइन गर्न सकिएन।');
            } finally {
              setIsSubmitting(false);
            }
          },
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          width: 320,
        });
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.message || 'Google Sign-In लोड हुन सकेन।');
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, mode, googleConfig.enabled, googleConfig.clientId, tenantId]);

  const handleQuickActivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);
    try {
      const payload = {
        fullName: quickForm.fullName || user?.fullName || '',
        phone: quickForm.phone,
        wardNumber: Number(quickForm.wardNumber) || firstWard,
        gender: quickForm.gender,
        email: quickForm.email || undefined,
        pinOrPassword: isAuthenticated ? undefined : quickForm.pinOrPassword,
        tole: quickForm.tole || undefined,
        address: palikaName,
        citizenshipNo: quickForm.citizenshipNo || undefined,
        servicePurpose: quickForm.servicePurpose || undefined,
      };
      const res = await citizensApi.quickActivate(payload);
      if (res?.accessToken && res?.user) {
        login(res.user, res.accessToken);
      }
      if (res?.citizen) {
        setMyCitizen(res.citizen);
        setKycForm(res.citizen);
        onActivated?.(res.citizen);
      } else {
        await refreshMyProfile();
      }
      setSuccessMsg('तपाईंको नागरिक पोर्टल सफलतापूर्वक Activate भयो!');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || err?.message || 'दर्ता प्रक्रियामा समस्या आयो। कृपया पुन: प्रयास गर्नुहोस्।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCitizenLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);
    try {
      const res = await authApi.citizenLogin(loginForm.identifier, loginForm.secret, tenantId);
      login(res.user, res.accessToken);
      if (res.citizen) {
        setMyCitizen(res.citizen);
        setKycForm(res.citizen);
        onActivated?.(res.citizen);
      }
      setSuccessMsg('नागरिक पोर्टलमा स्वागत छ!');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || 'मोबाइल नम्बर/इमेल वा PIN मिलेन।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const updated = await citizensApi.updateMyProfile(kycForm);
      setMyCitizen(updated);
      setKycForm(updated);
      setShowEditProfile(false);
      setSuccessMsg('तपाईंको नागरिक प्रोफाइल विवरण सफलतापूर्वक अद्यावधिक गरियो!');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || 'विवरण अद्यावधिक गर्न सकिएन।');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Staff preview fallback badge when employee views public portal
  const isStaff = isAuthenticated && user && !String(user.role || '').startsWith('public_');

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #cbd5e1',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
        padding: '1.5rem',
        marginBottom: '2rem',
      }}
    >
      {errorMsg && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          <AlertCircle size={17} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          style={{
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={17} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* ── STATE C: ACTIVATED CITIZEN DASHBOARD ── */}
      {isAuthenticated && myCitizen ? (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              borderBottom: '1px solid #e2e8f0',
              paddingBottom: '1rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              {(user as any)?.profilePhoto ? (
                <img
                  src={(user as any).profilePhoto}
                  alt={myCitizen.fullName}
                  style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #10b981' }}
                />
              ) : (
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #059669, #0284c7)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '1.25rem',
                  }}
                >
                  {(myCitizen.fullName || 'ना').slice(0, 1)}
                </div>
              )}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                    {myCitizen.fullName}
                  </h3>
                  <span
                    style={{
                      backgroundColor: myCitizen.verificationStatus === 'VERIFIED' ? '#dcfce7' : '#fef3c7',
                      color: myCitizen.verificationStatus === 'VERIFIED' ? '#15803d' : '#b45309',
                      padding: '2px 10px',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    {myCitizen.verificationStatus === 'VERIFIED' ? <ShieldCheck size={13} /> : <Clock size={13} />}
                    {myCitizen.verificationStatus === 'VERIFIED' ? 'पालिका प्रमाणित सक्रिय' : 'सक्रिय (वडा प्रमाणीकरण प्रक्रियामा)'}
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '3px' }}>
                  नागरिक कोड: <strong style={{ fontFamily: 'monospace', color: '#0369a1' }}>{myCitizen.citizenCode}</strong> • वडा नं.{' '}
                  <strong>{myCitizen.wardNumber}</strong> • {myCitizen.phone}
                  {myCitizen.servicePurpose ? ` • सेवा क्षेत्र: ${myCitizen.servicePurpose}` : ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowEditProfile((v) => !v)}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#0f172a',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Edit3 size={14} />
                {showEditProfile ? 'बन्द गर्नुहोस्' : 'बाँकी विवरण थप्नुहोस्'}
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMyCitizen(null);
                  setSuccessMsg('');
                }}
                style={{
                  padding: '0.5rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #fecaca',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <LogOut size={14} />
                लगआउट
              </button>
            </div>
          </div>

          {/* Quick Service Links */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
            <Link
              to="/citizen-services"
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e40af',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <FileCheck2 size={17} /> अनलाइन ई-सिफारिस
            </Link>
            <Link
              to="/complaints"
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#fef3c7',
                border: '1px solid #fde68a',
                color: '#92400e',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <MessageSquarePlus size={17} /> गुनासो / सुझाव दर्ता
            </Link>
            <Link
              to="/ebps?tab=apply"
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#f5f3ff',
                border: '1px solid #ddd6fe',
                color: '#5b21b6',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Building2 size={17} /> घर-नक्सा (e-BPS)
            </Link>
            <Link
              to="/recruitment"
              style={{
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Briefcase size={17} /> अनलाइन दरखास्त
            </Link>
          </div>

          {/* Optional KYC enrichment drawer */}
          {showEditProfile && (
            <form
              onSubmit={handleSaveKyc}
              style={{
                marginTop: '1.25rem',
                padding: '1.25rem',
                borderRadius: '12px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
                <strong style={{ color: '#0f172a', fontSize: '0.95rem' }}>
                  ऐच्छिक नागरिक परिचय विवरण थप्नुहोस् / परिमार्जन गर्नुहोस्
                </strong>
                <button type="button" onClick={() => setShowEditProfile(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={18} />
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>नागरिकता नं.</label>
                  <input
                    type="text"
                    value={kycForm.citizenshipNo || ''}
                    onChange={(e) => setKycForm({ ...kycForm, citizenshipNo: e.target.value })}
                    placeholder="उदा: २७-०१-७८-००४२८"
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>राष्ट्रिय परिचयपत्र (NID)</label>
                  <input
                    type="text"
                    value={kycForm.nationalId || ''}
                    onChange={(e) => setKycForm({ ...kycForm, nationalId: e.target.value })}
                    placeholder="उदा: ९८२३४४१२०१"
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>टोल / बस्ती</label>
                  <input
                    type="text"
                    value={kycForm.tole || ''}
                    onChange={(e) => setKycForm({ ...kycForm, tole: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>पेशा</label>
                  <input
                    type="text"
                    value={kycForm.occupation || ''}
                    onChange={(e) => setKycForm({ ...kycForm, occupation: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>बुबाको नाम</label>
                  <input
                    type="text"
                    value={kycForm.fatherName || ''}
                    onChange={(e) => setKycForm({ ...kycForm, fatherName: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>रक्त समूह</label>
                  <select
                    value={kycForm.bloodGroup || ''}
                    onChange={(e) => setKycForm({ ...kycForm, bloodGroup: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#fff' }}
                  >
                    <option value="">छान्नुहोस्</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '3px' }}>सेवा लिन चाहेको क्षेत्र</label>
                  <select
                    value={kycForm.servicePurpose || ''}
                    onChange={(e) => setKycForm({ ...kycForm, servicePurpose: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', backgroundColor: '#fff' }}
                  >
                    <option value="">छान्नुहोस्</option>
                    {CITIZEN_SERVICE_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '0.55rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isSubmitting ? 'सुरक्षित हुँदै...' : 'प्रोफाइल सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : isAuthenticated && !myCitizen && !isLoadingProfile ? (
        /* ── STATE B: LOGGED IN (Google/User) -> 1-STEP CITIZEN PROFILE ACTIVATION ── */
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#ecfdf5', color: '#047857', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                <BadgeCheck size={13} />
                {isStaff ? 'कर्मचारी लगइन सक्रिय (स्वयं नागरिक कार्ड सिर्जना विकल्प)' : 'Google / प्रयोगकर्ता खाता प्रमाणित ✓ — अन्तिम १-स्टेप बाँकी'}
              </div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                {palikaName} मा आफ्नो नागरिक पोर्टल Activate गर्नुहोस्
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                केवल आफ्नो वडा नं. र सम्पर्क मोबाइल नं. पुष्टि गर्नासाथ तपाईंको डिजिटल नागरिक कोड र सेवाहरू तुरुन्त खुल्नेछन्।
              </p>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#475569',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              लगआउट
            </button>
          </div>

          <form onSubmit={handleQuickActivateSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>पूरा नाम *</label>
              <input
                type="text"
                required
                value={quickForm.fullName}
                onChange={(e) => setQuickForm({ ...quickForm, fullName: e.target.value })}
                placeholder="पूरा नाम"
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>सम्पर्क मोबाइल नं. *</label>
              <input
                type="tel"
                required
                value={quickForm.phone}
                onChange={(e) => setQuickForm({ ...quickForm, phone: e.target.value })}
                placeholder="98XXXXXXXX"
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>वडा नं. *</label>
              <select
                value={quickForm.wardNumber}
                onChange={(e) => setQuickForm({ ...quickForm, wardNumber: Number(e.target.value) })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', backgroundColor: '#fff' }}
              >
                {wardsList.map((w) => (
                  <option key={w.wardNo} value={w.wardNo}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>सेवा लिन चाहेको क्षेत्र *</label>
              <select
                value={quickForm.servicePurpose}
                onChange={(e) => setQuickForm({ ...quickForm, servicePurpose: e.target.value })}
                style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', backgroundColor: '#fff' }}
              >
                {CITIZEN_SERVICE_SECTORS.map((sec) => (
                  <option key={sec} value={sec}>{sec}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '0.62rem 1.2rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#059669',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.9rem',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
              }}
            >
              {isSubmitting ? 'Activate हुँदै...' : 'पोर्टल Activate गर्नुहोस् →'}
            </button>
          </form>
        </div>
      ) : (
        /* ── STATE A: UNAUTHENTICATED DUAL ENTRY (GOOGLE ACCOUNT OR QUICK SHORT FORM) ── */
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UserCheck size={22} color="#059669" />
                <span>नागरिक पोर्टल सक्रिय (Activate) वा लगइन गर्नुहोस्</span>
              </h3>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: '#64748b' }}>
                Google Account बाट सिधै Activate गर्नुहोस्, वा Google Account नभएमा १ मिनेटमै छोटकरी विवरण भरेर सुरु गर्नुहोस्।
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => { setMode('google'); setErrorMsg(''); }}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: mode === 'google' ? '#ffffff' : 'transparent',
                  color: mode === 'google' ? '#0f172a' : '#475569',
                  boxShadow: mode === 'google' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                Google बाट Activate
              </button>
              <button
                type="button"
                onClick={() => { setMode('quick'); setErrorMsg(''); }}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: mode === 'quick' ? '#ffffff' : 'transparent',
                  color: mode === 'quick' ? '#059669' : '#475569',
                  boxShadow: mode === 'quick' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <UserPlus size={13} style={{ marginRight: '4px', verticalAlign: '-2px' }} />
                Google बिना छोटकरी दर्ता
              </button>
              <button
                type="button"
                onClick={() => { setMode('login'); setErrorMsg(''); }}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: mode === 'login' ? '#ffffff' : 'transparent',
                  color: mode === 'login' ? '#1d4ed8' : '#475569',
                  boxShadow: mode === 'login' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                <KeyRound size={13} style={{ marginRight: '4px', verticalAlign: '-2px' }} />
                मोबाइल / PIN लगइन
              </button>
            </div>
          </div>

          {mode === 'google' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.25rem',
                alignItems: 'center',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                padding: '1.25rem',
                border: '1px solid #e2e8f0',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem', fontSize: '1rem' }}>
                  सिधै Google Account बाट Activate गर्नुहोस्
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: '#475569', lineHeight: 1.5 }}>
                  तपाईंको Google इमेल स्वतः प्रमाणित भई पासवर्ड बिना नै {palikaName} को नागरिक पोर्टल (ई-सिफारिस, गुनासो, डिजिटल नागरिक कार्ड) खुल्नेछ।
                </p>

                {googleConfig.loaded && googleConfig.enabled ? (
                  <div ref={googleBtnRef} style={{ minHeight: '44px' }} />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div style={{ fontSize: '0.8rem', color: '#92400e', backgroundColor: '#fffbeb', border: '1px solid #fde68a', padding: '0.65rem 0.85rem', borderRadius: '8px' }}>
                      Google Sign-In सक्रिय गर्न सर्भर/Super Admin Settings मा <code>GOOGLE_CLIENT_ID</code> सेट गर्नुपर्छ।
                    </div>
                    <button
                      type="button"
                      onClick={() => setMode('quick')}
                      style={{
                        alignSelf: 'flex-start',
                        padding: '0.6rem 1.15rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.86rem',
                        cursor: 'pointer',
                      }}
                    >
                      Google Account छैन? छोटकरी विवरणबाट Activate गर्नुहोस् →
                    </button>
                  </div>
                )}
              </div>

              <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '1.25rem' }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                  Google Account नभएमा के गर्ने?
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.82rem', color: '#64748b', lineHeight: 1.5 }}>
                  चिन्ता नलिनुहोस् — केवल <strong>नाम, मोबाइल नम्बर र वडा नं.</strong> राखेर १ मिनेटमै नागरिक पोर्टल सुरु गर्न सकिन्छ।
                </p>
                <button
                  type="button"
                  onClick={() => setMode('quick')}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #059669',
                    backgroundColor: '#ecfdf5',
                    color: '#047857',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  छोटकरी दर्ता फारम खोल्नुहोस्
                </button>
              </div>
            </div>
          )}

          {mode === 'quick' && (
            <form
              onSubmit={handleQuickActivateSubmit}
              style={{
                backgroundColor: '#f0fdf4',
                borderRadius: '12px',
                padding: '1.25rem',
                border: '1px solid #bbf7d0',
              }}
            >
              <div style={{ fontWeight: 800, color: '#065f46', marginBottom: '0.85rem', fontSize: '0.96rem' }}>
                छोटकरी नागरिक पोर्टल दर्ता (केवल आवश्यक विवरण — Google बिना)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                    पूरा नाम (नेपालीमा) <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={quickForm.fullName}
                    onChange={(e) => setQuickForm({ ...quickForm, fullName: e.target.value })}
                    placeholder="उदा: राम बहादुर श्रेष्ठ"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #86efac', backgroundColor: '#fff', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                    सम्पर्क मोबाइल नं. <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={quickForm.phone}
                    onChange={(e) => setQuickForm({ ...quickForm, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #86efac', backgroundColor: '#fff', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                    वडा नं. <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <select
                    value={quickForm.wardNumber}
                    onChange={(e) => setQuickForm({ ...quickForm, wardNumber: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #86efac', backgroundColor: '#fff', fontSize: '0.88rem' }}
                  >
                    {wardsList.map((w) => (
                      <option key={w.wardNo} value={w.wardNo}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                    लिङ्ग <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <select
                    value={quickForm.gender}
                    onChange={(e) => setQuickForm({ ...quickForm, gender: e.target.value as any })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #86efac', backgroundColor: '#fff', fontSize: '0.88rem' }}
                  >
                    <option value="FEMALE">महिला</option>
                    <option value="MALE">पुरुष</option>
                    <option value="OTHER">अन्य</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                    लगइन PIN / पासवर्ड (४+ अङ्क) <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={quickForm.pinOrPassword}
                    onChange={(e) => setQuickForm({ ...quickForm, pinOrPassword: e.target.value })}
                    placeholder="उदा: 1234 वा पासवर्ड"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #86efac', backgroundColor: '#fff', fontSize: '0.88rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                    सेवा लिन चाहेको क्षेत्र <span style={{ color: '#dc2626' }}>*</span>
                  </label>
                  <select
                    required
                    value={quickForm.servicePurpose}
                    onChange={(e) => setQuickForm({ ...quickForm, servicePurpose: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #86efac', backgroundColor: '#fff', fontSize: '0.88rem' }}
                  >
                    {CITIZEN_SERVICE_SECTORS.map((sec) => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowOptionalQuick((v) => !v)}
                  style={{ background: 'none', border: 'none', color: '#047857', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                >
                  {showOptionalQuick ? '▲ ऐच्छिक विवरण लुकाउनुहोस्' : '▼ ऐच्छिक (इमेल / टोल / नागरिकता नं.) थप्नुहोस्'}
                </button>
              </div>

              {showOptionalQuick && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem', marginTop: '0.65rem' }}>
                  <input
                    type="email"
                    value={quickForm.email}
                    onChange={(e) => setQuickForm({ ...quickForm, email: e.target.value })}
                    placeholder="इमेल (ऐच्छिक)"
                    style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontSize: '0.85rem' }}
                  />
                  <input
                    type="text"
                    value={quickForm.tole}
                    onChange={(e) => setQuickForm({ ...quickForm, tole: e.target.value })}
                    placeholder="टोल / बस्ती (ऐच्छिक)"
                    style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontSize: '0.85rem' }}
                  />
                  <input
                    type="text"
                    value={quickForm.citizenshipNo}
                    onChange={(e) => setQuickForm({ ...quickForm, citizenshipNo: e.target.value })}
                    placeholder="नागरिकता नं. (ऐच्छिक)"
                    style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#fff', fontSize: '0.85rem' }}
                  />
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    padding: '0.65rem 1.4rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 10px rgba(5, 150, 105, 0.25)',
                  }}
                >
                  {isSubmitting ? 'सक्रिय हुँदैछ...' : 'छोटकरी विवरणबाट पोर्टल Activate गर्नुहोस् ✓'}
                </button>
              </div>
            </form>
          )}

          {mode === 'login' && (
            <form
              onSubmit={handleCitizenLoginSubmit}
              style={{
                backgroundColor: '#eff6ff',
                borderRadius: '12px',
                padding: '1.25rem',
                border: '1px solid #bfdbfe',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '0.85rem',
                alignItems: 'end',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                  <Phone size={12} style={{ marginRight: '4px' }} /> मोबाइल नं. वा इमेल *
                </label>
                <input
                  type="text"
                  required
                  value={loginForm.identifier}
                  onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                  placeholder="98XXXXXXXX वा इमेल"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #93c5fd', backgroundColor: '#fff', fontSize: '0.88rem' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: '3px' }}>
                  PIN / पासवर्ड *
                </label>
                <input
                  type="password"
                  required
                  value={loginForm.secret}
                  onChange={(e) => setLoginForm({ ...loginForm, secret: e.target.value })}
                  placeholder="••••"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #93c5fd', backgroundColor: '#fff', fontSize: '0.88rem' }}
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '0.62rem 1.25rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                {isSubmitting ? 'प्रवेश हुँदै...' : 'नागरिक लगइन गर्नुहोस् →'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

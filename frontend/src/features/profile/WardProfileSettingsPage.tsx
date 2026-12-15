import React, { useEffect, useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  Loader2,
  Users,
  FileText,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useWardScope } from '../../utils/wardScope';

interface ProfileResponse {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: string;
  wardNumber?: number | null;
  tenantId?: string | null;
}

interface WardDetailResponse {
  id?: string;
  wardNumber: number;
  name?: string;
  wardChairName?: string;
  chairperson?: string;
  secretary?: string;
  phone?: string;
  officeLocation?: string;
  mainSettlement?: string;
  literacyRate?: number;
  areaSqKm?: number;
  schools?: number;
  healthPosts?: number;
  population?: number;
  totalPopulation?: number;
  households?: number;
  description?: string;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'प्रमुख प्रशासक (Super Admin)',
  admin: 'प्रशासक (Admin)',
  cao: 'प्रमुख प्रशासकीय अधिकृत (CAO)',
  it_admin: 'सूचना प्रविधि अधिकृत (IT Admin)',
  planning_officer: 'योजना अधिकृत',
  ward_user: 'वडा सचिव (Ward Secretary)',
  staff: 'कर्मचारी',
};

const WARD_OPTIONS = getTenantWardNumbers();

export const WardProfileSettingsPage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { assignedWard, isWardScopedUser } = useWardScope();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'account' | 'ward'>(
    isWardScopedUser ? 'ward' : 'account',
  );

  // Own profile state
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [accountForm, setAccountForm] = useState({
    email: user?.email || '',
    fullName: user?.fullName || '',
    phone: '',
    role: user?.role || '',
    wardNumber: user?.wardNumber ?? null as number | null,
  });

  // Password change state
  const [pwForm, setPwForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [showPw, setShowPw] = useState({ old: false, next: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Ward profile state
  const [selectedWard, setSelectedWard] = useState<number>(assignedWard || 1);
  const effectiveWard = isWardScopedUser && assignedWard ? assignedWard : selectedWard;

  const [wardLoading, setWardLoading] = useState(true);
  const [wardSaving, setWardSaving] = useState(false);
  const [wardMsg, setWardMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [wardStats, setWardStats] = useState({ population: 0, households: 0 });
  const [wardForm, setWardForm] = useState({
    name: '',
    wardChairName: '',
    secretary: '',
    phone: '',
    officeLocation: '',
    mainSettlement: '',
    literacyRate: '',
    areaSqKm: '',
    schools: '',
    healthPosts: '',
    description: '',
  });

  useEffect(() => {
    if (assignedWard && isWardScopedUser) {
      setSelectedWard(assignedWard);
    }
  }, [assignedWard, isWardScopedUser]);

  // Load own user profile
  useEffect(() => {
    let active = true;
    setProfileLoading(true);
    api
      .get<ProfileResponse>('/auth/profile')
      .then((res) => {
        if (!active) return;
        setAccountForm({
          email: res.email || '',
          fullName: res.fullName || '',
          phone: res.phone || '',
          role: res.role || '',
          wardNumber: res.wardNumber ?? null,
        });
      })
      .catch(() => {
        if (!active) return;
        setProfileMsg({ type: 'err', text: 'प्रयोगकर्ता विवरण लोड गर्न सकिएन।' });
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load ward profile for effectiveWard
  useEffect(() => {
    if (!effectiveWard) return;
    let active = true;
    setWardLoading(true);
    setWardMsg(null);
    api
      .get<WardDetailResponse>(`/wards/${effectiveWard}`)
      .then((res) => {
        if (!active) return;
        setWardStats({
          population: Number(res.totalPopulation ?? res.population ?? 0),
          households: Number(res.households ?? 0),
        });
        setWardForm({
          name: res.name || `वडा नं. ${effectiveWard}`,
          wardChairName: res.wardChairName || res.chairperson || '',
          secretary: res.secretary || '',
          phone: res.phone || '',
          officeLocation: res.officeLocation || '',
          mainSettlement: res.mainSettlement || '',
          literacyRate: res.literacyRate != null ? String(res.literacyRate) : '',
          areaSqKm: res.areaSqKm != null ? String(res.areaSqKm) : '',
          schools: res.schools != null ? String(res.schools) : '',
          healthPosts: res.healthPosts != null ? String(res.healthPosts) : '',
          description: res.description || '',
        });
      })
      .catch(() => {
        if (!active) return;
        setWardMsg({ type: 'err', text: 'वडा प्रोफाइल विवरण लोड गर्न सकिएन।' });
      })
      .finally(() => {
        if (active) setWardLoading(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveWard]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const trimmedName = accountForm.fullName.trim();
    if (trimmedName.length < 2) {
      setProfileMsg({ type: 'err', text: 'पूरा नाम कम्तीमा २ अक्षरको हुनुपर्छ।' });
      return;
    }
    setProfileSaving(true);
    try {
      const res = await api.put<{ message: string; user: ProfileResponse }>('/auth/profile', {
        fullName: trimmedName,
        phone: accountForm.phone.trim() || null,
      });
      if (res?.user?.fullName) {
        updateUser({ fullName: res.user.fullName });
      }
      setProfileMsg({ type: 'ok', text: res?.message || 'प्रोफाइल सफलतापूर्वक अद्यावधिक भयो।' });
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setProfileMsg({
        type: 'err',
        text: typeof detail === 'string' ? detail : 'प्रोफाइल अद्यावधिक गर्न असफल भयो।',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (!pwForm.old_password) {
      setPwMsg({ type: 'err', text: 'कृपया हालको (पुरानो) पासवर्ड प्रविष्ट गर्नुहोस्।' });
      return;
    }
    if (pwForm.new_password.length < 6) {
      setPwMsg({ type: 'err', text: 'नयाँ पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ।' });
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwMsg({ type: 'err', text: 'नयाँ पासवर्ड र पुष्टि पासवर्ड मेल खाएन।' });
      return;
    }
    if (pwForm.old_password === pwForm.new_password) {
      setPwMsg({ type: 'err', text: 'नयाँ पासवर्ड पुरानो पासवर्डभन्दा फरक हुनुपर्छ।' });
      return;
    }

    setPwSaving(true);
    try {
      const res = await api.post<{ message: string }>('/auth/change-password', {
        old_password: pwForm.old_password,
        new_password: pwForm.new_password,
      });
      setPwForm({ old_password: '', new_password: '', confirm_password: '' });
      setPwMsg({
        type: 'ok',
        text: res?.message || 'पासवर्ड सफलतापूर्वक परिवर्तन भयो। अर्को लगइनमा नयाँ पासवर्ड प्रयोग गर्नुहोस्।',
      });
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setPwMsg({
        type: 'err',
        text: typeof detail === 'string' ? detail : 'पासवर्ड परिवर्तन गर्न सकिएन। पुरानो पासवर्ड जाँच गर्नुहोस्।',
      });
    } finally {
      setPwSaving(false);
    }
  };

  const handleSaveWardProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setWardMsg(null);
    setWardSaving(true);
    try {
      const payload = {
        name: wardForm.name.trim() || undefined,
        wardChairName: wardForm.wardChairName.trim() || undefined,
        secretary: wardForm.secretary.trim() || undefined,
        phone: wardForm.phone.trim() || undefined,
        officeLocation: wardForm.officeLocation.trim() || undefined,
        mainSettlement: wardForm.mainSettlement.trim() || undefined,
        literacyRate: wardForm.literacyRate !== '' ? Number(wardForm.literacyRate) : undefined,
        areaSqKm: wardForm.areaSqKm !== '' ? Number(wardForm.areaSqKm) : undefined,
        schools: wardForm.schools !== '' ? parseInt(wardForm.schools, 10) : undefined,
        healthPosts: wardForm.healthPosts !== '' ? parseInt(wardForm.healthPosts, 10) : undefined,
        description: wardForm.description.trim() || undefined,
      };
      await api.put(`/wards/${effectiveWard}`, payload);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wards'] }),
        queryClient.invalidateQueries({ queryKey: ['wards-demographics'] }),
      ]);
      setWardMsg({
        type: 'ok',
        text: `वडा नं. ${effectiveWard} को आधिकारिक प्रोफाइल सफलतापूर्वक सुरक्षित गरियो।`,
      });
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      setWardMsg({
        type: 'err',
        text: typeof detail === 'string' ? detail : 'वडा प्रोफाइल सुरक्षित गर्न सकिएन।',
      });
    } finally {
      setWardSaving(false);
    }
  };

  const roleText = ROLE_LABELS[(accountForm.role || user?.role || '').toLowerCase()] || user?.role || 'कर्मचारी';

  return (
    <div style={{ maxWidth: '1220px', margin: '0 auto', paddingBottom: '2rem' }}>
      {/* Nepal Government Royal Blue Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
          borderRadius: '14px',
          padding: '1.35rem 1.6rem',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(25, 71, 140, 0.18)',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.28)',
                borderRadius: '9999px',
                padding: '0.2rem 0.7rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <ShieldCheck size={13} />
              {roleText}
            </span>
            {isWardScopedUser && assignedWard && (
              <span
                style={{
                  background: '#fbbf24',
                  color: '#1e293b',
                  borderRadius: '9999px',
                  padding: '0.2rem 0.75rem',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}
              >
                <Lock size={12} />
                सक्रिय वडा: वडा नं. {assignedWard}
              </span>
            )}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.01em' }}>
            वडा प्रोफाइल तथा व्यक्तिगत खाता सेटिङ
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'rgba(255,255,255,0.88)' }}>
            आफ्नो प्रयोगकर्ता नाम, फोन, पासवर्ड तथा {isWardScopedUser && assignedWard ? `वडा नं. ${assignedWard}` : 'वडा कार्यालय'} को आधिकारिक विवरण अद्यावधिक गर्नुहोस्।
          </p>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.12)',
            border: '1px solid rgba(255,255,255,0.22)',
            borderRadius: '10px',
            padding: '0.65rem 1rem',
            fontSize: '0.8rem',
            minWidth: '230px',
          }}
        >
          <div style={{ opacity: 0.8, fontSize: '0.72rem' }}>लगइन इमेल</div>
          <div style={{ fontWeight: 700, marginTop: '0.1rem' }}>{accountForm.email || user?.email}</div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div style={{ display: 'flex', gap: '0.65rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('ward')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.6rem 1.1rem',
            borderRadius: '10px',
            border: activeTab === 'ward' ? '1px solid #2460B9' : '1px solid #cbd5e1',
            background: activeTab === 'ward' ? '#2460B9' : '#ffffff',
            color: activeTab === 'ward' ? '#ffffff' : '#334155',
            fontWeight: 700,
            fontSize: '0.86rem',
            cursor: 'pointer',
            boxShadow: activeTab === 'ward' ? '0 4px 12px rgba(36,96,185,0.22)' : 'none',
          }}
        >
          <Building2 size={16} />
          वडा प्रोफाइल व्यवस्थापन
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('account')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.6rem 1.1rem',
            borderRadius: '10px',
            border: activeTab === 'account' ? '1px solid #2460B9' : '1px solid #cbd5e1',
            background: activeTab === 'account' ? '#2460B9' : '#ffffff',
            color: activeTab === 'account' ? '#ffffff' : '#334155',
            fontWeight: 700,
            fontSize: '0.86rem',
            cursor: 'pointer',
            boxShadow: activeTab === 'account' ? '0 4px 12px rgba(36,96,185,0.22)' : 'none',
          }}
        >
          <KeyRound size={16} />
          मेरो खाता र पासवर्ड परिवर्तन
        </button>
      </div>

      {/* PANEL 1: WARD PROFILE MANAGEMENT */}
      {activeTab === 'ward' && (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '1.4rem',
            boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid #f1f5f9',
              marginBottom: '1.15rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Building2 size={19} style={{ color: '#2460B9' }} />
                वडा नं. {effectiveWard} को आधिकारिक प्रोफाइल
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                यहाँ अद्यावधिक गरिएको विवरण सार्वजनिक पोर्टल र ड्यासबोर्डमा समेत प्रतिबिम्बित हुनेछ।
              </p>
            </div>

            {isWardScopedUser && assignedWard ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.45rem 0.85rem',
                  borderRadius: '8px',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1e40af',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                <Lock size={14} />
                वडा नं. {assignedWard} मात्र सम्पादन अनुमति
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label htmlFor="ward-select" style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                  वडा छान्नुहोस्:
                </label>
                <select
                  id="ward-select"
                  value={selectedWard}
                  onChange={(e) => setSelectedWard(Number(e.target.value))}
                  style={{
                    padding: '0.42rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    background: '#f8fafc',
                  }}
                >
                  {WARD_OPTIONS.map((w) => (
                    <option key={w} value={w}>
                      वडा नं. {w}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Read-only verified population/household summary */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '0.85rem',
              marginBottom: '1.2rem',
            }}
          >
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 1rem' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Users size={14} style={{ color: '#2460B9' }} />
                प्रणालीमा दर्ता जनसंख्या (Live)
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
                {wardStats.population.toLocaleString()}
              </div>
            </div>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 1rem' }}>
              <div style={{ fontSize: '0.74rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Building2 size={14} style={{ color: '#0d9488' }} />
                प्रणालीमा दर्ता घरधुरी (Live)
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
                {wardStats.households.toLocaleString()}
              </div>
            </div>
          </div>

          {wardMsg && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                marginBottom: '1rem',
                fontSize: '0.84rem',
                fontWeight: 600,
                background: wardMsg.type === 'ok' ? '#ecfdf5' : '#fef2f2',
                border: `1px solid ${wardMsg.type === 'ok' ? '#a7f3d0' : '#fecaca'}`,
                color: wardMsg.type === 'ok' ? '#065f46' : '#991b1b',
              }}
            >
              {wardMsg.type === 'ok' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
              {wardMsg.text}
            </div>
          )}

          {wardLoading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
              <Loader2 size={22} className="animate-spin" style={{ margin: '0 auto 0.5rem', color: '#2460B9' }} />
              वडा प्रोफाइल लोड हुँदैछ...
            </div>
          ) : (
            <form onSubmit={handleSaveWardProfile}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1rem',
                }}
              >
                <div>
                  <label style={labelStyle}>वडाको नाम / स्थान (उदा. वडा नं. ७ - तिपेनी)</label>
                  <input
                    type="text"
                    value={wardForm.name}
                    onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
                    style={inputStyle}
                    placeholder="वडा कार्यालयको नाम"
                  />
                </div>

                <div>
                  <label style={labelStyle}>वडा अध्यक्षको नाम</label>
                  <input
                    type="text"
                    value={wardForm.wardChairName}
                    onChange={(e) => setWardForm({ ...wardForm, wardChairName: e.target.value })}
                    style={inputStyle}
                    placeholder="वडा अध्यक्षको पूरा नाम"
                  />
                </div>

                <div>
                  <label style={labelStyle}>वडा सचिवको नाम</label>
                  <input
                    type="text"
                    value={wardForm.secretary}
                    onChange={(e) => setWardForm({ ...wardForm, secretary: e.target.value })}
                    style={inputStyle}
                    placeholder="वडा सचिवको पूरा नाम"
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    <Phone size={13} style={{ display: 'inline', marginRight: '0.25rem' }} />
                    सम्पर्क फोन नम्बर
                  </label>
                  <input
                    type="text"
                    value={wardForm.phone}
                    onChange={(e) => setWardForm({ ...wardForm, phone: e.target.value })}
                    style={inputStyle}
                    placeholder="९८XXXXXXXX"
                  />
                </div>

                <div>
                  <label style={labelStyle}>
                    <MapPin size={13} style={{ display: 'inline', marginRight: '0.25rem' }} />
                    वडा कार्यालय ठेगाना
                  </label>
                  <input
                    type="text"
                    value={wardForm.officeLocation}
                    onChange={(e) => setWardForm({ ...wardForm, officeLocation: e.target.value })}
                    style={inputStyle}
                    placeholder="जस्तै: तिपेनी, पाँचपोखरी"
                  />
                </div>

                <div>
                  <label style={labelStyle}>मुख्य बस्तीहरू</label>
                  <input
                    type="text"
                    value={wardForm.mainSettlement}
                    onChange={(e) => setWardForm({ ...wardForm, mainSettlement: e.target.value })}
                    style={inputStyle}
                    placeholder="मुख्य टोल वा बस्तीहरू"
                  />
                </div>

                <div>
                  <label style={labelStyle}>क्षेत्रफल (वर्ग कि.मि.)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={wardForm.areaSqKm}
                    onChange={(e) => setWardForm({ ...wardForm, areaSqKm: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>साक्षरता दर (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={wardForm.literacyRate}
                    onChange={(e) => setWardForm({ ...wardForm, literacyRate: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>विद्यालय संख्या</label>
                  <input
                    type="number"
                    min="0"
                    value={wardForm.schools}
                    onChange={(e) => setWardForm({ ...wardForm, schools: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>स्वास्थ्य संस्था संख्या</label>
                  <input
                    type="number"
                    min="0"
                    value={wardForm.healthPosts}
                    onChange={(e) => setWardForm({ ...wardForm, healthPosts: e.target.value })}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginTop: '1rem' }}>
                <label style={labelStyle}>
                  <FileText size={13} style={{ display: 'inline', marginRight: '0.25rem' }} />
                  वडाको संक्षिप्त परिचय / विशेषता
                </label>
                <textarea
                  rows={3}
                  value={wardForm.description}
                  onChange={(e) => setWardForm({ ...wardForm, description: e.target.value })}
                  style={{ ...inputStyle, resize: 'vertical', minHeight: '84px' }}
                  placeholder="वडाको भौगोलिक, सामाजिक र विकास गतिविधि सम्बन्धी संक्षिप्त विवरण..."
                />
              </div>

              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={wardSaving} style={primaryBtnStyle}>
                  {wardSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {wardSaving ? 'सुरक्षित हुँदैछ...' : 'वडा प्रोफाइल सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* PANEL 2: OWN ACCOUNT & PASSWORD CHANGE */}
      {activeTab === 'account' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {/* Card A: Account Info */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1.35rem',
              boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
            }}
          >
            <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <UserCheck size={18} style={{ color: '#2460B9' }} />
              मेरो प्रयोगकर्ता विवरण
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.8rem', color: '#64748b' }}>
              माथिल्लो मेनु र अभिलेखहरूमा देखिने नाम तथा सम्पर्क नम्बर अद्यावधिक गर्नुहोस्।
            </p>

            {profileMsg && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.7rem 0.9rem',
                  borderRadius: '9px',
                  marginBottom: '0.9rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  background: profileMsg.type === 'ok' ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${profileMsg.type === 'ok' ? '#a7f3d0' : '#fecaca'}`,
                  color: profileMsg.type === 'ok' ? '#065f46' : '#991b1b',
                }}
              >
                {profileMsg.type === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {profileMsg.text}
              </div>
            )}

            {profileLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>
            ) : (
              <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div>
                  <label style={labelStyle}>प्रयोगकर्ता इमेल (अपरिवर्तनीय)</label>
                  <input
                    type="email"
                    value={accountForm.email}
                    disabled
                    style={{ ...inputStyle, background: '#f1f5f9', color: '#64748b', cursor: 'not-allowed' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>तोकिएको भूमिका / वडा</label>
                  <input
                    type="text"
                    value={
                      accountForm.wardNumber
                        ? `${roleText} — वडा नं. ${accountForm.wardNumber}`
                        : roleText
                    }
                    disabled
                    style={{ ...inputStyle, background: '#f1f5f9', color: '#64748b', cursor: 'not-allowed' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>पूरा नाम / कार्यालयको नाम *</label>
                  <input
                    type="text"
                    required
                    value={accountForm.fullName}
                    onChange={(e) => setAccountForm({ ...accountForm, fullName: e.target.value })}
                    style={inputStyle}
                    placeholder="प्रयोगकर्ताको पूरा नाम"
                  />
                </div>

                <div>
                  <label style={labelStyle}>सम्पर्क मोबाइल नम्बर</label>
                  <input
                    type="text"
                    value={accountForm.phone}
                    onChange={(e) => setAccountForm({ ...accountForm, phone: e.target.value })}
                    style={inputStyle}
                    placeholder="९८XXXXXXXX"
                  />
                </div>

                <div style={{ marginTop: '0.4rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={profileSaving} style={primaryBtnStyle}>
                    {profileSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    {profileSaving ? 'सुरक्षित हुँदैछ...' : 'नाम / फोन सुरक्षित गर्नुहोस्'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Card B: Password Change */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1.35rem',
              boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
            }}
          >
            <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <KeyRound size={18} style={{ color: '#2460B9' }} />
              पासवर्ड परिवर्तन (Change Password)
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.8rem', color: '#64748b' }}>
              खाताको सुरक्षाका लागि कम्तीमा ६ अक्षरको बलियो पासवर्ड सेट गर्नुहोस्।
            </p>

            {pwMsg && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.7rem 0.9rem',
                  borderRadius: '9px',
                  marginBottom: '0.9rem',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  background: pwMsg.type === 'ok' ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${pwMsg.type === 'ok' ? '#a7f3d0' : '#fecaca'}`,
                  color: pwMsg.type === 'ok' ? '#065f46' : '#991b1b',
                }}
              >
                {pwMsg.type === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {pwMsg.text}
              </div>
            )}

            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={labelStyle}>हालको (पुरानो) पासवर्ड *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw.old ? 'text' : 'password'}
                    required
                    value={pwForm.old_password}
                    onChange={(e) => setPwForm({ ...pwForm, old_password: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '2.4rem' }}
                    placeholder="हाल प्रयोग गरिरहेको पासवर्ड"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw({ ...showPw, old: !showPw.old })}
                    style={eyeBtnStyle}
                    aria-label="Toggle current password"
                  >
                    {showPw.old ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>नयाँ पासवर्ड (कम्तीमा ६ अक्षर) *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw.next ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={pwForm.new_password}
                    onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '2.4rem' }}
                    placeholder="नयाँ बलियो पासवर्ड"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw({ ...showPw, next: !showPw.next })}
                    style={eyeBtnStyle}
                    aria-label="Toggle new password"
                  >
                    {showPw.next ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>नयाँ पासवर्ड पुष्टि गर्नुहोस् *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPw.confirm ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={pwForm.confirm_password}
                    onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                    style={{ ...inputStyle, paddingRight: '2.4rem' }}
                    placeholder="नयाँ पासवर्ड पुनः लेख्नुहोस्"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw({ ...showPw, confirm: !showPw.confirm })}
                    style={eyeBtnStyle}
                    aria-label="Toggle confirm password"
                  >
                    {showPw.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '0.4rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" disabled={pwSaving} style={primaryBtnStyle}>
                  {pwSaving ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                  {pwSaving ? 'परिवर्तन हुँदैछ...' : 'पासवर्ड परिवर्तन गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 700,
  color: '#334155',
  marginBottom: '0.35rem',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.58rem 0.78rem',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  fontSize: '0.86rem',
  color: '#0f172a',
  background: '#ffffff',
  outline: 'none',
};

const eyeBtnStyle: React.CSSProperties = {
  position: 'absolute',
  right: '0.55rem',
  top: '50%',
  transform: 'translateY(-50%)',
  border: 'none',
  background: 'transparent',
  color: '#64748b',
  cursor: 'pointer',
  padding: '0.2rem',
  display: 'flex',
  alignItems: 'center',
};

const primaryBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.45rem',
  padding: '0.62rem 1.25rem',
  borderRadius: '9px',
  border: 'none',
  background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
  color: '#ffffff',
  fontSize: '0.86rem',
  fontWeight: 700,
  cursor: 'pointer',
  boxShadow: '0 4px 12px rgba(25, 71, 140, 0.22)',
};

export default WardProfileSettingsPage;

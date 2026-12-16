import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import {
  X,
  QrCode,
  UserPlus,
  Edit3,
  Trash2,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Users,
  Save,
} from 'lucide-react';
import {
  demographicsApi,
  type HouseholdRecord,
  type HouseholdMember,
} from '../../../api/demographics';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

interface HouseholdMembersDrawerProps {
  household: HouseholdRecord | null;
  isPublicMode: boolean;
  onClose: () => void;
  onOpenPlate: (h: HouseholdRecord) => void;
  onHouseholdUpdated: (updated: HouseholdRecord) => void;
}

const EMPTY_MEMBER_FORM: Partial<HouseholdMember> = {
  name: '',
  relation: 'परिवार सदस्य',
  gender: 'पुरुष',
  age: 25,
  education: 'साक्षर',
  occupation: 'कृषि',
  citizenshipNo: '',
  disabilityStatus: 'none',
  disabilityCard: '',
  socialSecurityAllowance: '',
};

export const HouseholdMembersDrawer: React.FC<HouseholdMembersDrawerProps> = ({
  household,
  isPublicMode,
  onClose,
  onOpenPlate,
  onHouseholdUpdated,
}) => {
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberForm, setMemberForm] = useState<Partial<HouseholdMember>>(EMPTY_MEMBER_FORM);
  const [saving, setSaving] = useState(false);
  const { confirm, confirmModal } = useConfirm();

  if (!household) return null;

  const members: HouseholdMember[] = Array.isArray(household.familyMembers)
    ? household.familyMembers
    : [];
  const totalCount =
    members.length > 1 || (household.familySize || 0) <= 1
      ? members.length || household.familySize || 1
      : household.familySize || members.length || 1;
  const seniorCount =
    members.length > 0
      ? members.filter((m) => m.isSeniorCitizen || (m.age != null && Number(m.age) >= 68)).length
      : household.seniorCitizenCount || 0;
  const disabilityCount =
    members.length > 0
      ? members.filter(
          (m) =>
            (m.disabilityCard && !['none', 'छैन', ''].includes(m.disabilityCard)) ||
            (m.disabilityStatus && !['none', 'no_disability', 'छैन', ''].includes(m.disabilityStatus))
        ).length
      : household.disabilityCount || 0;
  const socialSecCount =
    members.length > 0
      ? members.filter((m) => Boolean(m.socialSecurityAllowance || m.isSeniorCitizen)).length
      : household.socialSecurityCount || 0;

  const lat = household.gpsLat ?? household.latitude;
  const lon = household.gpsLon ?? household.longitude;
  const isRisky = Boolean(household.isAtRisk || household.riskLevel === 'high' || household.riskLevel === 'medium');

  const handleOpenAdd = () => {
    setEditingMemberId(null);
    setMemberForm({ ...EMPTY_MEMBER_FORM });
    setShowMemberForm(true);
  };

  const handleOpenEdit = (m: HouseholdMember, idx: number) => {
    setEditingMemberId(String(m.id || idx));
    setMemberForm({
      name: m.name || '',
      relation: m.relation || 'परिवार सदस्य',
      gender: m.gender || 'पुरुष',
      age: m.age ?? undefined,
      education: m.education || '',
      occupation: m.occupation || '',
      citizenshipNo: m.citizenshipNo || m.nid || m.nidOrCitizenship || '',
      disabilityStatus: m.disabilityStatus || 'none',
      disabilityCard: m.disabilityCard || '',
      socialSecurityAllowance: m.socialSecurityAllowance || '',
    });
    setShowMemberForm(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.name?.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...memberForm,
        age: memberForm.age != null ? Number(memberForm.age) : null,
      };
      const updated = editingMemberId
        ? await demographicsApi.updateHouseholdMember(household.id, editingMemberId, payload)
        : await demographicsApi.addHouseholdMember(household.id, payload);
      onHouseholdUpdated(updated);
      setShowMemberForm(false);
      setEditingMemberId(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'परिवार सदस्य सुरक्षित गर्न सकिएन।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async (m: HouseholdMember, idx: number) => {
    if (!(await confirm({ title: 'परिवार सदस्य हटाउने पुष्टि', message: `के तपाईं "${m.name}" लाई परिवार सूचीबाट हटाउन चाहनुहुन्छ?`, tone: 'danger', confirmText: 'हटाउनुहोस्' }))) return;
    try {
      const updated = await demographicsApi.deleteHouseholdMember(household.id, String(m.id || idx));
      onHouseholdUpdated(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'सदस्य हटाउन सकिएन।');
    }
  };

  return (
    <>
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(2px)',
        zIndex: 1200,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          height: '100%',
          backgroundColor: '#ffffff',
          boxShadow: '-12px 0 36px rgba(15, 23, 42, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div
          style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#1d4ed8',
                  border: '1px solid #bfdbfe',
                  fontFamily: 'monospace',
                  fontWeight: 800,
                  fontSize: '0.73rem',
                  padding: '2px 8px',
                  borderRadius: '6px',
                }}
              >
                {household.matrixHouseNo}
              </span>
              <span
                style={{
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                }}
              >
                वडा नं. {toNepaliDigits(household.wardNumber)}
              </span>
              <span
                style={{
                  backgroundColor: isRisky ? '#fee2e2' : '#dcfce7',
                  color: isRisky ? '#b91c1c' : '#15803d',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                {isRisky ? <AlertTriangle size={11} /> : <ShieldCheck size={11} />}
                {isRisky ? 'जोखिममा' : 'सुरक्षित'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <button
                type="button"
                onClick={() => onOpenPlate(household)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '0.32rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#1d4ed8',
                  fontWeight: 700,
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                }}
              >
                <QrCode size={13} /> क्यूआर प्लेट
              </button>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: '3px',
                }}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Users size={18} color="#2563eb" />
            <span>{household.householdName || 'निजी घरधुरी'}</span>
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.74rem', color: '#475569', marginTop: '0.35rem', flexWrap: 'wrap' }}>
            {household.googlePlusCode && (
              <span style={{ color: '#059669', fontFamily: 'monospace', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <MapPin size={12} /> {household.googlePlusCode}
              </span>
            )}
            <span>
              GPS: {lat ? Number(lat).toFixed(4) : '—'}, {lon ? Number(lon).toFixed(4) : '—'}
            </span>
            {household.tole && <span>• टोल: {household.tole}</span>}
          </div>
        </div>

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 4 Mini Summary KPI Tiles */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.55rem' }}>
            {[
              { label: 'जम्मा सदस्य', val: totalCount, bg: '#eff6ff', color: '#1d4ed8' },
              { label: 'जेष्ठ नागरिक (६८+)', val: seniorCount, bg: '#ecfdf5', color: '#047857' },
              { label: 'अपाङ्गता', val: disabilityCount, bg: '#faf5ff', color: '#7e22ce' },
              { label: 'सामाजिक सुरक्षा', val: socialSecCount, bg: '#fff7ed', color: '#c2410c' },
            ].map((k) => (
              <div
                key={k.label}
                style={{
                  backgroundColor: k.bg,
                  borderRadius: '10px',
                  padding: '0.6rem 0.45rem',
                  textAlign: 'center',
                  border: '1px solid rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569', marginBottom: '2px' }}>{k.label}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: k.color }}>{k.val}</div>
              </div>
            ))}
          </div>

          {/* Section Title + Add Member Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>
              परिवारका सदस्यहरूको सूची ({totalCount} जना)
            </div>
            {!isPublicMode && (
              <button
                type="button"
                onClick={handleOpenAdd}
                style={{
                  backgroundColor: '#1d4ed8',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.42rem 0.78rem',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <UserPlus size={14} /> नयाँ सदस्य थप्नुहोस्
              </button>
            )}
          </div>

          {/* Inline Add / Edit Member Form */}
          {showMemberForm && !isPublicMode && (
            <form
              onSubmit={handleSaveMember}
              style={{
                border: '1.5px solid #93c5fd',
                backgroundColor: '#f0f9ff',
                borderRadius: '10px',
                padding: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '0.82rem', color: '#1e3a8a' }}>
                {editingMemberId ? 'सदस्य विवरण संशोधन' : 'नयाँ परिवार सदस्य थप्नुहोस्'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  required
                  placeholder="पूरा नाम *"
                  value={memberForm.name || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                />
                <select
                  value={memberForm.relation || 'परिवार सदस्य'}
                  onChange={(e) => setMemberForm({ ...memberForm, relation: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                >
                  <option value="घरमूली">घरमूली</option>
                  <option value="परिवार सदस्य">परिवार सदस्य</option>
                  <option value="श्रीमान् / श्रीमती">श्रीमान् / श्रीमती</option>
                  <option value="छोरा / छोरी">छोरा / छोरी</option>
                  <option value="आमा / बुबा">आमा / बुबा</option>
                </select>
                <select
                  value={memberForm.gender || 'पुरुष'}
                  onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                >
                  <option value="पुरुष">पुरुष</option>
                  <option value="महिला">महिला</option>
                  <option value="अन्य">अन्य</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={120}
                  placeholder="उमेर (वर्ष)"
                  value={memberForm.age ?? ''}
                  onChange={(e) => setMemberForm({ ...memberForm, age: e.target.value === '' ? undefined : Number(e.target.value) })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                />
                <input
                  placeholder="शैक्षिक तह (उदा: एस.ई.ई.)"
                  value={memberForm.education || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, education: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                />
                <input
                  placeholder="मुख्य पेशा (उदा: कृषि)"
                  value={memberForm.occupation || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, occupation: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                />
                <input
                  placeholder="नागरिकता नं."
                  value={memberForm.citizenshipNo || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, citizenshipNo: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                />
                <input
                  placeholder="सामाजिक सुरक्षा भत्ता (भएमा)"
                  value={memberForm.socialSecurityAllowance || ''}
                  onChange={(e) => setMemberForm({ ...memberForm, socialSecurityAllowance: e.target.value })}
                  style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => setShowMemberForm(false)}
                  style={{ padding: '0.35rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  रद्द
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: '#1d4ed8',
                    color: '#fff',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Save size={13} /> {saving ? 'सुरक्षित हुँदैछ...' : 'सेभ गर्नुहोस्'}
                </button>
              </div>
            </form>
          )}

          {/* Individual Member Cards */}
          {members.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', borderRadius: '10px', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '0.84rem' }}>
              यस घरधुरीको व्यक्तिगत सदस्य सूची (Excel दोस्रो सिट) हाल उपलब्ध छैन — कुल परिवार संख्या: {totalCount} जना। माथिको "नयाँ सदस्य थप्नुहोस्" बाट सदस्य दर्ता गर्न सकिन्छ।
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {members.map((m, idx) => {
                const isHead = Boolean(m.isHead || (m.relation || '').includes('घरमूली'));
                const isSenior = Boolean(m.isSeniorCitizen || (m.age != null && Number(m.age) >= 68));
                const genderText =
                  m.gender === 'male' || m.gender === 'पुरुष'
                    ? 'पुरुष'
                    : m.gender === 'female' || m.gender === 'महिला'
                    ? 'महिला'
                    : m.gender || 'अन्य';
                const nid = m.citizenshipNo || m.nid || m.nidOrCitizenship || '';
                const hasDisability = Boolean(
                  (m.disabilityCard && !['none', 'छैन', ''].includes(m.disabilityCard)) ||
                  (m.disabilityStatus && !['none', 'no_disability', 'छैन', ''].includes(m.disabilityStatus))
                );

                return (
                  <div
                    key={m.id || idx}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '0.85rem 0.95rem',
                      backgroundColor: '#ffffff',
                      boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.94rem', color: '#0f172a' }}>{m.name}</span>
                          <span
                            style={{
                              backgroundColor: isHead ? '#dbeafe' : '#f1f5f9',
                              color: isHead ? '#1d4ed8' : '#334155',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: '6px',
                            }}
                          >
                            {isHead ? 'घरमूली' : m.relation || 'परिवार सदस्य'}
                          </span>
                          {isHead && (
                            <span style={{ fontSize: '0.72rem', color: '#1d4ed8', fontWeight: 600 }}>घरमूली (Self)</span>
                          )}
                          <span style={{ fontSize: '0.73rem', color: '#64748b' }}>({genderText})</span>
                        </div>

                        <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.3rem', display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                          {m.age != null && <span>उमेर: <strong>{m.age} वर्ष</strong></span>}
                          {m.education && <span>🎓 {m.education}</span>}
                          {m.occupation && <span>💼 {m.occupation}</span>}
                        </div>
                      </div>

                      {!isPublicMode && (
                        <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(m, idx)}
                            title="सदस्य सम्पादन"
                            style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(m, idx)}
                            title="सदस्य हटाउनुहोस्"
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    {nid && (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                          padding: '0.32rem 0.55rem',
                          fontSize: '0.74rem',
                          color: '#334155',
                          fontFamily: 'monospace',
                        }}
                      >
                        नागरिकता नं.: <strong>{nid}</strong>
                        {m.citizenshipDistrict ? ` (${m.citizenshipDistrict})` : ''}
                      </div>
                    )}

                    {(isSenior || m.socialSecurityAllowance || hasDisability) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.5rem' }}>
                        {isSenior && (
                          <span
                            style={{
                              backgroundColor: '#dcfce7',
                              color: '#15803d',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            ✨ ज्येष्ठ नागरिक (६८+)
                          </span>
                        )}
                        {m.socialSecurityAllowance && (
                          <span
                            style={{
                              backgroundColor: '#fef3c7',
                              color: '#b45309',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            🏅 {m.socialSecurityAllowance}
                          </span>
                        )}
                        {hasDisability && (
                          <span
                            style={{
                              backgroundColor: '#f3e8ff',
                              color: '#7e22ce',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            ♿ अपाङ्गता {m.disabilityCard ? `(${m.disabilityCard})` : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
    {confirmModal}
    </>
  );
};

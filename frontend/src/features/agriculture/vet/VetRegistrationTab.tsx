import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import {
  Plus,
  Edit3,
  Trash2,
  Stethoscope,
  FileText,
  Receipt,
  Phone,
  X,
  Tag,
} from 'lucide-react';
import { vetHospitalApi, VetAnimalRecord } from '../../../api/vetHospital';
import { VET_GENDER_OPTIONS, VET_SPECIES_OPTIONS } from './vetConstants';

interface Props {
  animals: VetAnimalRecord[];
  loading: boolean;
  searchTerm: string;
  wardFilter: number;
  wardCount: number;
  tagPrefix: string;
  onSendToOpd: (animal: VetAnimalRecord) => void;
  onOpenEhr: (animal: VetAnimalRecord) => void;
  onOpenBilling: (animal: VetAnimalRecord) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_ANIMAL: Partial<VetAnimalRecord> = {
  species: 'गाई (Cow)',
  breed: '',
  ageDisplay: '',
  ageMonths: 12,
  gender: 'पोथी (Female)',
  weightKg: 0,
  ownerWard: 1,
  ownerName: '',
  ownerPhone: '',
};

export const VetRegistrationTab: React.FC<Props> = ({
  animals,
  loading,
  searchTerm,
  wardFilter,
  wardCount,
  tagPrefix,
  onSendToOpd,
  onOpenEhr,
  onOpenBilling,
  onToast,
}) => {
  const { confirm, confirmModal } = useConfirm();
  const queryClient = useQueryClient();
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<VetAnimalRecord | null>(null);
  const [form, setForm] = useState<Partial<VetAnimalRecord>>(EMPTY_ANIMAL);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return animals.filter((a) => {
      if (wardFilter > 0 && a.ownerWard !== wardFilter) return false;
      if (speciesFilter !== 'all' && a.species !== speciesFilter) return false;
      if (!q) return true;
      return (
        a.registrationNo.toLowerCase().includes(q) ||
        (a.tagNumber || '').toLowerCase().includes(q) ||
        (a.animalName || '').toLowerCase().includes(q) ||
        a.ownerName.toLowerCase().includes(q) ||
        (a.ownerPhone || '').toLowerCase().includes(q) ||
        (a.breed || '').toLowerCase().includes(q)
      );
    });
  }, [animals, searchTerm, wardFilter, speciesFilter]);

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<VetAnimalRecord>) =>
      editing ? vetHospitalApi.updateAnimal(editing.id, payload) : vetHospitalApi.createAnimal(payload),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-animals'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-public-summary'] });
      setShowModal(false);
      setEditing(null);
      setForm(EMPTY_ANIMAL);
      onToast(
        'success',
        editing
          ? `पशु विवरण (${saved.registrationNo}) अद्यावधिक गरियो।`
          : `नयाँ पशु तथा पशुधनी (${saved.registrationNo}) सफलतापूर्वक दर्ता गरियो!`
      );
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'दर्ता गर्न सकिएन');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: vetHospitalApi.deleteAnimal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-animals'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-public-summary'] });
      onToast('success', 'पशु दर्ता रेकर्ड हटाइयो।');
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'हटाउन सकिएन');
    },
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_ANIMAL, tagNumber: tagPrefix });
    setShowModal(true);
  };

  const openEdit = (animal: VetAnimalRecord) => {
    setEditing(animal);
    setForm({ ...animal });
    setShowModal(true);
  };

  return (
    <div className="agri-glass-card" style={{ padding: 0 }}>
      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900, color: '#0f172a' }}>
            🐾 पशु र पशुधनी दर्ता रजिष्टर (Animal & Owner Registry)
          </h3>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
            पशुको प्रजाति, जात (Breed), उमेर, ट्याग नम्बर तथा पशुधनीको पूर्ण विवरण व्यवस्थापन
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={speciesFilter}
            onChange={(e) => setSpeciesFilter(e.target.value)}
            style={{ padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700 }}
          >
            <option value="all">सबै प्रजाति ({animals.length})</option>
            {VET_SPECIES_OPTIONS.map((sp) => (
              <option key={sp.label} value={sp.label}>{sp.icon} {sp.label}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={openNew}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.52rem 1rem', borderRadius: '9px', border: 'none', background: '#0f766e', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
          >
            <Plus size={16} /> नयाँ पशु र धनी दर्ता
          </button>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="agri-pro-table">
          <thead>
            <tr>
              <th>दर्ता / ट्याग नं.</th>
              <th>पशुको विवरण (प्रजाति, जात, उमेर)</th>
              <th>पशुधनीको नाम र सम्पर्क</th>
              <th>वडा / ठेगाना</th>
              <th style={{ textAlign: 'center' }}>अस्पताल सेवा कार्य</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>लोड हुँदैछ...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>दर्ता भएका पशु विवरण फेला परेनन्। नयाँ दर्ता गर्नुहोस्।</td></tr>
            ) : (
              filtered.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 900, fontFamily: 'monospace', color: '#0f766e' }}>{a.registrationNo}</div>
                    {a.tagNumber && (
                      <div style={{ fontSize: '0.76rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <Tag size={12} /> {a.tagNumber}
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>
                      {a.species} {a.animalName ? `— "${a.animalName}"` : ''}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                      जात: {a.breed || '-'} | उमेर: {a.ageDisplay || `${a.ageMonths} महिना`} | {a.gender || '-'} {a.weightKg ? `• ${a.weightKg} kg` : ''}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 800, color: '#1e293b' }}>{a.ownerName}</div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Phone size={12} /> {a.ownerPhone || '-'}
                      {a.ownerCitizenshipNo && <span>• ना.प्र: {a.ownerCitizenshipNo}</span>}
                    </div>
                  </td>
                  <td>
                    <span className="agri-badge agri-badge-info">वडा नं. {a.ownerWard}</span>
                    {(a.ownerTole || a.ownerAddress) && (
                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                        {[a.ownerTole, a.ownerAddress].filter(Boolean).join(', ')}
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '5px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => onSendToOpd(a)} title="ओपीडी टिकट काट्नुहोस्" style={{ padding: '4px 9px', borderRadius: '6px', border: 'none', background: '#e0f2fe', color: '#0369a1', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Stethoscope size={13} /> OPD
                      </button>
                      <button type="button" onClick={() => onOpenEhr(a)} title="EHR इतिहास हेर्नुहोस्" style={{ padding: '4px 9px', borderRadius: '6px', border: 'none', background: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <FileText size={13} /> EHR
                      </button>
                      <button type="button" onClick={() => onOpenBilling(a)} title="बिल र औषधि" style={{ padding: '4px 9px', borderRadius: '6px', border: 'none', background: '#f3e8ff', color: '#6b21a8', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Receipt size={13} /> बिल
                      </button>
                      <button type="button" onClick={() => openEdit(a)} title="सम्पादन" style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', cursor: 'pointer' }}>
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (await confirm({ title: 'पशु रेकर्ड हटाउने पुष्टि', message: `"${a.ownerName}" को पशु रेकर्ड (${a.registrationNo}) हटाउने हो?`, tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
                            deleteMutation.mutate(a.id);
                          }
                        }}
                        title="हटाउनुहोस्"
                        style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem', overflowY: 'auto' }}>
          <div className="agri-glass-card" style={{ maxWidth: '680px', width: '100%', padding: '1.5rem', background: '#fff', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1.12rem', color: '#0f172a' }}>
                {editing ? `पशु विवरण सम्पादन (${editing.registrationNo})` : 'नयाँ पशु र पशुधनी दर्ता फारम'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.ownerName || !form.species) return;
                saveMutation.mutate(form);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
            >
              <div style={{ fontWeight: 900, fontSize: '0.84rem', color: '#0f766e' }}>१. पशुको विवरण (Animal Profile)</div>
              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>प्रजाति *</label>
                  <select value={form.species || 'गाई (Cow)'} onChange={(e) => setForm({ ...form, species: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {VET_SPECIES_OPTIONS.map((sp) => <option key={sp.label} value={sp.label}>{sp.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>जात (Breed)</label>
                  <input type="text" placeholder="जस्तै: जर्सी, मुर्रा, खरी" value={form.breed || ''} onChange={(e) => setForm({ ...form, breed: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>ट्याग / माइक्रोचिप नं.</label>
                  <input type="text" placeholder={`${tagPrefix}0012`} value={form.tagNumber || ''} onChange={(e) => setForm({ ...form, tagNumber: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पशुको नाम (वैकल्पिक)</label>
                  <input type="text" placeholder="उदा: लक्ष्मी / तारा" value={form.animalName || ''} onChange={(e) => setForm({ ...form, animalName: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>उमेर (पाठ)</label>
                  <input type="text" placeholder="जस्तै: ३ वर्ष ६ महिना" value={form.ageDisplay || ''} onChange={(e) => setForm({ ...form, ageDisplay: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>अनुमानित उमेर (महिना)</label>
                  <input type="number" min={0} value={form.ageMonths ?? 0} onChange={(e) => setForm({ ...form, ageMonths: parseInt(e.target.value, 10) || 0 })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>लिङ्ग</label>
                  <select value={form.gender || 'पोथी (Female)'} onChange={(e) => setForm({ ...form, gender: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {VET_GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>तौल (Kg)</label>
                  <input type="number" step="0.5" min={0} value={form.weightKg ?? 0} onChange={(e) => setForm({ ...form, weightKg: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>रङ्ग / हुलिया</label>
                  <input type="text" placeholder="खैरो / कालो-सेतो" value={form.colorMarkings || ''} onChange={(e) => setForm({ ...form, colorMarkings: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div style={{ fontWeight: 900, fontSize: '0.84rem', color: '#0369a1', marginTop: '0.35rem' }}>२. पशुधनीको पूर्ण विवरण (Owner Details)</div>
              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पशुधनीको पूरा नाम *</label>
                  <input type="text" required placeholder="किसान / धनीको नाम" value={form.ownerName || ''} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>सम्पर्क मोबाइल नं.</label>
                  <input type="text" placeholder="98xxxxxxxx" value={form.ownerPhone || ''} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>नागरिकता नं.</label>
                  <input type="text" placeholder="नागरिकता प्रमाणपत्र नं." value={form.ownerCitizenshipNo || ''} onChange={(e) => setForm({ ...form, ownerCitizenshipNo: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>वडा नं.</label>
                  <select value={form.ownerWard || 1} onChange={(e) => setForm({ ...form, ownerWard: parseInt(e.target.value, 10) || 1 })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {Array.from({ length: wardCount }, (_, i) => i + 1).map((w) => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>टोल / बस्ती</label>
                  <input type="text" placeholder="टोलको नाम" value={form.ownerTole || ''} onChange={(e) => setForm({ ...form, ownerTole: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>ठेगाना / कैफियत</label>
                  <input type="text" placeholder="अतिरिक्त विवरण" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
                <button type="submit" disabled={saveMutation.isPending} style={{ padding: '0.55rem 1.35rem', borderRadius: '8px', border: 'none', background: '#0f766e', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  {saveMutation.isPending ? 'सुरक्षित हुँदै...' : editing ? 'परिवर्तन सुरक्षित गर्नुहोस्' : 'दर्ता सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmModal}
    </div>
  );
};

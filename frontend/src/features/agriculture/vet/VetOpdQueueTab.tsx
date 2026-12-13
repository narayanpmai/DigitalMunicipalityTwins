import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Printer,
  Play,
  CheckCircle2,
  XCircle,
  FileText,
  Receipt,
  X,
  Clock,
} from 'lucide-react';
import {
  vetHospitalApi,
  VetAnimalRecord,
  VetOpdVisit,
} from '../../../api/vetHospital';
import {
  getTodayAdIso,
  getTodayBsNepali,
  OPD_STATUS_META,
  VET_SPECIES_OPTIONS,
} from './vetConstants';

interface Props {
  visits: VetOpdVisit[];
  animals: VetAnimalRecord[];
  loading: boolean;
  searchTerm: string;
  wardFilter: number;
  wardCount: number;
  preselectedAnimal: VetAnimalRecord | null;
  openCreateSignal: number;
  onClearPreselected: () => void;
  onPrintSlip: (visit: VetOpdVisit) => void;
  onWriteEhr: (visit: VetOpdVisit) => void;
  onOpenBillingForVisit: (visit: VetOpdVisit) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const VetOpdQueueTab: React.FC<Props> = ({
  visits,
  animals,
  loading,
  searchTerm,
  wardFilter,
  wardCount,
  preselectedAnimal,
  openCreateSignal,
  onClearPreselected,
  onPrintSlip,
  onWriteEhr,
  onOpenBillingForVisit,
  onToast,
}) => {
  const queryClient = useQueryClient();
  const [dateScope, setDateScope] = useState<'today' | 'all'>('today');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);

  const todayAd = getTodayAdIso();
  const defaultBs = getTodayBsNepali();

  const [form, setForm] = useState<Partial<VetOpdVisit>>({
    animalId: '',
    visitDate: todayAd,
    visitDateBs: defaultBs,
    ownerName: '',
    ownerPhone: '',
    ownerWard: 1,
    animalSpecies: 'गाई (Cow)',
    animalBreed: '',
    animalNameOrTag: '',
    chiefComplaint: '',
    temperatureC: '',
    pulseBpm: '',
    respirationRpm: '',
    weightKg: 0,
    assignedVet: '',
    consultationFee: 0,
    priority: 'normal',
  });

  useEffect(() => {
    if (preselectedAnimal && openCreateSignal > 0) {
      setForm({
        animalId: preselectedAnimal.id,
        visitDate: getTodayAdIso(),
        visitDateBs: getTodayBsNepali(),
        ownerName: preselectedAnimal.ownerName,
        ownerPhone: preselectedAnimal.ownerPhone || '',
        ownerWard: preselectedAnimal.ownerWard,
        animalSpecies: preselectedAnimal.species,
        animalBreed: preselectedAnimal.breed || '',
        animalNameOrTag: preselectedAnimal.tagNumber || preselectedAnimal.animalName || preselectedAnimal.registrationNo,
        chiefComplaint: '',
        temperatureC: '',
        pulseBpm: '',
        respirationRpm: '',
        weightKg: preselectedAnimal.weightKg || 0,
        assignedVet: '',
        consultationFee: 0,
        priority: 'normal',
      });
      setShowModal(true);
    }
  }, [preselectedAnimal, openCreateSignal]);

  const handleSelectAnimal = (animalId: string) => {
    const found = animals.find((a) => a.id === animalId);
    if (!found) {
      setForm((prev) => ({ ...prev, animalId: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      animalId: found.id,
      ownerName: found.ownerName,
      ownerPhone: found.ownerPhone || '',
      ownerWard: found.ownerWard,
      animalSpecies: found.species,
      animalBreed: found.breed || '',
      animalNameOrTag: found.tagNumber || found.animalName || found.registrationNo,
      weightKg: found.weightKg || prev.weightKg || 0,
    }));
  };

  const scopedVisits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return visits.filter((v) => {
      if (dateScope === 'today' && v.visitDate !== todayAd) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (wardFilter > 0 && v.ownerWard !== wardFilter) return false;
      if (!q) return true;
      return (
        v.opdNo.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        (v.ownerPhone || '').toLowerCase().includes(q) ||
        v.chiefComplaint.toLowerCase().includes(q) ||
        (v.animalNameOrTag || '').toLowerCase().includes(q)
      );
    });
  }, [visits, dateScope, todayAd, statusFilter, wardFilter, searchTerm]);

  const todayStats = useMemo(() => {
    const todays = visits.filter((v) => v.visitDate === todayAd);
    return {
      total: todays.length,
      waiting: todays.filter((v) => v.status === 'waiting').length,
      active: todays.filter((v) => v.status === 'in_consultation').length,
      done: todays.filter((v) => v.status === 'completed').length,
    };
  }, [visits, todayAd]);

  const createMutation = useMutation({
    mutationFn: vetHospitalApi.createOpdVisit,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-opd'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-public-summary'] });
      setShowModal(false);
      onClearPreselected();
      onToast('success', `OPD टिकट #${created.tokenNumber} (${created.opdNo}) सफलतापूर्वक जारी गरियो!`);
      onPrintSlip(created);
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'OPD टिकट दर्ता गर्न सकिएन');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: VetOpdVisit['status'] }) =>
      vetHospitalApi.updateOpdVisit(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-opd'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-public-summary'] });
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'स्थिति अद्यावधिक गर्न सकिएन');
    },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Live Queue Ribbon */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
        <div className="agri-glass-card" style={{ padding: '0.85rem 1rem', borderLeft: '4px solid #0284c7' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>आजको कुल ओपीडी</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0369a1' }}>{todayStats.total}</div>
        </div>
        <div className="agri-glass-card" style={{ padding: '0.85rem 1rem', borderLeft: '4px solid #d97706' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>पालो प्रतीक्षामा (Queue)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#b45309' }}>{todayStats.waiting}</div>
        </div>
        <div className="agri-glass-card" style={{ padding: '0.85rem 1rem', borderLeft: '4px solid #2563eb' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>जाँच कक्षमा (Active)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1d4ed8' }}>{todayStats.active}</div>
        </div>
        <div className="agri-glass-card" style={{ padding: '0.85rem 1rem', borderLeft: '4px solid #059669' }}>
          <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 700 }}>सम्पन्न जाँच (Done)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#047857' }}>{todayStats.done}</div>
        </div>
      </div>

      <div className="agri-glass-card" style={{ padding: 0 }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900, color: '#0f172a' }}>
              🎫 ओपीडी (OPD) र टोकन पालो व्यवस्थापन (Queue Management)
            </h3>
            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
              दैनिक बिरामी पशुहरूको दर्ता, टोकन नम्बर निर्धारण र चिकित्सक परामर्श पालो ट्र्याकिङ
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', borderRadius: '8px', border: '1px solid #cbd5e1', overflow: 'hidden' }}>
              <button type="button" onClick={() => setDateScope('today')} style={{ padding: '0.42rem 0.75rem', border: 'none', background: dateScope === 'today' ? '#0284c7' : '#fff', color: dateScope === 'today' ? '#fff' : '#334155', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>आज मात्र</button>
              <button type="button" onClick={() => setDateScope('all')} style={{ padding: '0.42rem 0.75rem', border: 'none', background: dateScope === 'all' ? '#0284c7' : '#fff', color: dateScope === 'all' ? '#fff' : '#334155', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>सबै मिति ({visits.length})</button>
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '0.42rem 0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.8rem', fontWeight: 700 }}>
              <option value="all">सबै अवस्था</option>
              <option value="waiting">प्रतीक्षामा</option>
              <option value="in_consultation">जाँच भइरहेको</option>
              <option value="completed">सम्पन्न</option>
              <option value="cancelled">रद्द</option>
            </select>
            <button
              type="button"
              onClick={() => {
                onClearPreselected();
                setForm({
                  animalId: '',
                  visitDate: getTodayAdIso(),
                  visitDateBs: getTodayBsNepali(),
                  ownerName: '',
                  ownerPhone: '',
                  ownerWard: 1,
                  animalSpecies: 'गाई (Cow)',
                  animalBreed: '',
                  animalNameOrTag: '',
                  chiefComplaint: '',
                  temperatureC: '',
                  pulseBpm: '',
                  respirationRpm: '',
                  weightKg: 0,
                  assignedVet: '',
                  consultationFee: 0,
                  priority: 'normal',
                });
                setShowModal(true);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.52rem 1rem', borderRadius: '9px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
            >
              <Plus size={16} /> नयाँ OPD टिकट काट्नुहोस्
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="agri-pro-table">
            <thead>
              <tr>
                <th>टोकन / OPD नं.</th>
                <th>पशुधनी र पशु विवरण</th>
                <th>मुख्य समस्या र भाइटल्स</th>
                <th>चिकित्सक / अवस्था</th>
                <th style={{ textAlign: 'center' }}>पालो र सेवा कार्य</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>OPD विवरण लोड हुँदैछ...</td></tr>
              ) : scopedVisits.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>कुनै OPD टिकट भेटिएन। नयाँ टिकट जारी गर्नुहोस्।</td></tr>
              ) : (
                scopedVisits.map((v) => {
                  const st = OPD_STATUS_META[v.status] || OPD_STATUS_META.waiting;
                  return (
                    <tr key={v.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '38px', height: '32px', borderRadius: '8px', background: '#0284c7', color: '#fff', fontWeight: 900, fontSize: '0.95rem' }}>
                            #{v.tokenNumber}
                          </span>
                          <div>
                            <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '0.82rem', color: '#0f172a' }}>{v.opdNo}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{v.visitDateBs || v.visitDate}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{v.ownerName} <span style={{ fontSize: '0.74rem', color: '#64748b' }}>(वडा {v.ownerWard})</span></div>
                        <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                          {v.animalSpecies} {v.animalNameOrTag ? `• ${v.animalNameOrTag}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a', maxWidth: '280px' }}>{v.chiefComplaint}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          {v.temperatureC ? `ताप: ${v.temperatureC} | ` : ''}
                          {v.weightKg ? `तौल: ${v.weightKg}kg | ` : ''}
                          शुल्क: रु. {v.consultationFee}
                        </div>
                      </td>
                      <td>
                        <span style={{ display: 'inline-block', padding: '3px 9px', borderRadius: '999px', background: st.bg, color: st.color, fontSize: '0.74rem', fontWeight: 800 }}>
                          {st.label}
                        </span>
                        {v.priority !== 'normal' && (
                          <span style={{ marginLeft: '6px', padding: '2px 7px', borderRadius: '6px', background: '#fee2e2', color: '#b91c1c', fontSize: '0.7rem', fontWeight: 900 }}>
                            {v.priority === 'emergency' ? 'आकस्मिक' : 'जरुरी'}
                          </span>
                        )}
                        <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '3px' }}>{v.assignedVet || '-'}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', flexWrap: 'wrap' }}>
                          {v.status === 'waiting' && (
                            <button type="button" onClick={() => statusMutation.mutate({ id: v.id, status: 'in_consultation' })} title="जाँच सुरु" style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#dbeafe', color: '#1d4ed8', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Play size={12} /> जाँच सुरु
                            </button>
                          )}
                          {(v.status === 'waiting' || v.status === 'in_consultation') && (
                            <>
                              <button type="button" onClick={() => onWriteEhr(v)} title="EHR तथा उपचार लेख्नुहोस्" style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <FileText size={12} /> EHR
                              </button>
                              <button type="button" onClick={() => statusMutation.mutate({ id: v.id, status: 'completed' })} title="सम्पन्न" style={{ padding: '4px 7px', borderRadius: '6px', border: 'none', background: '#d1fae5', color: '#065f46', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer' }}>
                                <CheckCircle2 size={13} />
                              </button>
                              <button type="button" onClick={() => statusMutation.mutate({ id: v.id, status: 'cancelled' })} title="रद्द" style={{ padding: '4px 7px', borderRadius: '6px', border: 'none', background: '#f1f5f9', color: '#64748b', cursor: 'pointer' }}>
                                <XCircle size={13} />
                              </button>
                            </>
                          )}
                          <button type="button" onClick={() => onOpenBillingForVisit(v)} title="बिल र औषधि पसल" style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#f3e8ff', color: '#6b21a8', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <Receipt size={12} /> बिल
                          </button>
                          <button type="button" onClick={() => onPrintSlip(v)} title="टिकट प्रिन्ट" style={{ padding: '4px 7px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', color: '#334155', cursor: 'pointer' }}>
                            <Printer size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem', overflowY: 'auto' }}>
          <div className="agri-glass-card" style={{ maxWidth: '640px', width: '100%', padding: '1.5rem', background: '#fff', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1.1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={18} color="#0284c7" /> नयाँ ओपीडी (OPD) दर्ता र टोकन फारम
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.ownerName || !form.chiefComplaint) return;
                createMutation.mutate(form);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>दर्ता भएको पशु छान्नुहोस् (वैकल्पिक — वा सीधै विवरण भर्नुहोस्)</label>
                <select value={form.animalId || ''} onChange={(e) => handleSelectAnimal(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}>
                  <option value="">-- वाक-इन / सीधै प्रविष्टि (Walk-in) --</option>
                  {animals.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.registrationNo} — {a.ownerName} ({a.species}{a.tagNumber ? `, ट्याग: ${a.tagNumber}` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पशुधनीको नाम *</label>
                  <input type="text" required value={form.ownerName || ''} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>सम्पर्क नं.</label>
                  <input type="text" value={form.ownerPhone || ''} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>वडा नं.</label>
                  <select value={form.ownerWard || 1} onChange={(e) => setForm({ ...form, ownerWard: parseInt(e.target.value, 10) || 1 })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {Array.from({ length: wardCount }, (_, i) => i + 1).map((w) => <option key={w} value={w}>वडा {w}</option>)}
                  </select>
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पशु प्रजाति *</label>
                  <select value={form.animalSpecies || 'गाई (Cow)'} onChange={(e) => setForm({ ...form, animalSpecies: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {VET_SPECIES_OPTIONS.map((sp) => <option key={sp.label} value={sp.label}>{sp.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पशु ट्याग / नाम</label>
                  <input type="text" value={form.animalNameOrTag || ''} onChange={(e) => setForm({ ...form, animalNameOrTag: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>मिति (वि.सं.)</label>
                  <input type="text" value={form.visitDateBs || ''} onChange={(e) => setForm({ ...form, visitDateBs: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>मुख्य समस्या / लक्षण (Chief Complaint) *</label>
                <textarea rows={2} required placeholder="ज्वरो आएको, खान छोडेको, चोटपटक वा पेट फुलेको..." value={form.chiefComplaint || ''} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
              </div>

              <div className="agri-grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, marginBottom: '4px' }}>तापक्रम (°F/°C)</label>
                  <input type="text" placeholder="102.5 °F" value={form.temperatureC || ''} onChange={(e) => setForm({ ...form, temperatureC: e.target.value })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, marginBottom: '4px' }}>धड्कन (BPM)</label>
                  <input type="text" placeholder="68/min" value={form.pulseBpm || ''} onChange={(e) => setForm({ ...form, pulseBpm: e.target.value })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, marginBottom: '4px' }}>तौल (Kg)</label>
                  <input type="number" step="0.5" min={0} value={form.weightKg ?? 0} onChange={(e) => setForm({ ...form, weightKg: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, marginBottom: '4px' }}>OPD शुल्क (रु.)</label>
                  <input type="number" min={0} value={form.consultationFee ?? 0} onChange={(e) => setForm({ ...form, consultationFee: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>चिकित्सक / प्राविधिक</label>
                  <input type="text" placeholder="पशु चिकित्सक / JTA को नाम" value={form.assignedVet || ''} onChange={(e) => setForm({ ...form, assignedVet: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>प्राथमिकता (Priority)</label>
                  <select value={form.priority || 'normal'} onChange={(e) => setForm({ ...form, priority: e.target.value as any })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    <option value="normal">सामान्य (Normal)</option>
                    <option value="urgent">जरुरी (Urgent)</option>
                    <option value="emergency">आकस्मिक (Emergency)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.4rem' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
                <button type="submit" disabled={createMutation.isPending} style={{ padding: '0.55rem 1.35rem', borderRadius: '8px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  {createMutation.isPending ? 'जारी हुँदै...' : 'टोकन जारी र प्रिन्ट गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

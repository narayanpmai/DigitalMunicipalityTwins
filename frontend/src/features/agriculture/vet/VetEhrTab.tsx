import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Printer,
  FileText,
  X,
  Trash2,
  HeartPulse,
  Syringe,
  Receipt,
} from 'lucide-react';
import { VetMedicine } from '../../../api/agriculture';
import {
  vetHospitalApi,
  VetAnimalFullHistory,
  VetAnimalRecord,
  VetOpdVisit,
  VetPrescriptionItem,
} from '../../../api/vetHospital';
import { EHR_OUTCOME_META, getTodayBsNepali } from './vetConstants';

interface Props {
  animals: VetAnimalRecord[];
  medicines: VetMedicine[];
  selectedAnimalId: string;
  onSelectAnimalId: (id: string) => void;
  prefillVisit: VetOpdVisit | null;
  openRecordSignal: number;
  onClearPrefillVisit: () => void;
  onPrintEhrCard: (history: VetAnimalFullHistory) => void;
  onOpenBillingForAnimal: (animalId: string, opdVisitId?: string) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const VetEhrTab: React.FC<Props> = ({
  animals,
  medicines,
  selectedAnimalId,
  onSelectAnimalId,
  prefillVisit,
  openRecordSignal,
  onClearPrefillVisit,
  onPrintEhrCard,
  onOpenBillingForAnimal,
  onToast,
}) => {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);

  const [form, setForm] = useState({
    animalId: '',
    opdVisitId: '',
    visitDateBs: getTodayBsNepali(),
    pastIllnessHistory: '',
    chiefComplaints: '',
    clinicalFindings: '',
    diagnosis: '',
    differentialDiagnosis: '',
    treatmentGiven: '',
    labTestsOrdered: '',
    labResults: '',
    vaccinationNote: '',
    followUpDateBs: '',
    attendingVet: '',
    outcome: 'under_treatment' as const,
    markOpdCompleted: true,
  });

  const [rxRows, setRxRows] = useState<VetPrescriptionItem[]>([]);

  useEffect(() => {
    if (prefillVisit && openRecordSignal > 0) {
      setForm({
        animalId: prefillVisit.animalId || selectedAnimalId || '',
        opdVisitId: prefillVisit.id,
        visitDateBs: prefillVisit.visitDateBs || getTodayBsNepali(),
        pastIllnessHistory: '',
        chiefComplaints: prefillVisit.chiefComplaint || '',
        clinicalFindings: `Temp: ${prefillVisit.temperatureC || '-'}, Pulse: ${prefillVisit.pulseBpm || '-'}, Wt: ${prefillVisit.weightKg || 0} kg`,
        diagnosis: '',
        differentialDiagnosis: '',
        treatmentGiven: '',
        labTestsOrdered: '',
        labResults: '',
        vaccinationNote: '',
        followUpDateBs: '',
        attendingVet: prefillVisit.assignedVet || '',
        outcome: 'under_treatment',
        markOpdCompleted: true,
      });
      setRxRows([]);
      setShowAddModal(true);
    }
  }, [prefillVisit, openRecordSignal, selectedAnimalId]);

  const { data: selectedHistory, isLoading: loadingHistory } = useQuery({
    queryKey: ['vet-hospital-ehr-history', selectedAnimalId],
    queryFn: () => vetHospitalApi.getAnimalHistory(selectedAnimalId),
    enabled: Boolean(selectedAnimalId),
  });

  const { data: recentRecords = [], isLoading: loadingAll } = useQuery({
    queryKey: ['vet-hospital-ehr-list'],
    queryFn: () => vetHospitalApi.listEhrRecords(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      vetHospitalApi.createEhrRecord({
        ...form,
        prescriptions: rxRows.filter((r) => r.medicineName.trim()),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-ehr-list'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-ehr-history', created.animalId] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-opd'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-public-summary'] });
      onSelectAnimalId(created.animalId);
      setShowAddModal(false);
      onClearPrefillVisit();
      onToast('success', `EHR अभिलेख (${created.recordNo}) सफलतापूर्वक सुरक्षित गरियो!`);
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'EHR सुरक्षित गर्न सकिएन');
    },
  });

  const openBlankEhrModal = () => {
    onClearPrefillVisit();
    setForm({
      animalId: selectedAnimalId || animals[0]?.id || '',
      opdVisitId: '',
      visitDateBs: getTodayBsNepali(),
      pastIllnessHistory: '',
      chiefComplaints: '',
      clinicalFindings: '',
      diagnosis: '',
      differentialDiagnosis: '',
      treatmentGiven: '',
      labTestsOrdered: '',
      labResults: '',
      vaccinationNote: '',
      followUpDateBs: '',
      attendingVet: '',
      outcome: 'under_treatment',
      markOpdCompleted: true,
    });
    setRxRows([]);
    setShowAddModal(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Animal EHR Selector & Header */}
      <div className="agri-glass-card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ flex: '1 1 320px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#065f46', marginBottom: '4px' }}>
            🩺 पशु छान्नुहोस् (पूर्ण EHR इतिहास हेर्न)
          </label>
          <select
            value={selectedAnimalId}
            onChange={(e) => onSelectAnimalId(e.target.value)}
            style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontWeight: 700, fontSize: '0.86rem' }}
          >
            <option value="">-- सबै पशुहरूको हालैका EHR जाँचहरू ({recentRecords.length}) --</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.registrationNo} — {a.ownerName} ({a.species}{a.tagNumber ? `, ट्याग: ${a.tagNumber}` : ''})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          {selectedHistory && (
            <>
              <button
                type="button"
                onClick={() => onPrintEhrCard(selectedHistory)}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.52rem 0.95rem', borderRadius: '9px', border: '1.5px solid #059669', background: '#fff', color: '#065f46', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <Printer size={15} /> पूर्ण EHR कार्ड प्रिन्ट
              </button>
              <button
                type="button"
                onClick={() => onOpenBillingForAnimal(selectedHistory.animal.id)}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.52rem 0.95rem', borderRadius: '9px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                <Receipt size={15} /> बिलिङ / औषधि पसल
              </button>
            </>
          )}
          <button
            type="button"
            onClick={openBlankEhrModal}
            disabled={animals.length === 0}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.52rem 1rem', borderRadius: '9px', border: 'none', background: animals.length === 0 ? '#94a3b8' : '#059669', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: animals.length === 0 ? 'not-allowed' : 'pointer' }}
          >
            <Plus size={16} /> नयाँ EHR जाँच थप्नुहोस्
          </button>
        </div>
      </div>

      {/* Longitudinal Selected Animal View */}
      {selectedAnimalId ? (
        loadingHistory ? (
          <div className="agri-glass-card" style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>EHR इतिहास लोड हुँदैछ...</div>
        ) : selectedHistory ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Summary Banner */}
            <div className="agri-glass-card" style={{ padding: '1rem 1.25rem', borderLeft: '5px solid #059669', background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#059669' }}>{selectedHistory.animal.registrationNo} {selectedHistory.animal.tagNumber ? `• ट्याग: ${selectedHistory.animal.tagNumber}` : ''}</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>
                    {selectedHistory.animal.species} {selectedHistory.animal.breed ? `(${selectedHistory.animal.breed})` : ''} — धनी: {selectedHistory.animal.ownerName}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    वडा नं. {selectedHistory.animal.ownerWard} | सम्पर्क: {selectedHistory.animal.ownerPhone || '-'} | उमेर: {selectedHistory.animal.ageDisplay || `${selectedHistory.animal.ageMonths} महिना`} | तौल: {selectedHistory.animal.weightKg} kg
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="agri-badge agri-badge-info">OPD: {selectedHistory.summary.totalOpdVisits}</span>
                  <span className="agri-badge agri-badge-success">EHR: {selectedHistory.summary.totalClinicalRecords}</span>
                  <span className="agri-badge agri-badge-warning">खोप: {selectedHistory.summary.totalVaccinations}</span>
                  <span className="agri-badge agri-badge-info">कुल बिल: रु. {selectedHistory.summary.totalAmountPaidNpr.toFixed(0)}</span>
                </div>
              </div>
            </div>

            {/* Encounter Timeline */}
            <div className="agri-glass-card" style={{ padding: '1rem 1.25rem' }}>
              <h4 style={{ margin: '0 0 0.85rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HeartPulse size={18} color="#059669" /> पुराना रोग, उपचार तथा औषधिको क्रमिक इतिहास (Timeline)
              </h4>

              {selectedHistory.ehrRecords.length === 0 ? (
                <div style={{ color: '#64748b', padding: '1.25rem', textAlign: 'center', border: '1px dashed #cbd5e1', borderRadius: '10px' }}>
                  यस पशुको क्लिनिकल EHR रेकर्ड दर्ता भएको छैन। "नयाँ EHR जाँच थप्नुहोस्" बाट सुरु गर्नुहोस्।
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedHistory.ehrRecords.map((rec) => {
                    const out = EHR_OUTCOME_META[rec.outcome] || EHR_OUTCOME_META.under_treatment;
                    return (
                      <div key={rec.id} style={{ border: '1.5px solid #e2e8f0', borderRadius: '12px', padding: '0.9rem 1rem', background: '#fff' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.45rem' }}>
                          <div>
                            <span style={{ fontFamily: 'monospace', fontWeight: 900, color: '#059669', marginRight: '8px' }}>{rec.recordNo}</span>
                            <strong style={{ fontSize: '0.96rem', color: '#0f172a' }}>{rec.diagnosis}</strong>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.76rem', color: '#64748b' }}>{rec.visitDateBs || rec.createdAt?.slice(0, 10)}</span>
                            <span style={{ padding: '2px 9px', borderRadius: '999px', background: out.bg, color: out.color, fontSize: '0.74rem', fontWeight: 800 }}>{out.label}</span>
                          </div>
                        </div>

                        {rec.pastIllnessHistory && (
                          <div style={{ fontSize: '0.82rem', color: '#7c2d12', background: '#fff7ed', padding: '4px 8px', borderRadius: '6px', marginBottom: '0.35rem' }}>
                            <strong>पुराना रोगको इतिहास:</strong> {rec.pastIllnessHistory}
                          </div>
                        )}
                        <div style={{ fontSize: '0.83rem', color: '#334155', lineHeight: 1.55 }}>
                          {rec.chiefComplaints && <div><strong>लक्षण:</strong> {rec.chiefComplaints}</div>}
                          {rec.clinicalFindings && <div><strong>जाँच निष्कर्ष:</strong> {rec.clinicalFindings}</div>}
                          <div><strong>उपचार विधि:</strong> {rec.treatmentGiven}</div>
                          {(rec.labTestsOrdered || rec.labResults) && (
                            <div><strong>प्रयोगशाला परीक्षण:</strong> {rec.labTestsOrdered} {rec.labResults ? `— नतिजा: ${rec.labResults}` : ''}</div>
                          )}
                          {rec.prescriptions.length > 0 && (
                            <div style={{ marginTop: '4px', padding: '6px 9px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                              <strong>💊 Rx औषधि:</strong>{' '}
                              {rec.prescriptions.map((p) => `${p.medicineName}${p.dosage ? ` (${p.dosage}` : ''}${p.duration ? `, ${p.duration}` : ''}${p.dosage ? ')' : ''} × ${p.quantity}`).join(' | ')}
                            </div>
                          )}
                          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '4px' }}>
                            चिकित्सक: {rec.attendingVet || '-'} {rec.followUpDateBs ? `| फलो-अप मिति: ${rec.followUpDateBs}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedHistory.vaccinations.length > 0 && (
                <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ fontWeight: 900, fontSize: '0.88rem', color: '#0369a1', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Syringe size={15} /> सम्बन्धित खोप अभिलेख ({selectedHistory.vaccinations.length})
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {selectedHistory.vaccinations.map((v) => (
                      <span key={v.id} className="agri-badge agri-badge-info">
                        {v.vaccineName} • {v.vaccinatedDateBs} ({v.earTagNumber})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null
      ) : (
        /* Global Recent EHR Feed */
        <div className="agri-glass-card" style={{ padding: 0 }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>EHR नं. / मिति</th>
                  <th>पशु र धनी</th>
                  <th>निदान (Diagnosis) र पुराना रोग</th>
                  <th>उपचार र औषधि</th>
                  <th style={{ textAlign: 'center' }}>अवस्था / कार्य</th>
                </tr>
              </thead>
              <tbody>
                {loadingAll ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>EHR अभिलेख लोड हुँदैछ...</td></tr>
                ) : recentRecords.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>अहिलेसम्म EHR रेकर्ड छैन। पहिले पशु दर्ता गरी EHR प्रविष्ट गर्नुहोस्।</td></tr>
                ) : (
                  recentRecords.map((rec) => {
                    const out = EHR_OUTCOME_META[rec.outcome] || EHR_OUTCOME_META.under_treatment;
                    return (
                      <tr key={rec.id}>
                        <td>
                          <div style={{ fontWeight: 900, fontFamily: 'monospace', color: '#059669' }}>{rec.recordNo}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{rec.visitDateBs || rec.createdAt?.slice(0, 10)}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 800, color: '#0f172a' }}>{rec.animal?.ownerName || '-'}</div>
                          <div style={{ fontSize: '0.76rem', color: '#475569' }}>{rec.animal?.species || '-'} {rec.animal?.registrationNo ? `(${rec.animal.registrationNo})` : ''}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 800, color: '#b45309' }}>{rec.diagnosis}</div>
                          {rec.pastIllnessHistory && <div style={{ fontSize: '0.74rem', color: '#64748b' }}>पूर्व रोग: {rec.pastIllnessHistory}</div>}
                        </td>
                        <td>
                          <div style={{ fontSize: '0.82rem', maxWidth: '280px' }}>{rec.treatmentGiven}</div>
                          {rec.prescriptions.length > 0 && <div style={{ fontSize: '0.73rem', color: '#0369a1' }}>💊 {rec.prescriptions.map((p) => p.medicineName).join(', ')}</div>}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '999px', background: out.bg, color: out.color, fontSize: '0.72rem', fontWeight: 800, marginBottom: '4px' }}>
                            {out.label}
                          </span>
                          <div>
                            <button type="button" onClick={() => onSelectAnimalId(rec.animalId)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <FileText size={12} /> पूरा इतिहास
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
      )}

      {/* Modal: Add EHR Clinical Record */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem', overflowY: 'auto' }}>
          <div className="agri-glass-card" style={{ maxWidth: '720px', width: '100%', padding: '1.5rem', background: '#fff', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1.1rem', color: '#0f172a' }}>🩺 नयाँ क्लिनिकल EHR जाँच तथा उपचार प्रविष्टि</h3>
              <button type="button" onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.animalId || !form.diagnosis || !form.treatmentGiven) return;
                createMutation.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
            >
              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>दर्ता भएको पशु *</label>
                  <select required value={form.animalId} onChange={(e) => setForm({ ...form, animalId: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}>
                    <option value="">-- पशु छान्नुहोस् --</option>
                    {animals.map((a) => <option key={a.id} value={a.id}>{a.registrationNo} — {a.ownerName} ({a.species})</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>जाँच मिति (वि.सं.)</label>
                  <input type="text" value={form.visitDateBs} onChange={(e) => setForm({ ...form, visitDateBs: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पुराना रोग / शल्यक्रिया / एलर्जी इतिहास (Past Medical History)</label>
                <input type="text" placeholder="जस्तै: ६ महिनाअघि खोरेत देखिएको, डिवर्मिङ गरिएको..." value={form.pastIllnessHistory} onChange={(e) => setForm({ ...form, pastIllnessHistory: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>मुख्य लक्षण (Complaints)</label>
                  <textarea rows={2} value={form.chiefComplaints} onChange={(e) => setForm({ ...form, chiefComplaints: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>क्लिनिकल जाँच विवरण (Vitals/Findings)</label>
                  <textarea rows={2} value={form.clinicalFindings} onChange={(e) => setForm({ ...form, clinicalFindings: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>रोग निदान (Diagnosis) *</label>
                  <input type="text" required placeholder="जस्तै: थुनेलो / Mastitis" value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>प्रयोगशाला परीक्षण तथा नतिजा</label>
                  <input type="text" placeholder="जस्तै: गोबर/रगत/CMT परीक्षण नेगेटिभ" value={form.labResults} onChange={(e) => setForm({ ...form, labResults: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>गरिएको उपचार तथा प्रक्रिया (Treatment Given) *</label>
                <textarea rows={2} required placeholder="सलाइन, एन्टिबायोटिक सुई, घाउ सफाइ..." value={form.treatmentGiven} onChange={(e) => setForm({ ...form, treatmentGiven: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
              </div>

              {/* Rx Prescriptions */}
              <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>💊 सिफारिस औषधि तालिका (Prescriptions)</strong>
                  <button
                    type="button"
                    onClick={() => setRxRows((prev) => [...prev, { medicineId: '', medicineName: '', dosage: '', duration: '', quantity: 1 }])}
                    style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #059669', background: '#fff', color: '#059669', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    + औषधि थप्नुहोस्
                  </button>
                </div>
                {rxRows.map((rx, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 1fr 0.7fr auto', gap: '6px', marginBottom: '6px', alignItems: 'center' }}>
                    <input
                      type="text"
                      list="vet-med-options"
                      placeholder="औषधिको नाम"
                      value={rx.medicineName}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = medicines.find((m) => m.medicineName === val);
                        setRxRows((prev) => prev.map((r, i) => (i === idx ? { ...r, medicineName: val, medicineId: matched?.id || '' } : r)));
                      }}
                      style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                    />
                    <input type="text" placeholder="मात्रा (10ml)" value={rx.dosage || ''} onChange={(e) => setRxRows((prev) => prev.map((r, i) => (i === idx ? { ...r, dosage: e.target.value } : r)))} style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }} />
                    <input type="text" placeholder="अवधि (3 दिन)" value={rx.duration || ''} onChange={(e) => setRxRows((prev) => prev.map((r, i) => (i === idx ? { ...r, duration: e.target.value } : r)))} style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }} />
                    <input type="number" min={1} value={rx.quantity} onChange={(e) => setRxRows((prev) => prev.map((r, i) => (i === idx ? { ...r, quantity: parseInt(e.target.value, 10) || 1 } : r)))} style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }} />
                    <button type="button" onClick={() => setRxRows((prev) => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={14} /></button>
                  </div>
                ))}
                <datalist id="vet-med-options">
                  {medicines.map((m) => <option key={m.id} value={m.medicineName} />)}
                </datalist>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>उपचार अवस्था (Outcome)</label>
                  <select value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value as any })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    <option value="under_treatment">उपचार जारी</option>
                    <option value="recovered">निको भएको</option>
                    <option value="referred">रिफर गरिएको</option>
                    <option value="critical">गम्भीर</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>चिकित्सकको नाम</label>
                  <input type="text" value={form.attendingVet} onChange={(e) => setForm({ ...form, attendingVet: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>फलो-अप मिति (वि.सं.)</label>
                  <input type="text" placeholder="जस्तै: २०८३/०९/०२" value={form.followUpDateBs} onChange={(e) => setForm({ ...form, followUpDateBs: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.4rem' }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
                <button type="submit" disabled={createMutation.isPending} style={{ padding: '0.55rem 1.35rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  {createMutation.isPending ? 'सुरक्षित हुँदै...' : 'EHR रेकर्ड सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

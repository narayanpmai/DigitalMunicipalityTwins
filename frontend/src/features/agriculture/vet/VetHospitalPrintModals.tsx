import React from 'react';
import { Printer, X, FileText, Stethoscope, Receipt } from 'lucide-react';
import {
  VetAnimalFullHistory,
  VetBillRecord,
  VetOpdVisit,
} from '../../../api/vetHospital';
import {
  EHR_OUTCOME_META,
  OPD_STATUS_META,
  PAYMENT_METHOD_LABELS,
  VetHospitalBranding,
} from './vetConstants';

interface OpdSlipProps {
  visit: VetOpdVisit | null;
  branding: VetHospitalBranding;
  onClose: () => void;
}

export const VetOpdSlipModal: React.FC<OpdSlipProps> = ({ visit, branding, onClose }) => {
  if (!visit) return null;
  const statusInfo = OPD_STATUS_META[visit.status] || OPD_STATUS_META.waiting;
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
      <div className="agri-glass-card" style={{ maxWidth: '520px', width: '100%', padding: '1.75rem', backgroundColor: '#ffffff', borderRadius: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 900, fontSize: '1.05rem', color: '#0f172a' }}>
            <Stethoscope size={20} color="#0284c7" /> भेटेरिनरी ओपीडी टिकट पुर्जी (OPD Ticket)
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={20} />
          </button>
        </div>

        <div id="vet-printable-opd" style={{ border: '2px solid #0284c7', borderRadius: '12px', padding: '1.25rem', background: '#f8fafc', fontSize: '0.86rem', lineHeight: 1.7 }}>
          <div style={{ textAlign: 'center', borderBottom: '1.5px solid #cbd5e1', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>{branding.province}</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0369a1' }}>{branding.municipalityName}</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155' }}>{branding.vetCenterName}</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#e0f2fe', padding: '0.65rem 0.9rem', borderRadius: '10px', marginBottom: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0369a1' }}>ओपीडी नम्बर</div>
              <div style={{ fontWeight: 900, color: '#0f172a', fontFamily: 'monospace' }}>{visit.opdNo}</div>
            </div>
            <div style={{ textAlign: 'center', background: '#0284c7', color: '#fff', padding: '0.35rem 1rem', borderRadius: '8px' }}>
              <div style={{ fontSize: '0.68rem', opacity: 0.9 }}>टोकन नं.</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, lineHeight: 1.1 }}>#{visit.tokenNumber}</div>
            </div>
          </div>

          <div className="agri-grid-2">
            <div><strong>मिति:</strong> {visit.visitDateBs || visit.visitDate}</div>
            <div><strong>अवस्था:</strong> {statusInfo.label}</div>
            <div><strong>पशुधनी:</strong> {visit.ownerName}</div>
            <div><strong>सम्पर्क / वडा:</strong> {visit.ownerPhone || '-'} (वडा {visit.ownerWard})</div>
            <div><strong>पशु प्रजाति/नश्ल:</strong> {visit.animalSpecies} {visit.animalBreed ? `(${visit.animalBreed})` : ''}</div>
            <div><strong>पशु ट्याग/नाम:</strong> {visit.animalNameOrTag || '-'}</div>
          </div>

          <div style={{ marginTop: '0.75rem', paddingTop: '0.65rem', borderTop: '1px dashed #cbd5e1' }}>
            <div><strong>मुख्य समस्या (Complaint):</strong> {visit.chiefComplaint}</div>
            <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '0.3rem' }}>
              तापक्रम: {visit.temperatureC || '-'} | धड्कन: {visit.pulseBpm || '-'} | श्वासप्रश्वास: {visit.respirationRpm || '-'} | तौल: {visit.weightKg || 0} kg
            </div>
            <div style={{ marginTop: '0.3rem' }}>
              <strong>चिकित्सक:</strong> {visit.assignedVet || 'ड्युटी पशु चिकित्सक'} | <strong>OPD शुल्क:</strong> रु. {visit.consultationFee.toFixed(2)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
          <button type="button" onClick={onClose} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>बन्द</button>
          <button type="button" onClick={() => window.print()} style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: '#0284c7', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Printer size={16} /> टिकट प्रिन्ट
          </button>
        </div>
      </div>
    </div>
  );
};

interface EhrPrintProps {
  history: VetAnimalFullHistory | null;
  branding: VetHospitalBranding;
  onClose: () => void;
}

export const VetAnimalEhrPrintModal: React.FC<EhrPrintProps> = ({ history, branding, onClose }) => {
  if (!history) return null;
  const { animal, ehrRecords, vaccinations, bills, summary } = history;
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem', overflowY: 'auto' }}>
      <div className="agri-glass-card" style={{ maxWidth: '780px', width: '100%', padding: '1.75rem', backgroundColor: '#ffffff', borderRadius: '18px', maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 900, fontSize: '1.1rem', color: '#0f172a' }}>
            <FileText size={20} color="#059669" /> पशु स्वास्थ्य इलेक्ट्रोनिक रेकर्ड (Veterinary EHR Card)
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ border: '2px solid #059669', borderRadius: '12px', padding: '1.25rem', background: '#ffffff', fontSize: '0.84rem', lineHeight: 1.6 }}>
          <div style={{ textAlign: 'center', borderBottom: '2px solid #059669', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>{branding.province}</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#065f46' }}>{branding.municipalityName}</div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#047857' }}>{branding.vetCenterName} — एकीकृत पशु स्वास्थ्य अभिलेख</div>
          </div>

          <div className="agri-grid-3" style={{ background: '#f0fdf4', padding: '0.75rem', borderRadius: '10px', marginBottom: '0.85rem' }}>
            <div><strong>दर्ता नं:</strong> {animal.registrationNo}</div>
            <div><strong>ट्याग नं:</strong> {animal.tagNumber || '-'}</div>
            <div><strong>पशुको नाम:</strong> {animal.animalName || '-'}</div>
            <div><strong>प्रजाति / नश्ल:</strong> {animal.species} ({animal.breed || '-'})</div>
            <div><strong>उमेर / लिङ्ग:</strong> {animal.ageDisplay || `${animal.ageMonths} महिना`} • {animal.gender || '-'}</div>
            <div><strong>तौल:</strong> {animal.weightKg} kg</div>
            <div><strong>पशुधनी:</strong> {animal.ownerName}</div>
            <div><strong>फोन:</strong> {animal.ownerPhone || '-'}</div>
            <div><strong>ठेगाना:</strong> वडा नं. {animal.ownerWard} {animal.ownerTole ? `(${animal.ownerTole})` : ''}</div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
            <span>कुल ओपीडी: {summary.totalOpdVisits}</span>
            <span>उपचार अभिलेख: {summary.totalClinicalRecords}</span>
            <span>खोप रेकर्ड: {summary.totalVaccinations}</span>
            <span>कुल बिल: रु. {summary.totalAmountPaidNpr.toFixed(2)}</span>
          </div>

          <div style={{ fontWeight: 900, color: '#065f46', marginBottom: '0.4rem' }}>क्लिनिकल तथा उपचार इतिहास (Clinical History)</div>
          {ehrRecords.length === 0 ? (
            <div style={{ color: '#64748b', marginBottom: '0.75rem' }}>अहिलेसम्म क्लिनिकल EHR रेकर्ड प्रविष्ट भएको छैन।</div>
          ) : (
            ehrRecords.map((rec) => (
              <div key={rec.id} style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.65rem', marginBottom: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                  <span>{rec.recordNo} — {rec.diagnosis}</span>
                  <span>{rec.visitDateBs || rec.createdAt?.slice(0, 10)} ({(EHR_OUTCOME_META[rec.outcome] || {}).label || rec.outcome})</span>
                </div>
                {rec.pastIllnessHistory && <div><strong>पुराना रोग:</strong> {rec.pastIllnessHistory}</div>}
                <div><strong>लक्षण/जाँच:</strong> {rec.chiefComplaints || '-'} | {rec.clinicalFindings || '-'}</div>
                <div><strong>उपचार:</strong> {rec.treatmentGiven}</div>
                {rec.prescriptions.length > 0 && (
                  <div><strong>औषधि:</strong> {rec.prescriptions.map((p) => `${p.medicineName} (${p.dosage || ''} × ${p.quantity})`).join(', ')}</div>
                )}
                <div style={{ fontSize: '0.76rem', color: '#475569' }}>चिकित्सक: {rec.attendingVet || '-'}</div>
              </div>
            ))
          )}

          {vaccinations.length > 0 && (
            <div style={{ marginTop: '0.65rem' }}>
              <div style={{ fontWeight: 900, color: '#0369a1', marginBottom: '0.3rem' }}>खोप इतिहास (Vaccinations)</div>
              {vaccinations.map((v) => (
                <div key={v.id} style={{ fontSize: '0.8rem' }}>• {v.vaccineName} ({v.vaccinatedDateBs}) — ब्याच: {v.batchNumber || '-'}</div>
              ))}
            </div>
          )}

          {bills.length > 0 && (
            <div style={{ marginTop: '0.65rem' }}>
              <div style={{ fontWeight: 900, color: '#334155', marginBottom: '0.3rem' }}>बिलिङ सारांश</div>
              {bills.map((b) => (
                <div key={b.id} style={{ fontSize: '0.8rem' }}>• {b.billNo} ({b.billDateBs || b.createdAt?.slice(0, 10)}) — रु. {b.totalAmount.toFixed(2)} ({b.paymentStatus})</div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
          <button type="button" onClick={onClose} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>बन्द</button>
          <button type="button" onClick={() => window.print()} style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: '#059669', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Printer size={16} /> EHR कार्ड प्रिन्ट
          </button>
        </div>
      </div>
    </div>
  );
};

interface BillPrintProps {
  bill: VetBillRecord | null;
  branding: VetHospitalBranding;
  onClose: () => void;
}

export const VetBillReceiptModal: React.FC<BillPrintProps> = ({ bill, branding, onClose }) => {
  if (!bill) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
      <div className="agri-glass-card" style={{ maxWidth: '580px', width: '100%', padding: '1.75rem', backgroundColor: '#ffffff', borderRadius: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 900, fontSize: '1.05rem', color: '#0f172a' }}>
            <Receipt size={20} color="#7c3aed" /> भेटेरिनरी अस्पताल तथा औषधि पसल रसिद
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <X size={20} />
          </button>
        </div>

        <div id="vet-printable-bill" style={{ border: '2px solid #4c1d95', borderRadius: '12px', padding: '1.25rem', background: '#ffffff', fontSize: '0.84rem', lineHeight: 1.6 }}>
          <div style={{ textAlign: 'center', borderBottom: '1.5px solid #cbd5e1', paddingBottom: '0.65rem', marginBottom: '0.85rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>{branding.province}</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#4c1d95' }}>{branding.municipalityName}</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>{branding.vetCenterName} — सेवा तथा औषधि बिल</div>
          </div>

          <div className="agri-grid-2" style={{ marginBottom: '0.75rem' }}>
            <div><strong>रसिद नं:</strong> <span style={{ fontFamily: 'monospace' }}>{bill.billNo}</span></div>
            <div><strong>मिति:</strong> {bill.billDateBs || bill.createdAt?.slice(0, 10)}</div>
            <div><strong>पशुधनी:</strong> {bill.ownerName}</div>
            <div><strong>फोन / वडा:</strong> {bill.ownerPhone || '-'} (वडा {bill.ownerWard})</div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '0.75rem', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: '#f5f3ff', borderBottom: '1px solid #ddd6fe', textAlign: 'left' }}>
                <th style={{ padding: '6px' }}>विवरण</th>
                <th style={{ padding: '6px', textAlign: 'right' }}>परिमाण</th>
                <th style={{ padding: '6px', textAlign: 'right' }}>दर (रु.)</th>
                <th style={{ padding: '6px', textAlign: 'right' }}>रकम (रु.)</th>
              </tr>
            </thead>
            <tbody>
              {bill.consultationFee > 0 && (
                <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '6px' }}>ओपीडी तथा चिकित्सक परामर्श शुल्क</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>1</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{bill.consultationFee.toFixed(2)}</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{bill.consultationFee.toFixed(2)}</td>
                </tr>
              )}
              {bill.labFee > 0 && (
                <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '6px' }}>प्रयोगशाला (Lab / Diagnostic) परीक्षण शुल्क</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>1</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{bill.labFee.toFixed(2)}</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{bill.labFee.toFixed(2)}</td>
                </tr>
              )}
              {bill.procedureFee > 0 && bill.items.filter((i) => i.itemType !== 'medicine').length === 0 && (
                <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '6px' }}>शल्यक्रिया / उपचार प्रक्रिया शुल्क</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>1</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{bill.procedureFee.toFixed(2)}</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{bill.procedureFee.toFixed(2)}</td>
                </tr>
              )}
              {bill.items.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '6px' }}>
                    {item.description}
                    {item.batchNumber ? <span style={{ fontSize: '0.72rem', color: '#64748b' }}> (ब्याच: {item.batchNumber})</span> : ''}
                  </td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{item.quantity}</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{Number(item.unitPrice).toFixed(2)}</td>
                  <td style={{ padding: '6px', textAlign: 'right' }}>{Number(item.lineTotal ?? item.quantity * item.unitPrice).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ borderTop: '1.5px solid #cbd5e1', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ fontSize: '0.78rem', color: '#475569' }}>
              <div>भुक्तानी माध्यम: <strong>{PAYMENT_METHOD_LABELS[bill.paymentMethod] || bill.paymentMethod}</strong></div>
              <div>अवस्था: <strong>{bill.paymentStatus === 'paid' ? 'भुक्तानी सम्पन्न (Paid)' : bill.paymentStatus === 'waived' ? 'निःशुल्क / मिनाहा' : 'बाँकी (Pending)'}</strong></div>
              {bill.cashierName && <div>तयार पार्ने: {bill.cashierName}</div>}
            </div>
            <div style={{ textAlign: 'right' }}>
              {bill.discountAmount > 0 && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>छुट: - रु. {bill.discountAmount.toFixed(2)}</div>}
              <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#4c1d95' }}>जम्मा: रु. {bill.totalAmount.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
          <button type="button" onClick={onClose} style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>बन्द</button>
          <button type="button" onClick={() => window.print()} style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Printer size={16} /> बिल प्रिन्ट
          </button>
        </div>
      </div>
    </div>
  );
};

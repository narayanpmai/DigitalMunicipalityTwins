import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { dartaChalaniApi } from '../../../api/darta-chalani';
import {
  X,
  CheckCircle,
  XCircle,
  CheckSquare,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { BsCalendarModal } from '../../../components/common/BsCalendarModal';
import {
  CentralDocumentSheet,
  CentralPrintPreviewModal,
} from '../../../components/common/CentralLetterhead';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import { useTenant } from '../../../context/TenantContext';
import { formatNepaliTime } from '../dartaChalaniHelpers';

const TOK_PRESETS = [
  '१. नियमानुसार आवश्यक कारबाही गरी पेश गर्नुहोला।',
  '२. स्थलगत निरीक्षण तथा प्राविधिक जाँच गरी ३ दिनभित्र प्रतिवेदन पेश गर्नुहोला।',
  '३. सम्बन्धित फाँटबाट आवश्यक राय तथा टिप्पणीसहित निर्णयार्थ पेश गर्नुहोला।',
  '४. कानुन तथा मापदण्ड बमोजिम तुरुन्त फर्स्यौट गरी जानकारी गराउनुहोला।',
  '५. अभिलेखमा राखी आवश्यक कार्यान्वयन गर्नुहोला।',
  '६. बजेट तथा योजना शाखाबाट आवश्यक जाँचबुझ गरी पेश गर्नुहोला।',
  '७. न्यायिक समितिमा दर्ता गरी आवश्यक प्रक्रिया अगाडि बढाउनुहोला।',
];

export interface DartaChalaniActionModalsProps {
  activeTab: 'darta' | 'chalani';
  BRANCH_OPTIONS: string[];
  defaultBranchName: string;
  showTokModal: boolean;
  tokRecord: any | null;
  onCloseTokModal: () => void;
  showLetterModal: boolean;
  letterRecord: any | null;
  onCloseLetterModal: () => void;
  showSlipModal: boolean;
  slipRecord: any | null;
  onCloseSlipModal: () => void;
  showVerifyModal: boolean;
  onCloseVerifyModal: () => void;
  showDetailsModal: boolean;
  selectedRecord: any | null;
  onCloseDetailsModal: () => void;
  renderApprovalBadge: (status?: string) => React.ReactNode;
}

export const DartaChalaniActionModals: React.FC<DartaChalaniActionModalsProps> = ({
  activeTab,
  BRANCH_OPTIONS,
  defaultBranchName,
  showTokModal,
  tokRecord,
  onCloseTokModal,
  showLetterModal,
  letterRecord,
  onCloseLetterModal,
  showSlipModal,
  slipRecord,
  onCloseSlipModal,
  showVerifyModal,
  onCloseVerifyModal,
  showDetailsModal,
  selectedRecord,
  onCloseDetailsModal,
  renderApprovalBadge,
}) => {
  const queryClient = useQueryClient();
  let tenantSettings: any = null;
  try {
    const tenantCtx = useTenant();
    tenantSettings = tenantCtx?.settings;
  } catch {}

  const [deadlineCalendarOpen, setDeadlineCalendarOpen] = useState(false);
  const [tokForm, setTokForm] = useState({
    tokAdesh: '',
    assignedBranch: defaultBranchName || '',
    assignedOfficer: '',
    deadlineDate: '',
    priority: 'साधारण',
    tokGivenBy: 'प्रमुख प्रशासकीय अधिकृत',
    tokDate: '२०८२-०५-२०',
  });
  const [letterContent, setLetterContent] = useState('');
  const [verifySearchCode, setVerifySearchCode] = useState('');
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!showTokModal || !tokRecord) return;
    setTokForm({
      tokAdesh: tokRecord.tokAdesh || '',
      assignedBranch: tokRecord.assignedBranch || tokRecord.department || defaultBranchName,
      assignedOfficer: tokRecord.assignedOfficer || '',
      deadlineDate: tokRecord.deadlineDate || '',
      priority: tokRecord.priority || tokRecord.classification || 'साधारण',
      tokGivenBy: tokRecord.tokGivenBy || 'प्रमुख प्रशासकीय अधिकृत',
      tokDate: tokRecord.tokDate || 'मिति उपलब्ध छैन',
    });
  }, [showTokModal, tokRecord, defaultBranchName]);

  useEffect(() => {
    if (!showLetterModal || !letterRecord) return;
    setLetterContent(
      letterRecord.letterBody ||
        `महोदय,

उपरोक्त सम्बन्धमा प्रस्तुत गाउँपालिकाको निर्णयानुसार अनुरोध भएबमोजिम यस कार्यालयबाट आवश्यक कार्यान्वयनका लागि यो पत्र प्रेषित गरिएको छ।

यस पत्रको आधिकारिकता माथि रहेको वा तल उल्लेखित प्रमाणीकरण QR कोड स्क्यान गरी गाउँपालिकाको आधिकारिक डिजिटल ट्विन प्रणालीबाट तुरुन्त जाँच्न सकिनेछ।`
    );
  }, [showLetterModal, letterRecord]);

  useEffect(() => {
    if (showVerifyModal) {
      setVerifySearchCode('');
      setVerificationResult(null);
    }
  }, [showVerifyModal]);

  const tokAadeshMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => dartaChalaniApi.assignTokAdesh(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['darta-list'] });
      onCloseTokModal();
      toast.success('तोक आदेश सफलतापूर्वक जारी गरियो!');
    },
    onError: (err: any) => {
      toast.error('तोक आदेश त्रुटि: ' + (err?.message || 'असफल भयो'));
    },
  });

  const handleSaveTokAadesh = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokForm.tokAdesh.trim()) {
      toast.error('तोक आदेश / निर्देशन विवरण अनिवार्य छ।');
      return;
    }
    if (tokRecord) {
      tokAadeshMutation.mutate({
        id: tokRecord.id,
        data: tokForm,
      });
    }
  };

  const handleVerifySearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!verifySearchCode.trim()) return;
    setIsVerifying(true);
    setVerificationResult(null);
    try {
      const res: any = await dartaChalaniApi.verifyRecord(verifySearchCode.trim());
      setVerificationResult(res);
    } catch {
      setVerificationResult({ verified: false, message: 'प्रमाणीकरण असफल भयो वा कोड अमान्य छ।' });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <>
      {/* ─── TOK AADESH MODAL (तोक आदेश जारी गर्ने फाराम) ─── */}
      {showTokModal && tokRecord && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onCloseTokModal(); }}>
          <div className="modal-panel" style={{ maxWidth: '620px' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fffbeb' }}>
              <div>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>अधिकारिक तोक आदेश तथा शाखा हस्तान्तरण</span>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '2px 0 0 0', color: '#78350f' }}>
                  ✍️ तोक आदेश (दर्ता नं. {toNepaliDigits(tokRecord.registrationNo)})
                </h2>
              </div>
              <button onClick={() => onCloseTokModal()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveTokAadesh} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ padding: '0.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '0.85rem' }}>
                <div><strong>विषय:</strong> {tokRecord.subject}</div>
                <div style={{ color: '#475569', marginTop: '2px' }}><strong>पठाउने:</strong> {tokRecord.senderName} | <strong>दर्ता मिति:</strong> {toNepaliDigits(tokRecord.registeredDate)}</div>
              </div>

              {/* Quick Presets */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  मानक तोक आदेश चयन गर्नुहोस् (Quick Presets):
                </label>
                <select
                  className="dt-select"
                  style={{ width: '100%', fontSize: '0.85rem' }}
                  onChange={(e) => {
                    if (e.target.value) {
                      setTokForm({ ...tokForm, tokAdesh: e.target.value });
                    }
                  }}
                >
                  <option value="">-- तोक आदेशको मानक ढाँचा छान्नुहोस् --</option>
                  {TOK_PRESETS.map((p, idx) => (
                    <option key={idx} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Directive Textarea */}
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  तोक आदेश / निर्देशन ब्यहोरा (Directive) *
                </label>
                <textarea
                  className="dt-input"
                  rows={3}
                  placeholder="आधिकारिक तोक आदेश वा निर्देशन यहाँ लेख्नुहोस्..."
                  value={tokForm.tokAdesh}
                  onChange={(e) => setTokForm({ ...tokForm, tokAdesh: e.target.value })}
                  required
                />
              </div>

              {/* Branch & Officer */}
              <div className="dt-responsive-grid-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    तोकिएको शाखा / फाँट *
                  </label>
                  <select
                    className="dt-select"
                    style={{ width: '100%' }}
                    value={tokForm.assignedBranch}
                    onChange={(e) => setTokForm({ ...tokForm, assignedBranch: e.target.value })}
                  >
                    {BRANCH_OPTIONS.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    जिम्मेवार कर्मचारी (Officer Name)
                  </label>
                  <input
                    className="dt-input"
                    placeholder="उदा. राम प्रसाद अधिकारी (शाखा प्रमुख)"
                    value={tokForm.assignedOfficer}
                    onChange={(e) => setTokForm({ ...tokForm, assignedOfficer: e.target.value })}
                  />
                </div>
              </div>

              {/* Priority, Deadline, Given By */}
              <div className="dt-responsive-grid-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                      कार्यसम्पादन म्याद (Deadline वि.सं.)
                    </label>
                    <button
                      type="button"
                      onClick={() => setDeadlineCalendarOpen(true)}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        backgroundColor: '#eff6ff',
                        color: '#1d4ed8',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        border: '1px solid #bfdbfe',
                        cursor: 'pointer',
                      }}
                      title="म्याद मिति पात्रोबाट छान्नुहोस्"
                    >
                      पात्रो
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      className="dt-input"
                      style={{ cursor: 'pointer', flex: 1 }}
                      placeholder="२०८१-०६-०१"
                      value={tokForm.deadlineDate}
                      onClick={() => setDeadlineCalendarOpen(true)}
                      readOnly
                    />
                    <button
                      type="button"
                      onClick={() => setDeadlineCalendarOpen(true)}
                      style={{
                        padding: '0 10px',
                        backgroundColor: '#eff6ff',
                        border: '1px solid #93c5fd',
                        borderRadius: '6px',
                        color: '#1d4ed8',
                        cursor: 'pointer',
                      }}
                      title="नेपाली पात्रो खोल्नुहोस्"
                    >
                      <Calendar size={16} />
                    </button>
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    प्राथमिकता (Priority)
                  </label>
                  <select
                    className="dt-select"
                    style={{ width: '100%' }}
                    value={tokForm.priority}
                    onChange={(e) => setTokForm({ ...tokForm, priority: e.target.value })}
                  >
                    <option value="साधारण">साधारण (३ दिनभित्र)</option>
                    <option value="जरुरी">जरुरी (२४ घण्टाभित्र)</option>
                    <option value="तुरुन्त">तुरुन्त (आजै सम्पादन)</option>
                    <option value="अति जरुरी">अति जरुरी (तुरुन्त कारबाही)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  तोक आदेश दिने अधिकारी
                </label>
                <input
                  className="dt-input"
                  value={tokForm.tokGivenBy}
                  onChange={(e) => setTokForm({ ...tokForm, tokGivenBy: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                <button type="button" className="dt-btn dt-btn-outline" onClick={() => onCloseTokModal()}>रद्द</button>
                <button type="submit" className="dt-btn dt-btn-primary" style={{ backgroundColor: '#b45309', borderColor: '#b45309' }}>
                  <CheckSquare size={16} />
                  <span>तोक आदेश जारी गर्नुहोस् (Issue Tok)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── OFFICIAL LETTERHEAD & QR VERIFICATION MODAL ─── */}
      <CentralPrintPreviewModal
        isOpen={Boolean(showLetterModal && letterRecord)}
        onClose={() => onCloseLetterModal()}
        title="आधिकारिक बहिर्गमन पत्र प्रिन्ट (Official Dispatch Letter) - A4"
        targetElementId="printable-darta-chalani-letter"
        paperFormat="A4"
      >
        {letterRecord && (
          <CentralDocumentSheet
            id="printable-darta-chalani-letter"
            activeFiscalYear={toNepaliDigits(letterRecord.fiscalYear || '२०८३/०८४')}
            patraSankhya={toNepaliDigits(letterRecord.fiscalYear || '२०८३/०८४')}
            chalaniNo={toNepaliDigits(letterRecord.dispatchNo) || '-'}
            branchTitle={letterRecord.department || 'सामान्य प्रशासन तथा दर्ता-चलानी फाँट'}
            branchPlacement="left"
            dateLabel="चलानी मिति"
            dateBs={toNepaliDigits(letterRecord.dispatchDate) || ''}
            dateAd={letterRecord.dispatchDateAd || ''}
            showWatermark={true}
            showFooter={true}
            showNepalSambat={true}
          >
            <div style={{ padding: '1.25rem 0.5rem', minHeight: '380px' }}>
              {/* Recipient */}
              <div style={{ marginBottom: '1.25rem', fontSize: '0.95rem', lineHeight: 1.6 }}>
                <div>श्री <strong>{letterRecord.receiverName || letterRecord.receiver || letterRecord.recipientOrganization || 'सम्बन्धित निकाय / व्यक्ति'}</strong>,</div>
                {letterRecord.receiverAddress && <div style={{ color: '#334155' }}>ठेगाना: {letterRecord.receiverAddress}</div>}
              </div>

              {/* Subject */}
              <div style={{ textAlign: 'center', margin: '1.5rem 0 1.25rem 0', fontSize: '1.08rem', fontWeight: 700 }}>
                विषय: <span style={{ textDecoration: 'underline' }}>{letterRecord.subject || '-'}</span>
              </div>

              {/* Body */}
              <div style={{ minHeight: '220px', fontSize: '0.96rem', lineHeight: 1.85, whiteSpace: 'pre-wrap', textAlign: 'justify', margin: '1.25rem 0 2.5rem 0', color: '#1e293b' }}>
                {letterContent}
              </div>

              {/* Signature Block */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '3.5rem', paddingTop: '10px' }}>
                <div style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                  <div style={{ fontWeight: 700 }}>बोधार्थ (CC):</div>
                  <div>१. सम्बन्धित शाखा / कार्यालय अभिलेख</div>
                  <div>२. अध्यक्ष / प्रमुख प्रशासकीय अधिकृतको सचिवालय</div>
                </div>
                <div style={{ textAlign: 'center', minWidth: '220px' }}>
                  <div style={{ width: '160px', borderBottom: '1px dashed #64748b', margin: '0 auto 4px auto' }}></div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0f172a' }}>
                    {letterRecord.signedBy || 'प्रमुख प्रशासकीय अधिकृत'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>गाउँ कार्यपालिकाको कार्यालय</div>
                </div>
              </div>

              {/* DoIT NeGIF Electronic Dispatch Verification Footer Badge */}
              <div style={{ marginTop: '2.5rem', borderTop: '1px dashed #cbd5e1', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: '#64748b' }}>
                <div>🔐 नेपाल सरकारको विद्युतीय दर्ता-चलानी प्रणालीबाट प्रमाणित (DoIT NeGIF Standard)</div>
                <div>प्रमाणीकरण कोड: <strong style={{ color: '#1e3a8a', fontFamily: 'monospace' }}>{letterRecord.verificationCode || '-'}</strong></div>
              </div>
            </div>
          </CentralDocumentSheet>
        )}
      </CentralPrintPreviewModal>

      {/* ─── CITIZEN DARTA SLIP MODAL (नागरिक दर्ता भरपाई) ─── */}
      <CentralPrintPreviewModal
        isOpen={Boolean(showSlipModal && slipRecord)}
        onClose={() => onCloseSlipModal()}
        title="नागरिक दर्ता पावती / भरपाई (Registration Receipt Slip) - A5"
        targetElementId="printable-darta-slip-sheet"
        paperFormat="A5"
      >
        {slipRecord && (
          <CentralDocumentSheet
            id="printable-darta-slip-sheet"
            paperSize="A5"
            activeFiscalYear={toNepaliDigits(slipRecord.fiscalYear || '२०८३/०८४')}
            patraSankhya={toNepaliDigits(slipRecord.fiscalYear || '२०८३/०८४')}
            chalaniNo={toNepaliDigits(slipRecord.registrationNo) || '-'}
            branchTitle={slipRecord.assignedBranch || slipRecord.department || 'नागरिक सेवा तथा दर्ता फाँट'}
            documentTitle="नागरिक दर्ता पावती / भरपाई (REGISTRATION RECEIPT SLIP)"
            dateLabel="दर्ता मिति"
            dateBs={toNepaliDigits(slipRecord.registeredDate) || ''}
            showWatermark={true}
            showFooter={true}
            showNepalSambat={false}
          >
            <div style={{ padding: '0.85rem 0.5rem' }}>
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
                <table style={{ width: '100%', fontSize: '0.88rem', borderCollapse: 'collapse', lineHeight: 1.9 }}>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 700, width: '38%', color: '#475569' }}>दर्ता नम्बर (Reg No):</td>
                      <td style={{ fontWeight: 700, color: '#1d4ed8', fontSize: '1.15rem' }}>{toNepaliDigits(slipRecord.registrationNo)}</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700, color: '#475569' }}>दर्ता मिति (Date):</td>
                      <td>{toNepaliDigits(slipRecord.registeredDate)} (आ.व. {toNepaliDigits(slipRecord.fiscalYear || '२०८३/०८४')})</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700, color: '#475569' }}>निवेदक / पठाउने निकाय:</td>
                      <td><strong>{slipRecord.senderName}</strong></td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700, color: '#475569' }}>पत्रको विषय (Subject):</td>
                      <td style={{ fontWeight: 700, color: '#1e293b' }}>{slipRecord.subject}</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700, color: '#475569' }}>जिम्मेवार फाँट / शाखा:</td>
                      <td>
                        <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontWeight: 700, fontSize: '0.82rem' }}>
                          {slipRecord.assignedBranch || slipRecord.department || 'प्रशासन शाखा'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 700, color: '#475569' }}>तोक आदेश / निर्देशन:</td>
                      <td><span style={{ color: '#b45309', fontWeight: 600 }}>{slipRecord.tokAdesh || 'कारबाही प्रक्रियामा'}</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* QR and Citizen Instruction */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '0.75rem 1rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
                    `${window.location.origin}/api/v1/darta-chalani/verify/${slipRecord.verificationCode || slipRecord.registrationNo}`
                  )}`}
                  style={{ width: '64px', height: '64px', borderRadius: '4px', border: '1px solid #94a3b8' }}
                  alt="QR"
                />
                <div style={{ fontSize: '0.76rem', color: '#475569', lineHeight: 1.5 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>📱 मोबाइलबाट QR स्क्यान गरी पत्रको अवस्था थाहा पाउनुहोस्।</div>
                  <div>सुरक्षा प्रमाणीकरण कोड: <strong style={{ color: '#1e3a8a', fontFamily: 'monospace' }}>{slipRecord.verificationCode || slipRecord.registrationNo}</strong></div>
                  <div style={{ color: '#64748b' }}>नागरिक सेवा सहजीकरण केन्द्र, {tenantSettings?.palika_name || 'पाँचपोखरी थाङपाल गाउँपालिका'}</div>
                </div>
              </div>
            </div>
          </CentralDocumentSheet>
        )}
      </CentralPrintPreviewModal>

      {/* ─── PUBLIC VERIFICATION & TRACKING MODAL ─── */}
      {showVerifyModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onCloseVerifyModal(); }}>
          <div className="modal-panel" style={{ maxWidth: '580px' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f0fdf4' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={22} color="#16a34a" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#166534' }}>
                  आधिकारिक पत्र प्रमाणीकरण तथा ट्र्याकिङ
                </h3>
              </div>
              <button onClick={() => onCloseVerifyModal()} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <form onSubmit={handleVerifySearch} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="dt-input"
                  placeholder="प्रमाणीकरण कोड वा दर्ता/चलानी नं. प्रविष्ट गर्नुहोस् (उदा. PKP-D-2082-083-1)..."
                  value={verifySearchCode}
                  onChange={(e) => setVerifySearchCode(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="dt-btn dt-btn-primary" disabled={isVerifying}>
                  {isVerifying ? 'जाँच हुँदै...' : 'जाँच गर्नुहोस्'}
                </button>
              </form>

              {/* Verification Result Card */}
              {verificationResult && (
                <div>
                  {verificationResult.verified ? (
                    <div style={{ padding: '1.25rem', backgroundColor: '#f0fdf4', border: '2px solid #86efac', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: 700, fontSize: '1rem', marginBottom: '8px' }}>
                        <CheckCircle size={22} />
                        <span>नेपाल सरकारको आधिकारिक प्रणालीबाट प्रमाणित (VERIFIED)</span>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: '#1e293b', display: 'flex', flexDirection: 'column', gap: '4px', lineHeight: 1.6 }}>
                        <div><strong>कार्यालय:</strong> {verificationResult.municipality}</div>
                        <div><strong>पत्रको प्रकार:</strong> {verificationResult.type}</div>
                        <div><strong>नम्बर:</strong> {toNepaliDigits(verificationResult.registrationNo || verificationResult.dispatchNo)} (आ.व. {toNepaliDigits(verificationResult.fiscalYear)})</div>
                        <div><strong>मिति:</strong> {toNepaliDigits(verificationResult.dateBs)}</div>
                        <div><strong>विषय:</strong> {verificationResult.subject}</div>
                        <div><strong>{verificationResult.sender ? 'पठाउने:' : 'पाउने:'}</strong> {verificationResult.sender || verificationResult.receiver}</div>
                        <div><strong>सम्बन्धित शाखा:</strong> {verificationResult.assignedBranch || verificationResult.department}</div>
                        <div><strong>स्थिति:</strong> <span style={{ fontWeight: 700, color: '#16a34a' }}>{verificationResult.status}</span></div>
                        <div style={{ marginTop: '8px', fontSize: '0.75rem', color: '#475569', borderTop: '1px solid #bbf7d0', paddingTop: '6px' }}>
                          प्रमाणीकरण कोड: <code>{verificationResult.verificationCode}</code> | जाँच गरिएको मिति: {new Date(verificationResult.verifiedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ padding: '1rem', backgroundColor: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', color: '#991b1b', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <XCircle size={20} />
                      <span>{verificationResult.message}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── DETAILS MODAL ─── */}
      {showDetailsModal && selectedRecord && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onCloseDetailsModal(); }}>
          <div className="modal-panel" style={{ maxWidth: '620px' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                📋 विस्तृत अभिलेख विवरण ({activeTab === 'darta' ? 'दर्ता' : 'चलानी'} नं. {toNepaliDigits(selectedRecord.registrationNo || selectedRecord.dispatchNo) || '-'})
              </h2>
              <button onClick={() => onCloseDetailsModal()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem' }}>
              <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontWeight: 700, marginBottom: '4px' }}>स्वीकृति स्थिति (Approval Status):</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '4px' }}>
                  {renderApprovalBadge(selectedRecord.approvalStatus)}
                  {selectedRecord.approvedBy && (
                    <span style={{ fontSize: '0.8rem', color: '#475569' }}>
                      (स्वीकृत गर्ने: <strong>{selectedRecord.approvedBy}</strong>)
                    </span>
                  )}
                </div>
                {selectedRecord.rejectionReason && (
                  <div style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.8rem' }}>
                    <strong>अस्विकृत कारण:</strong> {selectedRecord.rejectionReason}
                  </div>
                )}
              </div>

              <div><strong>पत्रको विषय:</strong> {selectedRecord.subject || '-'}</div>
              <div><strong>{activeTab === 'darta' ? 'पठाउने कार्यालय:' : 'पाउने कार्यालय:'}</strong> {selectedRecord.senderName || selectedRecord.receiverName || '-'}</div>
              <div><strong>पत्र संख्या:</strong> {toNepaliDigits(selectedRecord.letterRefNo) || '-'}</div>
              <div><strong>मिति (वि.सं.):</strong> {toNepaliDigits(selectedRecord.registeredDate || selectedRecord.dispatchDate) || '-'} {(selectedRecord.registeredTime || selectedRecord.dispatchTime) ? `(${formatNepaliTime(selectedRecord.registeredTime || selectedRecord.dispatchTime)})` : ''}</div>
              <div><strong>सम्बन्धित शाखा:</strong> {selectedRecord.assignedBranch || selectedRecord.department || 'प्रशासन शाखा'}</div>
              {selectedRecord.assignedOfficer && <div><strong>तोकिएको कर्मचारी:</strong> {selectedRecord.assignedOfficer}</div>}
              {selectedRecord.tokAdesh && (
                <div style={{ backgroundColor: '#fffbeb', padding: '8px', borderRadius: '6px', border: '1px solid #fde68a' }}>
                  <strong style={{ color: '#b45309' }}>तोक आदेश:</strong> {selectedRecord.tokAdesh}
                </div>
              )}
              <div><strong>प्रक्रियागत स्थिति:</strong> {selectedRecord.status || '-'}</div>
              {selectedRecord.sourceModule && (
                <div style={{ backgroundColor: '#f0f9ff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #bae6fd', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0369a1', fontSize: '0.82rem' }}>मूल स्रोत मोड्युल (Source Module):</div>
                    <div style={{ fontWeight: 600, color: '#0c4a6e', marginTop: '2px' }}>
                      {selectedRecord.sourceModule === 'yojana_planning' ? '🏗️ वार्षिक योजना तथा पूर्वाधार विकास' : selectedRecord.sourceModule === 'ward_sifaris' ? '📜 नागरिक वडा सिफारिस' : selectedRecord.sourceModule === 'tippani_eoffice' ? '📝 ई-कार्यालय तथा टिप्पणी' : selectedRecord.sourceModule}
                    </div>
                    {selectedRecord.sourceTitle && (
                      <div style={{ fontSize: '0.8rem', color: '#334155', marginTop: '2px' }}>
                        योजना/विषय: <strong>{selectedRecord.sourceTitle}</strong>
                      </div>
                    )}
                  </div>
                  {selectedRecord.sourceModule === 'yojana_planning' && (
                    <a
                      href="/app/projects"
                      style={{ padding: '5px 12px', backgroundColor: '#0284c7', color: '#ffffff', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      🔗 योजना खोल्नुहोस्
                    </a>
                  )}
                </div>
              )}
              {selectedRecord.verificationCode && <div><strong>प्रमाणीकरण कोड:</strong> <code>{selectedRecord.verificationCode}</code></div>}
              {selectedRecord.remarks && <div><strong>कैफियत:</strong> {selectedRecord.remarks}</div>}
            </div>
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="dt-btn dt-btn-outline" onClick={() => onCloseDetailsModal()}>बन्द गर्नुहोस्</button>
            </div>
          </div>
        </div>
      )}


      <BsCalendarModal
        isOpen={deadlineCalendarOpen}
        onClose={() => setDeadlineCalendarOpen(false)}
        initialBsDate={tokForm.deadlineDate}
        onSelectDate={(bsDate) => setTokForm((prev) => ({ ...prev, deadlineDate: bsDate }))}
        title="कार्यसम्पादन म्याद मिति छान्नुहोस् (Deadline BS)"
      />
    </>
  );
};

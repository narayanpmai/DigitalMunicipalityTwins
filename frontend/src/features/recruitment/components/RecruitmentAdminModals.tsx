import React from 'react';
import {
  Briefcase,
  Building,
  Calendar,
  CheckCircle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Hash,
  History,
  Layers,
  Loader2,
  MapPin,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { NepaliDatePicker } from '../../../components/common/NepaliDatePicker';
import { printElement } from '../../../components/common/CentralLetterhead';
import type { Application, OfficialReceipt, Vacancy } from '../types';

export interface RecruitmentRefundForm {
  applicationNo: string;
  refundAmount: number;
  reason: string;
  bankInfo: string;
}

export interface RecruitmentVacancyForm {
  vacancyNo: string;
  title: string;
  serviceGroup: string;
  level: string;
  openingsCount: number;
  employmentType: string;
  applicationFee: number;
  inclusiveGroupFee: number;
  minQualification: string;
  publishDateBs: string;
  deadlineDateBs: string;
  examDateBs: string;
  examCenter: string;
  status: string;
  description: string;
}

export interface RecruitmentEditVacancyForm extends RecruitmentVacancyForm {
  id: string;
}

export interface RecruitmentVerifyForm {
  status: string;
  rejectionReason: string;
  admitCardRollNo: string;
  examCenter: string;
  examDateTime: string;
  confirmPayment: boolean;
}

export interface RecruitmentOnboardForm {
  employeeId: string;
  department: string;
  designation: string;
  levelGrade: string;
  serviceGroup: string;
  employmentType: string;
  appointmentDateBs: string;
  joinDateBs: string;
  remarks: string;
}

export interface RecruitmentAppDocItem {
  key: string;
  label: string;
  fileTag: string;
  url?: string;
  isImg?: boolean;
}

export interface RecruitmentAdminModalsProps {
  dynamicPalikaName: string;
  dynamicPalikaLogo: string;
  dynamicEmblemUrl: string;
  dynamicProvinceCountry: string;
  dynamicOfficeTitle: string;
  dynamicAddress: string;

  showReceiptModal: boolean;
  setShowReceiptModal: React.Dispatch<React.SetStateAction<boolean>>;
  activeReceipt: OfficialReceipt | null;
  receiptQrDataUrl: string;

  showRefundModal: boolean;
  setShowRefundModal: React.Dispatch<React.SetStateAction<boolean>>;
  refundForm: RecruitmentRefundForm;
  setRefundForm: React.Dispatch<React.SetStateAction<RecruitmentRefundForm>>;
  refundMutation: { mutate: (payload: any) => void; isPending: boolean };

  showAddVacancyModal: boolean;
  setShowAddVacancyModal: React.Dispatch<React.SetStateAction<boolean>>;
  vacancyForm: RecruitmentVacancyForm;
  setVacancyForm: React.Dispatch<React.SetStateAction<RecruitmentVacancyForm>>;
  createVacancyMutation: { mutate: (data: any) => void; isPending: boolean };

  showEditVacancyModal: boolean;
  setShowEditVacancyModal: React.Dispatch<React.SetStateAction<boolean>>;
  editingVacancy: Vacancy | null;
  setEditingVacancy: React.Dispatch<React.SetStateAction<Vacancy | null>>;
  editVacancyForm: RecruitmentEditVacancyForm;
  setEditVacancyForm: React.Dispatch<React.SetStateAction<RecruitmentEditVacancyForm>>;
  updateVacancyMutation: { mutate: (args: { id: string; data: any }) => void; isPending: boolean };

  showVerifyModal: boolean;
  setShowVerifyModal: React.Dispatch<React.SetStateAction<boolean>>;
  showDetailModal: boolean;
  setShowDetailModal: React.Dispatch<React.SetStateAction<boolean>>;
  selectedApp: Application | null;
  setSelectedApp: React.Dispatch<React.SetStateAction<Application | null>>;
  verifyForm: RecruitmentVerifyForm;
  setVerifyForm: React.Dispatch<React.SetStateAction<RecruitmentVerifyForm>>;
  verifyMutation: { mutate: (args: { appId: string; payload: any }) => void; isPending: boolean };
  getAppDocuments: (app: Application | null) => RecruitmentAppDocItem[];
  isZipping: boolean;
  downloadingDocKey: string | null;
  handleDownloadAllDocsAsZip: (app: Application) => Promise<void> | void;
  handleDownloadSingleDoc: (url: string, fileTag: string, app: Application) => Promise<void> | void;
  setPreviewDoc: React.Dispatch<React.SetStateAction<{ url: string; label: string; isImg?: boolean } | null>>;
  openOnboardModal: (app: Application) => void;

  showOnboardModal: boolean;
  setShowOnboardModal: React.Dispatch<React.SetStateAction<boolean>>;
  onboardingApp: Application | null;
  setOnboardingApp: React.Dispatch<React.SetStateAction<Application | null>>;
  onboardSuccessData: any;
  setOnboardSuccessData: React.Dispatch<React.SetStateAction<any>>;
  onboardForm: RecruitmentOnboardForm;
  setOnboardForm: React.Dispatch<React.SetStateAction<RecruitmentOnboardForm>>;
  isOnboardingLoading: boolean;
  handleConfirmOnboard: () => Promise<void> | void;
  withCurrentOption: (current?: string | null) => string[];
  navigate: (to: string) => void;
}

/**
 * Lazy-loaded administrative, scrutiny, vacancy, receipt, refund, and HRMS onboarding modals.
 */
export const RecruitmentAdminModals: React.FC<RecruitmentAdminModalsProps> = ({
  dynamicPalikaName,
  dynamicPalikaLogo,
  dynamicEmblemUrl,
  dynamicProvinceCountry,
  dynamicOfficeTitle,
  dynamicAddress,
  showReceiptModal,
  setShowReceiptModal,
  activeReceipt,
  receiptQrDataUrl,
  showRefundModal,
  setShowRefundModal,
  refundForm,
  setRefundForm,
  refundMutation,
  showAddVacancyModal,
  setShowAddVacancyModal,
  vacancyForm,
  setVacancyForm,
  createVacancyMutation,
  showEditVacancyModal,
  setShowEditVacancyModal,
  editingVacancy,
  setEditingVacancy,
  editVacancyForm,
  setEditVacancyForm,
  updateVacancyMutation,
  showVerifyModal,
  setShowVerifyModal,
  showDetailModal,
  setShowDetailModal,
  selectedApp,
  setSelectedApp,
  verifyForm,
  setVerifyForm,
  verifyMutation,
  getAppDocuments,
  isZipping,
  downloadingDocKey,
  handleDownloadAllDocsAsZip,
  handleDownloadSingleDoc,
  setPreviewDoc,
  openOnboardModal,
  showOnboardModal,
  setShowOnboardModal,
  onboardingApp,
  setOnboardingApp,
  onboardSuccessData,
  setOnboardSuccessData,
  onboardForm,
  setOnboardForm,
  isOnboardingLoading,
  handleConfirmOnboard,
  withCurrentOption,
  navigate,
}) => {
  return (
    <>
            {/* ============================================================== */}
            {/* 9. MODAL: OFFICIAL ELECTRONIC REVENUE RECEIPT */}
            {/* ============================================================== */}
            {showReceiptModal && activeReceipt && (
              <div className="rec-modal-backdrop">
                <div className="rec-modal-panel" style={{ maxWidth: '640px' }}>
                  <div className="rec-modal-header" style={{ background: '#1e3a8a' }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Receipt size={18} color="#93c5fd" />
                      आधिकारिक विद्युतीय राजस्व रसिद (Electronic Revenue Receipt)
                    </h3>
                    <button
                      onClick={() => setShowReceiptModal(false)}
                      style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="rec-modal-body" style={{ background: '#f8fafc' }}>
                    <div id="printable-receipt" className="rec-receipt-modal-wrapper">
                      <div className="rec-receipt-watermark">
                        <img
                          src={dynamicPalikaLogo}
                          alt="Watermark"
                          style={{ width: '220px', height: '220px', objectFit: 'contain', opacity: 0.05, filter: 'grayscale(100%)' }}
                          onError={(e: any) => {
                            e.currentTarget.src = '/panchpokhari-logo.png';
                          }}
                        />
                      </div>
                      <div className="rec-receipt-header">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem' }}>
                          <img
                            src={dynamicEmblemUrl}
                            alt="नेपाल सरकार निशाना छाप"
                            style={{ width: '56px', height: '56px', objectFit: 'contain' }}
                            onError={(e: any) => {
                              e.currentTarget.src = '/emblem-of-nepal.png';
                            }}
                          />
                          <div style={{ flex: 1, textAlign: 'center' }}>
                            <p className="rec-receipt-title-gov">नेपाल सरकार | स्थानीय सरकार | {dynamicProvinceCountry}</p>
                            <h2 className="rec-receipt-title-office">{dynamicPalikaName}</h2>
                            <p className="rec-receipt-title-sub">{dynamicOfficeTitle}, {dynamicAddress}</p>
                          </div>
                          <img
                            src={dynamicPalikaLogo}
                            alt="पालिका लोगो"
                            style={{ width: '56px', height: '56px', objectFit: 'contain', borderRadius: '50%', border: '1.5px solid #dc2626', background: '#ffffff', padding: '2px' }}
                            onError={(e: any) => {
                              e.currentTarget.src = '/panchpokhari-logo.png';
                            }}
                          />
                        </div>
                        <span className="rec-receipt-ribbon">विद्युतीय राजस्व रसिद (REVENUE RECEIPT)</span>
                      </div>

                      <div className="rec-receipt-meta-grid">
                        <div>
                          <span style={{ color: '#64748b', display: 'block' }}>रसिद नम्बर:</span>
                          <strong style={{ color: '#1e3a8a', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                            {activeReceipt.receiptNo}
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748b', display: 'block' }}>दरखास्त नम्बर:</span>
                          <strong style={{ fontFamily: 'monospace' }}>{activeReceipt.applicationNo}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#64748b', display: 'block' }}>कारोबार संकेत (Txn ID):</span>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{activeReceipt.transactionUuid}</span>
                        </div>
                        <div>
                          <span style={{ color: '#64748b', display: 'block' }}>दाखिला मिति/समय:</span>
                          <span>{activeReceipt.paidAt}</span>
                        </div>
                      </div>

                      <table className="rec-receipt-table">
                        <tbody>
                          <tr>
                            <td style={{ background: '#f8fafc', fontWeight: 700, width: '35%' }}>करदाता/उम्मेदवारको नाम:</td>
                            <td style={{ fontWeight: 800, color: '#0f172a' }}>
                              {activeReceipt.fullNameNp} {activeReceipt.fullNameEn ? `(${activeReceipt.fullNameEn})` : ''}
                            </td>
                          </tr>
                          <tr>
                            <td style={{ background: '#f8fafc', fontWeight: 700 }}>नागरिकता / फोन:</td>
                            <td>{activeReceipt.citizenshipNo || '-'} / {activeReceipt.contactPhone}</td>
                          </tr>
                          <tr>
                            <td style={{ background: '#f8fafc', fontWeight: 700 }}>विज्ञापन नं तथा पद:</td>
                            <td>{activeReceipt.postTitle} (वि.नं. {activeReceipt.vacancyNo})</td>
                          </tr>
                          <tr>
                            <td style={{ background: '#f8fafc', fontWeight: 700 }}>राजस्व शीर्षक:</td>
                            <td>{activeReceipt.revenueTitle}</td>
                          </tr>
                          <tr>
                            <td style={{ background: '#f8fafc', fontWeight: 700 }}>भुक्तानी माध्यम:</td>
                            <td>{activeReceipt.gateway} (सम्पन्न)</td>
                          </tr>
                          <tr style={{ background: '#f0fdf4' }}>
                            <td style={{ fontWeight: 800, color: '#15803d' }}>जम्मा प्राप्त रकम:</td>
                            <td style={{ fontSize: '1.25rem', fontWeight: 900, color: '#15803d' }}>
                              रु. {Number(activeReceipt.amount).toLocaleString('ne-NP')} /-
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <div className="rec-receipt-footer">
                        <div>
                          {receiptQrDataUrl && (
                            <img src={receiptQrDataUrl} alt="Receipt QR" style={{ width: '90px', height: '90px', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '3px' }} />
                          )}
                          <span style={{ fontSize: '0.65rem', color: '#64748b', display: 'block', marginTop: '0.2rem' }}>डिजिटल छाप तथा प्रमाणीकरण</span>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ width: '160px', borderBottom: '1px dashed #0f172a', marginBottom: '0.35rem' }}></div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f172a' }}>राजस्व अधिकृत / कम्प्युटर प्रणाली</span>
                          <span style={{ fontSize: '0.68rem', color: '#64748b', display: 'block' }}>{dynamicPalikaName}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rec-modal-footer">
                    <button onClick={() => printElement('printable-receipt')} className="rec-btn rec-btn-primary">
                      <Printer size={16} /> रसिद प्रिन्ट गर्नुहोस्
                    </button>
                    <button onClick={() => setShowReceiptModal(false)} className="rec-btn rec-btn-outline">
                      बन्द गर्नुहोस्
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* 10. MODAL: REFUND MANAGEMENT MODAL */}
            {/* ============================================================== */}
            {showRefundModal && (
              <div className="rec-modal-backdrop">
                <div className="rec-modal-panel" style={{ maxWidth: '480px' }}>
                  <div className="rec-modal-header" style={{ background: '#991b1b' }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <History size={18} />
                      रकम फिर्ता व्यवस्थापन (Refund Management)
                    </h3>
                    <button onClick={() => setShowRefundModal(false)} style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}>
                      <X size={18} />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      refundMutation.mutate(refundForm);
                    }}
                    style={{ display: 'flex', flexDirection: 'column', flex: 1 }}
                  >
                    <div className="rec-modal-body">
                      <div className="rec-field-group">
                        <label className="rec-label">दरखास्त नम्बर (Application No)</label>
                        <input
                          type="text"
                          readOnly
                          value={refundForm.applicationNo}
                          className="rec-input-control"
                          style={{ background: '#f8fafc', fontWeight: 800 }}
                        />
                      </div>

                      <div className="rec-field-group">
                        <label className="rec-label">फिर्ता गरिने रकम (रु.) <span className="rec-req">*</span></label>
                        <input
                          type="number"
                          required
                          value={refundForm.refundAmount}
                          onChange={(e) => setRefundForm({ ...refundForm, refundAmount: parseFloat(e.target.value) || 0 })}
                          className="rec-input-control"
                          style={{ fontWeight: 800, color: '#dc2626' }}
                        />
                      </div>

                      <div className="rec-field-group">
                        <label className="rec-label">फिर्ता गर्नुको कारण <span className="rec-req">*</span></label>
                        <textarea
                          required
                          rows={2}
                          value={refundForm.reason}
                          onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                          className="rec-input-control"
                        />
                      </div>

                      <div className="rec-field-group">
                        <label className="rec-label">उम्मेदवारको बैंक खाता विवरण</label>
                        <input
                          type="text"
                          placeholder="बैंकको नाम, खाता नं र खातावालाको नाम"
                          value={refundForm.bankInfo}
                          onChange={(e) => setRefundForm({ ...refundForm, bankInfo: e.target.value })}
                          className="rec-input-control"
                        />
                      </div>
                    </div>

                    <div className="rec-modal-footer">
                      <button type="button" onClick={() => setShowRefundModal(false)} className="rec-btn rec-btn-outline">
                        रद्द
                      </button>
                      <button type="submit" disabled={refundMutation.isPending} className="rec-btn rec-btn-primary" style={{ background: '#dc2626' }}>
                        {refundMutation.isPending ? 'प्रक्रिया हुँदैछ...' : 'फिर्ता जारी गर्नुहोस्'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* 11. MODAL: ADD VACANCY */}
            {/* ============================================================== */}
            {showAddVacancyModal && (
              <div className="rec-modal-backdrop">
                <div
                  className="rec-modal-panel"
                  style={{
                    width: '95%',
                    maxWidth: '960px',
                    borderRadius: '14px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className="rec-modal-header"
                    style={{
                      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                      padding: '0.75rem 1.25rem',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#ffffff' }}>
                      <Plus size={18} color="#38bdf8" /> नयाँ कर्मचारी पदपूर्ति विज्ञापन आह्वान (Create Vacancy)
                    </h3>
                    <button onClick={() => setShowAddVacancyModal(false)} style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer', padding: '4px' }}>
                      <X size={20} />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      createVacancyMutation.mutate(vacancyForm);
                    }}
                    style={{ display: 'flex', flexDirection: 'column', flex: 1, margin: 0 }}
                  >
                    <div
                      className="rec-modal-body"
                      style={{
                        padding: '0.85rem 1.25rem',
                        gap: '0.65rem',
                        overflowY: 'visible',
                        maxHeight: 'none',
                      }}
                    >
                      {/* Row 1: Basic Classification (3 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr 1fr', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            विज्ञापन नं (Vacancy No)
                          </label>
                          <input
                            type="text"
                            placeholder="उदा: ०६/२०८३/०८४ (खाली छाडे स्वतः बन्नेछ)"
                            value={vacancyForm.vacancyNo}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, vacancyNo: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            पदको नाम (Post Title) <span className="rec-req">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="उदा: सव-इन्जिनियर / रोजगार सहायक / शिक्षक"
                            value={vacancyForm.title}
                            onChange={(e) => {
                              const tVal = e.target.value;
                              let newLevel = vacancyForm.level;
                              let newService = vacancyForm.serviceGroup;
                              if (tVal.includes('शिक्षक आ.वि.') || tVal.includes('प्राथमिक') || tVal.includes('प्रावि')) {
                                newLevel = 'शिक्षक आ.वि. (१-५)';
                                if (!newService || newService === 'प्रशासन / प्राविधिक') newService = 'नेपाल शिक्षा सेवा / शिक्षक';
                              } else if (tVal.includes('शिक्षक निमावी') || tVal.includes('निमावि')) {
                                newLevel = 'शिक्षक निमावी (६-८)';
                                if (!newService || newService === 'प्रशासन / प्राविधिक') newService = 'नेपाल शिक्षा सेवा / शिक्षक';
                              } else if (tVal.includes('शिक्षक मावी') || tVal.includes('मावि')) {
                                newLevel = 'शिक्षक मावी';
                                if (!newService || newService === 'प्रशासन / प्राविधिक') newService = 'नेपाल शिक्षा सेवा / शिक्षक';
                              }
                              setVacancyForm({ ...vacancyForm, title: tVal, level: newLevel, serviceGroup: newService });
                            }}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            तह / श्रेणी (Level)
                          </label>
                          <select
                            value={vacancyForm.level}
                            onChange={(e) => {
                              const val = e.target.value;
                              const isTeacher = val.includes('शिक्षक');
                              const teacherDocs = 
`क) हस्तलिखित वा टाइप गरिएको निवेदन
ख) शैक्षिक योग्यताका प्रमाणपत्रहरूको प्रमाणित प्रतिलिपि
ग) सम्बन्धित तहको अध्यापन अनुमति पत्रको प्रमाणित प्रतिलिपि
घ) नेपाली नागरिकताको प्रमाणपत्रको प्रमाणित प्रतिलिपि`;
                              setVacancyForm({
                                ...vacancyForm,
                                level: val,
                                serviceGroup: isTeacher && (!vacancyForm.serviceGroup || vacancyForm.serviceGroup === 'प्रशासन / प्राविधिक') ? 'नेपाल शिक्षा सेवा / शिक्षक' : vacancyForm.serviceGroup,
                                minQualification: isTeacher && !vacancyForm.minQualification ? teacherDocs : vacancyForm.minQualification
                              });
                            }}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          >
                            <optgroup label="📋 निजामती तथा प्राविधिक सेवा (Civil & Technical)">
                              <option value="सहायक चौथो (4th Level)">सहायक चौथो (4th Level)</option>
                              <option value="सहायक पाँचौं (5th Level)">सहायक पाँचौं (5th Level)</option>
                              <option value="अधिकृत छैटौं (6th Level)">अधिकृत छैटौं (6th Level)</option>
                              <option value="अधिकृत सातौं (7th Level)">अधिकृत सातौं (7th Level)</option>
                              <option value="अधिकृत आठौं (8th Level)">अधिकृत आठौं (8th Level)</option>
                              <option value="श्रेणीविहीन (Unranked)">श्रेणीविहीन (Unranked)</option>
                            </optgroup>
                            <optgroup label="🎓 शिक्षक सेवा (Teacher Service)">
                              <option value="शिक्षक आ.वि. (१-५)">शिक्षक आ.वि. (१-५) — आधारभूत तह (कक्षा १-५)</option>
                              <option value="शिक्षक निमावी (६-८)">शिक्षक निमावी (६-८) — आधारभूत तह (कक्षा ६-८)</option>
                              <option value="शिक्षक मावी">शिक्षक मावी — माध्यमिक तह (कक्षा ९-१२)</option>
                            </optgroup>
                          </select>
                        </div>
                      </div>

                      {/* Row 2: Service, Employment Type, Openings & Status (4 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr 1.2fr', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            सेवा / समूह
                          </label>
                          <input
                            type="text"
                            value={vacancyForm.serviceGroup}
                            onChange={(e) => {
                              const sVal = e.target.value;
                              let newLevel = vacancyForm.level;
                              if (sVal.includes('शिक्षक आ.वि.') || sVal.includes('प्राथमिक')) newLevel = 'शिक्षक आ.वि. (१-५)';
                              else if (sVal.includes('शिक्षक निमावी') || sVal.includes('निमावि')) newLevel = 'शिक्षक निमावी (६-८)';
                              else if (sVal.includes('शिक्षक मावी') || sVal.includes('मावि')) newLevel = 'शिक्षक मावी';
                              setVacancyForm({ ...vacancyForm, serviceGroup: sVal, level: newLevel });
                            }}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            सेवा प्रकार (Employment Type)
                          </label>
                          <select
                            value={vacancyForm.employmentType}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, employmentType: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          >
                            <option value="करार सेवा (Contract)">करार सेवा (Contract)</option>
                            <option value="स्थायी सेवा (Permanent)">स्थायी सेवा (Permanent)</option>
                            <option value="ज्यालादारी (Daily Wage)">ज्यालादारी (Daily Wage)</option>
                            <option value="अन्य (Other)">अन्य (Other)</option>
                          </select>
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            माग पद संख्या <span className="rec-req">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={vacancyForm.openingsCount}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, openingsCount: parseInt(e.target.value) || 1 })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            विज्ञापन अवस्था (Status)
                          </label>
                          <select
                            value={vacancyForm.status}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, status: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem', fontWeight: 700, color: '#15803d' }}
                          >
                            <option value="खुला (Active)">सक्रिय / खुला (Active) — दरखास्त खुला रहनेछ</option>
                            <option value="म्याद सकिएको (Closed)">म्याद सकिएको (Closed)</option>
                          </select>
                        </div>
                      </div>

                      {/* Row 3: Fees & Dates (3 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            आधार दरखास्त दस्तुर (रु.) <span className="rec-req">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="50"
                            required
                            value={vacancyForm.applicationFee}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, applicationFee: parseFloat(e.target.value) || 0 })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            प्रकाशन मिति (वि.सं.)
                          </label>
                          <NepaliDatePicker
                            value={vacancyForm.publishDateBs}
                            onChange={(val) => setVacancyForm({ ...vacancyForm, publishDateBs: val })}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            दरखास्त दिने अन्तिम मिति <span className="rec-req">*</span>
                          </label>
                          <NepaliDatePicker
                            value={vacancyForm.deadlineDateBs}
                            onChange={(val) => setVacancyForm({ ...vacancyForm, deadlineDateBs: val })}
                          />
                        </div>
                      </div>

                      {/* Row 4: Exam Schedule & Center Compact Highlight Box */}
                      <div
                        style={{
                          background: '#f0fdf4',
                          padding: '0.55rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #bbf7d0',
                        }}
                      >
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: '0.75rem', alignItems: 'center' }}>
                          <div>
                            <label className="rec-label" style={{ color: '#166534', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, fontSize: '0.78rem', marginBottom: '0.15rem' }}>
                              <Clock size={14} color="#16a34a" /> परीक्षा मिति र समय (Exam Date & Time)
                            </label>
                            <input
                              type="text"
                              placeholder="उदा: २०८१-०६-१५ बिहान ११:०० बजे"
                              value={vacancyForm.examDateBs}
                              onChange={(e) => setVacancyForm({ ...vacancyForm, examDateBs: e.target.value })}
                              className="rec-input-control"
                              style={{ background: '#ffffff', borderColor: '#86efac', padding: '0.35rem 0.65rem', fontSize: '0.84rem' }}
                            />
                          </div>
                          <div>
                            <label className="rec-label" style={{ color: '#166534', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, fontSize: '0.78rem', marginBottom: '0.15rem' }}>
                              <MapPin size={14} color="#16a34a" /> परीक्षा केन्द्र (Exam Center)
                            </label>
                            <input
                              type="text"
                              placeholder="उदा: पाँचपोखरी थाङपाल मा.वि., वडा नं ६, सिन्धुपाल्चोक"
                              value={vacancyForm.examCenter}
                              onChange={(e) => setVacancyForm({ ...vacancyForm, examCenter: e.target.value })}
                              className="rec-input-control"
                              style={{ background: '#ffffff', borderColor: '#86efac', padding: '0.35rem 0.65rem', fontSize: '0.84rem' }}
                            />
                          </div>
                        </div>
                        <span style={{ fontSize: '0.7rem', color: '#15803d', marginTop: '0.2rem', display: 'block', fontWeight: 500 }}>
                          * परीक्षा मिति र केन्द्र तोकेको अवस्थामा मात्र उम्मेदवारको विज्ञापन कार्ड तथा प्रवेशपत्रमा स्वतः प्रदर्शित हुनेछ।
                        </span>
                      </div>

                      {/* Row 5: Qualification & Description */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            न्यूनतम आवश्यक शैक्षिक योग्यता <span className="rec-req">*</span>
                          </label>
                          <textarea
                            required
                            rows={2}
                            placeholder="उदा: मान्यता प्राप्त शिक्षण संस्थाबाट सम्बन्धित विषयमा प्रविणता प्रमाणपत्र तह..."
                            value={vacancyForm.minQualification}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, minQualification: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem', resize: 'vertical' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            विस्तृत विवरण / टिप्पणी (Description / Remarks)
                          </label>
                          <textarea
                            rows={2}
                            placeholder="कुनै थप नियम, शर्त वा आवश्यक अनुभव विवरण..."
                            value={vacancyForm.description}
                            onChange={(e) => setVacancyForm({ ...vacancyForm, description: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem', resize: 'vertical' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      className="rec-modal-footer"
                      style={{
                        padding: '0.65rem 1.25rem',
                        background: '#f8fafc',
                        borderTop: '1px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: '0.75rem',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setShowAddVacancyModal(false)}
                        className="rec-btn"
                        style={{
                          padding: '0.45rem 1.15rem',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          background: '#f1f5f9',
                          color: '#334155',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        रद्द गर्नुहोस्
                      </button>
                      <button type="submit" disabled={createVacancyMutation.isPending} className="rec-btn rec-btn-primary" style={{ padding: '0.45rem 1.25rem', fontSize: '0.85rem' }}>
                        {createVacancyMutation.isPending ? 'प्रकाशन हुँदैछ...' : 'विज्ञापन प्रकाशन गर्नुहोस्'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* 11B. MODAL: EDIT VACANCY ANNOUNCEMENT (विज्ञापन संशोधन) */}
            {/* ============================================================== */}
            {showEditVacancyModal && editingVacancy && (
              <div className="rec-modal-backdrop">
                <div
                  className="rec-modal-panel"
                  style={{
                    width: '95%',
                    maxWidth: '960px',
                    borderRadius: '14px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className="rec-modal-header"
                    style={{
                      background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                      padding: '0.75rem 1.25rem',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ffffff' }}>
                        <Pencil size={18} color="#38bdf8" /> विज्ञापन विवरण संशोधन / सम्पादन (Edit Vacancy)
                      </h3>
                      <span style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '0.2rem', display: 'block' }}>
                        विज्ञापन नं: {editVacancyForm.vacancyNo || editingVacancy.vacancyNo} | {editVacancyForm.title}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setShowEditVacancyModal(false);
                        setEditingVacancy(null);
                      }}
                      style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer', padding: '4px' }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateVacancyMutation.mutate({
                        id: editingVacancy.id,
                        data: {
                          vacancyNo: editVacancyForm.vacancyNo,
                          title: editVacancyForm.title,
                          serviceGroup: editVacancyForm.serviceGroup,
                          level: editVacancyForm.level,
                          openingsCount: editVacancyForm.openingsCount,
                          employmentType: editVacancyForm.employmentType,
                          applicationFee: editVacancyForm.applicationFee,
                          inclusiveGroupFee: editVacancyForm.inclusiveGroupFee,
                          minQualification: editVacancyForm.minQualification,
                          publishDateBs: editVacancyForm.publishDateBs,
                          deadlineDateBs: editVacancyForm.deadlineDateBs,
                          examDateBs: editVacancyForm.examDateBs !== undefined ? editVacancyForm.examDateBs.trim() : '',
                          examCenter: editVacancyForm.examCenter !== undefined ? editVacancyForm.examCenter.trim() : '',
                          status: editVacancyForm.status,
                          description: editVacancyForm.description,
                        }
                      });
                    }}
                    style={{ display: 'flex', flexDirection: 'column', flex: 1, margin: 0 }}
                  >
                    <div
                      className="rec-modal-body"
                      style={{
                        padding: '0.85rem 1.25rem',
                        gap: '0.65rem',
                        overflowY: 'visible',
                        maxHeight: 'none',
                      }}
                    >
                      {/* Row 1: Basic Classification (3 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr 1fr', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            विज्ञापन नं (Vacancy No) <span className="rec-req">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={editVacancyForm.vacancyNo}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, vacancyNo: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            पदको नाम (Post / Title) <span className="rec-req">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={editVacancyForm.title}
                            onChange={(e) => {
                              const tVal = e.target.value;
                              let newLevel = editVacancyForm.level;
                              let newService = editVacancyForm.serviceGroup;
                              if (tVal.includes('शिक्षक आ.वि.') || tVal.includes('प्राथमिक') || tVal.includes('प्रावि')) {
                                newLevel = 'शिक्षक आ.वि. (१-५)';
                                if (!newService || newService === 'प्रशासन / प्राविधिक') newService = 'नेपाल शिक्षा सेवा / शिक्षक';
                              } else if (tVal.includes('शिक्षक निमावी') || tVal.includes('निमावि')) {
                                newLevel = 'शिक्षक निमावी (६-८)';
                                if (!newService || newService === 'प्रशासन / प्राविधिक') newService = 'नेपाल शिक्षा सेवा / शिक्षक';
                              } else if (tVal.includes('शिक्षक मावी') || tVal.includes('मावि')) {
                                newLevel = 'शिक्षक मावी';
                                if (!newService || newService === 'प्रशासन / प्राविधिक') newService = 'नेपाल शिक्षा सेवा / शिक्षक';
                              }
                              setEditVacancyForm({ ...editVacancyForm, title: tVal, level: newLevel, serviceGroup: newService });
                            }}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            तह / श्रेणी (Level / Grade)
                          </label>
                          <select
                            value={editVacancyForm.level}
                            onChange={(e) => {
                              const val = e.target.value;
                              const isTeacher = val.includes('शिक्षक');
                              setEditVacancyForm({
                                ...editVacancyForm,
                                level: val,
                                serviceGroup: isTeacher && (!editVacancyForm.serviceGroup || editVacancyForm.serviceGroup === 'प्रशासन / प्राविधिक') ? 'नेपाल शिक्षा सेवा / शिक्षक' : editVacancyForm.serviceGroup
                              });
                            }}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          >
                            <optgroup label="📋 निजामती तथा प्राविधिक सेवा (Civil & Technical)">
                              <option value="सहायक चौथो (4th Level)">सहायक चौथो (4th Level)</option>
                              <option value="सहायक पाँचौं (5th Level)">सहायक पाँचौं (5th Level)</option>
                              <option value="अधिकृत छैटौं (6th Level)">अधिकृत छैटौं (6th Level)</option>
                              <option value="अधिकृत सातौं (7th Level)">अधिकृत सातौं (7th Level)</option>
                              <option value="अधिकृत आठौं (8th Level)">अधिकृत आठौं (8th Level)</option>
                              <option value="श्रेणीविहीन (Unranked)">श्रेणीविहीन (Unranked)</option>
                            </optgroup>
                            <optgroup label="🎓 शिक्षक सेवा (Teacher Service)">
                              <option value="शिक्षक आ.वि. (१-५)">शिक्षक आ.वि. (१-५) — आधारभूत तह (कक्षा १-५)</option>
                              <option value="शिक्षक निमावी (६-८)">शिक्षक निमावी (६-८) — आधारभूत तह (कक्षा ६-८)</option>
                              <option value="शिक्षक मावी">शिक्षक मावी — माध्यमिक तह (कक्षा ९-१२)</option>
                            </optgroup>
                          </select>
                        </div>
                      </div>

                      {/* Row 2: Service, Employment Type, Openings & Status (4 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr 1.2fr', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            सेवा / समूह (Service Group)
                          </label>
                          <input
                            type="text"
                            value={editVacancyForm.serviceGroup}
                            onChange={(e) => {
                              const sVal = e.target.value;
                              let newLevel = editVacancyForm.level;
                              if (sVal.includes('शिक्षक आ.वि.') || sVal.includes('प्राथमिक')) newLevel = 'शिक्षक आ.वि. (१-५)';
                              else if (sVal.includes('शिक्षक निमावी') || sVal.includes('निमावि')) newLevel = 'शिक्षक निमावी (६-८)';
                              else if (sVal.includes('शिक्षक मावी') || sVal.includes('मावि')) newLevel = 'शिक्षक मावी';
                              setEditVacancyForm({ ...editVacancyForm, serviceGroup: sVal, level: newLevel });
                            }}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            सेवा प्रकार (Employment Type)
                          </label>
                          <select
                            value={editVacancyForm.employmentType}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, employmentType: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          >
                            <option value="करार सेवा (Contract)">करार सेवा (Contract)</option>
                            <option value="स्थायी सेवा (Permanent)">स्थायी सेवा (Permanent)</option>
                            <option value="ज्यालादारी (Daily Wage)">ज्यालादारी (Daily Wage)</option>
                            <option value="अन्य (Other)">अन्य (Other)</option>
                          </select>
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            माग पद संख्या <span className="rec-req">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={editVacancyForm.openingsCount}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, openingsCount: parseInt(e.target.value) || 1 })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            विज्ञापन अवस्था (Status) <span className="rec-req">*</span>
                          </label>
                          <select
                            value={editVacancyForm.status}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, status: e.target.value })}
                            className="rec-input-control"
                            style={{
                              padding: '0.38rem 0.65rem',
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              color: editVacancyForm.status.includes('खुला') ? '#15803d' : '#b91c1c',
                            }}
                          >
                            <option value="खुला (Active)">सक्रिय / खुला (Active) — दरखास्त खुला रहनेछ</option>
                            <option value="म्याद सकिएको (Closed)">म्याद सकिएको (Closed) — नयाँ दरखास्त बन्द रहनेछ</option>
                            <option value="स्थगित (Suspended)">स्थगित (Suspended) — प्रक्रिया हाल स्थगित रहनेछ</option>
                            <option value="खारेज (Cancelled)">खारेज (Cancelled)</option>
                          </select>
                        </div>
                      </div>

                      {/* Row 3: Fees & Dates (3 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            आधार दरखास्त शुल्क (रु.) <span className="rec-req">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="50"
                            required
                            value={editVacancyForm.applicationFee}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, applicationFee: parseFloat(e.target.value) || 0 })}
                            className="rec-input-control"
                            style={{ padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            प्रकाशन मिति (वि.सं.)
                          </label>
                          <NepaliDatePicker
                            value={editVacancyForm.publishDateBs}
                            onChange={(val) => setEditVacancyForm({ ...editVacancyForm, publishDateBs: val })}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            दरखास्त दिने अन्तिम मिति (वि.सं.) <span className="rec-req">*</span>
                          </label>
                          <NepaliDatePicker
                            value={editVacancyForm.deadlineDateBs}
                            onChange={(val) => setEditVacancyForm({ ...editVacancyForm, deadlineDateBs: val })}
                          />
                        </div>
                      </div>

                      {/* Row 4: Exam Schedule & Center Compact Highlight Box */}
                      <div
                        style={{
                          background: '#f0fdf4',
                          padding: '0.55rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #bbf7d0',
                        }}
                      >
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: '0.75rem', alignItems: 'center' }}>
                          <div>
                            <label className="rec-label" style={{ color: '#166534', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, fontSize: '0.78rem', marginBottom: '0.15rem' }}>
                              <Clock size={14} color="#16a34a" /> परीक्षा मिति र समय (Exam Date & Time)
                            </label>
                            <input
                              type="text"
                              placeholder="उदा: २०८१-०६-१५ बिहान ११:०० बजे"
                              value={editVacancyForm.examDateBs}
                              onChange={(e) => setEditVacancyForm({ ...editVacancyForm, examDateBs: e.target.value })}
                              className="rec-input-control"
                              style={{ background: '#ffffff', borderColor: '#86efac', padding: '0.35rem 0.65rem', fontSize: '0.84rem' }}
                            />
                          </div>
                          <div>
                            <label className="rec-label" style={{ color: '#166534', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 800, fontSize: '0.78rem', marginBottom: '0.15rem' }}>
                              <MapPin size={14} color="#16a34a" /> परीक्षा केन्द्र (Exam Center)
                            </label>
                            <input
                              type="text"
                              placeholder="उदा: पाँचपोखरी थाङपाल मा.वि., वडा नं ६, सिन्धुपाल्चोक"
                              value={editVacancyForm.examCenter}
                              onChange={(e) => setEditVacancyForm({ ...editVacancyForm, examCenter: e.target.value })}
                              className="rec-input-control"
                              style={{ background: '#ffffff', borderColor: '#86efac', padding: '0.35rem 0.65rem', fontSize: '0.84rem' }}
                            />
                          </div>
                        </div>
                        <span style={{ fontSize: '0.7rem', color: '#15803d', marginTop: '0.2rem', display: 'block', fontWeight: 500 }}>
                          * परीक्षा मिति र केन्द्र तोकेको अवस्थामा मात्र उम्मेदवारको विज्ञापन कार्ड तथा प्रवेशपत्रमा स्वतः प्रदर्शित हुनेछ।
                        </span>
                      </div>

                      {/* Row 5: Qualification & Description (2 Columns) */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '0.75rem' }}>
                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            न्यूनतम आवश्यक शैक्षिक योग्यता <span className="rec-req">*</span>
                          </label>
                          <textarea
                            required
                            rows={2}
                            value={editVacancyForm.minQualification}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, minQualification: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem', resize: 'vertical' }}
                          />
                        </div>

                        <div className="rec-field-group">
                          <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.15rem' }}>
                            विस्तृत विवरण / टिप्पणी (Description / Remarks)
                          </label>
                          <textarea
                            rows={2}
                            placeholder="कुनै थप नियम, शर्त वा आवश्यक अनुभव विवरण..."
                            value={editVacancyForm.description}
                            onChange={(e) => setEditVacancyForm({ ...editVacancyForm, description: e.target.value })}
                            className="rec-input-control"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem', resize: 'vertical' }}
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      className="rec-modal-footer"
                      style={{
                        padding: '0.65rem 1.25rem',
                        background: '#f8fafc',
                        borderTop: '1px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: '0.75rem',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditVacancyModal(false);
                          setEditingVacancy(null);
                        }}
                        className="rec-btn"
                        style={{
                          padding: '0.45rem 1.15rem',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          background: '#f1f5f9',
                          color: '#334155',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        रद्द गर्नुहोस्
                      </button>
                      <button
                        type="submit"
                        disabled={updateVacancyMutation.isPending}
                        className="rec-btn rec-btn-primary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 1.25rem', fontSize: '0.85rem' }}
                      >
                        {updateVacancyMutation.isPending ? (
                          <>
                            <Loader2 size={16} className="animate-spin" /> अद्यावधिक गरिँदैछ...
                          </>
                        ) : (
                          <>
                            <CheckCircle size={16} /> परिवर्तन सुरक्षित गर्नुहोस् (Save Changes)
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* 12. MODAL: APPLICATION VERIFICATION & DECISION */}
            {/* ============================================================== */}
            {showVerifyModal && selectedApp && (
              <div className="rec-modal-backdrop">
                <div className="rec-modal-panel" style={{ maxWidth: '720px' }}>
                  <div className="rec-modal-header" style={{ background: '#0f172a' }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShieldCheck size={18} color="#34d399" />
                      दरखास्त रुजु तथा निर्णय (Application Verification)
                    </h3>
                    <button
                      onClick={() => {
                        setShowVerifyModal(false);
                        setSelectedApp(null);
                      }}
                      style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      verifyMutation.mutate({
                        appId: selectedApp.id,
                        payload: verifyForm,
                      });
                    }}
                    style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}
                  >
                    <div className="rec-modal-body">
                      <div style={{ background: '#eff6ff', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #bfdbfe', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>उम्मेदवार:</span>
                          <strong style={{ color: '#0f172a' }}>{selectedApp.fullNameNp || selectedApp.full_name_np}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>पद:</span>
                          <strong style={{ color: '#1e40af' }}>{selectedApp.postTitle || selectedApp.post_title}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>भुक्तानी अवस्था:</span>
                          <strong style={{ color: (selectedApp.paymentStatus === 'PAID' || selectedApp.payment_status === 'PAID') ? '#059669' : '#dc2626' }}>
                            {(selectedApp.paymentStatus === 'PAID' || selectedApp.payment_status === 'PAID') ? 'PAID (रसिद नं: ' + (selectedApp.receiptNo || selectedApp.receipt_no) + ')' : 'UNPAID'}
                          </strong>
                        </div>
                      </div>

                      {/* Uploaded Documents for Scrutiny */}
                      <div style={{ marginTop: '0.85rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <h4 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Paperclip size={14} color="#0284c7" />
                            छानबिनका लागि संलग्न कागजातहरू ({getAppDocuments(selectedApp).length} वटा):
                          </h4>
                          {getAppDocuments(selectedApp).length > 0 && (
                            <button
                              type="button"
                              disabled={isZipping}
                              onClick={() => handleDownloadAllDocsAsZip(selectedApp)}
                              className="rec-btn"
                              style={{ fontSize: '0.72rem', padding: '0.25rem 0.55rem', background: '#f0fdf4', border: '1px solid #86efac', color: '#166534', fontWeight: 700 }}
                              title="सबै संलग्न कागजातहरू संकलन गरी .ZIP फाइलमा डाउनलोड गर्नुहोस्"
                            >
                              {isZipping ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                              {isZipping ? 'जिप तयार गरिँदैछ...' : 'एकमुष्ट ZIP डाउनलोड'}
                            </button>
                          )}
                        </div>
                        {(() => {
                          const docs = getAppDocuments(selectedApp);
                          if (docs.length === 0) {
                            return <div style={{ color: '#94a3b8', fontSize: '0.78rem' }}>कुनै कागजात संलग्न गरिएको छैन।</div>;
                          }
                          return (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto', paddingRight: '4px' }}>
                              {docs.map((d, idx) => (
                                <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                                  <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={d.label}>
                                    {d.label}
                                  </span>
                                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                                    <button
                                      type="button"
                                      onClick={() => d.url && setPreviewDoc({ url: d.url, label: d.label, isImg: d.isImg })}
                                      style={{ flex: 1, padding: '0.2rem 0.4rem', fontSize: '0.72rem', height: '26px', background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#1e293b', fontWeight: 700, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', cursor: 'pointer' }}
                                      title="पूर्वावलोकन हेर्नुहोस्"
                                    >
                                      <Eye size={12} color="#0284c7" /> हेर्नुहोस्
                                    </button>
                                    <button
                                      type="button"
                                      disabled={downloadingDocKey === d.fileTag}
                                      onClick={() => handleDownloadSingleDoc(d.url!, d.fileTag, selectedApp)}
                                      style={{ flex: 1, padding: '0.2rem 0.4rem', fontSize: '0.72rem', height: '26px', background: '#eff6ff', border: '1px solid #93c5fd', color: '#1d4ed8', fontWeight: 700, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', cursor: 'pointer' }}
                                      title="कागजात डाउनलोड गर्नुहोस्"
                                    >
                                      {downloadingDocKey === d.fileTag ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} color="#1d4ed8" />}
                                      डाउनलोड
                                    </button>
                                    <a
                                      href={d.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{ width: '26px', height: '26px', minWidth: '26px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#475569', borderRadius: '6px', textDecoration: 'none' }}
                                      title="नयाँ ट्याबमा खोल्नुहोस्"
                                    >
                                      <ExternalLink size={12} />
                                    </a>
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>

                      <div className="rec-field-group" style={{ marginTop: '0.75rem' }}>
                        <label className="rec-label">निर्णय अवस्था:</label>
                        <select
                          value={verifyForm.status}
                          onChange={(e) => setVerifyForm({ ...verifyForm, status: e.target.value })}
                          className="rec-input-control"
                          style={{ fontWeight: 700 }}
                        >
                          <option value="स्वीकृत (Approved)">स्वीकृत (Approved) — प्रवेशपत्र जारी गर्ने</option>
                          <option value="कागजात अपूरो (Action Required)">कागजात अपूरो (Action Required) — सच्याउन / पुनः अपलोड अनुरोध</option>
                          <option value="अस्वीकृत (Rejected)">अस्वीकृत (Rejected) — मापदण्ड नपुगेको</option>
                          <option value="विचाराधीन (Pending)">विचाराधीन (Pending) — थप छानबिन</option>
                        </select>
                      </div>

                      {verifyForm.status.includes('कागजात अपूरो') && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #fde68a', background: '#fffbeb', padding: '0.75rem', borderRadius: '8px' }}>
                          <div className="rec-field-group">
                            <label className="rec-label" style={{ color: '#92400e', fontWeight: 800 }}>
                              ⚠️ सच्याउनुपर्ने व्यहोरा / प्रशासकीय निर्देशन (Correction Instructions):
                            </label>
                            <textarea
                              rows={3}
                              required
                              placeholder="उदा: अध्यापन अनुमति पत्र अस्पष्ट भएकाले स्पष्ट स्क्यान कपी पुनः अपलोड गर्नुहोला वा नागरिकताको पछाडिको भाग अस्पष्ट छ।"
                              value={verifyForm.rejectionReason}
                              onChange={(e) => setVerifyForm({ ...verifyForm, rejectionReason: e.target.value })}
                              className="rec-input-control"
                              style={{ borderColor: '#f59e0b', background: '#ffffff', fontSize: '0.84rem' }}
                            />
                            <div style={{ fontSize: '0.72rem', color: '#b45309', marginTop: '0.25rem' }}>
                              * यो निर्देशन उम्मेदवारले आफ्नो प्रवेशपत्र/स्थिति ट्र्याकिङ पोर्टलमा हेरी सोही कागजात मात्र सुरक्षित रूपमा पुनः अपलोड गर्न सक्नेछन्।
                            </div>
                          </div>
                        </div>
                      )}

                      {verifyForm.status.includes('स्वीकृत') && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                          <div className="rec-field-group">
                            <label className="rec-label">प्रवेशपत्र रोल नम्बर (Admit Card Roll No)</label>
                            <input
                              type="text"
                              required
                              value={verifyForm.admitCardRollNo}
                              onChange={(e) => setVerifyForm({ ...verifyForm, admitCardRollNo: e.target.value })}
                              className="rec-input-control"
                              style={{ fontFamily: 'monospace', fontWeight: 800, color: '#1e3a8a' }}
                            />
                          </div>

                          <div className="rec-field-group">
                            <label className="rec-label">परीक्षा केन्द्र (Exam Center)</label>
                            <input
                              type="text"
                              required
                              value={verifyForm.examCenter}
                              onChange={(e) => setVerifyForm({ ...verifyForm, examCenter: e.target.value })}
                              className="rec-input-control"
                            />
                          </div>
                        </div>
                      )}

                      {/* Payment Verification Section */}
                      {!(selectedApp.paymentStatus === 'PAID' || selectedApp.payment_status === 'PAID') && (
                        <div style={{ marginTop: '0.85rem', padding: '0.75rem 1rem', background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: '8px' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: '#166534' }}>
                            <input
                              type="checkbox"
                              checked={verifyForm.confirmPayment ?? true}
                              onChange={(e) => setVerifyForm({ ...verifyForm, confirmPayment: e.target.checked })}
                              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                            />
                            <span>✅ दस्तुर भुक्तानी रकम (रु. {selectedApp.paidAmount || selectedApp.paid_amount || 0}) प्राप्त भएको प्रमाणित गरी रसिद जारी गर्ने</span>
                          </label>
                          <div style={{ fontSize: '0.72rem', color: '#15803d', marginTop: '0.25rem', paddingLeft: '1.8rem' }}>
                            * यो विकल्प छनोट गर्दा उम्मेदवारको भुक्तानी स्थिति तत्काल 'PAID' हुनेछ र आधिकारिक विद्युतीय राजस्व रसिद नम्बर स्वतः जारी हुनेछ।
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="rec-modal-footer">
                      <button
                        type="button"
                        onClick={() => {
                          setShowVerifyModal(false);
                          setSelectedApp(null);
                        }}
                        className="rec-btn rec-btn-outline"
                      >
                        रद्द
                      </button>
                      <button type="submit" disabled={verifyMutation.isPending} className="rec-btn rec-btn-primary">
                        {verifyMutation.isPending ? 'सुरक्षित गरिँदैछ...' : 'निर्णय सुरक्षित गर्नुहोस्'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* 13. MODAL: APPLICANT PROFILE DETAILS */}
            {/* ============================================================== */}
            {showDetailModal && selectedApp && (
              <div className="rec-modal-backdrop">
                <div className="rec-modal-panel" style={{ maxWidth: '760px' }}>
                  <div className="rec-modal-header">
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <UserCheck size={18} />
                      दरखास्त विस्तृत प्रोफाइल: {selectedApp.applicationNo || selectedApp.application_no}
                    </h3>
                    <button
                      onClick={() => {
                        setShowDetailModal(false);
                        setSelectedApp(null);
                      }}
                      style={{ background: 'transparent', border: 'none', color: '#cbd5e1', cursor: 'pointer' }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="rec-modal-body" style={{ fontSize: '0.82rem' }}>
                    <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>उम्मेदवारको नाम:</span>
                        <strong style={{ color: '#0f172a' }}>{selectedApp.fullNameNp || selectedApp.full_name_np}</strong>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>पद:</span>
                        <strong style={{ color: '#0284c7' }}>{selectedApp.postTitle || selectedApp.post_title}</strong>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>फोन / इमेल:</span>
                        <span>{selectedApp.contactPhone || selectedApp.contact_phone} / {selectedApp.email || '-'}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: '0.7rem', color: '#64748b', display: 'block' }}>नागरिकता:</span>
                        <span>{selectedApp.citizenshipNo || selectedApp.citizenship_no} ({selectedApp.citizenshipDistrict || selectedApp.citizenship_district})</span>
                      </div>
                    </div>

                    {/* Uploaded Documents Gallery with Direct Download & ZIP */}
                    <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem', marginTop: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                        <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Paperclip size={15} color="#0284c7" />
                          संलग्न कागजातहरू तथा प्रमाणपत्रहरू ({getAppDocuments(selectedApp).length} वटा):
                        </h4>
                        {getAppDocuments(selectedApp).length > 0 && (
                          <button
                            type="button"
                            disabled={isZipping}
                            onClick={() => handleDownloadAllDocsAsZip(selectedApp)}
                            className="rec-btn"
                            style={{ fontSize: '0.75rem', padding: '0.3rem 0.7rem', background: '#f0fdf4', border: '1px solid #86efac', color: '#166534', fontWeight: 800, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                            title="उम्मेदवारका सबै संलग्न कागजातहरू संकलन गरी .ZIP फाइलमा डाउनलोड गर्नुहोस्"
                          >
                            {isZipping ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                            {isZipping ? 'जिप तयार गरिँदैछ...' : 'सबै कागजात एकमुष्ट डाउनलोड (.ZIP)'}
                          </button>
                        )}
                      </div>

                      {(() => {
                        const docs = getAppDocuments(selectedApp);
                        if (docs.length === 0) {
                          return <div style={{ color: '#94a3b8', fontSize: '0.8rem', padding: '0.5rem 0' }}>कुनै कागजात संलग्न गरिएको छैन।</div>;
                        }

                        return (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '0.65rem' }}>
                            {docs.map((d, idx) => (
                              <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={d.label}>
                                    {d.label}
                                  </span>
                                </div>
                                <div style={{ display: 'flex', gap: '0.35rem' }}>
                                  <button
                                    type="button"
                                    onClick={() => d.url && setPreviewDoc({ url: d.url, label: d.label, isImg: d.isImg })}
                                    style={{ flex: 1, padding: '0.25rem 0.45rem', fontSize: '0.74rem', height: '28px', background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#1e293b', fontWeight: 700, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', cursor: 'pointer' }}
                                    title="पूर्वावलोकन हेर्नुहोस्"
                                  >
                                    <Eye size={13} color="#0284c7" /> हेर्नुहोस्
                                  </button>
                                  <button
                                    type="button"
                                    disabled={downloadingDocKey === d.fileTag}
                                    onClick={() => handleDownloadSingleDoc(d.url!, d.fileTag, selectedApp)}
                                    style={{ flex: 1, padding: '0.25rem 0.45rem', fontSize: '0.74rem', height: '28px', background: '#eff6ff', border: '1px solid #93c5fd', color: '#1d4ed8', fontWeight: 700, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', cursor: 'pointer' }}
                                    title="कागजात सिधै डाउनलोड गर्नुहोस्"
                                  >
                                    {downloadingDocKey === d.fileTag ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} color="#1d4ed8" />}
                                    डाउनलोड
                                  </button>
                                  <a
                                    href={d.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ width: '28px', height: '28px', minWidth: '28px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', color: '#475569', borderRadius: '6px', textDecoration: 'none' }}
                                    title="नयाँ ट्याबमा खोल्नुहोस्"
                                  >
                                    <ExternalLink size={13} />
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="rec-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      {selectedApp.onboardedEmployeeId || selectedApp.onboarded_employee_id ? (
                        <a
                          href="/app/employees"
                          className="rec-onboard-success-badge"
                          style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                        >
                          <CheckCircle size={14} /> HRMS दर्ता सम्पन्न: {selectedApp.onboardedEmployeeId || selectedApp.onboarded_employee_id}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const app = selectedApp;
                            setShowDetailModal(false);
                            openOnboardModal(app);
                          }}
                          className="rec-btn rec-btn-success"
                          style={{ fontSize: '0.82rem', padding: '0.45rem 0.85rem' }}
                        >
                          <UserPlus size={15} /> HRMS मा OnBoarding दर्ता गर्नुहोस्
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        setShowDetailModal(false);
                        setSelectedApp(null);
                      }}
                      className="rec-btn rec-btn-primary"
                    >
                      बन्द गर्नुहोस्
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* 7. HRMS ONBOARDING MODAL (PREMIUM EXECUTIVE REDESIGN)          */}
            {/* ============================================================== */}
            {showOnboardModal && onboardingApp && (
              <div className="rec-onboard-modal-overlay">
                <div className="rec-onboard-modal">
                  {/* Sticky Header */}
                  <div className="rec-onboard-header">
                    <div className="rec-onboard-header-left">
                      <div className="rec-onboard-header-icon-box">
                        <UserCheck size={24} />
                      </div>
                      <div>
                        <div className="rec-onboard-header-badge">
                          <Sparkles size={12} /> कर्मचारी पदस्थापन तथा अभिलेख
                        </div>
                        <h3 className="rec-onboard-title">
                          कर्मचारी व्यक्तिगत विवरण (HRMS) दर्ता
                        </h3>
                        <p className="rec-onboard-subtitle">
                          खुला दरखास्तबाट छनोट भएका उम्मेदवारलाई आधिकारिक कर्मचारी संकेत नम्बर जारी गरी HRMS मा दर्ता गर्नुहोस्
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowOnboardModal(false);
                        setOnboardingApp(null);
                        setOnboardSuccessData(null);
                      }}
                      className="rec-onboard-close-btn"
                      title="बन्द गर्नुहोस्"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Scrollable Body */}
                  <div className="rec-onboard-body">
                    {onboardSuccessData ? (
                      <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                        <div style={{ width: '68px', height: '68px', borderRadius: '50%', background: '#dcfce7', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto', border: '3px solid #86efac', boxShadow: '0 8px 24px rgba(22, 163, 74, 0.25)' }}>
                          <CheckCircle2 size={42} />
                        </div>
                        <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#15803d', margin: '0 0 0.5rem 0' }}>
                          HRMS मा सफलतापूर्वक दर्ता सम्पन्न भयो!
                        </h3>
                        <p style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                          {onboardSuccessData.message}
                        </p>
                        <div style={{ background: '#f8fafc', border: '1.5px dashed #86efac', borderRadius: '14px', padding: '1.15rem', maxWidth: '400px', margin: '0 auto 1.75rem auto' }}>
                          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>आधिकारिक कर्मचारी संकेत नम्बर:</div>
                          <div style={{ fontFamily: 'monospace', fontSize: '1.6rem', fontWeight: 900, color: '#047857', letterSpacing: '0.5px', marginTop: '0.2rem' }}>
                            {onboardSuccessData.employeeId}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setShowOnboardModal(false);
                              navigate('/app/employees');
                            }}
                            className="rec-btn rec-btn-onboard-confirm"
                          >
                            <Users size={17} /> कर्मचारी व्यवस्थापन (HRMS) मा हेर्नुहोस्
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowOnboardModal(false);
                              setOnboardingApp(null);
                              setOnboardSuccessData(null);
                            }}
                            className="rec-btn rec-btn-outline"
                          >
                            बन्द गर्नुहोस्
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* 1. Candidate Executive Profile Card */}
                        <div className="rec-onboard-card">
                          <div className="rec-onboard-card-accent" />
                          <div className="rec-onboard-card-content">
                            <div className="rec-onboard-avatar-wrap">
                              {onboardingApp.photoUrl || onboardingApp.photo_url ? (
                                <img
                                  src={onboardingApp.photoUrl || onboardingApp.photo_url}
                                  alt={onboardingApp.fullNameNp || onboardingApp.full_name_np}
                                  className="rec-onboard-avatar-img"
                                />
                              ) : (
                                <div className="rec-onboard-avatar-placeholder">
                                  {(onboardingApp.fullNameNp || onboardingApp.full_name_np || 'उ')[0]}
                                </div>
                              )}
                              <span className="rec-onboard-status-badge">छनोट उम्मेदवार</span>
                            </div>

                            <div className="rec-onboard-info-wrap">
                              <div className="rec-onboard-name-row">
                                <div>
                                  <span className="rec-onboard-name-np">
                                    {onboardingApp.fullNameNp || onboardingApp.full_name_np}
                                  </span>
                                  {onboardingApp.fullNameEn && (
                                    <span className="rec-onboard-name-en">
                                      ({onboardingApp.fullNameEn})
                                    </span>
                                  )}
                                </div>
                                <span className="rec-onboard-app-pill">
                                  {onboardingApp.applicationNo || onboardingApp.application_no}
                                </span>
                              </div>

                              <div className="rec-onboard-post-pill">
                                <Briefcase size={14} />
                                <span>पद: <strong>{onboardingApp.postTitle || onboardingApp.post_title}</strong></span>
                                <span className="rec-pill-dot">•</span>
                                <span>विज्ञापन नं: <strong>{onboardingApp.vacancyNo || onboardingApp.vacancy_no}</strong></span>
                              </div>

                              <div className="rec-onboard-meta-grid">
                                <div className="rec-onboard-meta-item">
                                  <span className="rec-meta-label">नागरिकता नं:</span>
                                  <span className="rec-meta-val">{onboardingApp.citizenshipNo || onboardingApp.citizenship_no} ({onboardingApp.citizenshipDistrict || onboardingApp.citizenship_district || 'सिन्धुपाल्चोक'})</span>
                                </div>
                                <div className="rec-onboard-meta-item">
                                  <span className="rec-meta-label">सम्पर्क:</span>
                                  <span className="rec-meta-val">{onboardingApp.contactPhone || onboardingApp.contact_phone}</span>
                                </div>
                                <div className="rec-onboard-meta-item" style={{ gridColumn: 'span 2' }}>
                                  <span className="rec-meta-label">स्थायी ठेगाना:</span>
                                  <span className="rec-meta-val">{onboardingApp.permanentAddress || onboardingApp.permanent_address}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. Form Inputs Card */}
                        <div className="rec-onboard-form-card">
                          <div className="rec-onboard-section-title">
                            <Building size={17} color="#059669" />
                            <span>पदस्थापन तथा सेवा अभिलेख विवरण (HRMS Appointment Details)</span>
                          </div>

                          <div className="rec-onboard-fields-grid">
                            {/* Employee ID */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Hash size={14} color="#059669" />
                                <span>कर्मचारी संकेत नम्बर (Employee ID)</span>
                                <span className="rec-req">*</span>
                              </label>
                              <div className="rec-input-affix-wrap">
                                <input
                                  type="text"
                                  value={onboardForm.employeeId}
                                  onChange={e => setOnboardForm(p => ({ ...p, employeeId: e.target.value }))}
                                  className="rec-onboard-input rec-input-empid"
                                  placeholder="EMP-2081-XXXX"
                                  required
                                />
                                <span className="rec-input-badge-green">प्रणाली सिफारिस</span>
                              </div>
                              <span className="rec-field-hint">
                                💡 प्रणालीद्वारा स्वतः सिफारिस संकेत नं (आवश्यकतानुसार परिमार्जन गर्न सकिने)
                              </span>
                            </div>

                            {/* Designation */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Briefcase size={14} color="#0284c7" />
                                <span>पद / पदनाम (Designation)</span>
                                <span className="rec-req">*</span>
                              </label>
                              <input
                                type="text"
                                value={onboardForm.designation}
                                onChange={e => setOnboardForm(p => ({ ...p, designation: e.target.value }))}
                                className="rec-onboard-input"
                                required
                              />
                            </div>

                            {/* Department */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Building size={14} color="#0284c7" />
                                <span>शाखा / विभाग (Department)</span>
                                <span className="rec-req">*</span>
                              </label>
                              <select
                                value={onboardForm.department}
                                onChange={e => setOnboardForm(p => ({ ...p, department: e.target.value }))}
                                className="rec-onboard-select"
                              >
                                {withCurrentOption(onboardForm.department).map((b) => (
                                  <option key={b} value={b}>{b}</option>
                                ))}
                              </select>
                            </div>

                            {/* Level / Grade */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Layers size={14} color="#0284c7" />
                                <span>तह / श्रेणी (Level / Grade)</span>
                              </label>
                              <select
                                value={onboardForm.levelGrade}
                                onChange={e => setOnboardForm(p => ({ ...p, levelGrade: e.target.value }))}
                                className="rec-onboard-select"
                              >
                                <option value="सहायक पाँचौं (Assistant 5th)">सहायक पाँचौं (Assistant 5th)</option>
                                <option value="सहायक चौथो (Assistant 4th)">सहायक चौथो (Assistant 4th)</option>
                                <option value="अधिकृत छैटौं (Officer 6th)">अधिकृत छैटौं (Officer 6th)</option>
                                <option value="अधिकृत सातौं (Officer 7th)">अधिकृत सातौं (Officer 7th)</option>
                                <option value="अधिकृत आठौं (Officer 8th)">अधिकृत आठौं (Officer 8th)</option>
                                <option value="श्रेणीविहीन (Non-Classified)">श्रेणीविहीन (Non-Classified)</option>
                                <option value="शिक्षक आ.वि. (१-५)">शिक्षक आ.वि. (१-५)</option>
                                <option value="शिक्षक निमावी (६-८)">शिक्षक निमावी (६-८)</option>
                                <option value="शिक्षक मावी">शिक्षक मावी</option>
                              </select>
                            </div>

                            {/* Employment Type */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Briefcase size={14} color="#64748b" />
                                <span>सेवा प्रकार (Employment Type)</span>
                              </label>
                              <select
                                value={onboardForm.employmentType}
                                onChange={e => setOnboardForm(p => ({ ...p, employmentType: e.target.value }))}
                                className="rec-onboard-select"
                              >
                                <option value="करार सेवा (Contract)">करार सेवा (Contract)</option>
                                <option value="स्थायी (Permanent)">स्थायी (Permanent)</option>
                                <option value="अस्थायी / ज्यालादारी">अस्थायी / ज्यालादारी</option>
                              </select>
                            </div>

                            {/* Service Group */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Layers size={14} color="#64748b" />
                                <span>सेवा समूह (Service Group)</span>
                              </label>
                              <input
                                type="text"
                                value={onboardForm.serviceGroup}
                                onChange={e => setOnboardForm(p => ({ ...p, serviceGroup: e.target.value }))}
                                className="rec-onboard-input"
                                placeholder="उदा: नेपाल प्रशासन / इन्जिनियरिङ्ग"
                              />
                            </div>

                            {/* Appointment Date */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Calendar size={14} color="#0284c7" />
                                <span>नियुक्ति मिति (वि.सं.)</span>
                              </label>
                              <input
                                type="text"
                                value={onboardForm.appointmentDateBs}
                                onChange={e => setOnboardForm(p => ({ ...p, appointmentDateBs: e.target.value }))}
                                className="rec-onboard-input"
                                placeholder="२०८१-०८-०१"
                              />
                            </div>

                            {/* Joining Date */}
                            <div className="rec-field-group">
                              <label className="rec-onboard-label">
                                <Calendar size={14} color="#0284c7" />
                                <span>हाजिर मिति (वि.सं.)</span>
                              </label>
                              <input
                                type="text"
                                value={onboardForm.joinDateBs}
                                onChange={e => setOnboardForm(p => ({ ...p, joinDateBs: e.target.value }))}
                                className="rec-onboard-input"
                                placeholder="२०८१-०८-०१"
                              />
                            </div>
                          </div>

                          {/* Remarks */}
                          <div className="rec-field-group" style={{ marginTop: '1.15rem' }}>
                            <label className="rec-onboard-label">
                              <FileText size={14} color="#64748b" />
                              <span>कैफियत / पदस्थापन टिप्पणी (Remarks)</span>
                            </label>
                            <textarea
                              value={onboardForm.remarks}
                              onChange={e => setOnboardForm(p => ({ ...p, remarks: e.target.value }))}
                              className="rec-onboard-textarea"
                              rows={2}
                              placeholder="पदस्थापन सम्बन्धी विशेष टिप्पणी वा निर्णय..."
                            />
                          </div>
                        </div>

                        {/* 3. Document Sync Card */}
                        <div className="rec-onboard-docs-box">
                          <div className="rec-onboard-docs-header">
                            <CheckCircle size={18} color="#059669" />
                            <span style={{ fontWeight: 800, color: '#065f46', fontSize: '0.86rem' }}>
                              कागजात स्वतः स्थानान्तरण (Automatic Document Sync)
                            </span>
                          </div>
                          <p style={{ margin: '0.35rem 0 0.55rem 0', fontSize: '0.78rem', color: '#334155', lineHeight: 1.5 }}>
                            यो पदस्थापन सुरक्षित गर्नासाथ उम्मेदवारका यी सम्पूर्ण कागजातहरू सिधै HRMS डिजिटल व्यक्तिगत फाइलमा सुरक्षित हुनेछन्:
                          </p>
                          <div className="rec-onboard-doc-pills">
                            <span className="rec-doc-pill">✓ नागरिकता प्रमाणपत्र</span>
                            <span className="rec-doc-pill">✓ शैक्षिक प्रमाणपत्र</span>
                            <span className="rec-doc-pill">✓ पासपोर्ट फोटो</span>
                            <span className="rec-doc-pill">✓ काउन्सिल / तालिम</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Sticky Footer */}
                  {!onboardSuccessData && (
                    <div className="rec-onboard-footer">
                      <button
                        type="button"
                        onClick={() => {
                          setShowOnboardModal(false);
                          setOnboardingApp(null);
                        }}
                        className="rec-btn rec-btn-outline"
                        disabled={isOnboardingLoading}
                      >
                        रद्द गर्नुहोस्
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmOnboard}
                        disabled={isOnboardingLoading || !onboardForm.employeeId || !onboardForm.department}
                        className="rec-btn rec-btn-onboard-confirm"
                      >
                        {isOnboardingLoading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" /> दर्ता हुँदैछ...
                          </>
                        ) : (
                          <>
                            <UserPlus size={16} /> कर्मचारी दर्ता सुरक्षित गर्नुहोस् (Confirm & Save)
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
    </>
  );
};

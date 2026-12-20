import React from 'react';
import {
  CheckCircle, Clock, History, Loader2, MapPin, Pencil, Plus, Printer, Receipt, X,
} from 'lucide-react';
import { NepaliDatePicker } from '../../../components/common/NepaliDatePicker';
import { printElement } from '../../../components/common/CentralLetterhead';
import type { RecruitmentAdminModalsProps } from './recruitmentAdminModalTypes';

export const RecruitmentVacancyModals: React.FC<RecruitmentAdminModalsProps> = ({
  dynamicPalikaName, dynamicPalikaLogo, dynamicEmblemUrl, dynamicProvinceCountry, dynamicOfficeTitle, dynamicAddress, showReceiptModal, setShowReceiptModal, activeReceipt, receiptQrDataUrl, showRefundModal, setShowRefundModal, refundForm, setRefundForm, refundMutation, showAddVacancyModal, setShowAddVacancyModal, vacancyForm, setVacancyForm, createVacancyMutation, showEditVacancyModal, setShowEditVacancyModal, editingVacancy, setEditingVacancy, editVacancyForm, setEditVacancyForm, updateVacancyMutation,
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

    </>
  );
};

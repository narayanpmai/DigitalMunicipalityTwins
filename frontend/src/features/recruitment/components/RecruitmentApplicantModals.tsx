import React from 'react';
import {
  Briefcase, Building, Calendar, CheckCircle, CheckCircle2, Download, ExternalLink, Eye, FileText, Hash, Layers, Loader2, Paperclip, ShieldCheck, BadgeCheck, UserCheck, UserPlus, Users, X,
} from 'lucide-react';
import type { RecruitmentAdminModalsProps } from './recruitmentAdminModalTypes';

export const RecruitmentApplicantModals: React.FC<RecruitmentAdminModalsProps> = ({
  showVerifyModal, setShowVerifyModal, showDetailModal, setShowDetailModal, selectedApp, setSelectedApp, verifyForm, setVerifyForm, verifyMutation, getAppDocuments, isZipping, downloadingDocKey, handleDownloadAllDocsAsZip, handleDownloadSingleDoc, setPreviewDoc, openOnboardModal, showOnboardModal, setShowOnboardModal, onboardingApp, setOnboardingApp, onboardSuccessData, setOnboardSuccessData, onboardForm, setOnboardForm, isOnboardingLoading, handleConfirmOnboard, withCurrentOption, navigate,
}) => {
  return (
    <>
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
                          <BadgeCheck size={12} /> कर्मचारी पदस्थापन तथा अभिलेख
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

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  CreditCard,
  Eye,
  Printer,
  QrCode,
  Receipt,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../../api/client';
import { CentralDocumentSheet, printElement } from '../../../components/common/CentralLetterhead';
import { getDynamicDocDates, getExamDateTimeDetails } from './recruitmentDocHelpers';

export interface AdmitCardTabProps {
  admitSearchQuery: string;
  setAdmitSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  isAdmitSearching: boolean;
  admitSearchError: string;
  admitCardResult: any;
  handleSearchAdmitCard: (e?: React.FormEvent, explicitQuery?: string) => void;
  handlePayPendingLookup: (appNo: string) => void;
  handleFetchReceipt: (appNo: string) => void;
  setShowAdmitCardPreviewModal: React.Dispatch<React.SetStateAction<boolean>>;
  refetchApps: () => void;
  dynamicPalikaName: string;
  dynamicPalikaNameEn: string;
  dynamicLocalGovType: string;
  dynamicOfficeTitle: string;
  dynamicAddress: string;
  dynamicProvinceCountry: string;
  dynamicEstablishedYear: string;
  dynamicActiveFiscalYear: string;
  dynamicSlogan: string;
  dynamicWebsite: string;
  dynamicEmail: string;
  dynamicPhone: string;
  dynamicPalikaLogo: string;
  dynamicEmblemUrl: string;
}

export const AdmitCardTab: React.FC<AdmitCardTabProps> = ({
  admitSearchQuery,
  setAdmitSearchQuery,
  isAdmitSearching,
  admitSearchError,
  admitCardResult,
  handleSearchAdmitCard,
  handlePayPendingLookup,
  handleFetchReceipt,
  setShowAdmitCardPreviewModal,
  refetchApps,
  dynamicPalikaName,
  dynamicPalikaNameEn,
  dynamicLocalGovType,
  dynamicOfficeTitle,
  dynamicAddress,
  dynamicProvinceCountry,
  dynamicEstablishedYear,
  dynamicActiveFiscalYear,
  dynamicSlogan,
  dynamicWebsite,
  dynamicEmail,
  dynamicPhone,
  dynamicPalikaLogo,
  dynamicEmblemUrl,
}) => {
  const [resubmitDocType, setResubmitDocType] = useState('teaching_license');
  const [resubmitFileUrl, setResubmitFileUrl] = useState('');
  const [resubmitAuthInput, setResubmitAuthInput] = useState('');
  const [resubmitCandidateRemarks, setResubmitCandidateRemarks] = useState('');
  const [isResubmitting, setIsResubmitting] = useState(false);
  const [resubmitSuccessMsg, setResubmitSuccessMsg] = useState('');

  return (
    <div className="rec-form-wrapper">
      <div className="rec-admit-search-card">
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <QrCode size={22} color="#0284c7" />
          डिजिटल प्रवेशपत्र, रसिद खोज तथा आवेदन स्थिति ट्र्याकिङ
        </h3>
        <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
          तपाईंको दरखास्त नम्बर (उदा: PTRM-2083-0001) वा नागरिकता नम्बर वा मोबाइल नम्बर प्रविष्ट गरी खोजी गर्नुहोस्।
        </p>

        <form onSubmit={handleSearchAdmitCard} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <input
            type="text"
            required
            placeholder="दरखास्त नं / नागरिकता नं / मोबाइल नं..."
            value={admitSearchQuery}
            onChange={(e) => setAdmitSearchQuery(e.target.value)}
            className="rec-input-control"
            style={{ flex: 1, minWidth: '240px', fontWeight: 600 }}
          />
          <button
            type="submit"
            disabled={isAdmitSearching}
            className="rec-btn rec-btn-primary"
          >
            {isAdmitSearching ? 'खोजी हुँदैछ...' : 'खोज्नुहोस्'}
            <Search size={16} />
          </button>
        </form>

        {admitSearchError && (
          <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', color: '#9f1239', padding: '0.75rem', borderRadius: '8px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
            <AlertCircle size={16} color="#e11d48" />
            <span>{admitSearchError}</span>
          </div>
        )}
      </div>

      {/* Search Result */}
      {admitCardResult && (
        <div>
          {/* Payment Notice Banner if UNPAID */}
          {admitCardResult.payment_status !== 'PAID' && (
            <div style={{ background: '#fffbeb', border: '2px solid #f59e0b', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <ShieldAlert size={28} color="#d97706" />
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#92400e' }}>
                    दरखास्त दस्तुर भुक्तानी हुन बाँकी छ!
                  </h4>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#b45309' }}>
                    तपाईंको फारम ड्राफ्टमा सुरक्षित छ तर शुल्क नबुझाएसम्म रुजु प्रक्रिया अगाडि बढ्दैन।
                  </p>
                </div>
              </div>
              <button
                onClick={() => handlePayPendingLookup(admitCardResult.application.applicationNo || admitCardResult.application.application_no)}
                className="rec-btn rec-btn-primary"
                style={{ background: '#15803d' }}
              >
                <CreditCard size={16} />
                अहिले शुल्क भुक्तानी गर्नुहोस् (Pay Fee Now)
              </button>
            </div>
          )}

          {/* Document Correction Window Banner if status is कागजात अपूरो */}
          {(admitCardResult.application.status || '').includes('कागजात अपूरो') && (
            <div style={{ background: '#fffbeb', border: '2px solid #f59e0b', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ background: '#fef3c7', padding: '0.5rem', borderRadius: '8px', color: '#d97706' }}>
                  <AlertTriangle size={26} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#92400e' }}>
                    ⚠️ कागजात अपूरो / सच्याउन अनुरोध (Document Correction Required)
                  </h4>
                  <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: '#78350f', lineHeight: 1.6 }}>
                    <strong>प्रशासकीय निर्देशन / कैफियत:</strong> {admitCardResult.application.rejectionReason || admitCardResult.application.rejection_reason || 'माग भए बमोजिमको कागजात स्पष्ट रूपमा पुनः अपलोड गर्नुहोस्।'}
                  </p>
                </div>
              </div>

              {resubmitSuccessMsg ? (
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle size={18} /> {resubmitSuccessMsg}
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!resubmitFileUrl) {
                      toast.error('कृपया नयाँ कागजात फाइल छनोट गरी अपलोड गर्नुहोस्।');
                      return;
                    }
                    if (!resubmitAuthInput) {
                      toast.error('सुरक्षा प्रमाणीकरणको लागि दर्ता भएको फोन वा नागरिकता नम्बर प्रविष्ट गर्नुहोस्।');
                      return;
                    }
                    setIsResubmitting(true);
                    try {
                      const appNo = admitCardResult.application.applicationNo || admitCardResult.application.application_no;
                      const res: any = await api.post(`/recruitment/applications/${appNo}/resubmit-document`, {
                        phoneOrCitizenship: resubmitAuthInput,
                        docType: resubmitDocType,
                        newDocUrl: resubmitFileUrl,
                        candidateRemarks: resubmitCandidateRemarks,
                      });
                      setResubmitSuccessMsg(res?.message || 'कागजात सफलतापूर्वक पेश भयो। प्रशासनबाट रुजु गरिनेछ।');
                      handleSearchAdmitCard();
                      refetchApps();
                    } catch (err: any) {
                      toast.error(err?.response?.data?.detail || 'कागजात पुनः पेश गर्दा त्रुटि भयो। कृपया विवरण जाँच गर्नुहोस्।');
                    } finally {
                      setIsResubmitting(false);
                    }
                  }}
                  style={{ background: '#ffffff', border: '1px solid #fde68a', borderRadius: '10px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="rec-field-group">
                      <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        सच्याउनुपर्ने कागजात छनोट <span className="rec-req">*</span>
                      </label>
                      <select
                        value={resubmitDocType}
                        onChange={(e) => setResubmitDocType(e.target.value)}
                        className="rec-input-control"
                        style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                      >
                        <option value="teaching_license">अध्यापन अनुमति पत्र (Teaching License)</option>
                        <option value="application_letter">निवेदन (Application Letter)</option>
                        <option value="qualification">शैक्षिक योग्यता प्रमाणपत्र (Academic Certificate)</option>
                        <option value="citizenship_front">नागरिकता प्रमाणपत्र अगाडि (Citizenship Front)</option>
                        <option value="citizenship_back">नागरिकता प्रमाणपत्र पछाडि (Citizenship Back)</option>
                        <option value="voucher">राजस्व भौचर (Bank / Payment Voucher)</option>
                        <option value="photo">पासपोर्ट साइजको फोटो (Photo)</option>
                      </select>
                    </div>

                    <div className="rec-field-group">
                      <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        सुरक्षा प्रमाणीकरण (फोन वा नागरिकता नं.) <span className="rec-req">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="फारममा भरेको मोबाइल वा नागरिकता नं."
                        value={resubmitAuthInput}
                        onChange={(e) => setResubmitAuthInput(e.target.value)}
                        className="rec-input-control"
                        style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>

                  <div className="rec-field-group">
                    <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                      नयाँ सच्याइएको कागजात फाइल अपलोड <span className="rec-req">*</span> (JPG/PNG/PDF)
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const formData = new FormData();
                          formData.append('file', file);
                          try {
                            const res: any = await api.post('/recruitment/upload-document', formData);
                            setResubmitFileUrl(res.data?.url || res.url);
                            toast.success('फाइल सफलतापूर्वक अपलोड भयो!');
                          } catch (uploadErr: any) {
                            toast.error(uploadErr?.response?.data?.detail || 'फाइल अपलोड गर्न सकिएन।');
                          }
                        }}
                        style={{ fontSize: '0.82rem' }}
                      />
                      {resubmitFileUrl && (
                        <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 700 }}>
                          ✓ फाइल तयार छ
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rec-field-group">
                    <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                      उम्मेदवारको संक्षिप्त व्यहोरा / टिप्पणी (वैकल्पिक)
                    </label>
                    <input
                      type="text"
                      placeholder="उदा: माग भए बमोजिम अध्यापन अनुमति पत्रको स्पष्ट स्क्यान प्रति संलग्न गरेको छु।"
                      value={resubmitCandidateRemarks}
                      onChange={(e) => setResubmitCandidateRemarks(e.target.value)}
                      className="rec-input-control"
                      style={{ padding: '0.45rem', fontSize: '0.82rem' }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                    <button
                      type="submit"
                      disabled={isResubmitting || !resubmitFileUrl}
                      className="rec-btn rec-btn-primary"
                      style={{ background: '#d97706', fontSize: '0.84rem', padding: '0.5rem 1.25rem', fontWeight: 700 }}
                    >
                      {isResubmitting ? 'पेश गरिँदैछ...' : 'सच्याइएको कागजात पेश गर्नुहोस् (Submit)'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Status Header */}
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ padding: '0.5rem', borderRadius: '8px', background: admitCardResult.is_admit_card_ready ? '#d1fae5' : '#fef3c7', color: admitCardResult.is_admit_card_ready ? '#059669' : '#d97706', display: 'flex' }}>
                <CheckCircle size={22} />
              </span>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
                  {admitCardResult.is_admit_card_ready
                    ? 'प्रवेशपत्र जारी भएको छ (Admit Card Ready)'
                    : 'दरखास्त प्राप्त भएको (Under Review)'}
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  निर्णय अवस्था: {admitCardResult.application.status} | भुक्तानी अवस्था: {admitCardResult.payment_status}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {admitCardResult.receipt_no && (
                <button
                  onClick={() => handleFetchReceipt(admitCardResult.application.applicationNo || admitCardResult.application.application_no)}
                  className="rec-btn rec-btn-success"
                  style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
                >
                  <Receipt size={15} />
                  रसिद हेर्नुहोस्
                </button>
              )}
              {admitCardResult.is_admit_card_ready && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowAdmitCardPreviewModal(true)}
                    className="rec-btn"
                    style={{
                      fontSize: '0.8rem',
                      padding: '0.45rem 0.85rem',
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <Eye size={15} />
                    प्रवेशपत्र पूर्वावलोकन (Preview)
                  </button>
                  <button
                    type="button"
                    onClick={() => printElement('printable-admit-card', 'A4')}
                    className="rec-btn rec-btn-primary"
                    style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Printer size={15} />
                    प्रवेशपत्र प्रिन्ट (Print)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Printable Official Admit Card (Centralized Letterhead Sheet) */}
          {admitCardResult.is_admit_card_ready && (() => {
            const schedule = getExamDateTimeDetails(admitCardResult.application, admitCardResult.vacancy);
            const rollNumber = admitCardResult.application.admitCardRollNo || admitCardResult.application.admit_card_roll_no || '2083-ROLL-001';
            const chalaniNumber = admitCardResult.application.chalaniNo ||
              admitCardResult.application.chalani_no ||
              (rollNumber.includes('-') ? rollNumber.split('-').pop() : '३५२');
            const examCenterVal = (admitCardResult.vacancy?.examCenter ||
              admitCardResult.vacancy?.exam_center ||
              admitCardResult.application?.examCenter ||
              admitCardResult.application?.exam_center || '').trim();
            const examDateVal = (admitCardResult.vacancy?.examDateBs ||
              admitCardResult.vacancy?.exam_date_bs ||
              admitCardResult.application?.examDateTime ||
              admitCardResult.application?.exam_date_time || '').trim();
            const showExamScheduleBanner = Boolean(examCenterVal || examDateVal);

            return (
              <CentralDocumentSheet
                id="printable-admit-card"
                className="rec-admit-official-card"
                paperSize="A4"
                palikaName={dynamicPalikaName}
                palikaNameEn={dynamicPalikaNameEn}
                localGovType={dynamicLocalGovType}
                officeTitle={dynamicOfficeTitle}
                location={dynamicAddress}
                provinceCountry={dynamicProvinceCountry}
                establishedYear={dynamicEstablishedYear}
                activeFiscalYear={dynamicActiveFiscalYear}
                patraSankhya={dynamicActiveFiscalYear}
                chalaniNo={chalaniNumber}
                branchTitle="कर्मचारी पदपूर्ति तथा आन्तरिक परीक्षा सञ्चालन समिति"
                branchPlacement="below-title"
                documentTitle="प्रवेशपत्र (ADMIT CARD)"
                slogan={dynamicSlogan}
                website={dynamicWebsite}
                email={dynamicEmail}
                phone={dynamicPhone}
                logoUrl={dynamicPalikaLogo}
                emblemUrl={dynamicEmblemUrl}
                dateBs={getDynamicDocDates(admitCardResult.application.verified_at || admitCardResult.application.verifiedAt).dateBs}
                dateAd={getDynamicDocDates(admitCardResult.application.verified_at || admitCardResult.application.verifiedAt).dateAd}
                showWatermark={true}
                showFooter={true}
              >
                {/* Candidate Grid with Photo, Table and QR */}
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                  <div style={{ flex: 1 }}>
                    <div className="rec-admit-roll-banner" style={{ marginBottom: '0.45rem' }}>
                      <div>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', display: 'block' }}>रोल नम्बर (Roll No.):</span>
                        <span className="rec-admit-roll-no">{rollNumber}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', display: 'block' }}>दरखास्त नं:</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#334155', fontSize: '0.95rem' }}>
                          {admitCardResult.application.applicationNo || admitCardResult.application.application_no}
                        </span>
                      </div>
                    </div>

                    <table className="rec-admit-table">
                      <tbody>
                        <tr>
                          <td className="label-col">उम्मेदवारको नाम:</td>
                          <td className="val-col">
                            <strong>{admitCardResult.application.fullNameNp || admitCardResult.application.full_name_np}</strong>
                            {admitCardResult.application.fullNameEn && ` (${admitCardResult.application.fullNameEn})`}
                          </td>
                        </tr>
                        <tr>
                          <td className="label-col">विज्ञापन नं:</td>
                          <td className="val-col" style={{ color: '#0369a1', fontWeight: 700 }}>
                            {admitCardResult.application.vacancyNo || admitCardResult.application.vacancy_no}
                          </td>
                        </tr>
                        <tr>
                          <td className="label-col">पद / सेवा / तह:</td>
                          <td className="val-col">
                            <strong>{admitCardResult.application.postTitle || admitCardResult.application.post_title}</strong>
                            {admitCardResult.vacancy?.level && ` - ${admitCardResult.vacancy.level}`}
                          </td>
                        </tr>
                        <tr>
                          <td className="label-col">नागरिकता नं र जिल्ला:</td>
                          <td className="val-col">
                            {admitCardResult.application.citizenshipNo || admitCardResult.application.citizenship_no} (
                            {admitCardResult.application.citizenshipDistrict || admitCardResult.application.citizenship_district})
                          </td>
                        </tr>
                        <tr>
                          <td className="label-col">स्थायी ठेगाना:</td>
                          <td className="val-col">
                            {admitCardResult.application.permanentAddress || admitCardResult.application.permanent_address}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Candidate Photo and Signature on Right */}
                  <div style={{ width: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
                    <div className="rec-photo-paste-box" style={{ width: '110px', height: '130px', margin: 0 }}>
                      {admitCardResult.application.photoUrl || admitCardResult.application.photo_url ? (
                        <img
                          src={admitCardResult.application.photoUrl || admitCardResult.application.photo_url}
                          alt="उम्मेदवार फोटो"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }}
                        />
                      ) : (
                        <>
                          <span>फोटो</span>
                          <span>टाँस्नुहोस्</span>
                        </>
                      )}
                    </div>

                    <div style={{ width: '100%', textAlign: 'center', borderTop: '1px solid #cbd5e1', paddingTop: '4px' }}>
                      <span style={{ fontSize: '0.68rem', color: '#64748b', display: 'block' }}>उम्मेदवारको हस्ताक्षर</span>
                      <div style={{ height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {admitCardResult.application.signatureUrl || admitCardResult.application.signature_url ? (
                          <img
                            src={admitCardResult.application.signatureUrl || admitCardResult.application.signature_url}
                            alt="हस्ताक्षर"
                            style={{ maxHeight: '26px', maxWidth: '100%', objectFit: 'contain' }}
                          />
                        ) : (
                          <div style={{ width: '90%', borderBottom: '1px dashed #94a3b8', height: '100%' }} />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Exam Schedule Banner with BS and AD dates */}
                {showExamScheduleBanner && (
                  <div className="rec-admit-exam-banner" style={{ margin: '0.45rem 0' }}>
                    {Boolean(examCenterVal) && (
                      <div>
                        <span className="rec-exam-detail-title">परीक्षा केन्द्र (Exam Center):</span>
                        <div className="rec-exam-detail-val" style={{ fontWeight: 800, color: '#0f172a' }}>
                          {examCenterVal}
                        </div>
                      </div>
                    )}
                    {Boolean(examDateVal) && (
                      <div>
                        <span className="rec-exam-detail-title">परीक्षा मिति तथा समय (Exam Schedule):</span>
                        <div className="rec-exam-detail-val rec-exam-time-val" style={{ fontWeight: 800 }}>
                          <div>नेपाली (BS): <strong>{schedule.bs}</strong></div>
                          {schedule.ad && <div style={{ fontSize: '0.8rem', color: '#0369a1', marginTop: '2px' }}>English (AD): {schedule.ad}</div>}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Rules & Instructions */}
                <div className="rec-admit-instructions" style={{ padding: '0.45rem 0.85rem', margin: '0.45rem 0', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                    <strong style={{ color: '#0f172a', fontSize: '0.76rem' }}>
                      उम्मेदवारले पालना गर्नुपर्ने नियमहरू (Rules & Instructions for Candidates):
                    </strong>
                    <span style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 600 }}>परीक्षा आचारसंहिता</span>
                  </div>
                  <ol style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.72rem', lineHeight: '1.45', color: '#1e293b' }}>
                    <li style={{ marginBottom: '2.5px' }}>
                      <strong>प्रवेशपत्र र पहिचान:</strong> परीक्षा दिन आउँदा यो प्रवेशपत्र र सक्कल नेपाली नागरिकता अनिवार्य साथमा ल्याउनुपर्नेछ (प्रवेशपत्र विना परीक्षामा बस्न पाइने छैन)। प्रयोगात्मक परीक्षा तथा अन्तर्वार्तामा समेत प्रवेशपत्र अनिवार्य छ।
                    </li>
                    <li style={{ marginBottom: '2.5px' }}>
                      <strong>समय पालना:</strong> परीक्षा सुरु हुनुभन्दा ३० मिनेट अगावै हलमा प्रवेश गर्नुपर्नेछ। वस्तुगत परीक्षा सुरु भएको १५ मिनेट र विषयगत परीक्षा सुरु भएको ३० मिनेटपछि आउने उम्मेदवारलाई परीक्षामा बस्न दिइने छैन।
                    </li>
                    <li style={{ marginBottom: '2.5px' }}>
                      <strong>निषेधित सामग्री:</strong> परीक्षा हलभित्र मोबाइल फोन, क्यालकुलेटर, स्मार्टवाच, कुनै पनि विद्युतीय उपकरण, पुस्तक, कापी वा चिट लैजान तथा आपसमा कुराकानी वा संकेत गर्न पूर्ण निषेध छ।
                    </li>
                    <li style={{ marginBottom: '2.5px' }}>
                      <strong>उत्तरपुस्तिका र &quot;की&quot; (Key):</strong> वस्तुगत परीक्षाको उत्तरपुस्तिकामा आफूलाई प्राप्त प्रश्नपत्रको &quot;की&quot; (Key) अनिवार्य लेख्नुपर्नेछ; नलेखेमा उत्तरपुस्तिका स्वतः रद्द हुनेछ। समावेशी समूहको व्यहोरा समेत खुलाउनुपर्नेछ।
                    </li>
                    <li>
                      <strong>मर्यादा र हाजिर:</strong> परीक्षामा दैनिक हाजिर अनिवार्य छ। परीक्षाको मर्यादा विपरीत कार्य गरेमा केन्द्राध्यक्षले तत्काल निष्कासन गरी कानुन बमोजिम कारबाही गर्नेछ।
                    </li>
                  </ol>
                </div>

                {/* Official Signatures Row */}
                <div className="rec-admit-signatures" style={{ marginTop: '0.75rem', padding: '0 0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div style={{ textAlign: 'center', minWidth: '160px' }}>
                    <div style={{ height: '42px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', marginBottom: '2px' }}>
                      {admitCardResult.application.signatureUrl || admitCardResult.application.signature_url ? (
                        <img
                          src={admitCardResult.application.signatureUrl || admitCardResult.application.signature_url}
                          alt="उम्मेदवारको हस्ताक्षर"
                          style={{ maxHeight: '40px', maxWidth: '145px', objectFit: 'contain' }}
                        />
                      ) : null}
                    </div>
                    <div className="rec-sig-line" style={{ width: '160px', borderTop: 'none', borderBottom: '1.5px solid #1e293b', margin: '0 auto 0.35rem auto' }}></div>
                    <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#0f172a' }}>उम्मेदवारको हस्ताक्षर</span>
                  </div>

                  <div style={{ textAlign: 'center', minWidth: '220px' }}>
                    <div style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: '0.66rem', color: '#94a3b8', fontStyle: 'italic' }}>[ हस्ताक्षर तथा कार्यालयको छाप ]</span>
                    </div>
                    <div className="rec-sig-line" style={{ width: '220px', borderTop: 'none', borderBottom: '1.5px solid #1e293b', margin: '0 auto 0.35rem auto' }}></div>
                    <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#0f172a', display: 'block', whiteSpace: 'nowrap' }}>
                      पदपूर्ति समिति / प्रमुख प्रशासकीय अधिकृत
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginTop: '0.12rem', fontWeight: 600 }}>
                      {dynamicPalikaName}
                    </span>
                  </div>
                </div>
              </CentralDocumentSheet>
            );
          })()}
        </div>
      )}
    </div>
  );
};

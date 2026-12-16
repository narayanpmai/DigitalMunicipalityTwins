import React from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  Landmark,
  X,
} from 'lucide-react';
import {
  CentralDocumentSheet,
  CentralPrintPreviewModal,
  printElement,
} from '../../../components/common/CentralLetterhead';
import { getDynamicDocDates, getExamDateTimeDetails } from './recruitmentDocHelpers';
import type { Application, Vacancy } from '../types';

export interface RecruitmentPrintModalsProps {
  vacancies: Vacancy[];
  applications: Application[];
  defaultBranchName: string;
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
  showAdmitCardPreviewModal: boolean;
  onCloseAdmitCard: () => void;
  admitCardResult: any;
  showApprovalLetterModal: boolean;
  onCloseApprovalLetter: () => void;
  selectedApprovalApp: any;
  showExamNoticeModal: boolean;
  onCloseExamNotice: () => void;
  selectedNoticeVacancy: any;
  showAppointmentModal: boolean;
  onCloseAppointment: () => void;
  selectedAppointmentApp: any;
  showAttendanceSheetModal: boolean;
  onCloseAttendanceSheet: () => void;
  selectedAttendanceVacancy: any;
  previewDoc: { url: string; label: string; isImg?: boolean } | null;
  onClosePreviewDoc: () => void;
  showStandeeModal: boolean;
  onCloseStandee: () => void;
}

/**
 * Lazy-loaded printable preview modals (Admit Card, Approval Letter, Exam Notice,
 * Appointment Letter, Attendance Sheet, Document Viewer, and Fonepay QR Standee).
 */
export const RecruitmentPrintModals: React.FC<RecruitmentPrintModalsProps> = ({
  vacancies,
  applications,
  defaultBranchName,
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
  showAdmitCardPreviewModal,
  onCloseAdmitCard,
  admitCardResult,
  showApprovalLetterModal,
  onCloseApprovalLetter,
  selectedApprovalApp,
  showExamNoticeModal,
  onCloseExamNotice,
  selectedNoticeVacancy,
  showAppointmentModal,
  onCloseAppointment,
  selectedAppointmentApp,
  showAttendanceSheetModal,
  onCloseAttendanceSheet,
  selectedAttendanceVacancy,
  previewDoc,
  onClosePreviewDoc,
  showStandeeModal,
  onCloseStandee,
}) => {
  return (
    <>
    {/* ─── MODAL 1: ADMIT CARD PRINT PREVIEW ─── */}
    <CentralPrintPreviewModal
      isOpen={showAdmitCardPreviewModal}
      onClose={() => onCloseAdmitCard()}
      title="प्रवेशपत्र (Admit Card) - A4 प्रिन्ट पूर्वावलोकन"
      targetElementId="modal-preview-admit-card"
      paperFormat="A4"
      onPrint={() => printElement('modal-preview-admit-card', 'A4')}
    >
      {admitCardResult && admitCardResult.is_admit_card_ready && (() => {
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
            id="modal-preview-admit-card"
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
            dateBs={getDynamicDocDates().dateBs}
            dateAd={getDynamicDocDates().dateAd}
            showWatermark={true}
            showFooter={true}
          >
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

            {/* Exam Schedule Banner with BS and AD dates (Shown only if exam date or center is specified) */}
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

            {/* Instructions: Summarized from Official 14 Rules for perfect A4 fit */}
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
                  <strong>उत्तरपुस्तिका र "की" (Key):</strong> वस्तुगत परीक्षाको उत्तरपुस्तिकामा आफूलाई प्राप्त प्रश्नपत्रको "की" (Key) अनिवार्य लेख्नुपर्नेछ; नलेखेमा उत्तरपुस्तिका स्वतः रद्द हुनेछ। समावेशी समूहको व्यहोरा समेत खुलाउनुपर्नेछ।
                </li>
                <li>
                  <strong>मर्यादा र हाजिर:</strong> परीक्षामा दैनिक हाजिर अनिवार्य छ। परीक्षाको मर्यादा विपरीत कार्य गरेमा केन्द्राध्यक्षले तत्काल निष्कासन गरी कानुन बमोजिम कारबाही गर्नेछ।
                </li>
              </ol>
            </div>

            {/* Official Signatures Row */}
            <div className="rec-admit-signatures" style={{ marginTop: '0.75rem', padding: '0 0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              {/* Candidate Signature */}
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

              {/* Committee / CAO Signature & Stamp Area */}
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
    </CentralPrintPreviewModal>

    {/* ─── MODAL 2: APPLICATION APPROVAL LETTER PREVIEW ─── */}
    <CentralPrintPreviewModal
      isOpen={showApprovalLetterModal}
      onClose={() => onCloseApprovalLetter()}
      title="आवेदन स्वीकृति पत्र (Application Acceptance Letter) - A4"
      targetElementId="printable-approval-letter-sheet"
    >
      {selectedApprovalApp && (() => {
        const approvalDateSource = selectedApprovalApp.approvedAt || selectedApprovalApp.approved_at || selectedApprovalApp.verifiedAt || selectedApprovalApp.verified_at || selectedApprovalApp.paidAt || selectedApprovalApp.paid_at || selectedApprovalApp.createdAt || selectedApprovalApp.created_at;
        const approvalDates = getDynamicDocDates(approvalDateSource);
        const matchedVac = vacancies.find(
          (v) =>
            v.id === (selectedApprovalApp.vacancyId || selectedApprovalApp.vacancy_id) ||
            (v.vacancyNo || v.vacancy_no) === (selectedApprovalApp.vacancyNo || selectedApprovalApp.vacancy_no)
        );
        const approvalSchedule = getExamDateTimeDetails(selectedApprovalApp, matchedVac);
        const approvalExamCenter = (
          matchedVac?.examCenter ||
          matchedVac?.exam_center ||
          selectedApprovalApp.examCenter ||
          selectedApprovalApp.exam_center ||
          ''
        ).trim();

        return (
          <CentralDocumentSheet
            id="printable-approval-letter-sheet"
            palikaName={dynamicPalikaName}
            palikaNameEn={dynamicPalikaNameEn}
            localGovType={dynamicLocalGovType}
            officeTitle={dynamicOfficeTitle}
            location={dynamicAddress}
            provinceCountry={dynamicProvinceCountry}
            establishedYear={dynamicEstablishedYear}
            activeFiscalYear={dynamicActiveFiscalYear}
            patraSankhya={dynamicActiveFiscalYear}
            chalaniNo={selectedApprovalApp.chalaniNo || selectedApprovalApp.chalani_no || '३५२'}
            branchTitle="कर्मचारी पदपूर्ति तथा आन्तरिक परीक्षा सञ्चालन समिति"
            documentTitle="दरखास्त फारम स्वीकृति पत्र (APPLICATION ACCEPTANCE LETTER)"
            slogan={dynamicSlogan}
            website={dynamicWebsite}
            email={dynamicEmail}
            phone={dynamicPhone}
            logoUrl={dynamicPalikaLogo}
            emblemUrl={dynamicEmblemUrl}
            dateLabel="दरखास्त फारम स्वीकृति मिति"
            dateBs={approvalDates.dateBs}
            dateAd={approvalDates.dateAd}
            showWatermark={true}
            showFooter={true}
          >
            <div style={{ padding: '1.25rem 0.5rem', minHeight: '360px' }}>
              <div style={{ marginBottom: '1rem', lineHeight: 1.6, fontSize: '0.92rem', color: '#1e293b' }}>
                <div>श्री <strong>{selectedApprovalApp.fullNameNp || selectedApprovalApp.full_name_np}</strong></div>
                <div>ठेगाना: {selectedApprovalApp.permanentAddress || selectedApprovalApp.permanent_address}</div>
                <div>नागरिकता नं: {selectedApprovalApp.citizenshipNo || selectedApprovalApp.citizenship_no}</div>
              </div>

              <p style={{ fontWeight: 800, color: '#1e293b', fontSize: '1rem', marginBottom: '1rem', textAlign: 'center' }}>
                विषय: <span style={{ textDecoration: 'underline' }}>दरखास्त फारम स्वीकृत भएको तथा परीक्षामा सम्मिलित हुने सम्बन्धी।</span>
              </p>

              <p style={{ fontSize: '0.9rem', lineHeight: '1.75', color: '#1e293b', textAlign: 'justify', marginBottom: '1rem' }}>
                महोदय / महोदया,<br />
                यस <strong>{dynamicPalikaName}</strong>द्वारा प्रकाशित विज्ञापन नं. <strong>{selectedApprovalApp.vacancyNo || selectedApprovalApp.vacancy_no}</strong>,
                पद: <strong>{selectedApprovalApp.postTitle || selectedApprovalApp.post_title}</strong> को लागि तपाईंले पेस गर्नुभएको
                अनलाइन दरखास्त फारम (दरखास्त नं: {selectedApprovalApp.applicationNo || selectedApprovalApp.application_no}) तथा संलग्न आवश्यक शैक्षिक योग्यता र कागजातहरू
                प्रारम्भिक रुजु गर्दा रीतपूर्वक प्राप्त भएकोले यो <strong>स्वीकृति पत्र</strong> जारी गरिएको छ।
              </p>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.86rem' }}>
                  <div><strong>रोल नम्बर:</strong> <span style={{ fontFamily: 'monospace', color: '#1d4ed8', fontWeight: 800 }}>{selectedApprovalApp.admitCardRollNo || selectedApprovalApp.admit_card_roll_no || '2083-ROLL-352'}</span></div>
                  <div><strong>राजस्व स्थिति:</strong> <span style={{ color: '#059669', fontWeight: 800 }}>भुक्तानी सम्पन्न (PAID)</span></div>
                  <div><strong>स्वीकृति मिति:</strong> <span style={{ fontWeight: 800, color: '#1e3a8a' }}>{approvalDates.dateBs}</span> <span style={{ fontSize: '0.78rem', color: '#64748b' }}>({approvalDates.dateAd})</span></div>
                  <div><strong>परीक्षा केन्द्र:</strong> {approvalExamCenter || 'पछि तोकिनेछ (To be announced)'}</div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <strong>परीक्षा मिति (BS):</strong>{' '}
                    {approvalSchedule.bs ? (
                      <span style={{ fontWeight: 800 }}>
                        {approvalSchedule.bs}
                        {approvalSchedule.ad ? ` (${approvalSchedule.ad})` : ''}
                      </span>
                    ) : (
                      <span style={{ color: '#b45309', fontWeight: 800, background: '#fef3c7', padding: '0.12rem 0.5rem', borderRadius: '4px', border: '1px solid #fde68a' }}>
                        परिक्षाको मिति पछि तय गरिने छ
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <p style={{ fontSize: '0.88rem', lineHeight: '1.7', color: '#1e293b', textAlign: 'justify' }}>
                तपाईंले पोर्टलमा लगइन गरी वा नागरिकता नम्बर प्रविष्ट गरी आधिकारिक प्रवेश पत्र (Admit Card) डाउनलोड तथा प्रिन्ट गरी तोकिएको मिति र समयमा परीक्षा केन्द्रमा उपस्थित हुन सूचित गरिन्छ।
              </p>

            <div style={{ marginTop: '3.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>बोधार्थ:</span>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>१. प्रशासन शाखा, {dynamicPalikaName}</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '160px', borderBottom: '1px dashed #64748b', marginBottom: '4px' }}></div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>सदस्य सचिव / अधिकृत</span>
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>कर्मचारी पदपूर्ति समिति</span>
              </div>
            </div>
          </div>
        </CentralDocumentSheet>
      );
    })()}
          </CentralPrintPreviewModal>

    {/* ─── MODAL 3: OFFICIAL EXAM NOTICE PREVIEW ─── */}
    <CentralPrintPreviewModal
      isOpen={showExamNoticeModal}
      onClose={() => onCloseExamNotice()}
      title="परीक्षा सम्बन्धी आधिकारिक सूचना (Official Exam Notice) - A4"
      targetElementId="printable-exam-notice-sheet"
    >
      {selectedNoticeVacancy && (() => {
        const noticeSchedule = getExamDateTimeDetails(null, selectedNoticeVacancy);
        const noticeExamCenter = (selectedNoticeVacancy.examCenter || selectedNoticeVacancy.exam_center || '').trim();
        return (
        <CentralDocumentSheet
          id="printable-exam-notice-sheet"
          palikaName={dynamicPalikaName}
          palikaNameEn={dynamicPalikaNameEn}
          localGovType={dynamicLocalGovType}
          officeTitle={dynamicOfficeTitle}
          location={dynamicAddress}
          provinceCountry={dynamicProvinceCountry}
          establishedYear={dynamicEstablishedYear}
          activeFiscalYear={dynamicActiveFiscalYear}
          patraSankhya={dynamicActiveFiscalYear}
          chalaniNo={selectedNoticeVacancy.vacancyNo || selectedNoticeVacancy.vacancy_no || '-'}
          branchTitle="कर्मचारी पदपूर्ति तथा आन्तरिक परीक्षा सञ्चालन समिति"
          documentTitle="लिखित तथा प्रयोगात्मक परीक्षा सञ्चालन सम्बन्धी अत्यन्त जरुरी सूचना"
          slogan={dynamicSlogan}
          website={dynamicWebsite}
          email={dynamicEmail}
          phone={dynamicPhone}
          logoUrl={dynamicPalikaLogo}
          emblemUrl={dynamicEmblemUrl}
          dateBs={getDynamicDocDates().dateBs}
          dateAd={getDynamicDocDates().dateAd}
          showWatermark={true}
          showFooter={true}
        >
          <div style={{ padding: '1.25rem 0.5rem', minHeight: '360px' }}>
            <p style={{ fontSize: '0.9rem', lineHeight: '1.8', color: '#1e293b', textAlign: 'justify', marginBottom: '1.25rem' }}>
              यस <strong>{dynamicPalikaName}</strong>को रिक्त पदपूर्ति गर्ने प्रयोजनका लागि प्रकाशित विज्ञापन नं. <strong>{selectedNoticeVacancy.vacancyNo || selectedNoticeVacancy.vacancy_no}</strong>,
              पद: <strong>{selectedNoticeVacancy.title || '-'}</strong> तह: <strong>{selectedNoticeVacancy.level || '-'}</strong> पदको खुला तथा समावेशी प्रतियोगितात्मक लिखित तथा प्रयोगात्मक परीक्षा निम्नानुसारको मिति, समय तथा परीक्षा केन्द्रमा सञ्चालन हुने व्यहोरा सम्बन्धित सबै उम्मेदवारहरूको जानकारीका लागि यो सूचना प्रकाशित गरिएको छ।
            </p>

            <table className="rec-admit-table" style={{ marginBottom: '1.25rem', border: '1px solid #cbd5e1' }}>
              <tbody>
                <tr>
                  <td className="label-col" style={{ width: '25%', background: '#f8fafc' }}>विज्ञापन नं:</td>
                  <td className="val-col" style={{ fontWeight: 800, color: '#0369a1' }}>{selectedNoticeVacancy.vacancyNo || selectedNoticeVacancy.vacancy_no}</td>
                </tr>
                <tr>
                  <td className="label-col" style={{ background: '#f8fafc' }}>पद, सेवा र तह:</td>
                  <td className="val-col" style={{ fontWeight: 800 }}>{selectedNoticeVacancy.title} ({selectedNoticeVacancy.level || '-'})</td>
                </tr>
                <tr>
                  <td className="label-col" style={{ background: '#f8fafc' }}>परीक्षा मिति तथा समय (BS):</td>
                  <td className="val-col" style={{ fontWeight: 800, color: '#dc2626' }}>{noticeSchedule.bs || 'पछि तोकिनेछ (To be announced)'}</td>
                </tr>
                <tr>
                  <td className="label-col" style={{ background: '#f8fafc' }}>Exam Date & Time (AD):</td>
                  <td className="val-col" style={{ fontWeight: 700 }}>{noticeSchedule.ad || 'To be announced'}</td>
                </tr>
                <tr>
                  <td className="label-col" style={{ background: '#f8fafc' }}>परीक्षा केन्द्र (Exam Center):</td>
                  <td className="val-col" style={{ fontWeight: 700 }}>{noticeExamCenter || 'पछि तोकिनेछ (To be announced)'}</td>
                </tr>
              </tbody>
            </table>

            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.85rem', marginBottom: '1.5rem', fontSize: '0.82rem', lineHeight: 1.6 }}>
              <strong style={{ color: '#991b1b', display: 'block' }}>परीक्षार्थीहरूका लागि आवश्यक निर्देशनहरू:</strong>
              १. परीक्षा हलमा प्रवेश गर्दा डिजिटल प्रणालीबाट जारी भएको रंगिन प्रवेश पत्र (Admit Card) र सक्कल नागरिकता अनिवार्य ल्याउनुपर्नेछ।<br />
              २. परीक्षा सुरु हुनुभन्दा ३० मिनेट अगावै परीक्षा केन्द्रमा उपस्थित हुनुपर्नेछ।
            </div>

            <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '160px', borderBottom: '1px dashed #64748b', marginBottom: '4px' }}></div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, display: 'block' }}>सदस्य सचिव</span>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>कर्मचारी पदपूर्ति समिति</span>
              </div>
            </div>
          </div>
        </CentralDocumentSheet>
        );
      })()}
    </CentralPrintPreviewModal>

    {/* ─── MODAL 4: APPOINTMENT & RECOMMENDATION LETTER PREVIEW ─── */}
    <CentralPrintPreviewModal
      isOpen={showAppointmentModal}
      onClose={() => onCloseAppointment()}
      title="करार नियुक्ति तथा पदस्थापन पत्र (Appointment Letter) - A4"
      targetElementId="printable-appointment-sheet"
    >
      {selectedAppointmentApp && (
        <CentralDocumentSheet
          id="printable-appointment-sheet"
          palikaName={dynamicPalikaName}
          palikaNameEn={dynamicPalikaNameEn}
          localGovType={dynamicLocalGovType}
          officeTitle={dynamicOfficeTitle}
          location={dynamicAddress}
          provinceCountry={dynamicProvinceCountry}
          establishedYear={dynamicEstablishedYear}
          activeFiscalYear={dynamicActiveFiscalYear}
          patraSankhya={dynamicActiveFiscalYear}
          chalaniNo={selectedAppointmentApp.onboardedEmployeeId || selectedAppointmentApp.onboarded_employee_id || 'EMP-2081-001'}
          branchTitle="सामान्य प्रशासन तथा मानव संशाधन शाखा"
          documentTitle="करार पदस्थापन तथा नियुक्ति पत्र (OFFICIAL APPOINTMENT LETTER)"
          slogan={dynamicSlogan}
          website={dynamicWebsite}
          email={dynamicEmail}
          phone={dynamicPhone}
          logoUrl={dynamicPalikaLogo}
          emblemUrl={dynamicEmblemUrl}
          dateBs={getDynamicDocDates().dateBs}
          dateAd={getDynamicDocDates().dateAd}
          showWatermark={true}
          showFooter={true}
        >
          <div style={{ padding: '1.25rem 0.5rem', minHeight: '360px' }}>
            <div style={{ marginBottom: '1rem', lineHeight: 1.6, fontSize: '0.92rem', color: '#1e293b' }}>
              <div>श्री <strong>{selectedAppointmentApp.fullNameNp || selectedAppointmentApp.full_name_np}</strong></div>
              <div>कर्मचारी संकेत नं: <strong style={{ color: '#047857' }}>{selectedAppointmentApp.onboardedEmployeeId || selectedAppointmentApp.onboarded_employee_id || 'EMP-2081-001'}</strong></div>
              <div>स्थायी ठेगाना: {selectedAppointmentApp.permanentAddress || selectedAppointmentApp.permanent_address}</div>
            </div>

            <p style={{ fontWeight: 800, color: '#1e293b', fontSize: '1rem', marginBottom: '1rem', textAlign: 'center' }}>
              विषय: <span style={{ textDecoration: 'underline' }}>करार सेवामा पदस्थापन तथा नियुक्ति गरिएको सम्बन्धी।</span>
            </p>

            <p style={{ fontSize: '0.9rem', lineHeight: '1.8', color: '#1e293b', textAlign: 'justify', marginBottom: '1.25rem' }}>
              यस <strong>{dynamicPalikaName}</strong>द्वारा सञ्चालित पदपूर्ति प्रक्रिया अनुसार विज्ञापन नं. <strong>{selectedAppointmentApp.vacancyNo || selectedAppointmentApp.vacancy_no}</strong> पद: <strong>{selectedAppointmentApp.postTitle || selectedAppointmentApp.post_title}</strong> मा छनोट हुनुभएकोमा कर्मचारी व्यवस्थापन कार्यविधि अनुसार तपाईंलाई देहाय बमोजिमको सेवा तथा सर्तमा रही कामकाज गर्न यो <strong>करार नियुक्ति पत्र</strong> प्रदान गरिएको छ।
            </p>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem', fontSize: '0.86rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div><strong>पद / तह:</strong> {selectedAppointmentApp.postTitle || selectedAppointmentApp.post_title}</div>
                <div><strong>कर्मचारी संकेत नं:</strong> {selectedAppointmentApp.onboardedEmployeeId || selectedAppointmentApp.onboarded_employee_id}</div>
                <div><strong>पदस्थापन शाखा:</strong> {selectedAppointmentApp.contractDepartment || selectedAppointmentApp.contract_department || defaultBranchName}</div>
                <div><strong>नियुक्ति मिति:</strong> {getDynamicDocDates(selectedAppointmentApp.created_at).dateBs} ({getDynamicDocDates(selectedAppointmentApp.created_at).dateAd})</div>
              </div>
            </div>

            <div style={{ marginTop: '3.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: '#64748b', display: 'block' }}>बोधार्थ:</span>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>१. मानव संशाधन व्यवस्थापन शाखा (HRMS File)</span><br />
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>२. आर्थिक प्रशासन शाखा (तलब भुक्तानी प्रयोजनार्थ)</span>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '160px', borderBottom: '1px dashed #64748b', marginBottom: '4px' }}></div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, display: 'block' }}>प्रमुख प्रशासकीय अधिकृत</span>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{dynamicPalikaName}</span>
              </div>
            </div>
          </div>
        </CentralDocumentSheet>
      )}
    </CentralPrintPreviewModal>

    {/* ─── MODAL 5: EXAM ATTENDANCE & VERIFICATION SHEET PREVIEW ─── */}
    <CentralPrintPreviewModal
      isOpen={showAttendanceSheetModal}
      onClose={() => onCloseAttendanceSheet()}
      title="परीक्षा हल उम्मेदवार हाजिरी तथा रुजु फारम (Exam Hall Attendance Sheet) - A4"
      targetElementId="printable-attendance-sheet"
    >
      {selectedAttendanceVacancy && (() => {
        const attSchedule = getExamDateTimeDetails(null, selectedAttendanceVacancy);
        const vacApps = applications.filter(a =>
          (a.vacancyId === selectedAttendanceVacancy.id ||
           a.vacancy_id === selectedAttendanceVacancy.id ||
           a.vacancyNo === (selectedAttendanceVacancy.vacancyNo || selectedAttendanceVacancy.vacancy_no) ||
           a.vacancy_no === (selectedAttendanceVacancy.vacancyNo || selectedAttendanceVacancy.vacancy_no)) &&
          (a.status?.includes('स्वीकृत') || a.status?.includes('Approved') || a.status?.includes('विचाराधीन'))
        );

        return (
          <CentralDocumentSheet
            id="printable-attendance-sheet"
            palikaName={dynamicPalikaName}
            palikaNameEn={dynamicPalikaNameEn}
            localGovType={dynamicLocalGovType}
            officeTitle={dynamicOfficeTitle}
            location={dynamicAddress}
            provinceCountry={dynamicProvinceCountry}
            establishedYear={dynamicEstablishedYear}
            activeFiscalYear={dynamicActiveFiscalYear}
            patraSankhya={dynamicActiveFiscalYear}
            chalaniNo={selectedAttendanceVacancy.vacancyNo || selectedAttendanceVacancy.vacancy_no || '०४/२०८३/०८४'}
            branchTitle="कर्मचारी पदपूर्ति तथा आन्तरिक परीक्षा सञ्चालन समिति"
            documentTitle="परीक्षा हल उम्मेदवार हाजिरी तथा रुजु फारम (Attendance & Verification Sheet)"
            slogan={dynamicSlogan}
            website={dynamicWebsite}
            email={dynamicEmail}
            phone={dynamicPhone}
            logoUrl={dynamicPalikaLogo}
            emblemUrl={dynamicEmblemUrl}
            dateBs={getDynamicDocDates().dateBs}
            dateAd={getDynamicDocDates().dateAd}
            showWatermark={true}
            showFooter={true}
          >
            <div style={{ padding: '0.75rem 0.25rem' }}>
              {/* Vacancy Info Box */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '0.75rem', fontSize: '0.8rem', border: '1px solid #94a3b8' }}>
                <tbody>
                  <tr style={{ background: '#f8fafc' }}>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', width: '15%', fontWeight: 700 }}>विज्ञापन नं.:</td>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', width: '35%', fontWeight: 800, color: '#0369a1' }}>
                      {selectedAttendanceVacancy.vacancyNo || selectedAttendanceVacancy.vacancy_no}
                    </td>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', width: '15%', fontWeight: 700 }}>पद, तह र सेवा:</td>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', width: '35%', fontWeight: 800 }}>
                      {selectedAttendanceVacancy.title} | {selectedAttendanceVacancy.level} | {selectedAttendanceVacancy.serviceGroup}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>परीक्षा मिति र समय:</td>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', fontWeight: 800, color: '#dc2626' }}>
                      {attSchedule.bs ? `${attSchedule.bs}${attSchedule.ad ? ` (${attSchedule.ad})` : ''}` : 'तोकिएको सूचना बमोजिम'}
                    </td>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>परीक्षा केन्द्र:</td>
                    <td style={{ padding: '5px 8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
                      {selectedAttendanceVacancy.examCenter || selectedAttendanceVacancy.exam_center || 'पछि तोकिनेछ (To be announced)'}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Candidates Attendance Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', border: '1px solid #334155' }}>
                <thead>
                  <tr style={{ background: '#e2e8f0', color: '#0f172a', textAlign: 'center', fontWeight: 800 }}>
                    <th style={{ border: '1px solid #64748b', padding: '5px 3px', width: '30px' }}>क्र.सं.</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 4px', width: '90px' }}>रोल नं. / दरखास्त नं.</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 6px', textAlign: 'left' }}>उम्मेदवारको नाम र ठेगाना</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 4px', width: '80px' }}>नागरिकता / फोन</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 4px', width: '50px' }}>तस्बिर</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 4px', width: '95px' }}>उम्मेदवारको दस्तखत</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 4px', width: '70px' }}>उत्तरपुस्तिका नं.</th>
                    <th style={{ border: '1px solid #64748b', padding: '5px 4px', width: '75px' }}>निरीक्षक दस्तखत</th>
                  </tr>
                </thead>
                <tbody>
                  {vacApps.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', border: '1px solid #cbd5e1' }}>
                        यस विज्ञापनमा स्वीकृत उम्मेदवारहरू उपलब्ध छैनन्।
                      </td>
                    </tr>
                  ) : (
                    vacApps.map((cand, idx) => (
                      <tr key={cand.id || idx} style={{ borderBottom: '1px solid #cbd5e1', height: '54px' }}>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontFamily: 'monospace' }}>
                          <div style={{ fontWeight: 800, color: '#1e3a8a' }}>{cand.admitCardRollNo || cand.admit_card_roll_no || 'रजिष्टर्ड'}</div>
                          <div style={{ fontSize: '0.66rem', color: '#64748b' }}>{cand.applicationNo || cand.application_no}</div>
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', padding: '4px 6px' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a' }}>{cand.fullNameNp || cand.full_name_np}</div>
                          <div style={{ fontSize: '0.7rem', color: '#475569' }}>{cand.fullNameEn || cand.full_name_en}</div>
                          <div style={{ fontSize: '0.66rem', color: '#64748b' }}>{cand.permanentAddress || cand.permanent_address || '-'}</div>
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', fontSize: '0.7rem' }}>
                          <div style={{ fontWeight: 600 }}>{cand.citizenshipNo || cand.citizenship_no}</div>
                          <div style={{ color: '#0284c7', fontSize: '0.68rem' }}>{cand.contactPhone || cand.contact_phone || '-'}</div>
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', padding: '2px' }}>
                          {cand.photoUrl || cand.photo_url ? (
                            <img
                              src={cand.photoUrl || cand.photo_url}
                              alt="Photo"
                              style={{ width: '38px', height: '46px', objectFit: 'cover', borderRadius: '3px', margin: '0 auto', display: 'block' }}
                            />
                          ) : (
                            <div style={{ width: '36px', height: '44px', border: '1px dashed #94a3b8', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.58rem', color: '#94a3b8' }}>
                              फोटो
                            </div>
                          )}
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', verticalAlign: 'bottom', paddingBottom: '4px' }}>
                          <div style={{ borderBottom: '1px dotted #94a3b8', margin: '0 4px', height: '32px' }}></div>
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center' }}>
                          <div style={{ borderBottom: '1px dotted #94a3b8', margin: '0 4px', height: '22px' }}></div>
                        </td>
                        <td style={{ border: '1px solid #cbd5e1', textAlign: 'center', verticalAlign: 'bottom', paddingBottom: '4px' }}>
                          <div style={{ borderBottom: '1px dotted #94a3b8', margin: '0 4px', height: '22px' }}></div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Selection Committee / Invigilator Sign-off Blocks */}
              <div style={{ marginTop: '2.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem', textAlign: 'center', paddingTop: '1.25rem', borderTop: '1px solid #cbd5e1' }}>
                <div>
                  <div style={{ borderBottom: '1px dashed #64748b', height: '36px', marginBottom: '4px' }}></div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, display: 'block' }}>सहायक केन्द्राध्यक्ष / निरीक्षक</span>
                  <span style={{ fontSize: '0.68rem', color: '#64748b' }}>परीक्षा हल</span>
                </div>
                <div>
                  <div style={{ borderBottom: '1px dashed #64748b', height: '36px', marginBottom: '4px' }}></div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, display: 'block' }}>केन्द्राध्यक्ष (दस्तखत/छाप)</span>
                  <span style={{ fontSize: '0.68rem', color: '#64748b' }}>परीक्षा केन्द्र</span>
                </div>
                <div>
                  <div style={{ borderBottom: '1px dashed #64748b', height: '36px', marginBottom: '4px' }}></div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, display: 'block' }}>सदस्य-सचिव</span>
                  <span style={{ fontSize: '0.68rem', color: '#64748b' }}>पदपूर्ति उपसमिति</span>
                </div>
                <div>
                  <div style={{ borderBottom: '1px dashed #64748b', height: '36px', marginBottom: '4px' }}></div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, display: 'block' }}>संयोजक / अध्यक्ष</span>
                  <span style={{ fontSize: '0.68rem', color: '#64748b' }}>पदपूर्ति तथा छनोट समिति</span>
                </div>
              </div>
            </div>
          </CentralDocumentSheet>
        );
      })()}
    </CentralPrintPreviewModal>

    {/* ─── MODAL: DOCUMENT PREVIEW MODAL ─── */}
    {previewDoc && (
      <div className="rec-modal-backdrop" style={{ zIndex: 99999 }}>
        <div className="rec-modal-panel" style={{ maxWidth: '850px', maxHeight: '92vh', width: '95%' }}>
          <div className="rec-modal-header" style={{ background: '#1e3a8a', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Eye size={16} />
              कागजात पूर्वावलोकन: {previewDoc.label}
            </h3>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <a
                href={previewDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rec-btn"
                style={{ fontSize: '0.72rem', padding: '0.25rem 0.55rem', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)' }}
              >
                <ExternalLink size={12} /> नयाँ विन्डोमा खोल्नुहोस्
              </a>
              <button
                type="button"
                onClick={() => onClosePreviewDoc()}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: '0.2rem' }}
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div className="rec-modal-body" style={{ padding: '0.75rem', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#0f172a', minHeight: '400px' }}>
            {previewDoc.isImg || previewDoc.url.match(/\.(jpg|jpeg|png|webp|gif)($|\?)/i) ? (
              <img
                src={previewDoc.url}
                alt={previewDoc.label}
                style={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}
              />
            ) : (
              <iframe
                src={previewDoc.url}
                title={previewDoc.label}
                style={{ width: '100%', height: '72vh', border: 'none', background: '#fff', borderRadius: '4px' }}
              />
            )}
          </div>
          <div className="rec-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>{previewDoc.label}</span>
            <button
              type="button"
              onClick={() => onClosePreviewDoc()}
              className="rec-btn rec-btn-outline"
            >
              बन्द गर्नुहोस्
            </button>
          </div>
        </div>
      </div>
    )}
    {/* Official NIMB Fonepay QR Standee Modal */}
    {showStandeeModal && (
      <div className="rec-modal-backdrop" onClick={() => onCloseStandee()}>
        <div className="rec-modal-card" style={{ maxWidth: '540px', width: '92%' }} onClick={e => e.stopPropagation()}>
          <div className="rec-modal-header" style={{ background: '#1e3a8a', color: '#ffffff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Landmark size={20} color="#93c5fd" />
              <h3 style={{ margin: 0, fontSize: '0.98rem', color: '#ffffff' }}>
                नेपाल इन्भेष्टमेन्ट मेगा बैंक — आधिकारिक Fonepay QR स्ट्यान्डी
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onCloseStandee()}
              style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>
          <div className="rec-modal-body" style={{ textAlign: 'center', padding: '1rem', background: '#f8fafc' }}>
            <img
              src="/assets/nimb_fonepay_qr_standee.png"
              alt="NIMB Fonepay Standee"
              style={{ width: '100%', maxHeight: '68vh', objectFit: 'contain', borderRadius: '8px', border: '1px solid #cbd5e1' }}
            />
          </div>
          <div className="rec-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <a
              href="/assets/nimb_fonepay_qr_standee.png"
              download="NIMB_Fonepay_Standee_Panchpokhari.png"
              className="rec-btn rec-btn-primary"
              style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem' }}
            >
              <Download size={14} /> स्ट्यान्डी डाउनलोड गर्नुहोस्
            </a>
            <button
              type="button"
              onClick={() => onCloseStandee()}
              className="rec-btn rec-btn-outline"
              style={{ fontSize: '0.82rem' }}
            >
              बन्द गर्नुहोस्
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

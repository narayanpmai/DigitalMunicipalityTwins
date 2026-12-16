import React from 'react';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle,
  CheckCircle2,
  ChevronRight,
  Copy,
  CreditCard,
  ExternalLink,
  FileCheck,
  FileText,
  Image as ImageIcon,
  Landmark,
  Loader2,
  Paperclip,
  QrCode,
  Receipt,
  ShieldCheck,
  UploadCloud,
  Users,
} from 'lucide-react';
import { NepaliDatePicker } from '../../../components/common/NepaliDatePicker';
import { isVacancyOpen } from '../../../utils/nepaliCalendar';
import type { Application, ApplyFormState, OfficialReceipt, Vacancy } from '../types';

export interface ApplyWizardTabProps {
  wizardStep: 1 | 2 | 3 | 4 | 5;
  setWizardStep: React.Dispatch<React.SetStateAction<1 | 2 | 3 | 4 | 5>>;
  applyForm: ApplyFormState;
  setApplyForm: React.Dispatch<React.SetStateAction<ApplyFormState>>;
  vacancies: Vacancy[];
  toggleInclusiveCategory: (cat: string) => void;
  calculatedFee: number;
  isTeacherPost: boolean;
  handleProceedToStep2: () => void;
  handleProceedToStep3: () => void;
  handleProceedToPayment: () => void;
  handleFileUpload: (fieldName: string, e: React.ChangeEvent<HTMLInputElement>) => void;
  handleRemoveFile: (fieldName: string) => void;
  savedDraftApp: Application | null;
  selectedGateway: 'FONEPAY' | 'CONNECTIPS' | 'ESEWA' | 'KHALTI' | 'BANK_VOUCHER';
  setSelectedGateway: React.Dispatch<
    React.SetStateAction<'FONEPAY' | 'CONNECTIPS' | 'ESEWA' | 'KHALTI' | 'BANK_VOUCHER'>
  >;
  handleInitiatePaymentForApp: (appNo: string, gateway: any) => void;
  payableAmount: number;
  setShowStandeeModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleVerifyPayment: () => void;
  isVerifyingPayment: boolean;
  activePaymentTxn: any;
  activeReceipt: OfficialReceipt | null;
  setShowReceiptModal: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveTab: React.Dispatch<
    React.SetStateAction<
      'vacancies' | 'applications' | 'selection' | 'results' | 'apply' | 'admitCard' | 'finance' | 'audit'
    >
  >;
  setAdmitSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  handleSearchAdmitCard: (e?: React.FormEvent, explicitQuery?: string) => void;
}

type DocFieldKey =
  | 'photoUrl'
  | 'signatureUrl'
  | 'citizenshipDocUrl'
  | 'qualificationDocUrl'
  | 'applicationLetterDocUrl'
  | 'teachingLicenseDocUrl'
  | 'councilDocUrl'
  | 'experienceDocUrl';

export const ApplyWizardTab: React.FC<ApplyWizardTabProps> = ({
  wizardStep,
  setWizardStep,
  applyForm,
  setApplyForm,
  vacancies,
  toggleInclusiveCategory,
  calculatedFee,
  isTeacherPost,
  handleProceedToStep2,
  handleProceedToStep3,
  handleProceedToPayment,
  handleFileUpload,
  handleRemoveFile,
  savedDraftApp,
  selectedGateway,
  setSelectedGateway,
  handleInitiatePaymentForApp,
  payableAmount,
  setShowStandeeModal,
  handleVerifyPayment,
  isVerifyingPayment,
  activePaymentTxn,
  activeReceipt,
  setShowReceiptModal,
  setActiveTab,
  setAdmitSearchQuery,
  handleSearchAdmitCard,
}) => {
  const wizardStepsMeta: Array<{
    step: 1 | 2 | 3 | 4 | 5;
    label: string;
    title: string;
    desc: string;
    clickable: boolean;
  }> = [
    { step: 1, label: '१', title: 'विज्ञापन तथा पद', desc: 'समावेशी समूह र शुल्क', clickable: true },
    { step: 2, label: '२', title: 'व्यक्तिगत विवरण', desc: 'नाम, नागरिकता, ठेगाना', clickable: true },
    { step: 3, label: '३', title: 'योग्यता र कागजात', desc: 'फोटो, दस्तखत, प्रमाणपत्र', clickable: true },
    { step: 4, label: '४', title: 'डिजिटल भुक्तानी', desc: 'Fonepay QR / eSewa', clickable: true },
    { step: 5, label: '५', title: 'रसिद तथा प्रवेशपत्र', desc: 'दर्ता पुष्टिकरण', clickable: false },
  ];

  const documentCards: Array<{
    field: DocFieldKey;
    title: string;
    required?: boolean;
    subtitle: string;
    hintTag?: string;
    isImage?: boolean;
    accept: string;
    altText?: string;
    uploadedLabel?: string;
    uploadBtnLabel: string;
    icon: React.ReactNode;
  }> = [
    {
      field: 'photoUrl',
      title: 'पासपोर्ट साइजको फोटो',
      required: true,
      subtitle: 'हालसालै खिचिएको प्रष्ट फोटो',
      isImage: true,
      accept: 'image/*',
      altText: 'Photo',
      uploadBtnLabel: 'फोटो छनोट गर्नुहोस्',
      icon: <ImageIcon size={18} />,
    },
    {
      field: 'signatureUrl',
      title: 'उम्मेदवारको दस्तखत',
      required: true,
      subtitle: 'सेतो कागजमा गरिएको हस्ताक्षर',
      isImage: true,
      accept: 'image/*',
      altText: 'Signature',
      uploadBtnLabel: 'दस्तखत छनोट गर्नुहोस्',
      icon: <FileCheck size={18} />,
    },
    {
      field: 'citizenshipDocUrl',
      title: 'नागरिकता प्रमाणपत्र',
      required: true,
      subtitle: 'अगाडि/पछाडि दुवै भाग (PDF/JPG)',
      accept: '.pdf,image/*',
      uploadedLabel: 'नागरिकता संलग्न छ',
      uploadBtnLabel: 'नागरिकता छनोट गर्नुहोस्',
      icon: <ShieldCheck size={18} />,
    },
    {
      field: 'qualificationDocUrl',
      title: 'शैक्षिक योग्यता लब्धाङ्क',
      required: true,
      subtitle: 'Transcript वा प्रमाणपत्र',
      accept: '.pdf,image/*',
      uploadedLabel: 'प्रमाणपत्र संलग्न छ',
      uploadBtnLabel: 'शैक्षिक लब्धाङ्क छनोट',
      icon: <Award size={18} />,
    },
    {
      field: 'applicationLetterDocUrl',
      title: 'निवेदन (Application Letter)',
      required: true,
      subtitle: 'हस्तलिखित वा टाइप निवेदन (PDF/JPG)',
      accept: '.pdf,image/*',
      uploadedLabel: 'निवेदन संलग्न छ',
      uploadBtnLabel: 'निवेदन छनोट गर्नुहोस्',
      icon: <FileText size={18} />,
    },
    {
      field: 'teachingLicenseDocUrl',
      title: 'अध्यापन अनुमति पत्र',
      required: isTeacherPost,
      hintTag: isTeacherPost ? undefined : '(शिक्षक पदको लागि)',
      subtitle: 'शिक्षक सेवा आयोगबाट जारी अनुमति पत्र',
      accept: '.pdf,image/*',
      uploadedLabel: 'अनुमति पत्र संलग्न छ',
      uploadBtnLabel: 'अनुमति पत्र छनोट',
      icon: <Award size={18} />,
    },
    {
      field: 'councilDocUrl',
      title: 'काउन्सिल दर्ता प्रमाणपत्र',
      hintTag: '(लागू हुने पदमा)',
      subtitle: 'NEC / NNC / स्वास्थ्य काउन्सिल (PDF/JPG)',
      accept: '.pdf,image/*',
      uploadedLabel: 'काउन्सिल प्रमाणपत्र संलग्न',
      uploadBtnLabel: 'काउन्सिल प्रमाणपत्र छनोट',
      icon: <ShieldCheck size={18} />,
    },
    {
      field: 'experienceDocUrl',
      title: 'कार्य अनुभव तथा तालिम',
      hintTag: '(ऐच्छिक)',
      subtitle: 'अनुभव वा तालिमका प्रमाणपत्रहरू',
      accept: '.pdf,image/*',
      uploadedLabel: 'अनुभव प्रमाणपत्र संलग्न',
      uploadBtnLabel: 'अनुभव/तालिम छनोट',
      icon: <FileText size={18} />,
    },
  ];

  const activeDraftAppNo = savedDraftApp?.applicationNo || savedDraftApp?.application_no || '';

  return (
    <div className="rec-form-wrapper">
      {/* Step Wizard Navigation Header */}
      <div className="rec-wizard-nav">
        {wizardStepsMeta.map((item, idx) => (
          <React.Fragment key={item.step}>
            {idx > 0 && <ChevronRight size={16} color="#cbd5e1" />}
            <div
              onClick={item.clickable ? () => wizardStep > item.step && setWizardStep(item.step) : undefined}
              className={`rec-wizard-step ${wizardStep === item.step ? 'active' : ''} ${
                item.step === 5 ? (wizardStep === 5 ? 'completed' : '') : wizardStep > item.step ? 'completed' : ''
              }`}
            >
              <div className="rec-step-circle">{item.label}</div>
              <div className="rec-step-info">
                <span className="rec-step-title">{item.title}</span>
                <span className="rec-step-desc">{item.desc}</span>
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>

      {/* STEP 1: Vacancy & Category Selection */}
      {wizardStep === 1 && (
        <div className="rec-form-card">
          <div className="rec-form-header">
            <Briefcase size={28} color="#7dd3fc" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>चरण १: विज्ञापन तथा पद छनोट</h3>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                तपाईंले आवेदन दिन चाहेको रिक्त पद र समूह छनोट गर्नुहोस्।
              </p>
            </div>
          </div>

          <div className="rec-form-body">
            <div className="rec-field-group">
              <label className="rec-label">
                खुला विज्ञापन तथा पद छनोट गर्नुहोस् <span className="rec-req">*</span>
              </label>
              <select
                value={applyForm.vacancyId}
                onChange={(e) => {
                  const vId = e.target.value;
                  const selected = vacancies.find((v) => v.id === vId);
                  setApplyForm((prev) => ({
                    ...prev,
                    vacancyId: vId,
                    vacancyNo: selected ? selected.vacancyNo || selected.vacancy_no || '' : '',
                    postTitle: selected ? selected.title : '',
                    baseFee: Number(selected?.applicationFee || (selected as any)?.application_fee || 500),
                    inclusiveGroupFee: 0,
                  }));
                }}
                className="rec-input-control"
                style={{ fontWeight: 700 }}
              >
                <option value="">-- विज्ञापन तथा पद चयन गर्नुहोस् --</option>
                {vacancies.filter(isVacancyOpen).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} — वि.नं. {v.vacancyNo || v.vacancy_no} ({v.level}) — शुल्क: रु. {v.applicationFee || 500}
                  </option>
                ))}
              </select>
            </div>

            {applyForm.vacancyId && (
              <div style={{ marginTop: '1.5rem', background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <label className="rec-label" style={{ fontSize: '0.9rem' }}>
                  समावेशी समूह छनोट गर्नुहोस् (लागू हुने समूहमा चिन्ह लगाउनुहोस्):
                </label>
                <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.2rem 0 0.75rem 0' }}>
                  गाउँपालिकाको नियमानुसार समावेशी समूहका लागि कुनै अतिरिक्त शुल्क लाग्ने छैन (एकमुष्ट आधार दरखास्त शुल्क मात्र)।
                </p>

                <div className="rec-inclusive-grid">
                  {['खुला', 'महिला', 'आदिवासी / जनजाति', 'मधेशी', 'दलित', 'अपाङ्गता भएको', 'पिछडिएको क्षेत्र'].map((cat) => {
                    const isSelected = applyForm.selectedInclusive.includes(cat);
                    return (
                      <div
                        key={cat}
                        onClick={() => toggleInclusiveCategory(cat)}
                        className={`rec-inclusive-card ${isSelected ? 'selected' : ''}`}
                      >
                        <input type="checkbox" checked={isSelected} readOnly />
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b' }}>{cat}</span>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px dashed #cbd5e1' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>
                    कुल निर्धारण भएको दरखास्त दस्तुर:
                  </span>
                  <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#15803d' }}>
                    रु. {calculatedFee.toLocaleString('ne-NP')} /-
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button onClick={handleProceedToStep2} className="rec-btn rec-btn-primary">
                अर्को चरण (व्यक्तिगत विवरण)
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Personal Details */}
      {wizardStep === 2 && (
        <div className="rec-form-card">
          <div className="rec-form-header">
            <Users size={28} color="#7dd3fc" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>चरण २: उम्मेदवारको व्यक्तिगत विवरण</h3>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                नागरिकता प्रमाणपत्र अनुसार आफ्नो शुद्ध व्यक्तिगत विवरण प्रविष्ट गर्नुहोस्।
              </p>
            </div>
          </div>

          <div className="rec-form-body">
            <div className="rec-form-grid-3">
              <div className="rec-field-group">
                <label className="rec-label">
                  उम्मेदवारको पूरा नाम (नेपालीमा) <span className="rec-req">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: सुवास तामाङ"
                  value={applyForm.fullNameNp}
                  onChange={(e) => setApplyForm({ ...applyForm, fullNameNp: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">Full Name (English BLOCK)</label>
                <input
                  type="text"
                  placeholder="e.g. SUBASH TAMANG"
                  value={applyForm.fullNameEn}
                  onChange={(e) => setApplyForm({ ...applyForm, fullNameEn: e.target.value.toUpperCase() })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">जन्ममिति (वि.सं.)</label>
                <NepaliDatePicker
                  value={applyForm.dobBs}
                  onChange={(val) => setApplyForm({ ...applyForm, dobBs: val })}
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">लिङ्ग</label>
                <select
                  value={applyForm.gender}
                  onChange={(e) => setApplyForm({ ...applyForm, gender: e.target.value })}
                  className="rec-input-control"
                >
                  <option value="पुरुष">पुरुष (Male)</option>
                  <option value="महिला">महिला (Female)</option>
                  <option value="अन्य">अन्य (Other)</option>
                </select>
              </div>

              <div className="rec-field-group">
                <label className="rec-label">
                  नागरिकता नम्बर <span className="rec-req">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: २३-०१-७५-०२८४५"
                  value={applyForm.citizenshipNo}
                  onChange={(e) => setApplyForm({ ...applyForm, citizenshipNo: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">नागरिकता जारी जिल्ला</label>
                <input
                  type="text"
                  value={applyForm.citizenshipDistrict}
                  onChange={(e) => setApplyForm({ ...applyForm, citizenshipDistrict: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">
                  मोबाइल नम्बर (SMS तथा प्रवेशपत्रका लागि) <span className="rec-req">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="९८xxxxxxxx"
                  value={applyForm.contactPhone}
                  onChange={(e) => setApplyForm({ ...applyForm, contactPhone: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">इमेल ठेगाना</label>
                <input
                  type="email"
                  placeholder="candidate@example.com"
                  value={applyForm.email}
                  onChange={(e) => setApplyForm({ ...applyForm, email: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">
                  स्थायी ठेगाना <span className="rec-req">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={applyForm.permanentAddress}
                  onChange={(e) => setApplyForm({ ...applyForm, permanentAddress: e.target.value })}
                  className="rec-input-control"
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={() => setWizardStep(1)} className="rec-btn rec-btn-outline">
                <ArrowLeft size={16} /> अघिल्लो चरण
              </button>
              <button onClick={handleProceedToStep3} className="rec-btn rec-btn-primary">
                अर्को चरण (योग्यता र कागजात)
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Academic & Documents Upload */}
      {wizardStep === 3 && (
        <div className="rec-form-card">
          <div className="rec-form-header">
            <Award size={28} color="#7dd3fc" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>चरण ३: शैक्षिक योग्यता तथा कागजात अपलोड</h3>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                न्यूनतम योग्यता विवरण र प्रष्ट बुझिने कागजातहरू (JPG, PNG वा PDF, अधिकतम १५ MB) अपलोड गर्नुहोस्।
              </p>
            </div>
          </div>

          <div className="rec-form-body">
            <div className="rec-form-grid-3">
              <div className="rec-field-group">
                <label className="rec-label">न्यूनतम योग्यता / तह</label>
                <input
                  type="text"
                  placeholder="उदा: डिप्लोमा इन सिभिल इन्जिनियरिङ"
                  value={applyForm.qualificationTitle}
                  onChange={(e) => setApplyForm({ ...applyForm, qualificationTitle: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">बोर्ड / विश्वविद्यालय</label>
                <input
                  type="text"
                  placeholder="CTEVT / त्रिभुवन विश्वविद्यालय"
                  value={applyForm.boardUniversity}
                  onChange={(e) => setApplyForm({ ...applyForm, boardUniversity: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">उत्तीर्ण वर्ष (वि.सं.)</label>
                <input
                  type="text"
                  placeholder="२०७८"
                  value={applyForm.passedYearBs}
                  onChange={(e) => setApplyForm({ ...applyForm, passedYearBs: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">श्रेणी / GPA</label>
                <input
                  type="text"
                  placeholder="प्रथम श्रेणी / 3.4 GPA"
                  value={applyForm.divisionGpa}
                  onChange={(e) => setApplyForm({ ...applyForm, divisionGpa: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">काउन्सिल दर्ता नं (लागू भएमा)</label>
                <input
                  type="text"
                  placeholder="NEC / NNC दर्ता नं"
                  value={applyForm.councilRegNo}
                  onChange={(e) => setApplyForm({ ...applyForm, councilRegNo: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">
                  अध्यापन अनुमति पत्र नं {isTeacherPost ? <span className="rec-req">*</span> : '(लागू भएमा)'}
                </label>
                <input
                  type="text"
                  placeholder="शिक्षक सेवा आयोग अनुमति पत्र नं"
                  value={applyForm.teachingLicenseNo}
                  onChange={(e) => setApplyForm({ ...applyForm, teachingLicenseNo: e.target.value })}
                  className="rec-input-control"
                />
              </div>

              <div className="rec-field-group">
                <label className="rec-label">सम्बन्धित अनुभव (वर्ष)</label>
                <input
                  type="number"
                  min="0"
                  value={applyForm.experienceYears}
                  onChange={(e) => setApplyForm({ ...applyForm, experienceYears: parseInt(e.target.value, 10) || 0 })}
                  className="rec-input-control"
                />
              </div>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Paperclip size={18} color="#0284c7" />
                आवश्यक कागजातहरू अपलोड गर्नुहोस्:
              </h4>

              <div className="rec-doc-upload-grid">
                {documentCards.map((doc) => {
                  const fileUrl = applyForm[doc.field];
                  return (
                    <div key={doc.field} className={`rec-doc-box ${fileUrl ? 'has-file' : ''}`}>
                      <div className="rec-doc-header">
                        <div className="rec-doc-icon-badge">
                          {fileUrl ? <CheckCircle2 size={20} color="#059669" /> : doc.icon}
                        </div>
                        <div className="rec-doc-info">
                          <h4 className="rec-doc-title">
                            {doc.title}{' '}
                            {doc.required ? (
                              <span className="rec-req">*</span>
                            ) : (
                              doc.hintTag && <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 400 }}>{doc.hintTag}</span>
                            )}
                          </h4>
                          <p className="rec-doc-subtitle">{doc.subtitle}</p>
                        </div>
                      </div>
                      {fileUrl ? (
                        <div className="rec-doc-preview-area">
                          {doc.isImage ? (
                            <img src={fileUrl} alt={doc.altText || doc.title} className="rec-doc-thumb-img" />
                          ) : (
                            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1' }}>{doc.uploadedLabel}</span>
                          )}
                          <div className="rec-doc-actions">
                            <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="rec-doc-view-btn">हेर्नुहोस्</a>
                            <button type="button" onClick={() => handleRemoveFile(doc.field)} className="rec-doc-remove-btn">हटाउनुहोस्</button>
                          </div>
                        </div>
                      ) : (
                        <label className="rec-doc-upload-trigger">
                          <UploadCloud size={16} /> <span>{doc.uploadBtnLabel}</span>
                          <input type="file" accept={doc.accept} onChange={(e) => handleFileUpload(doc.field, e)} style={{ display: 'none' }} />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rec-declaration-box" style={{ marginTop: '1.5rem' }}>
              <input
                type="checkbox"
                id="agreeTerms"
                checked={applyForm.agreeTerms}
                onChange={(e) => setApplyForm({ ...applyForm, agreeTerms: e.target.checked })}
                style={{ marginTop: '0.2rem', width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="agreeTerms" className="rec-declaration-text">
                म प्रमाणित गर्दछु कि माथि उल्लिखित सम्पूर्ण विवरणहरू मेरो जानकारी र विश्वास अनुसार सत्य र सही छन्। कुनै विवरण झुट्ठा वा नक्कली ठहरिएमा प्रचलित कानून बमोजिम हुने कारबाही स्वीकार गर्न तयार छु।
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={() => setWizardStep(2)} className="rec-btn rec-btn-outline">
                <ArrowLeft size={16} /> अघिल्लो चरण
              </button>
              <button onClick={handleProceedToPayment} className="rec-btn rec-btn-primary" style={{ background: '#15803d' }}>
                दरखास्त सुरक्षित गर्नुहोस् र भुक्तानीमा जानुहोस्
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: Fee Review & Digital Payment Hub */}
      {wizardStep === 4 && (
        <div className="rec-form-card">
          <div className="rec-form-header" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)' }}>
            <CreditCard size={28} color="#38bdf8" />
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>चरण ४: दरखास्त दस्तुर समीक्षा र डिजिटल भुक्तानी</h3>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                दरखास्त नम्बर: <strong style={{ color: '#facc15' }}>{activeDraftAppNo}</strong> — भुक्तानी सम्पन्न हुनासाथ आवेदन स्वतः दर्ता हुनेछ।
              </p>
            </div>
          </div>

          <div className="rec-form-body">
            {/* Fee Summary Matrix */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.82rem' }}>
                <div>
                  <span style={{ color: '#64748b', display: 'block' }}>उम्मेदवार:</span>
                  <strong style={{ color: '#0f172a' }}>{savedDraftApp?.fullNameNp || savedDraftApp?.full_name_np}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block' }}>पद / विज्ञापन:</span>
                  <strong style={{ color: '#0284c7' }}>{savedDraftApp?.postTitle || savedDraftApp?.post_title}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block' }}>समावेशी समूह:</span>
                  <strong style={{ color: '#334155' }}>{savedDraftApp?.inclusiveCategories || savedDraftApp?.inclusive_categories || 'खुला'}</strong>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ color: '#64748b', display: 'block' }}>कुल बुझाउनुपर्ने रकम:</span>
                  <strong style={{ fontSize: '1.35rem', color: '#15803d' }}>
                    रु. {Number(savedDraftApp?.paidAmount || savedDraftApp?.paid_amount || calculatedFee).toLocaleString('ne-NP')} /-
                  </strong>
                </div>
              </div>
            </div>

            {/* Gateway Selector Cards */}
            <label className="rec-label">भुक्तानी माध्यम छनोट गर्नुहोस्:</label>
            <div className="rec-gateway-grid">
              <div
                onClick={() => {
                  setSelectedGateway('FONEPAY');
                  handleInitiatePaymentForApp(activeDraftAppNo, 'FONEPAY');
                }}
                className={`rec-gateway-card ${selectedGateway === 'FONEPAY' ? 'selected' : ''}`}
              >
                <div className="rec-gateway-icon-wrap" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
                  <QrCode size={24} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block' }}>Fonepay Dynamic QR</strong>
                  <small style={{ color: '#64748b', fontSize: '0.72rem' }}>सबै बैंक एपबाट स्क्यान</small>
                </div>
              </div>

              <div
                onClick={() => {
                  setSelectedGateway('CONNECTIPS');
                  handleInitiatePaymentForApp(activeDraftAppNo, 'CONNECTIPS');
                }}
                className={`rec-gateway-card ${selectedGateway === 'CONNECTIPS' ? 'selected' : ''}`}
              >
                <div className="rec-gateway-icon-wrap" style={{ background: '#eff6ff', color: '#2563eb' }}>
                  <Landmark size={24} />
                </div>
                <div>
                  <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block' }}>ConnectIPS (NCHL)</strong>
                  <small style={{ color: '#64748b', fontSize: '0.72rem' }}>सरकारी राष्ट्रिय भुक्तानी स्वीच</small>
                </div>
              </div>

              <div
                onClick={() => {
                  setSelectedGateway('ESEWA');
                  handleInitiatePaymentForApp(activeDraftAppNo, 'ESEWA');
                }}
                className={`rec-gateway-card ${selectedGateway === 'ESEWA' ? 'selected' : ''}`}
              >
                <div className="rec-gateway-icon-wrap" style={{ background: '#60bb46', color: '#ffffff' }}>
                  eS
                </div>
                <div>
                  <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block' }}>eSewa डिजिटल वालेट</strong>
                  <small style={{ color: '#64748b', fontSize: '0.72rem' }}>मोबाइल वालेट भुक्तानी</small>
                </div>
              </div>

              <div
                onClick={() => {
                  setSelectedGateway('KHALTI');
                  handleInitiatePaymentForApp(activeDraftAppNo, 'KHALTI');
                }}
                className={`rec-gateway-card ${selectedGateway === 'KHALTI' ? 'selected' : ''}`}
              >
                <div className="rec-gateway-icon-wrap" style={{ background: '#5c2d91', color: '#ffffff' }}>
                  Kh
                </div>
                <div>
                  <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'block' }}>Khalti डिजिटल वालेट</strong>
                  <small style={{ color: '#64748b', fontSize: '0.72rem' }}>तत्काल वालेट भुक्तानी</small>
                </div>
              </div>
            </div>

            {/* Gateway Active Screen: Official NIMB Fonepay QR & Bank Transfer */}
            {selectedGateway === 'FONEPAY' && (
              <div className="rec-qr-display-card" style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'left', padding: 0, overflow: 'hidden', border: '1.5px solid #bfdbfe', borderRadius: '16px', boxShadow: '0 8px 24px rgba(30, 58, 138, 0.08)' }}>
                {/* Bank & Fonepay Header */}
                <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)', padding: '1rem 1.25rem', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ background: '#ffffff', borderRadius: '8px', padding: '3px 8px', display: 'flex', alignItems: 'center' }}>
                      <span style={{ fontWeight: 900, color: '#dc2626', fontSize: '1rem', letterSpacing: '-0.5px' }}>fone<span style={{ color: '#2563eb' }}>pay</span></span>
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        नेपाल इन्भेष्टमेन्ट मेगा बैंक (NIMB)
                        <CheckCircle2 size={16} color="#4ade80" />
                      </h4>
                      <span style={{ fontSize: '0.74rem', color: '#bfdbfe' }}>
                        पाँचपोखरी थाङपाल गाउँपालिका आन्तरिक राजस्व खाता
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowStandeeModal(true)}
                    style={{ background: 'rgba(255, 255, 255, 0.15)', border: '1px solid rgba(255, 255, 255, 0.3)', borderRadius: '6px', color: '#ffffff', padding: '0.35rem 0.65rem', fontSize: '0.74rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                  >
                    <ExternalLink size={13} /> पूर्ण स्ट्यान्डी हेर्नुहोस्
                  </button>
                </div>

                <div style={{ padding: '1.25rem', background: '#ffffff' }}>
                  {/* Payable Amount Highlight */}
                  <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: '12px', padding: '0.85rem 1.15rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 700, display: 'block' }}>
                        दाखिला गर्नुपर्ने कुल दरखास्त दस्तुर:
                      </span>
                      <span style={{ fontSize: '0.72rem', color: '#15803d' }}>
                        राजस्व शीर्षक १४२२९ (परीक्षा दस्तुर)
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ fontSize: '1.45rem', color: '#15803d', fontWeight: 900 }}>
                        रु. {payableAmount.toLocaleString('ne-NP')} /-
                      </strong>
                    </div>
                  </div>

                  {/* QR Standee + Remarks & Details Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 310px) 1fr', gap: '1.25rem', alignItems: 'start', marginBottom: '1.25rem' }}>
                    <div style={{ textAlign: 'center', background: '#f8fafc', padding: '0.65rem', borderRadius: '14px', border: '1.5px solid #cbd5e1', boxShadow: '0 4px 14px rgba(0,0,0,0.06)' }}>
                      <div
                        style={{ position: 'relative', cursor: 'pointer', borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1', background: '#ffffff' }}
                        onClick={() => setShowStandeeModal(true)}
                        title="क्लिक गरी पूर्ण स्ट्यान्डी ठूलो आकारमा हेर्नुहोस्"
                      >
                        <img
                          src="/assets/nimb_fonepay_qr_standee.png"
                          alt="नेपाल इन्भेष्टमेन्ट मेगा बैंक (NIMB) आधिकारिक Fonepay QR स्ट्यान्डी"
                          style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '8px' }}
                        />
                        <div style={{ position: 'absolute', bottom: '8px', right: '8px', background: 'rgba(15, 23, 42, 0.82)', color: '#ffffff', padding: '4px 8px', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', backdropFilter: 'blur(3px)' }}>
                          <ExternalLink size={12} /> ठूलो हेर्नुहोस्
                        </div>
                      </div>

                      <div style={{ marginTop: '0.55rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#dcfce7', color: '#15803d', padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800, border: '1px solid #86efac' }}>
                          <CheckCircle2 size={13} /> बैंकको आधिकारिक Fonepay QR
                        </span>
                        <div style={{ display: 'flex', gap: '0.65rem', fontSize: '0.72rem', marginTop: '0.15rem' }}>
                          <button
                            type="button"
                            onClick={() => setShowStandeeModal(true)}
                            style={{ background: 'none', border: 'none', color: '#1d4ed8', textDecoration: 'underline', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                          >
                            पूर्ण स्ट्यान्डी
                          </button>
                          <span style={{ color: '#cbd5e1' }}>|</span>
                          <a
                            href="/assets/nimb_fonepay_qr_standee.png"
                            download="NIMB_Fonepay_Standee_Panchpokhari.png"
                            style={{ color: '#1d4ed8', textDecoration: 'underline', fontWeight: 700 }}
                          >
                            डाउनलोड
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Right: Remarks & Account Details */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ background: '#fefce8', border: '1.5px solid #fde047', borderRadius: '10px', padding: '0.75rem 0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                          <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#854d0e', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            ⭐ Remarks मा अनिवार्य राख्नुपर्ने:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const refText = `${activeDraftAppNo || 'PTRM-2083-XXXX'} ${applyForm.fullNameNp || applyForm.fullNameEn || ''}`.trim();
                              navigator.clipboard.writeText(refText);
                              toast.success(`Remarks विवरण कपी भयो: "${refText}"`);
                            }}
                            style={{ background: '#ca8a04', color: '#ffffff', border: 'none', borderRadius: '4px', padding: '0.2rem 0.55rem', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            <Copy size={12} /> कपी
                          </button>
                        </div>
                        <div style={{ background: '#ffffff', border: '1px dashed #ca8a04', borderRadius: '6px', padding: '0.35rem 0.6rem', fontFamily: 'monospace', fontWeight: 800, color: '#0f172a', fontSize: '0.86rem' }}>
                          {`${activeDraftAppNo || 'PTRM-2083-XXXX'} ${applyForm.fullNameNp || applyForm.fullNameEn || ''}`}
                        </div>
                        <span style={{ fontSize: '0.67rem', color: '#713f12', marginTop: '0.25rem', display: 'block' }}>
                          * मोबाइल बैंकिङमा भुक्तानी गर्दा Remarks मा यो विवरण हाल्नुभएमा बैंक स्टेटमेन्टमा तुरुन्तै पहिचान हुन्छ।
                        </span>
                      </div>

                      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 0.85rem', fontSize: '0.76rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                          <span style={{ color: '#1e40af', fontWeight: 700 }}>NIMB खाता नम्बर:</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <strong style={{ fontFamily: 'monospace', fontSize: '1.05rem', color: '#0f172a' }}>18301400000109</strong>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText('18301400000109');
                                toast.success('NIMB खाता नं 18301400000109 कपी भयो!');
                              }}
                              style={{ background: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '4px', padding: '0.18rem 0.5rem', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 700 }}
                            >
                              कपी
                            </button>
                          </div>
                        </div>
                        <div style={{ color: '#334155', lineHeight: 1.45, fontSize: '0.73rem' }}>
                          <strong>खातावाला:</strong> GA 1.1 PANCHPOKHARI THANGPAL GA. PA. AANTARIK RAJASHO KHATA<br />
                          <strong>बैंक:</strong> नेपाल इन्भेष्टमेन्ट मेगा बैंक (NIMB) | <strong>शाखा:</strong> पाँचपोखरी (१८३)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step-by-Step Payment Instructions */}
                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '0.75rem 0.95rem', marginBottom: '1.25rem', fontSize: '0.75rem', color: '#1e40af', lineHeight: 1.55 }}>
                    <strong style={{ display: 'block', marginBottom: '0.2rem', color: '#1e3a8a' }}>
                      📌 भुक्तानी तथा पेश गर्ने तरिका (Step-by-step Guide):
                    </strong>
                    <ol style={{ margin: 0, paddingLeft: '1.15rem' }}>
                      <li>आफ्नो जुनसुकै बैंकको <strong>Mobile Banking एप</strong> (NIMB Smart, Global Smart, NIC Asia, Nabil, आदि) वा <strong>eSewa / connectIPS</strong> खोल्नुहोस्।</li>
                      <li><strong>QR स्क्यान</strong> गर्नुहोस् (वा Fund Transfer मा खाता नं <strong>18301400000109</strong> राख्नुहोस्)।</li>
                      <li>रकम <strong>रु. {payableAmount.toLocaleString('ne-NP')} /-</strong> र Remarks मा <strong>{activeDraftAppNo || 'PTRM-2083-XXXX'}</strong> राखी भुक्तानी सम्पन्न गर्नुहोस्।</li>
                      <li>भुक्तानी सम्पन्न भएपछि प्राप्त <strong>कारोबार संकेत (Transaction ID / Ref No)</strong> र भौचर/स्क्रिनसट तल राखी पेश गर्नुहोस्।</li>
                    </ol>
                  </div>

                  {/* Voucher Upload & Input */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div>
                      <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        कारोबार संकेत / भौचर नम्बर (Txn ID / Ref No)
                      </label>
                      <input
                        type="text"
                        placeholder="उदा: 2222440022... वा भौचर नं"
                        value={applyForm.paymentVoucherNo || ''}
                        onChange={(e) => setApplyForm({ ...applyForm, paymentVoucherNo: e.target.value })}
                        className="rec-input-control"
                        style={{ padding: '0.45rem 0.65rem', fontSize: '0.82rem' }}
                      />
                    </div>
                    <div>
                      <label className="rec-label" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                        भुक्तानी भौचर / स्लिप / स्क्रिनसट
                      </label>
                      {applyForm.paymentVoucherDocUrl ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '36px' }}>
                          <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700 }}>संलग्न छ</span>
                          <a href={applyForm.paymentVoucherDocUrl} target="_blank" rel="noopener noreferrer" className="rec-doc-view-btn" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}>हेर्नुहोस्</a>
                          <button type="button" onClick={() => handleRemoveFile('paymentVoucherDocUrl')} className="rec-doc-remove-btn" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}>हटाउनुहोस्</button>
                        </div>
                      ) : (
                        <label className="rec-doc-upload-trigger" style={{ padding: '0.35rem 0.65rem', minHeight: '36px', height: '36px', fontSize: '0.76rem' }}>
                          <UploadCloud size={14} /> <span>भौचर/स्लिप अपलोड</span>
                          <input type="file" accept=".pdf,image/*" onChange={(e) => handleFileUpload('paymentVoucherDocUrl', e)} style={{ display: 'none' }} />
                        </label>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={handleVerifyPayment}
                    disabled={isVerifyingPayment}
                    className="rec-btn rec-btn-success"
                    style={{ width: '100%', padding: '0.85rem', fontSize: '0.95rem', justifyContent: 'center' }}
                  >
                    {isVerifyingPayment ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        दरखास्त रुजुका लागि दर्ता गरिँदैछ...
                      </>
                    ) : (
                      <>
                        <CheckCircle size={18} />
                        मैले भुक्तानी सम्पन्न गरें — दरखास्त अन्तिम पेश गर्नुहोस्
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {selectedGateway !== 'FONEPAY' && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.5rem', textAlign: 'center', maxWidth: '460px', margin: '1rem auto' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.05rem', fontWeight: 800 }}>
                  {selectedGateway} गेटवे मार्फत सुरक्षित भुक्तानी
                </h4>
                <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1.25rem' }}>
                  कारोबार संकेत: <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{activePaymentTxn?.transaction_uuid || activePaymentTxn?.transactionUuid}</span>
                </p>
                <button
                  onClick={handleVerifyPayment}
                  disabled={isVerifyingPayment}
                  className="rec-btn rec-btn-primary"
                  style={{ width: '100%', padding: '0.85rem', justifyContent: 'center' }}
                >
                  {isVerifyingPayment ? 'प्रमाणीकरण हुँदैछ...' : `${selectedGateway} बाट भुक्तानी सम्पन्न गर्नुहोस्`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 5: Confirmation & Official Receipt */}
      {wizardStep === 5 && (
        <div style={{ background: '#ecfdf5', border: '2px solid #10b981', borderRadius: '18px', padding: '2.5rem', textAlign: 'center', boxShadow: 'var(--rec-shadow-lg)' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto' }}>
            <CheckCircle size={36} />
          </div>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 900, color: '#064e3b', margin: '0 0 0.5rem 0' }}>
            बधाई छ! तपाईंको दरखास्त र भुक्तानी सफलतापूर्वक सम्पन्न भयो!
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#047857', maxWidth: '560px', margin: '0 auto 1.5rem auto', lineHeight: 1.5 }}>
            तपाईंको दरखास्त दस्तुर दाखिला भई कार्यालयको रुजु डेस्कमा प्राप्त भइसकेको छ। कृपया तपाईंको निम्न दरखास्त नम्बर र रसिद सुरक्षित राख्नुहोस्:
          </p>

          <div style={{ display: 'inline-flex', gap: '2rem', background: '#ffffff', border: '2px dashed #059669', padding: '1.25rem 2.5rem', borderRadius: '14px', marginBottom: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>दरखास्त नम्बर (Application No)</span>
              <span style={{ fontSize: '1.75rem', fontFamily: 'monospace', fontWeight: 900, color: '#1e3a8a' }}>
                {activeDraftAppNo}
              </span>
            </div>
            {activeReceipt?.receiptNo && (
              <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '2rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>विद्युतीय रसिद नम्बर (Receipt No)</span>
                <span style={{ fontSize: '1.75rem', fontFamily: 'monospace', fontWeight: 900, color: '#059669' }}>
                  {activeReceipt.receiptNo}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowReceiptModal(true)}
              className="rec-btn rec-btn-success"
              style={{ padding: '0.75rem 1.5rem', fontSize: '0.95rem' }}
            >
              <Receipt size={18} />
              आधिकारिक विद्युतीय राजस्व रसिद हेर्नुहोस् (Print Receipt)
            </button>
            <button
              onClick={() => {
                setActiveTab('admitCard');
                setAdmitSearchQuery(activeDraftAppNo);
                handleSearchAdmitCard();
              }}
              className="rec-btn rec-btn-primary"
              style={{ padding: '0.75rem 1.5rem', fontSize: '0.95rem' }}
            >
              <QrCode size={18} />
              प्रवेशपत्र स्थिति हेर्नुहोस्
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

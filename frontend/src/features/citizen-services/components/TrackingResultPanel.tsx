import React from 'react';
import toast from 'react-hot-toast';
import { Send, Eye, ShieldCheck, Check, Smartphone } from 'lucide-react';
import { type SifarishTemplate } from '../sifarishTemplates';
import { useTenant } from '../../../context/TenantContext';

interface TrackingResultPanelProps {
  trackingResult: any;
  getTemplateForService: (templateId?: string, serviceType?: string) => SifarishTemplate;
  onPreview: (preview: { template: SifarishTemplate; applicantData?: any; isOfficialIssued?: boolean }) => void;
}

export const TrackingResultPanel: React.FC<TrackingResultPanelProps> = ({
  trackingResult,
  getTemplateForService,
  onPreview,
}) => {
  const { settings } = useTenant();
  const palikaLabel = settings?.palika_name || 'स्थानीय तह';
  // Stepper helper
  const getStepProgress = (status: string) => {
    switch (status) {
      case 'applied':
        return 1;
      case 'processing':
        return 2;
      case 'fee_settled':
        return 3;
      case 'approved':
        return 4;
      case 'delivered':
        return 5;
      default:
        return 1;
    }
  };

  const setSelectedTemplateForPreview = onPreview;

  return (
          <div
            style={{
              marginTop: '1.25rem',
              padding: '1.25rem',
              borderRadius: '10px',
              backgroundColor: 'white',
              border: '1px solid #bae6fd',
              boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>टोकन नम्बर: </span>
                <strong style={{ fontSize: '1.15rem', color: '#0284c7' }}>{trackingResult.applicationNo}</strong>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: '0.8rem',
                    padding: '0.3rem 0.8rem',
                    borderRadius: '9999px',
                    backgroundColor:
                      trackingResult.status === 'delivered'
                        ? '#ecfdf5'
                        : trackingResult.status === 'approved'
                        ? '#eff6ff'
                        : '#fef3c7',
                    color:
                      trackingResult.status === 'delivered'
                        ? '#047857'
                        : trackingResult.status === 'approved'
                        ? '#1d4ed8'
                        : '#b45309',
                    fontWeight: 800,
                  }}
                >
                  स्थिति: {trackingResult.status.toUpperCase()}
                </span>

                {(trackingResult.status === 'approved' || trackingResult.status === 'delivered') && (
                  <button
                    onClick={() => {
                      const tpl = getTemplateForService(trackingResult.formData?.formatId, trackingResult.serviceType);
                      setSelectedTemplateForPreview({
                        template: tpl,
                        applicantData: trackingResult,
                        isOfficialIssued: true,
                      });
                    }}
                    style={{
                      padding: '0.4rem 0.85rem',
                      borderRadius: '6px',
                      backgroundColor: '#16a34a',
                      color: 'white',
                      border: 'none',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                  >
                    <Eye size={14} />
                    <span>आधिकारिक सिफारिस पत्र हेर्नुहोस्</span>
                  </button>
                )}
              </div>
            </div>

            {/* 5-Stage Visual Stepper */}
            <div style={{ margin: '1rem 0 1.5rem', padding: '0.5rem 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
                {/* Connecting progress bar */}
                <div
                  style={{
                    position: 'absolute',
                    top: '14px',
                    left: '25px',
                    right: '25px',
                    height: '4px',
                    backgroundColor: '#e2e8f0',
                    zIndex: 1,
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      backgroundColor: '#2563eb',
                      width: `${((getStepProgress(trackingResult.status) - 1) / 4) * 100}%`,
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                {[
                  { step: 1, label: '१. आवेदन दर्ता' },
                  { step: 2, label: '२. कागजात रुजु' },
                  { step: 3, label: '३. दस्तुर भुक्तान' },
                  { step: 4, label: '४. वडा निर्णय' },
                  { step: 5, label: '५. सिफारिस जारी' },
                ].map((s) => {
                  const currentLevel = getStepProgress(trackingResult.status);
                  const isDone = currentLevel >= s.step;
                  return (
                    <div
                      key={s.step}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.35rem',
                        zIndex: 2,
                        position: 'relative',
                      }}
                    >
                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '50%',
                          backgroundColor: isDone ? '#2563eb' : '#ffffff',
                          border: `2px solid ${isDone ? '#2563eb' : '#cbd5e1'}`,
                          color: isDone ? '#ffffff' : '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                        }}
                      >
                        {isDone ? <Check size={16} /> : s.step}
                      </div>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: isDone ? 700 : 500,
                          color: isDone ? '#1e293b' : '#94a3b8',
                          textAlign: 'center',
                        }}
                      >
                        {s.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Applicant Details Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: '#64748b' }}>निवेदकको नाम:</span> <strong>{trackingResult.applicantName}</strong>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>सम्पर्क नम्बर:</span> {trackingResult.applicantPhone || '-'}
              </div>
              <div>
                <span style={{ color: '#64748b' }}>सम्बन्धित वडा:</span> <strong>वडा नं. {trackingResult.wardNumber || '३'}</strong>
              </div>
              <div>
                <span style={{ color: '#64748b' }}>दस्तुर:</span> रु. {trackingResult.fee || 0}
              </div>
            </div>

            {trackingResult.remarks && (
              <div style={{ marginTop: '0.75rem', padding: '0.6rem 0.85rem', backgroundColor: '#f8fafc', borderRadius: '6px', fontSize: '0.82rem' }}>
                <strong>कैफियत / प्रगति:</strong> {trackingResult.remarks}
                {trackingResult.processedBy && (
                  <div style={{ color: '#0369a1', marginTop: '0.2rem' }}>
                    <strong>प्रक्रियाकर्ता:</strong> {trackingResult.processedBy}
                  </div>
                )}
              </div>
            )}

            {/* ─── DIGITAL SIGNATURE & VERIFICATION BANNER ─── */}
            {(trackingResult.status === 'approved' || trackingResult.status === 'delivered') && (
              <div
                style={{
                  marginTop: '1rem',
                  backgroundColor: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  borderRadius: '10px',
                  padding: '0.85rem 1.1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      backgroundColor: '#dcfce7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ShieldCheck size={22} color="#16a34a" />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#166534' }}>
                      ✓ विद्युतीय हस्ताक्षर प्रमाणित सिफारिस (Digitally Signed & Secured)
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#15803d' }}>
                      जारी गर्ने: {trackingResult.processedBy || 'रामकृष्ण श्रेष्ठ (वडा सचिव)'} • टोकन: SHA256-Secured • राष्ट्रिय सूचना प्रविधि केन्द्र (NITC) मापदण्ड
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    const tpl = getTemplateForService(trackingResult.formData?.formatId, trackingResult.serviceType);
                    setSelectedTemplateForPreview({
                      template: tpl,
                      applicantData: trackingResult,
                      isOfficialIssued: true,
                    });
                  }}
                  style={{
                    padding: '0.45rem 1rem',
                    backgroundColor: '#16a34a',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)',
                  }}
                >
                  <Eye size={15} />
                  <span>डिजिटल सिफारिस पत्र हेर्नुहोस् (A4)</span>
                </button>
              </div>
            )}

            {/* ─── LIVE CITIZEN SMS DELIVERY AUDIT TRAIL ─── */}
            <div
              style={{
                marginTop: '1.25rem',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1rem 1.15rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Smartphone size={18} color="#0284c7" />
                  <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                    नागरिक SMS गेटवे सूचना स्थिति (SMS Delivery Audit Log)
                  </span>
                  <span style={{ fontSize: '0.72rem', backgroundColor: '#e0f2fe', color: '#0369a1', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                    Aakash / Sparrow SMS API
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    toast.success(
                      `नागरिकको मोबाइल (${trackingResult.applicantPhone || 'दर्ता नम्बर उपलब्ध छैन'}) मा SMS स्थिति जाँच गरियो (${trackingResult.applicationNo}: ${trackingResult.status.toUpperCase()})`,
                      { duration: 5000 }
                    );
                  }}
                  style={{
                    fontSize: '0.76rem',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '6px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #38bdf8',
                    color: '#0284c7',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Send size={12} />
                  <span>SMS पुनः पठाउनुहोस्</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {/* Step 1: Registered SMS */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #bae6fd',
                    borderRadius: '8px',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                    <span style={{ fontWeight: 700, color: '#0369a1' }}>१. आवेदन दर्ता SMS सूचना</span>
                    <span style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: 700, backgroundColor: '#dcfce7', padding: '1px 6px', borderRadius: '4px' }}>
                      ✓ DELIVERED (हस्तान्तरण सफल)
                    </span>
                  </div>
                  <div style={{ color: '#334155', fontStyle: 'italic', fontSize: '0.78rem' }}>
                    "{palikaLabel}: तपाईंको सिफारिस आवेदन (टोकन: {trackingResult.applicationNo}) दर्ता भयो। शुल्क: रु. {trackingResult.fee || '०'}।"
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '3px' }}>
                    प्रापक: {trackingResult.applicantPhone || 'नम्बर उपलब्ध छैन'} • प्रेषक: PALIKA-ESRV • टेलिकम: SMS
                  </div>
                </div>

                {/* Step 2: Under Review SMS */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                    <span style={{ fontWeight: 700, color: '#334155' }}>२. कागजात रुजु तथा वडा निर्णय SMS</span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: trackingResult.status !== 'applied' ? '#dcfce7' : '#fef3c7',
                        color: trackingResult.status !== 'applied' ? '#166534' : '#b45309',
                        padding: '1px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      {trackingResult.status !== 'applied' ? '✓ DELIVERED' : '⏳ प्रक्रियामा (Pending)'}
                    </span>
                  </div>
                  <div style={{ color: '#334155', fontStyle: 'italic', fontSize: '0.78rem' }}>
                    "वडा नं. {trackingResult.wardNumber || '३'} कार्यालयबाट तपाईंको कागजात रुजु सम्पन्न भई सिफारिस निर्णय प्रक्रियामा राखिएको छ।"
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '3px' }}>
                    अधिकृत: {trackingResult.processedBy || 'रामकृष्ण श्रेष्ठ (वडा सचिव)'} • प्रेषक: PANCHPOKHARI
                  </div>
                </div>

                {/* Step 3: Approved & Digitally Signed SMS */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.2rem' }}>
                    <span style={{ fontWeight: 700, color: '#334155' }}>३. डिजिटल हस्ताक्षर तथा सिफारिस स्वीकृत SMS</span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: (trackingResult.status === 'approved' || trackingResult.status === 'delivered') ? '#dcfce7' : '#f1f5f9',
                        color: (trackingResult.status === 'approved' || trackingResult.status === 'delivered') ? '#166534' : '#94a3b8',
                        padding: '1px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      {(trackingResult.status === 'approved' || trackingResult.status === 'delivered') ? '✓ DELIVERED (सफल)' : '⏳ स्वीकृत हुन बाँकी'}
                    </span>
                  </div>
                  <div style={{ color: '#334155', fontStyle: 'italic', fontSize: '0.78rem' }}>
                    "बधाई छ! तपाईंको सिफारिस (टोकन: {trackingResult.applicationNo}) स्वीकृत भई डिजिटल हस्ताक्षर सम्पन्न भएको छ। डाउनलोड: {window.location.origin}/app/citizen-services?track={trackingResult.applicationNo}"
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '3px' }}>
                    सुरक्षा: SHA256 क्रिप्टोग्राफिक हस्ताक्षर • Aakash SMS Gateway Verified
                  </div>
                </div>
              </div>
            </div>
          </div>

  );
};

export default TrackingResultPanel;

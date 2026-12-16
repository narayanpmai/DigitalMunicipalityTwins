import React from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import { SIFARISH_TEMPLATES, type SifarishTemplate } from '../sifarishTemplates';

interface TemplatesGalleryTabProps {
  palikaName: string;
  onApply: (tpl: SifarishTemplate) => void;
  onPreview: (preview: { template: SifarishTemplate; applicantData?: any; isOfficialIssued?: boolean }) => void;
}

export const TemplatesGalleryTab: React.FC<TemplatesGalleryTabProps> = ({
  palikaName,
  onApply,
  onPreview,
}) => {
  const setSelectedTemplateForApply = onApply;
  const setSelectedTemplateForPreview = onPreview;

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            style={{
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              padding: '1rem 1.25rem',
              borderRadius: '10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#1e40af' }}>
                नेपाल सरकार स्थानीय सरकार सञ्चालन ऐन २०७४ बमोजिमका आधिकारिक ढाँचाहरू
              </h3>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#1d4ed8' }}>
                यहाँ {palikaName}का सबै वडा कार्यालयहरूमा प्रयोग हुने १२+ मानक सिफारिस पत्रहरू उपलब्ध छन्। खाली ढाँचा हेर्न, A4 प्रिन्ट गर्न वा सिधै अनलाइन भर्न सकिन्छ।
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.25rem' }}>
            {SIFARISH_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                style={{
                  backgroundColor: 'white',
                  borderRadius: '12px',
                  border: '1px solid #cbd5e1',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.72rem', backgroundColor: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 800, color: '#475569' }}>
                      {tpl.code}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 700 }}>
                      {tpl.feeNpr === 'free' ? 'निःशुल्क' : `दस्तुर: रु. ${tpl.feeNpr}`}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem' }}>
                    {tpl.title}
                  </h4>

                  <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 600, marginBottom: '0.4rem' }}>
                    सम्बोधन: {tpl.recipient.split('\n')[0]}
                  </div>

                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic', marginBottom: '0.75rem' }}>
                    विषय: {tpl.subject}
                  </div>

                  <div style={{ fontSize: '0.75rem', backgroundColor: '#f8fafc', padding: '0.5rem', borderRadius: '6px', color: '#475569' }}>
                    <strong>कानुनी आधार:</strong> {tpl.legalReference}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
                  <button
                    onClick={() => setSelectedTemplateForPreview({ template: tpl, isOfficialIssued: false })}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: 'white',
                      color: '#1e293b',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Printer size={14} />
                    <span>ढाँचा प्रिन्ट / हेर्नुहोस्</span>
                  </button>

                  <button
                    onClick={() => setSelectedTemplateForApply(tpl)}
                    style={{
                      flex: 1,
                      padding: '0.5rem',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: '#2563eb',
                      color: 'white',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <span>अनलाइन भर्नुहोस्</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

  );
};

export default TemplatesGalleryTab;

import React, { useMemo, useState } from 'react';
import { Search, FileCheck2, RefreshCw, ArrowRight } from 'lucide-react';
import { SIFARISH_TEMPLATES, type SifarishTemplate } from '../../citizen-services/sifarishTemplates';
import { api } from '../../../api/client';
import { matchServiceToTemplate } from '../citizenPwaData';

interface CitizenPwaSifarishTabProps {
  trackingAppNo: string;
  setTrackingAppNo: React.Dispatch<React.SetStateAction<string>>;
  trackedApp: any;
  setTrackedApp: React.Dispatch<React.SetStateAction<any>>;
  onSelectTemplate: (tpl: SifarishTemplate) => void;
  onPreviewTracked: (app: any, tpl: SifarishTemplate) => void;
}

export const CitizenPwaSifarishTab: React.FC<CitizenPwaSifarishTabProps> = ({
  trackingAppNo,
  setTrackingAppNo,
  trackedApp,
  setTrackedApp,
  onSelectTemplate,
  onPreviewTracked,
}) => {
  const [sifarishSearchQuery, setSifarishSearchQuery] = useState('');
  const [selectedSifarishCategory, setSelectedSifarishCategory] = useState<string>('all');

  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState('');

  const handleTrackSifarish = async () => {
    if (!trackingAppNo.trim()) return;
    setTrackingLoading(true);
    setTrackingError('');
    setTrackedApp(null);
    try {
      const res = await api.get(`/citizen-services/track/${encodeURIComponent(trackingAppNo.trim())}`);
      const data = (res as any)?.data || res;
      setTrackedApp(data);
    } catch (err: any) {
      setTrackingError('उक्त टोकन नम्बर फेला परेन। कृपया टोकन नम्बर (उदा. SVC-2081-00101) पुनः जाँच गर्नुहोस्।');
    } finally {
      setTrackingLoading(false);
    }
  };

  // Filtered Sifarish Templates
  const filteredSifarishTemplates = useMemo(() => {
    return SIFARISH_TEMPLATES.filter((tpl) => {
      const q = sifarishSearchQuery.toLowerCase();
      const matchSearch =
        !q ||
        tpl.title.toLowerCase().includes(q) ||
        tpl.code.toLowerCase().includes(q) ||
        tpl.subject.toLowerCase().includes(q) ||
        tpl.department.toLowerCase().includes(q);

      const matchCat =
        selectedSifarishCategory === 'all' ||
        tpl.category === selectedSifarishCategory;

      return matchSearch && matchCat;
    });
  }, [sifarishSearchQuery, selectedSifarishCategory]);

  const setSelectedSifarishTemplate = onSelectTemplate;
  const setShowSifarishModal = (open: boolean) => {
    if (!open) return;
  };
  const setPreviewTrackedApp = (app: any) => {
    if (app && trackedApp) {
      const matched =
        SIFARISH_TEMPLATES.find((x) => x.id === app.formData?.formatId || x.serviceType === app.serviceType) ||
        SIFARISH_TEMPLATES[0];
      onPreviewTracked(app, matched);
    }
  };

  return (
        <div>
          {/* Header Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              borderRadius: '14px',
              padding: '1.25rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
              <FileCheck2 size={24} color="#7dd3fc" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                ३२+ वडा ई-सिफारिस प्रणाली (e-Sifarish Suite)
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#e0f2fe', lineHeight: 1.4 }}>
              स्थानीय सरकार सञ्चालन ऐन, २०७४ को दफा १२(२)(ङ) बमोजिम घरमै बसी अनलाइन दरखास्त, दस्तुर भुक्तानी र डिजिटल प्रमाणित पत्र
            </p>
          </div>

          {/* Application Tracker Box (मेरो सिफारिस स्थिति) */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1.5px solid #cbd5e1',
              borderRadius: '12px',
              padding: '1rem',
              marginBottom: '1.25rem',
              boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Search size={16} color="#0284c7" />
              <span>मेरो सिफारिस आवेदन ट्र्याकिङ (Track Application Status):</span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                placeholder="टोकन नं. प्रविष्टि गर्नुहोस् (उदा. SVC-2081-00101)..."
                value={trackingAppNo}
                onChange={(e) => setTrackingAppNo(e.target.value)}
                style={{
                  flex: 1,
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={handleTrackSifarish}
                disabled={trackingLoading}
                style={{
                  padding: '0.55rem 1.15rem',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: trackingLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {trackingLoading ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
                <span>ट्र्याक</span>
              </button>
            </div>

            {trackingError && (
              <div style={{ marginTop: '0.5rem', color: '#b91c1c', fontSize: '0.78rem' }}>
                {trackingError}
              </div>
            )}

            {/* Tracked App Display Card */}
            {trackedApp && (
              <div
                style={{
                  marginTop: '0.85rem',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #93c5fd',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  fontSize: '0.825rem',
                  lineHeight: 1.6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontWeight: 800, color: '#0284c7', fontFamily: 'monospace' }}>
                    {trackedApp.applicationNo}
                  </span>
                  <span
                    style={{
                      backgroundColor: trackedApp.status === 'delivered' ? '#dcfce7' : trackedApp.status === 'approved' ? '#e0f2fe' : '#fef3c7',
                      color: trackedApp.status === 'delivered' ? '#15803d' : trackedApp.status === 'approved' ? '#0369a1' : '#b45309',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontWeight: 700,
                      fontSize: '0.72rem',
                    }}
                  >
                    {trackedApp.status === 'delivered' ? 'प्रमाणित जारी (Delivered)' : trackedApp.status === 'approved' ? 'स्वीकृत (Approved)' : 'विचाराधीन (Processing)'}
                  </span>
                </div>
                <div><strong>निवेदक:</strong> {trackedApp.applicantName} (वडा नं. {trackedApp.wardNumber})</div>
                <div><strong>सेवा शीर्षक:</strong> {trackedApp.purpose}</div>
                {trackedApp.certificateNo && <div><strong>दर्ता प्रमाणपत्र नं:</strong> {trackedApp.certificateNo}</div>}
                {trackedApp.dispatchNo && <div><strong>चलानी नं:</strong> {trackedApp.dispatchNo}</div>}

                <div style={{ marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const matched = matchServiceToTemplate(trackedApp.purpose || '', '');
                      setSelectedSifarishTemplate(matched);
                      setPreviewTrackedApp(trackedApp);
                    }}
                    style={{
                      padding: '0.45rem 0.85rem',
                      backgroundColor: '#0f766e',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <FileCheck2 size={13} />
                    <span>डिजिटल सिफारिस पत्र हेर्नुहोस्</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Search & Category Filter */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1.5px solid #e2e8f0',
              padding: '1rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                placeholder="३२+ वडा सिफारिस खोज्नुहोस् (उदा. नाता, चारकिल्ला, नागरिकता, पेन्सन, कित्ताकाट)..."
                value={sifarishSearchQuery}
                onChange={(e) => setSifarishSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.4rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              />
            </div>

            {/* Category Chips */}
            <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
              {[
                { id: 'all', label: 'सबै (३२+ सिफारिस)' },
                { id: 'recommendation', label: 'नागरिकता / व्यक्तिगत' },
                { id: 'property', label: 'जग्गा तथा घरबाटो' },
                { id: 'business', label: 'व्यवसाय तथा कर' },
                { id: 'social', label: 'सामाजिक तथा सहुलियत' },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedSifarishCategory(c.id)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: selectedSifarishCategory === c.id ? '#0284c7' : '#cbd5e1',
                    background: selectedSifarishCategory === c.id ? '#e0f2fe' : '#ffffff',
                    color: selectedSifarishCategory === c.id ? '#0369a1' : '#475569',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* 32+ Sifarish Templates Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.85rem' }}>
            {filteredSifarishTemplates.map((tpl) => (
              <div
                key={tpl.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1.15rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0369a1', fontFamily: 'monospace' }}>
                      {tpl.code}
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: tpl.feeNpr === 'free' ? '#dcfce7' : '#f1f5f9',
                        color: tpl.feeNpr === 'free' ? '#15803d' : '#475569',
                        padding: '1px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      {tpl.feeNpr === 'free' ? 'निःशुल्क' : `दस्तुर: रु. ${tpl.feeNpr}`}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem', lineHeight: 1.35 }}>
                    {tpl.title}
                  </h3>

                  <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0 0 0.75rem', lineHeight: 1.4 }}>
                    {tpl.legalReference}
                  </p>
                </div>

                <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                    समय: <strong>{tpl.timeEstimate}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSifarishTemplate(tpl);
                      setShowSifarishModal(true);
                    }}
                    style={{
                      padding: '0.45rem 1rem',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 2px 6px rgba(2, 132, 199, 0.2)',
                    }}
                  >
                    <span>आवेदन भर्नुहोस्</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

  );
};

export default CitizenPwaSifarishTab;

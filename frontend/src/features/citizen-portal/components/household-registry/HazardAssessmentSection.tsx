import React from 'react';
import { AlertTriangle, Droplet, ShieldCheck } from 'lucide-react';
import { type HazardAssessmentInput } from './constants';

export interface HazardAssessmentSectionProps {
  riverName: string;
  riverDistance: 'lt30' | '30_100' | '100_250' | 'gt250' | 'none';
  slopeType: 'flat' | 'moderate' | 'steep';
  hasActiveLandslide: boolean;
  hasGroundCrack: boolean;
  hasLandslideHistory: boolean;
  hasFloodHistory: boolean;
  hasRiverProtection: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  riskScore?: number;
  riskDetails: string;
  onChange: (field: keyof HazardAssessmentInput, val: any) => void;
  onRiskLevelChange?: (level: 'low' | 'medium' | 'high') => void;
  onRiskDetailsChange?: (details: string) => void;
}

export const HazardAssessmentSection: React.FC<HazardAssessmentSectionProps> = ({
  riverName,
  riverDistance,
  slopeType,
  hasActiveLandslide,
  hasGroundCrack,
  hasLandslideHistory,
  hasFloodHistory,
  hasRiverProtection,
  riskLevel,
  riskScore = 10,
  riskDetails,
  onChange,
  onRiskLevelChange,
  onRiskDetailsChange,
}) => {
  const quickRivers = ['मेलम्ची नदी', 'याङ्ग्री खोला', 'लार्के खोला', 'इन्द्रावती नदी', 'भोटेकोशी'];

  return (
    <div
      style={{
        backgroundColor: '#0b1329',
        border: '1px solid #1e293b',
        borderRadius: '12px',
        padding: '1.15rem',
        marginTop: '0.85rem',
        boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.3)',
      }}
    >
      {/* Section Header with live badge */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          borderBottom: '1px solid #1e293b',
          paddingBottom: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor:
                riskLevel === 'high'
                  ? 'rgba(239, 68, 68, 0.2)'
                  : riskLevel === 'medium'
                  ? 'rgba(249, 115, 22, 0.2)'
                  : 'rgba(16, 185, 129, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {riskLevel === 'high' ? (
              <AlertTriangle size={16} color="#ef4444" />
            ) : riskLevel === 'medium' ? (
              <Droplet size={16} color="#f97316" />
            ) : (
              <ShieldCheck size={16} color="#10b981" />
            )}
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc' }}>
              विपद् जोखिम तथा नदी/पहिरो सामीप्यता मूल्यांकन
            </h4>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              नदीको दूरी, जमिनको ढलान र स्थलगत सूचकका आधारमा स्वचालित स्तर निर्धारण
            </div>
          </div>
        </div>

        {/* Live Auto-Risk Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.8rem',
            borderRadius: '9999px',
            fontSize: '0.78rem',
            fontWeight: 800,
            backgroundColor:
              riskLevel === 'high'
                ? 'rgba(239, 68, 68, 0.25)'
                : riskLevel === 'medium'
                ? 'rgba(249, 115, 22, 0.25)'
                : 'rgba(16, 185, 129, 0.25)',
            color: riskLevel === 'high' ? '#fca5a5' : riskLevel === 'medium' ? '#fdba74' : '#6ee7b7',
            border: `1px solid ${
              riskLevel === 'high' ? '#ef4444' : riskLevel === 'medium' ? '#f97316' : '#10b981'
            }`,
          }}
        >
          <span>
            {riskLevel === 'high'
              ? '🔴 पहिरो उच्च जोखिम'
              : riskLevel === 'medium'
              ? '🟠 नदी तटीय मध्यम जोखिम'
              : '🟢 सुरक्षित क्षेत्र'}
          </span>
          <span style={{ opacity: 0.8, fontSize: '0.7rem' }}>• {riskScore}/१००</span>
        </div>
      </div>

      {/* Row 1: River Name & River Distance in meters */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '0.85rem',
          marginBottom: '0.85rem',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem', fontWeight: 600 }}>
            नजिकको नदी / खोलाको नाम
          </label>
          <input
            type="text"
            placeholder="उदा. मेलम्ची नदी, भोटेकोशी, याङ्ग्री खोला..."
            value={riverName}
            onChange={(e) => onChange('riverName', e.target.value)}
            style={{
              width: '100%',
              padding: '0.55rem 0.75rem',
              backgroundColor: '#2460B9',
              border: '1px solid #3B76CC',
              borderRadius: '6px',
              color: '#ffffff',
              fontSize: '0.84rem',
            }}
          />
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
            {quickRivers.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChange('riverName', r)}
                style={{
                  padding: '0.15rem 0.45rem',
                  fontSize: '0.68rem',
                  backgroundColor: riverName === r ? '#0284c7' : '#2460B9',
                  color: riverName === r ? '#ffffff' : '#EFF6FF',
                  border: '1px solid #3B76CC',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem', fontWeight: 600 }}>
            नदी/खोलाबाट घरको दूरी (Distance in Meters) *
          </label>
          <select
            value={riverDistance}
            onChange={(e) => onChange('riverDistance', e.target.value as any)}
            style={{
              width: '100%',
              padding: '0.55rem 0.75rem',
              backgroundColor: '#2460B9',
              border: '1px solid #3B76CC',
              borderRadius: '6px',
              color: '#ffffff',
              fontSize: '0.84rem',
            }}
          >
            <option value="none">नदी छेउछाउ छैन (सुरक्षित बस्ती)</option>
            <option value="gt250">&gt; २५० मिटर टाढा (सुरक्षित दूरी)</option>
            <option value="100_250">१०१ देखि २५० मिटर (सतर्कता बफर क्षेत्र)</option>
            <option value="30_100">३० देखि १०० मिटर (🟠 नदी तटीय कटान जोखिम)</option>
            <option value="lt30">&lt; ३० मिटर (🔴 अति नजिक - उच्च बाढी/कटान)</option>
          </select>
          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.35rem' }}>
            * १०० मिटर भित्र भएमा नक्सामा स्वचालित रूपमा 🟠 नदी तटीय स्तर आउनेछ।
          </div>
        </div>
      </div>

      {/* Row 2: Slope Category & Risk Level Override */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '0.85rem',
          marginBottom: '0.85rem',
        }}
      >
        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem', fontWeight: 600 }}>
            जमिनको भिरालोपना (Slope Category) *
          </label>
          <select
            value={slopeType}
            onChange={(e) => onChange('slopeType', e.target.value as any)}
            style={{
              width: '100%',
              padding: '0.55rem 0.75rem',
              backgroundColor: '#2460B9',
              border: '1px solid #3B76CC',
              borderRadius: '6px',
              color: '#ffffff',
              fontSize: '0.84rem',
            }}
          >
            <option value="flat">समतल वा मन्द ढलान (&lt; १५° - सुरक्षित)</option>
            <option value="moderate">मध्यम भिरालो (१५° देखि ३०° सम्म ढलान)</option>
            <option value="steep">अत्यधिक भिरालो (&gt; ३०° - 🔴 पहिरो जोखिमयुक्त)</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem', fontWeight: 600 }}>
            अन्तिम जोखिम वर्गीकरण (Risk Classification)
          </label>
          <select
            value={riskLevel}
            onChange={(e) => onRiskLevelChange && onRiskLevelChange(e.target.value as any)}
            style={{
              width: '100%',
              padding: '0.55rem 0.75rem',
              backgroundColor: '#2460B9',
              border: '1px solid #3B76CC',
              borderRadius: '6px',
              color: riskLevel === 'high' ? '#fca5a5' : riskLevel === 'medium' ? '#fdba74' : '#6ee7b7',
              fontWeight: 700,
              fontSize: '0.84rem',
            }}
          >
            <option value="low">🟢 न्यून जोखिम (सुरक्षित बस्ती)</option>
            <option value="medium">🟠 मध्यम जोखिम: नदी तटीय कटान</option>
            <option value="high">🔴 उच्च जोखिम: पहिरो तथा कटान</option>
          </select>
        </div>
      </div>

      {/* Row 3: Field Checklist Indicators */}
      <div style={{ marginBottom: '0.85rem' }}>
        <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
          स्थलगत भौतिक तथा वातावरणीय सूचकहरू (Field Hazard Indicators)
        </label>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.5rem',
            backgroundColor: '#2460B9',
            padding: '0.75rem',
            borderRadius: '8px',
            border: '1px solid #3B76CC',
          }}
        >
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: '#e2e8f0', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={hasActiveLandslide}
              onChange={(e) => onChange('hasActiveLandslide', e.target.checked)}
              style={{ accentColor: '#ef4444', width: '16px', height: '16px' }}
            />
            <span>⚠️ घर माथि/तल <strong>सक्रिय पहिरो</strong> चालु</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: '#e2e8f0', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={hasGroundCrack}
              onChange={(e) => onChange('hasGroundCrack', e.target.checked)}
              style={{ accentColor: '#ef4444', width: '16px', height: '16px' }}
            />
            <span>⚡ जमिन वा गारोमा <strong>धाँजा / चर्किएको</strong></span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: '#e2e8f0', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={hasFloodHistory}
              onChange={(e) => onChange('hasFloodHistory', e.target.checked)}
              style={{ accentColor: '#f97316', width: '16px', height: '16px' }}
            />
            <span>🌊 विगतमा <strong>बाढी/कटान</strong> परेको इतिहास</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: '#e2e8f0', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={hasRiverProtection}
              onChange={(e) => onChange('hasRiverProtection', e.target.checked)}
              style={{ accentColor: '#10b981', width: '16px', height: '16px' }}
            />
            <span>🛡️ ग्याबिन वा पक्की <strong>तटबन्ध पर्खाल</strong> छ</span>
          </label>
        </div>
      </div>

      {/* Row 4: Technical Risk Details & Remarks */}
      <div>
        <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem', fontWeight: 600 }}>
          विपद् जोखिम विवरण तथा प्राविधिक विश्लेषण (Auto-evaluated Risk Summary)
        </label>
        <input
          type="text"
          value={riskDetails}
          onChange={(e) =>
            onRiskDetailsChange ? onRiskDetailsChange(e.target.value) : onChange('riskDetails' as any, e.target.value)
          }
          placeholder="स्वचालित जोखिम विवरण यहाँ आउनेछ..."
          style={{
            width: '100%',
            padding: '0.55rem 0.75rem',
            backgroundColor: '#2460B9',
            border: '1px solid #3B76CC',
            borderRadius: '6px',
            color: '#ffffff',
            fontSize: '0.84rem',
          }}
        />
      </div>
    </div>
  );
};

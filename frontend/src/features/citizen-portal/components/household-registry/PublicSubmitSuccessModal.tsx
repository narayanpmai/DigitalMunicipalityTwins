import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface PublicSubmitSuccessModalProps {
  house: { matrixHouseNo: string };
  onClose: () => void;
}

export const PublicSubmitSuccessModal: React.FC<PublicSubmitSuccessModalProps> = ({ house, onClose }) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.85)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1100,
      padding: '1rem',
    }}
  >
    <div
      style={{
        backgroundColor: '#2460B9',
        border: '2px solid #10b981',
        borderRadius: '12px',
        maxWidth: '500px',
        width: '100%',
        padding: '2rem',
        color: '#ffffff',
        textAlign: 'center',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
      }}
    >
      <div style={{ marginBottom: '1rem' }}>
        <ShieldCheck size={64} color="#10b981" style={{ margin: '0 auto' }} />
      </div>
      <h2 style={{ fontSize: '1.4rem', color: '#34d399', marginBottom: '0.5rem' }}>
        घरधुरी दर्ता सफल भयो!
      </h2>
      <p style={{ color: '#cbd5e1', fontSize: '0.95rem', marginBottom: '1.5rem', lineHeight: '1.6' }}>
        तपाईंको घरधुरी फाराम <strong>(म्याट्रिक्स नं: {house.matrixHouseNo})</strong> सफलतापूर्वक प्रणालीमा पेश भएको छ।
        <br /><br />
        <span style={{ color: '#fbbf24', fontWeight: 600 }}>नोट:</span> यो लगत हाल <strong>पेन्डिङ (Pending)</strong> अवस्थामा छ। वडा कार्यालय वा एडमिनले प्रमाणित (Approve) गरेपछि मात्र सार्वजनिक पोर्टलमा देखिनेछ।
      </p>
      <button
        onClick={onClose}
        style={{
          backgroundColor: '#10b981',
          color: '#ffffff',
          fontWeight: 700,
          padding: '0.7rem 2rem',
          borderRadius: '8px',
          border: 'none',
          cursor: 'pointer',
          fontSize: '1rem',
        }}
      >
        ठीक छ (OK)
      </button>
    </div>
  </div>
);

import React, { useEffect } from 'react';
import { Phone, Users } from 'lucide-react';

export interface DigiChairmanModalProps {
  isOpen: boolean;
  palikaName: string;
  phoneNumber?: string;
  onClose: () => void;
  onOpenDirectory: () => void;
}

export const DigiChairmanModal: React.FC<DigiChairmanModalProps> = ({
  isOpen,
  palikaName,
  phoneNumber = '9851100001',
  onClose,
  onOpenDirectory,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="dt-mobile-modal-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="अध्यक्ष सचिवालय"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          maxWidth: '460px',
          width: '100%',
          padding: '1.25rem',
          boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                backgroundColor: '#EFF6FF',
                border: '2px solid #38BDF8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
                <circle cx="20" cy="14" r="8" fill="#FBCFE8" />
                <path d="M12 11L20 4L28 11H12Z" fill="#991B1B" />
                <path d="M14 9L20 4L26 9" stroke="#FDE047" strokeWidth="1" />
                <path d="M8 36C8 28 13 24 20 24C27 24 32 28 32 36" fill="#0F4C81" />
              </svg>
            </div>
            <div>
              <h3 style={{ fontSize: '0.98rem', fontWeight: 900, color: '#1E293B', margin: 0 }}>
                अध्यक्ष / प्रमुख सचिवालय
              </h3>
              <div style={{ fontSize: '0.72rem', color: '#0F4C81', fontWeight: 700 }}>
                {palikaName}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="सचिवालय विवरण बन्द गर्नुहोस्"
            onClick={onClose}
            style={{
              background: '#F1F5F9',
              border: 'none',
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              cursor: 'pointer',
              fontWeight: 900,
            }}
          >
            ✕
          </button>
        </div>

        {/* Information Card */}
        <div
          style={{
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            padding: '0.9rem',
            border: '1px solid #E2E8F0',
            marginBottom: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            fontSize: '0.78rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
            <span>कार्यकक्ष:</span>
            <strong style={{ color: '#1E293B' }}>१०१ (कार्यपालिका प्रमुख कक्ष)</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
            <span>नागरिक भेटघाट समय:</span>
            <strong style={{ color: '#1E293B' }}>आइतबार - शुक्रबार (बिहान १०:०० - १२:००)</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
            <span>सचिवालय सम्पर्क:</span>
            <strong style={{ color: '#0F4C81' }}>{phoneNumber}</strong>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <a
            href={`tel:${phoneNumber}`}
            style={{
              backgroundColor: '#16A34A',
              color: '#ffffff',
              textDecoration: 'none',
              borderRadius: '12px',
              padding: '10px',
              fontWeight: 800,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 3px 8px rgba(22, 163, 74, 0.25)',
            }}
          >
            <Phone size={16} />
            <span>सिधा कल गर्नुहोस् ({phoneNumber})</span>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDirectory();
            }}
            style={{
              backgroundColor: '#0F4C81',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              padding: '10px',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Users size={16} />
            <span>सम्पूर्ण जनप्रतिनिधि तथा कर्मचारी डाइरेक्टरी</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: '#F1F5F9',
              color: '#475569',
              border: 'none',
              borderRadius: '12px',
              padding: '9px',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            बन्द गर्नुहोस्
          </button>
        </div>
      </div>
    </div>
  );
};

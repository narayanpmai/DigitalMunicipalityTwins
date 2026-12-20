import React, { useEffect } from 'react';
import { HomeNewsItem } from './digiHomeData';

export interface DigiNoticeModalProps {
  notice: HomeNewsItem | null;
  onClose: () => void;
}

export const DigiNoticeModal: React.FC<DigiNoticeModalProps> = ({ notice, onClose }) => {
  useEffect(() => {
    if (!notice) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [notice, onClose]);

  if (!notice) return null;

  return (
    <div className="dt-mobile-modal-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={notice.title}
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                backgroundColor: '#EBF3FA',
                color: '#0F4C81',
                padding: '2px 8px',
                borderRadius: '8px',
              }}
            >
              {notice.category} • {notice.date}
            </span>
            <h3 style={{ fontSize: '1rem', fontWeight: 900, color: '#1E293B', margin: '6px 0 0 0', lineHeight: 1.35 }}>
              {notice.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label="सूचना बन्द गर्नुहोस्"
            onClick={onClose}
            style={{
              background: '#F1F5F9',
              border: 'none',
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              cursor: 'pointer',
              fontWeight: 900,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            fontSize: '0.82rem',
            color: '#475569',
            lineHeight: 1.6,
            backgroundColor: '#F8FAFC',
            padding: '1rem',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            marginBottom: '1rem',
          }}
        >
          {notice.fullText}
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            width: '100%',
            backgroundColor: '#0F4C81',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '10px',
            fontWeight: 800,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          बुझें / बन्द गर्नुहोस्
        </button>
      </div>
    </div>
  );
};

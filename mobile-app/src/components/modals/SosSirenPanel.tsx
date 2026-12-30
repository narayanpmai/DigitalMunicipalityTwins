import React from 'react';
import { AlertOctagon, Phone } from 'lucide-react';
import { EmergencyContact } from '../../types';

export interface SosSirenPanelProps {
  contacts: EmergencyContact[];
  isSirenActive: boolean;
  isStrobeActive: boolean;
  strobeColor: 'red' | 'blue';
  showBackToHub?: boolean;
  onBackToHub?: () => void;
  onStartSiren: () => void;
  onStopSiren: () => void;
}

export const SosSirenPanel: React.FC<SosSirenPanelProps> = ({
  contacts,
  isSirenActive,
  isStrobeActive,
  strobeColor,
  showBackToHub = false,
  onBackToHub,
  onStartSiren,
  onStopSiren,
}) => {
  return (
    <div>
      {showBackToHub && onBackToHub && (
        <button
          type="button"
          onClick={onBackToHub}
          style={{
            backgroundColor: '#e2e8f0',
            color: '#334155',
            border: 'none',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer',
            marginBottom: '0.75rem',
          }}
        >
          ← सेवा केन्द्रमा फर्कनुहोस्
        </button>
      )}

      {/* Siren Emergency Box */}
      <div
        style={{
          backgroundColor: isStrobeActive ? (strobeColor === 'red' ? '#ef4444' : '#3b82f6') : '#ffffff',
          color: isStrobeActive ? '#ffffff' : '#0f172a',
          borderRadius: '16px',
          padding: '1.25rem',
          border: '2px solid #ef4444',
          textAlign: 'center',
          marginBottom: '1.25rem',
          transition: 'background-color 0.1s ease',
          boxShadow: isSirenActive ? '0 0 25px rgba(239, 68, 68, 0.5)' : '0 2px 6px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ fontSize: '0.85rem', fontWeight: 900, marginBottom: '0.35rem' }}>
          🚨 आपतकालीन SOS उद्धार साइरन (अफलाइन)
        </div>
        <p style={{ fontSize: '0.75rem', opacity: 0.9, margin: '0 0 1rem 0' }}>
          बाढी, पहिरो वा आकस्मिक दुर्घटनामा तत्काल चर्को साइरन बजाउनुहोस्:
        </p>

        <button
          type="button"
          onClick={isSirenActive ? onStopSiren : onStartSiren}
          aria-pressed={isSirenActive}
          aria-label={isSirenActive ? 'आपतकालीन साइरन बन्द गर्नुहोस्' : 'आपतकालीन SOS साइरन बजाउनुहोस्'}
          style={{
            backgroundColor: isSirenActive ? '#ffffff' : '#ef4444',
            color: isSirenActive ? '#ef4444' : '#ffffff',
            border: 'none',
            width: '90px',
            height: '90px',
            borderRadius: '50%',
            fontWeight: 900,
            fontSize: '1rem',
            cursor: 'pointer',
            margin: '0 auto',
            boxShadow: '0 6px 20px rgba(239, 68, 68, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          <AlertOctagon size={28} />
          <span>{isSirenActive ? 'बन्द' : 'SOS'}</span>
        </button>
      </div>

      {/* 1-Tap Emergency Hotlines */}
      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.65rem' }}>
        📞 १-ट्याप आपतकालीन हटलाइनहरू (Direct Call):
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        {contacts.map((c) => (
          <div
            key={c.id}
            style={{
              backgroundColor: '#ffffff',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>{c.title}</div>
              <div style={{ fontSize: '0.75rem', color: '#475569' }}>{c.desc}</div>
              {c.person && <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '2px' }}>{c.person}</div>}
            </div>
            <a
              href={`tel:${c.number}`}
              aria-label={`${c.title} (${c.number}) मा कल गर्नुहोस्`}
              style={{
                backgroundColor: '#16a34a',
                color: '#fff',
                textDecoration: 'none',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Phone size={14} />
              <span>कल</span>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};

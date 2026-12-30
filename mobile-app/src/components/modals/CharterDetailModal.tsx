import React from 'react';
import { FileCheck2, Volume2 } from 'lucide-react';
import { BadapatraService } from '../../types';

export interface CharterDetailModalProps {
  service: BadapatraService | null;
  onClose: () => void;
  onSpeak: (text: string) => void;
  onApplySifarish: () => void;
}

export const CharterDetailModal: React.FC<CharterDetailModalProps> = ({
  service,
  onClose,
  onSpeak,
  onApplySifarish,
}) => {
  if (!service) return null;

  return (
    <div className="dt-mobile-modal-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={service.title}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#fff',
          borderRadius: '16px',
          maxWidth: '480px',
          width: '100%',
          maxHeight: '85vh',
          overflowY: 'auto',
          padding: '1.25rem',
          boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, backgroundColor: '#EBF3FA', color: '#0F4C81', padding: '3px 10px', borderRadius: '8px' }}>
              {service.category}
            </span>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0F4C81', margin: '6px 0 0 0' }}>
              {service.title}
            </h3>
          </div>
          <button
            type="button"
            aria-label="बन्द गर्नुहोस्"
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px', fontSize: '0.78rem', marginBottom: '0.85rem' }}>
          <div>दस्तुर: <strong style={{ color: '#E65100' }}>{service.price}</strong></div>
          <div>समय: <strong>{service.serviceTime}</strong></div>
          <div>शाखा: <strong>{service.provider}</strong></div>
          <div>जिम्मेवार: <strong>{service.official}</strong></div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
            📋 आवश्यक कागजात तथा प्रमाण:
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.5, backgroundColor: '#fffbeb', padding: '0.75rem', borderRadius: '8px', border: '1px solid #fde68a' }}>
            {service.document}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() =>
              onSpeak(
                `${service.title}। लाग्ने दस्तुर ${service.price}। लाग्ने समय ${service.serviceTime}। आवश्यक कागजात: ${service.document}`
              )
            }
            style={{
              flex: 1,
              backgroundColor: '#f1f5f9',
              color: '#0F4C81',
              border: '1px solid #cbd5e1',
              padding: '10px',
              borderRadius: '10px',
              fontWeight: 700,
              fontSize: '0.78rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Volume2 size={16} />
            <span>आवाजमा सुन्नुहोस्</span>
          </button>

          <button
            type="button"
            onClick={onApplySifarish}
            style={{
              flex: 1.2,
              background: 'linear-gradient(135deg, #E9A873 0%, #E68A48 100%)',
              color: '#fff',
              border: 'none',
              padding: '10px',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: '0 4px 12px rgba(230, 138, 72, 0.35)',
            }}
          >
            <FileCheck2 size={16} />
            <span>ई-सिफारिस भर्नुहोस्</span>
          </button>
        </div>
      </div>
    </div>
  );
};

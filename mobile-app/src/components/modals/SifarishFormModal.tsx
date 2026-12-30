import React from 'react';
import { Camera } from 'lucide-react';
import { SifarishTemplate } from '../../types';

export interface SifarishFormState {
  name: string;
  phone: string;
  ward: number;
  citizenshipNo: string;
  purpose: string;
}

export interface SifarishFormModalProps {
  template: SifarishTemplate | null;
  form: SifarishFormState;
  attachedDocName: string | null;
  onChangeForm: (next: SifarishFormState) => void;
  onClearAttachment: () => void;
  onOpenScanner: () => void;
  onClose: () => void;
  onSubmit: (appNo: string) => void;
}

export const SifarishFormModal: React.FC<SifarishFormModalProps> = ({
  template,
  form,
  attachedDocName,
  onChangeForm,
  onClearAttachment,
  onOpenScanner,
  onClose,
  onSubmit,
}) => {
  if (!template) return null;

  return (
    <div className="dt-mobile-modal-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${template.name} फारम`}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#fff',
          borderRadius: '16px',
          maxWidth: '480px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ fontSize: '1rem', fontWeight: 900, color: '#0f172a' }}>
            {template.name} फारम
          </div>
          <button
            type="button"
            aria-label="बन्द गर्नुहोस्"
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const appNo = `PPK-SIF-${form.ward}-${Math.floor(1000 + Math.random() * 9000)}`;
            onSubmit(appNo);
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
        >
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>आवेदकको पूरा नाम:</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => onChangeForm({ ...form, name: e.target.value })}
              style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>सम्पर्क मोबाइल नं.:</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => onChangeForm({ ...form, phone: e.target.value })}
              style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>नागरिकता नं. / जन्मदर्ता नं.:</label>
            <input
              type="text"
              required
              value={form.citizenshipNo}
              onChange={(e) => onChangeForm({ ...form, citizenshipNo: e.target.value })}
              style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>सिफारिसको प्रयोजन:</label>
            <input
              type="text"
              required
              value={form.purpose}
              onChange={(e) => onChangeForm({ ...form, purpose: e.target.value })}
              placeholder="उदा. उच्च शिक्षा, राहदानी, जग्गा खरिदबिक्री..."
              style={{ width: '100%', height: '38px', padding: '0 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 700 }}>प्रमाणित कागजात संलग्न गर्नुहोस्:</label>
            {attachedDocName ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #86efac',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  color: '#166534',
                  marginTop: '4px',
                }}
              >
                <span>✓ {attachedDocName}</span>
                <button
                  type="button"
                  onClick={onClearAttachment}
                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '0.75rem' }}
                >
                  हटाउनुहोस्
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenScanner}
                style={{
                  width: '100%',
                  height: '36px',
                  border: '1px dashed #0284c7',
                  backgroundColor: '#f0f9ff',
                  color: '#0284c7',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  marginTop: '4px',
                }}
              >
                <Camera size={14} />
                <span>कागजात स्क्यानरबाट छान्नुहोस् वा खिच्नुहोस्</span>
              </button>
            )}
          </div>

          <div style={{ backgroundColor: '#f8fafc', padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#475569' }}>
            दस्तुर: <strong>रु. {template.fee}</strong> • पेश गर्नुपर्ने कागजात: {template.requiredDocs.join(', ')}
          </div>

          <button
            type="submit"
            style={{
              backgroundColor: '#16a34a',
              color: '#fff',
              border: 'none',
              height: '40px',
              borderRadius: '8px',
              fontWeight: 800,
              fontSize: '0.85rem',
              cursor: 'pointer',
              marginTop: '0.35rem',
            }}
          >
            दरखास्त पेश गर्नुहोस्
          </button>
        </form>
      </div>
    </div>
  );
};

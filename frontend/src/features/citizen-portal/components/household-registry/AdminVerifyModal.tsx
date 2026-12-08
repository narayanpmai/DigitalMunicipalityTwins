import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';

interface AdminVerifyModalProps {
  house: HouseholdRecord;
  remarks: string;
  isPending: boolean;
  onRemarksChange: (val: string) => void;
  onClose: () => void;
  onDecision: (status: 'approved' | 'rejected') => void;
}

export const AdminVerifyModal: React.FC<AdminVerifyModalProps> = ({
  house,
  remarks,
  isPending,
  onRemarksChange,
  onClose,
  onDecision,
}) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1100,
      padding: '1rem',
    }}
    onClick={(e) => {
      if (e.target === e.currentTarget && !isPending) onClose();
    }}
  >
    <div
      style={{
        backgroundColor: '#2460B9',
        border: '1px solid #3B76CC',
        borderRadius: '12px',
        maxWidth: '600px',
        width: '100%',
        color: '#ffffff',
        boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
      }}
    >
      <div style={{ padding: '1.25rem', borderBottom: '1px solid #3B76CC', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={24} /> घरधुरी प्रमाणीकरण समीक्षा
        </h3>
        <button
          onClick={onClose}
          disabled={isPending}
          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
        >
          <X size={20} />
        </button>
      </div>

      <div style={{ padding: '1.25rem' }}>
        <div style={{ marginBottom: '1.5rem', backgroundColor: '#19478C', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '0.25rem' }}>म्याट्रिक्स घर नं: <strong style={{ color: '#fff' }}>{house.matrixHouseNo}</strong></div>
          <div style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '0.25rem' }}>घरमूली: <strong style={{ color: '#fff' }}>{house.householdName}</strong></div>
          <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>वडा नं: <strong style={{ color: '#fff' }}>{house.wardNumber}</strong></div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', fontSize: '0.9rem', color: '#cbd5e1', marginBottom: '0.5rem', fontWeight: 600 }}>
            प्रमाणीकरण टिप्पणी (Remarks) - ऐच्छिक
          </label>
          <textarea
            value={remarks}
            onChange={(e) => onRemarksChange(e.target.value)}
            placeholder="स्वीकृत वा अस्वीकृत गर्नुको कारण यहाँ लेख्नुहोस्..."
            rows={3}
            disabled={isPending}
            style={{
              width: '100%',
              backgroundColor: '#19478C',
              border: '1px solid #5B8EE0',
              color: '#ffffff',
              padding: '0.75rem',
              borderRadius: '6px',
              fontSize: '0.9rem',
              resize: 'vertical',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button
            onClick={() => onDecision('rejected')}
            disabled={isPending}
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              border: '1px solid #ef4444',
              padding: '0.6rem 1.25rem',
              borderRadius: '6px',
              fontWeight: 700,
              cursor: isPending ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem',
            }}
          >
            ❌ अस्वीकृत (Reject)
          </button>
          <button
            onClick={() => onDecision('approved')}
            disabled={isPending}
            style={{
              backgroundColor: '#10b981',
              color: '#ffffff',
              border: 'none',
              padding: '0.6rem 1.25rem',
              borderRadius: '6px',
              fontWeight: 700,
              cursor: isPending ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
            }}
          >
            ✅ स्वीकृत (Approve)
          </button>
        </div>
      </div>
    </div>
  </div>
);

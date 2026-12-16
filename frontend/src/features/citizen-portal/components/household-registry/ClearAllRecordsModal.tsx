import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { demographicsApi } from '../../../../api/demographics';

interface ClearAllRecordsModalProps {
  onClose: () => void;
}

/**
 * High-risk confirmation modal for wiping all existing household records before a clean import.
 */
export const ClearAllRecordsModal: React.FC<ClearAllRecordsModalProps> = ({ onClose }) => {
  const queryClient = useQueryClient();
  const [isClearing, setIsClearing] = useState(false);

  const handleClearAllRecords = async () => {
    setIsClearing(true);
    try {
      await demographicsApi.clearAllHouseholds();
      toast.success('सबै घरधुरी लगत सफलतापूर्वक हटाइयो। तालिका खाली भयो।');
      onClose();
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-summary'] });
    } catch (err: any) {
      toast.error(`त्रुटि: ${err.response?.data?.message || err.message || 'डाटा मेटाउन सकिएन'}`);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '1rem',
        backdropFilter: 'blur(4px)',
      }}
      onClick={() => !isClearing && onClose()}
    >
      <div
        style={{
          backgroundColor: '#2460B9',
          border: '1.5px solid #ef4444',
          borderRadius: '16px',
          maxWidth: '520px',
          width: '100%',
          padding: '1.75rem',
          color: '#ffffff',
          boxShadow: '0 25px 50px -12px rgba(239, 68, 68, 0.3)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: 'rgba(239, 68, 68, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={24} color="#ef4444" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f87171' }}>
              पुराना घरधुरी लगत हटाउने पुष्टि
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Dangerous Action (पूर्ण डाटा सफा गर्ने)
            </span>
          </div>
        </div>

        <p style={{ color: '#cbd5e1', fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 1rem 0' }}>
          के तपाईं पहिले अपलोड गरिएका सम्पूर्ण घरधुरी लगत मेटाउन चाहनुहुन्छ? यो कार्य गरेपछि पुराना गलत ढाँचाका रेकर्डहरू पूर्ण रूपमा हट्नेछन् र तपाईंले नयाँ आधिकारिक एक्सेल फाइल अपलोड गर्न सक्नुहुनेछ।
        </p>

        <div
          style={{
            backgroundColor: '#19478C',
            border: '1px solid #3B76CC',
            borderRadius: '8px',
            padding: '0.85rem',
            fontSize: '0.78rem',
            color: '#fca5a5',
            marginBottom: '1.5rem',
          }}
        >
          ⚠️ <strong>चेतावनी:</strong> यो कार्य गरेपछि पहिलेका रेकर्डहरू पुनः प्राप्त गर्न सकिँदैन।
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={isClearing}
            style={{
              padding: '0.55rem 1.25rem',
              backgroundColor: '#3B76CC',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            रद्द गर्नुहोस्
          </button>
          <button
            type="button"
            onClick={handleClearAllRecords}
            disabled={isClearing}
            style={{
              padding: '0.55rem 1.5rem',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: isClearing ? 'wait' : 'pointer',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <Trash2 size={16} />
            <span>{isClearing ? 'हटाइँदैछ...' : 'हो, सबै डाटा हटाउनुहोस्'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

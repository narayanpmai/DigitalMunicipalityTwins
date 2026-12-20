import React from 'react';
import { PalikaNotification } from '../../types';

export interface NotificationsDrawerProps {
  isOpen: boolean;
  notifications: PalikaNotification[];
  onClose: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  notifications,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        zIndex: 'var(--dt-z-modal, 800)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="पालिका सूचना तथा सतर्कता"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '85%',
          maxWidth: '380px',
          backgroundColor: '#fff',
          height: '100%',
          padding: '1.25rem',
          overflowY: 'auto',
          boxShadow: '-4px 0 25px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ fontSize: '1rem', fontWeight: 900, color: '#0f172a' }}>
            📢 पालिका सूचना तथा सतर्कता
          </div>
          <button
            type="button"
            aria-label="सूचना बन्द गर्नुहोस्"
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              style={{
                padding: '0.85rem',
                borderRadius: '10px',
                backgroundColor: n.level === 'urgent' ? '#fff1f2' : '#f8fafc',
                border: `1px solid ${n.level === 'urgent' ? '#fecdd3' : '#e2e8f0'}`,
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: n.level === 'urgent' ? '#e11d48' : '#0f172a' }}>
                {n.title}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#475569', margin: '2px 0 4px 0' }}>{n.date}</div>
              <div style={{ fontSize: '0.75rem', color: '#334155', lineHeight: 1.4 }}>{n.summary}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

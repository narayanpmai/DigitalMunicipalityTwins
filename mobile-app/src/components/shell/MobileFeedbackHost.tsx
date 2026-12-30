import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import {
  subscribeMobileToast,
  subscribeMobileConfirm,
  type MobileToastItem,
  type MobileConfirmOptions,
} from '../../utils/mobileFeedback';

interface PendingConfirm extends MobileConfirmOptions {
  resolve: (ok: boolean) => void;
}

const TOAST_STYLES: Record<MobileToastItem['type'], { bg: string; border: string; text: string; icon: React.ReactNode }> = {
  success: {
    bg: '#ecfdf5',
    border: '#6ee7b7',
    text: '#065f46',
    icon: <CheckCircle2 size={18} color="#059669" style={{ flexShrink: 0 }} />,
  },
  warning: {
    bg: '#fffbeb',
    border: '#fcd34d',
    text: '#92400e',
    icon: <AlertTriangle size={18} color="#d97706" style={{ flexShrink: 0 }} />,
  },
  error: {
    bg: '#fef2f2',
    border: '#fca5a5',
    text: '#991b1b',
    icon: <XCircle size={18} color="#dc2626" style={{ flexShrink: 0 }} />,
  },
  info: {
    bg: '#eff6ff',
    border: '#93c5fd',
    text: '#1e3a8a',
    icon: <Info size={18} color="#2563eb" style={{ flexShrink: 0 }} />,
  },
};

export const MobileFeedbackHost: React.FC = () => {
  const [toasts, setToasts] = useState<MobileToastItem[]>([]);
  const [confirmReq, setConfirmReq] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    const unsubToast = subscribeMobileToast((item) => {
      setToasts((prev) => [...prev.slice(-2), item]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 3400);
    });

    const unsubConfirm = subscribeMobileConfirm((req) => {
      setConfirmReq((prev) => {
        if (prev) prev.resolve(false);
        return req;
      });
    });

    return () => {
      unsubToast();
      unsubConfirm();
    };
  }, []);

  useEffect(() => {
    if (!confirmReq) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        confirmReq.resolve(false);
        setConfirmReq(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmReq]);

  const handleConfirmClose = (ok: boolean) => {
    if (!confirmReq) return;
    confirmReq.resolve(ok);
    setConfirmReq(null);
  };

  return (
    <>
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: 'fixed',
            top: 'calc(12px + var(--dt-safe-top, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1400,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            width: 'min(92vw, 400px)',
            pointerEvents: 'none',
          }}
        >
          {toasts.map((toast) => {
            const st = TOAST_STYLES[toast.type];
            return (
              <div
                key={toast.id}
                role="status"
                style={{
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  backgroundColor: st.bg,
                  color: st.text,
                  border: `1px solid ${st.border}`,
                  borderRadius: '12px',
                  padding: '11px 12px',
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  lineHeight: 1.35,
                }}
              >
                {st.icon}
                <span style={{ flex: 1 }}>{toast.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  aria-label="सूचना बन्द गर्नुहोस्"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: st.text,
                    cursor: 'pointer',
                    padding: '4px',
                    minWidth: '28px',
                    minHeight: '28px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {confirmReq && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dt-mobile-confirm-title"
          onClick={() => handleConfirmClose(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1500,
            backgroundColor: 'rgba(15, 23, 42, 0.58)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(92vw, 360px)',
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '20px',
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.25)',
              border: '1px solid #e2e8f0',
            }}
          >
            <h3
              id="dt-mobile-confirm-title"
              style={{
                margin: '0 0 8px',
                fontSize: '1.02rem',
                fontWeight: 800,
                color: '#0f172a',
              }}
            >
              {confirmReq.title || 'पुष्टि गर्नुहोस्'}
            </h3>
            <p
              style={{
                margin: '0 0 18px',
                fontSize: '0.88rem',
                lineHeight: 1.5,
                color: '#334155',
              }}
            >
              {confirmReq.message}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                style={{
                  minHeight: '44px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  color: '#334155',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {confirmReq.cancelLabel || 'रद्द गर्नुहोस्'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                style={{
                  minHeight: '44px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: confirmReq.danger ? '#dc2626' : '#a81c3c',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {confirmReq.confirmLabel || 'हो, निश्चित छ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

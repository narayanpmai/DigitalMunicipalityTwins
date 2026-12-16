import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

export type ConfirmTone = 'danger' | 'warning' | 'primary';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: ConfirmTone;
}

interface ConfirmDialogProps extends ConfirmOptions {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const TONE_STYLES: Record<ConfirmTone, { iconBg: string; iconColor: string; btnBg: string; btnHover: string }> = {
  danger: {
    iconBg: '#fee2e2',
    iconColor: '#dc2626',
    btnBg: '#dc2626',
    btnHover: '#b91c1c',
  },
  warning: {
    iconBg: '#fef3c7',
    iconColor: '#d97706',
    btnBg: '#d97706',
    btnHover: '#b45309',
  },
  primary: {
    iconBg: '#dbeafe',
    iconColor: '#1d4ed8',
    btnBg: '#0f4c81',
    btnHover: '#1e3a8a',
  },
};

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title = 'कार्य पुष्टि गर्नुहोस्',
  message,
  confirmText = 'पुष्टि गर्नुहोस्',
  cancelText = 'रद्द गर्नुहोस्',
  tone = 'warning',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const palette = TONE_STYLES[tone];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dt-confirm-title"
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '0.75rem',
            padding: '1.25rem 1.25rem 0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: palette.iconBg,
                color: palette.iconColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {tone === 'primary' ? <HelpCircle size={22} /> : <AlertTriangle size={22} />}
            </div>
            <h3
              id="dt-confirm-title"
              style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="बन्द गर्नुहोस्"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            padding: '0 1.25rem 1.25rem',
            fontSize: '0.9rem',
            lineHeight: 1.6,
            color: '#475569',
            whiteSpace: 'pre-line',
          }}
        >
          {message}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.6rem',
            padding: '0.85rem 1.25rem',
            backgroundColor: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            className="dt-btn dt-btn-outline"
            style={{ fontSize: '0.85rem', padding: '0.45rem 1rem' }}
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              padding: '0.45rem 1.1rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: palette.btnBg,
              color: '#ffffff',
              cursor: 'pointer',
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Promise-based confirmation modal hook replacing blocking window.confirm().
 */
export function useConfirm() {
  const [state, setState] = useState<(ConfirmOptions & { isOpen: boolean }) | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((options: ConfirmOptions | string): Promise<boolean> => {
    const opts: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setState({ ...opts, isOpen: true });
    });
  }, []);

  const handleClose = useCallback((accepted: boolean) => {
    setState(null);
    if (resolverRef.current) {
      resolverRef.current(accepted);
      resolverRef.current = null;
    }
  }, []);

  const confirmModal = state ? (
    <ConfirmDialog
      isOpen={state.isOpen}
      title={state.title}
      message={state.message}
      confirmText={state.confirmText}
      cancelText={state.cancelText}
      tone={state.tone}
      onConfirm={() => handleClose(true)}
      onCancel={() => handleClose(false)}
    />
  ) : null;

  return { confirm, confirmModal };
}

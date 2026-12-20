import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import './primitives.css';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  side?: 'left' | 'right';
  size?: 'md' | 'lg';
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  side = 'right',
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  footer,
  children,
  className = '',
}) => {
  const titleId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    drawerRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      prevFocused?.focus?.();
    };
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={`dt-drawer-backdrop dt-drawer-backdrop--${side}`}
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`dt-drawer ${size === 'lg' ? 'dt-drawer--lg' : ''} ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dt-drawer__header">
          <div className="dt-modal__title-wrap">
            {icon && <div className="dt-modal__icon">{icon}</div>}
            <div>
              {title && (
                <h3 id={titleId} className="dt-modal__title">
                  {title}
                </h3>
              )}
              {subtitle && <p className="dt-modal__subtitle">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            className="dt-modal__close"
            onClick={onClose}
            aria-label="बन्द गर्नुहोस्"
          >
            <X size={18} />
          </button>
        </div>

        <div className="dt-drawer__body">{children}</div>

        {footer && <div className="dt-drawer__footer">{footer}</div>}
      </div>
    </div>
  );
};

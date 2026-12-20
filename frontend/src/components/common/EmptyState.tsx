import React from 'react';
import { Inbox } from 'lucide-react';
import './primitives.css';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`dt-empty-state ${compact ? 'dt-empty-state--compact' : ''} ${className}`.trim()}
    >
      <div className="dt-empty-state__icon" aria-hidden="true">
        {icon || <Inbox size={24} />}
      </div>
      <h4 className="dt-empty-state__title">{title}</h4>
      {description && <p className="dt-empty-state__desc">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          className="dt-empty-state__btn"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

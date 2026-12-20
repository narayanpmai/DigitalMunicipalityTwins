import React from 'react';
import './primitives.css';

export type StatusBadgeTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'primary'
  | 'neutral';

export interface StatusBadgeProps {
  tone?: StatusBadgeTone;
  label: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'neutral',
  label,
  size = 'md',
  dot = false,
  icon,
  className = '',
}) => {
  return (
    <span className={`dt-badge dt-badge--${size} dt-badge--${tone} ${className}`.trim()}>
      {dot && <span className="dt-badge__dot" aria-hidden="true" />}
      {icon && <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span>}
      <span>{label}</span>
    </span>
  );
};

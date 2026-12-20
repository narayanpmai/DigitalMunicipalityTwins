import React from 'react';
import './primitives.css';

export type SkeletonVariant = 'text' | 'card' | 'table' | 'circle';

export interface SkeletonLoaderProps {
  variant?: SkeletonVariant;
  lines?: number;
  rows?: number;
  columns?: number;
  width?: string | number;
  height?: string | number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  lines = 3,
  rows = 5,
  columns = 4,
  width,
  height,
  className = '',
}) => {
  if (variant === 'circle') {
    const size = width || height || '44px';
    return (
      <span
        aria-busy="true"
        aria-label="लोड हुँदैछ"
        className={`dt-skeleton ${className}`.trim()}
        style={{ width: size, height: size, borderRadius: '9999px' }}
      />
    );
  }

  if (variant === 'card') {
    return (
      <div aria-busy="true" aria-label="लोड हुँदैछ" className={`dt-skeleton-card ${className}`.trim()}>
        <span className="dt-skeleton" style={{ width: '42%', height: '16px' }} />
        <span className="dt-skeleton" style={{ width: '92%', height: '12px' }} />
        <span className="dt-skeleton" style={{ width: '74%', height: '12px' }} />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div aria-busy="true" aria-label="तालिका लोड हुँदैछ" className={`dt-skeleton-stack ${className}`.trim()} style={{ padding: '1rem' }}>
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap: '0.75rem',
            }}
          >
            {Array.from({ length: columns }).map((__, cIdx) => (
              <span
                key={cIdx}
                className="dt-skeleton"
                style={{ height: '16px', width: cIdx === 0 ? '85%' : '100%' }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div aria-busy="true" aria-label="लोड हुँदैछ" className={`dt-skeleton-stack ${className}`.trim()}>
      {Array.from({ length: lines }).map((_, idx) => (
        <span
          key={idx}
          className="dt-skeleton"
          style={{
            width: width || (idx === lines - 1 && lines > 1 ? '68%' : '100%'),
            height: height || '14px',
          }}
        />
      ))}
    </div>
  );
};

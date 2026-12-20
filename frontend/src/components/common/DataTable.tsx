import React from 'react';
import { EmptyState } from './EmptyState';
import { SkeletonLoader } from './SkeletonLoader';
import { useVirtualWindow } from '../../hooks/useVirtualWindow';
import './primitives.css';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  mobileLabel?: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  render?: (row: T, index: number) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey?: (row: T, index: number) => string | number;
  onRowClick?: (row: T, index: number) => void;
  loading?: boolean;
  skeletonRows?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  stickyHeader?: boolean;
  mobileCards?: boolean;
  /** Optional vertical row virtualization for large tables (ward/household datasets). */
  virtualized?: boolean | { maxHeight?: number; rowHeight?: number; overscan?: number };
  caption?: string;
  footer?: React.ReactNode;
  className?: string;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  rowKey,
  onRowClick,
  loading = false,
  skeletonRows = 5,
  emptyTitle = 'कुनै विवरण फेला परेन',
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,
  stickyHeader = false,
  mobileCards = false,
  virtualized = false,
  caption,
  footer,
  className = '',
}: DataTableProps<T>) {
  const virtConfig = typeof virtualized === 'object' ? virtualized : {};
  const maxHeight = virtConfig.maxHeight ?? 560;
  const rowHeight = virtConfig.rowHeight ?? 48;
  const overscan = virtConfig.overscan ?? 8;

  const vw = useVirtualWindow<HTMLDivElement>({
    itemCount: data?.length ?? 0,
    estimateRowHeight: rowHeight,
    overscan,
    enabled: Boolean(virtualized),
    defaultContainerHeight: maxHeight,
  });

  if (loading) {
    return (
      <div className={`dt-table-card ${className}`.trim()}>
        <SkeletonLoader variant="table" rows={skeletonRows} columns={Math.max(columns.length, 3)} />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
        className={className}
      />
    );
  }

  const getKey = (row: T, idx: number): string | number => {
    if (rowKey) return rowKey(row, idx);
    if (row && (row.id !== undefined || row._id !== undefined)) {
      return row.id ?? row._id;
    }
    return idx;
  };

  const visibleData = vw.isVirtualized ? data.slice(vw.startIndex, vw.endIndex) : data;
  const effectiveSticky = stickyHeader || vw.isVirtualized;

  return (
    <div className={`dt-table-card ${className}`.trim()}>
      <div
        ref={vw.scrollRef}
        onScroll={vw.onScroll}
        className="dt-table-wrap"
        style={vw.isVirtualized ? { maxHeight: `${maxHeight}px`, overflowY: 'auto' } : undefined}
      >
        <table
          className={`dt-table ${effectiveSticky ? 'dt-table--sticky' : ''} ${
            mobileCards ? 'dt-table--mobile-cards' : ''
          }`.trim()}
        >
          {caption && (
            <caption
              style={{
                position: 'absolute',
                width: '1px',
                height: '1px',
                overflow: 'hidden',
                clip: 'rect(0 0 0 0)',
                whiteSpace: 'nowrap',
              }}
            >
              {caption}
            </caption>
          )}
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={{
                    textAlign: col.align || 'left',
                    width: col.width,
                  }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vw.isVirtualized && vw.topSpacerHeight > 0 && (
              <tr aria-hidden="true" className="dt-virtual-spacer">
                <td colSpan={columns.length} style={{ height: `${vw.topSpacerHeight}px`, padding: 0, border: 0 }} />
              </tr>
            )}
            {visibleData.map((row, localIdx) => {
              const rowIndex = vw.startIndex + localIdx;
              const clickable = Boolean(onRowClick);
              return (
                <tr
                  key={getKey(row, rowIndex)}
                  className={clickable ? 'dt-table__row--clickable' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onClick={clickable ? () => onRowClick?.(row, rowIndex) : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick?.(row, rowIndex);
                          }
                        }
                      : undefined
                  }
                >
                  {columns.map((col) => {
                    const label =
                      col.mobileLabel ||
                      (typeof col.header === 'string' ? col.header : col.key);
                    const cellContent = col.render ? col.render(row, rowIndex) : row[col.key];
                    return (
                      <td
                        key={col.key}
                        data-label={label}
                        style={{ textAlign: col.align || 'left' }}
                      >
                        {cellContent ?? '—'}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {vw.isVirtualized && vw.bottomSpacerHeight > 0 && (
              <tr aria-hidden="true" className="dt-virtual-spacer">
                <td colSpan={columns.length} style={{ height: `${vw.bottomSpacerHeight}px`, padding: 0, border: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  );
}

import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  alwaysShow?: boolean;
}

const toNepaliDigits = (num: number): string =>
  String(num).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)] || d);

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  startIndex,
  endIndex,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 15, 20, 30, 50, 100],
  alwaysShow = false,
}) => {
  if (totalItems === 0) return null;
  if (!alwaysShow && totalItems <= 15 && totalPages <= 1) return null;

  const getPageNumbers = (): Array<number | 'ellipsis'> => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | 'ellipsis'> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    if (start > 2) pages.push('ellipsis');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < totalPages - 1) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  };

  const navBtnStyle = (disabled: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '3px',
    minWidth: '32px',
    height: '32px',
    padding: '0 8px',
    borderRadius: '7px',
    border: '1px solid #CBD5E1',
    background: disabled ? '#F8FAFC' : '#FFFFFF',
    color: disabled ? '#94A3B8' : '#1E293B',
    fontSize: '12.5px',
    fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
  });

  return (
    <div
      className="no-print"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 16px',
        background: '#F8FAFC',
        borderTop: '1px solid #E2E8F0',
        fontFamily: "'Noto Sans Devanagari', 'Mukta', 'Inter', sans-serif",
      }}
    >
      {/* Left: Summary & A4 Page Size Selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '12.5px', color: '#334155', fontWeight: 600 }}>
        <span>
          जम्मा <strong style={{ color: '#0F172A' }}>{toNepaliDigits(totalItems)}</strong> मध्ये{' '}
          <strong style={{ color: '#19478C' }}>
            {toNepaliDigits(startIndex + 1)}–{toNepaliDigits(endIndex)}
          </strong>{' '}
          देखाइएको
        </span>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>प्रति पृष्ठ:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            style={{
              padding: '4px 8px',
              borderRadius: '7px',
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              color: '#0F172A',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {toNepaliDigits(opt)} {opt === 20 ? '(१ A4 पृष्ठ)' : ''}
              </option>
            ))}
            <option value={0}>सबै ({toNepaliDigits(totalItems)})</option>
          </select>
        </label>
      </div>

      {/* Right: Page Buttons */}
      {totalPages > 1 && pageSize > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(1)}
            title="पहिलो पृष्ठ"
            style={navBtnStyle(currentPage === 1)}
          >
            <ChevronsLeft size={14} />
          </button>
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
            style={navBtnStyle(currentPage === 1)}
          >
            <ChevronLeft size={14} /> अघिल्लो
          </button>

          {getPageNumbers().map((p, idx) =>
            p === 'ellipsis' ? (
              <span key={`el-${idx}`} style={{ padding: '0 4px', color: '#64748B', fontWeight: 700 }}>
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                style={{
                  minWidth: '32px',
                  height: '32px',
                  padding: '0 8px',
                  borderRadius: '7px',
                  border: p === currentPage ? '1px solid #19478C' : '1px solid #CBD5E1',
                  background: p === currentPage ? '#2460B9' : '#FFFFFF',
                  color: p === currentPage ? '#FFFFFF' : '#1E293B',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {toNepaliDigits(p)}
              </button>
            )
          )}

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            style={navBtnStyle(currentPage === totalPages)}
          >
            अर्को <ChevronRight size={14} />
          </button>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(totalPages)}
            title="अन्तिम पृष्ठ"
            style={navBtnStyle(currentPage === totalPages)}
          >
            <ChevronsRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

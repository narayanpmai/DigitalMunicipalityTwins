import { useEffect, useMemo, useState } from 'react';

export const DEFAULT_A4_PAGE_SIZE = 20;

export interface PaginationResult<T> {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  paginatedItems: T[];
}

/**
 * Reusable client-side pagination hook defaulting to 20 rows (standard A4 printable page density).
 * Pass `resetKey` (e.g., search/filter string) to automatically jump back to page 1 when filters change.
 */
export function usePagination<T>(
  items: T[],
  initialPageSize: number = DEFAULT_A4_PAGE_SIZE,
  resetKey?: string | number
): PaginationResult<T> {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(initialPageSize);

  const totalItems = items.length;
  const effectiveSize = pageSize <= 0 ? Math.max(1, totalItems) : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectiveSize));

  useEffect(() => {
    setCurrentPage(1);
  }, [resetKey]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * effectiveSize;
  const endIndex = Math.min(totalItems, startIndex + effectiveSize);

  const paginatedItems = useMemo(() => {
    if (pageSize <= 0) return items;
    return items.slice(startIndex, endIndex);
  }, [items, pageSize, startIndex, endIndex]);

  return {
    currentPage: safePage,
    setCurrentPage: (p: number) => setCurrentPage(Math.min(Math.max(1, p), totalPages)),
    pageSize,
    setPageSize: (sz: number) => {
      setPageSize(sz);
      setCurrentPage(1);
    },
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    paginatedItems,
  };
}

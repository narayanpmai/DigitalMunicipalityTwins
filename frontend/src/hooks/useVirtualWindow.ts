import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseVirtualWindowOptions {
  itemCount: number;
  estimateRowHeight: number;
  overscan?: number;
  enabled?: boolean;
  defaultContainerHeight?: number;
}

export interface VirtualWindowState<T extends HTMLElement = HTMLDivElement> {
  scrollRef: React.RefObject<T | null>;
  onScroll: () => void;
  startIndex: number;
  endIndex: number;
  topSpacerHeight: number;
  bottomSpacerHeight: number;
  totalHeight: number;
  isVirtualized: boolean;
}

/**
 * Lightweight zero-dependency vertical windowing hook for large ward/household tables and lists.
 * Automatically degrades cleanly when `enabled` is false or itemCount is small.
 */
export function useVirtualWindow<T extends HTMLElement = HTMLDivElement>({
  itemCount,
  estimateRowHeight,
  overscan = 8,
  enabled = true,
  defaultContainerHeight = 560,
}: UseVirtualWindowOptions): VirtualWindowState<T> {
  const scrollRef = useRef<T | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(defaultContainerHeight);

  const isVirtualized = enabled && itemCount > overscan * 2 + 12;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !isVirtualized) return;

    const measure = () => {
      if (el.clientHeight > 0) {
        setViewportHeight(el.clientHeight);
      }
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [isVirtualized]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    setScrollTop(0);
  }, [itemCount]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    },
    [],
  );

  const onScroll = useCallback(() => {
    if (!isVirtualized || !scrollRef.current) return;
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (scrollRef.current) {
        setScrollTop(scrollRef.current.scrollTop);
      }
    });
  }, [isVirtualized]);

  const safeRowHeight = Math.max(24, estimateRowHeight);
  const totalHeight = itemCount * safeRowHeight;

  if (!isVirtualized || itemCount === 0) {
    return {
      scrollRef,
      onScroll,
      startIndex: 0,
      endIndex: itemCount,
      topSpacerHeight: 0,
      bottomSpacerHeight: 0,
      totalHeight,
      isVirtualized: false,
    };
  }

  const rawStart = Math.floor(scrollTop / safeRowHeight);
  const visibleCount = Math.ceil(viewportHeight / safeRowHeight);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(itemCount, rawStart + visibleCount + overscan);
  const topSpacerHeight = startIndex * safeRowHeight;
  const bottomSpacerHeight = Math.max(0, (itemCount - endIndex) * safeRowHeight);

  return {
    scrollRef,
    onScroll,
    startIndex,
    endIndex,
    topSpacerHeight,
    bottomSpacerHeight,
    totalHeight,
    isVirtualized: true,
  };
}

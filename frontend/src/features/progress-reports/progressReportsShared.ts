import type React from 'react';
import { toNepaliDigits } from '../../utils/nepaliCalendar';

export type ActiveTabType = 'forms' | 'best_practices' | 'kpis' | 'generator' | 'before_after';

export const npNum = (val: number | string | null | undefined): string => {
  if (val === null || val === undefined || val === '') return '०';
  if (typeof val === 'number') {
    return toNepaliDigits(val.toLocaleString('en-IN'));
  }
  return toNepaliDigits(val);
};

export const npText = (val: string | number | null | undefined): string => {
  if (val === null || val === undefined) return '';
  return toNepaliDigits(String(val));
};

export const cardSurface: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

export const CONDITION_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  excellent: { label: 'उत्कृष्ट', bg: '#DCFCE7', text: '#166534' },
  good: { label: 'राम्रो / चालु', bg: '#E0F2FE', text: '#0369A1' },
  fair: { label: 'सामान्य / प्रगतिमा', bg: '#FEF3C7', text: '#92400E' },
  needs_repair: { label: 'सुधार आवश्यक', bg: '#FEE2E2', text: '#991B1B' },
  abandoned: { label: 'निष्क्रिय', bg: '#F1F5F9', text: '#475569' },
};

export const formatNprShort = (amount: number): string => {
  const val = Number(amount || 0);
  if (val <= 0) return 'रु. ०';
  if (val >= 10000000) return `रु. ${toNepaliDigits((val / 10000000).toFixed(2))} करोड`;
  if (val >= 100000) return `रु. ${toNepaliDigits((val / 100000).toFixed(2))} लाख`;
  return `रु. ${toNepaliDigits(val.toLocaleString('en-IN'))}`;
};

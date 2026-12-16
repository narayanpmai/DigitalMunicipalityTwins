import type React from 'react';
import type { ActionPlanItem } from '../../api/actionPlans';

export const NEPALI_MONTHS = [
  'साउन',
  'भदौ',
  'असोज',
  'कात्तिक',
  'मङ्सिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
  'वैशाख',
  'जेठ',
  'असार',
];

export const FISCAL_MONTHS_OFFICIAL = [
  { num: 1, label: 'श्रावण' },
  { num: 2, label: 'भदौ' },
  { num: 3, label: 'आश्विन' },
  { num: 4, label: 'कार्तिक' },
  { num: 5, label: 'मंसिर' },
  { num: 6, label: 'पौष' },
  { num: 7, label: 'माघ' },
  { num: 8, label: 'फागुन' },
  { num: 9, label: 'चैत' },
  { num: 10, label: 'वैशाख' },
  { num: 11, label: 'जेष्ठ' },
  { num: 12, label: 'आषाढ' },
];

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export const toNepaliNum = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

export const PROCUREMENT_METHOD_LABELS: Record<string, string> = {
  ncb: 'खुला बोलपत्र (NCB)',
  sq: 'सिलबन्दी दरभाउपत्र (SQ)',
  direct: 'सोझै खरिद (Direct)',
  users_committee: 'उपभोक्ता समिति',
  consulting: 'परामर्श सेवा (EOI/RFP)',
};

export const cardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

export const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.84rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

export const labelStyle: React.CSSProperties = {
  fontSize: '0.76rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

export const formatNpr = (amt: number): string => {
  const v = Number(amt || 0);
  if (v >= 10000000) return `रु. ${(v / 10000000).toFixed(2)} करोड`;
  if (v >= 100000) return `रु. ${(v / 100000).toFixed(2)} लाख`;
  return `रु. ${v.toLocaleString()}`;
};

export const formatBudgetAmt = (amt: number): string => {
  const v = Number(amt || 0);
  if (!v) return '-';
  return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const getEffectiveScheduleMonths = (p: ActionPlanItem): number[] => {
  if (p.isHeading) return [];
  if (Array.isArray(p.scheduleMonths) && p.scheduleMonths.length > 0) {
    return p.scheduleMonths;
  }
  const derived: number[] = [];
  if (Number(p.q1FinancialTarget || 0) > 0 || Number(p.q1PhysicalTarget || 0) > 0) derived.push(1, 2, 3);
  if (Number(p.q2FinancialTarget || 0) > 0 || Number(p.q2PhysicalTarget || 0) > 0) derived.push(4, 5, 6);
  if (Number(p.q3FinancialTarget || 0) > 0 || Number(p.q3PhysicalTarget || 0) > 0) derived.push(7, 8, 9);
  if (Number(p.q4FinancialTarget || 0) > 0 || Number(p.q4PhysicalTarget || 0) > 0) derived.push(10, 11, 12);
  if (derived.length > 0 && derived.length < 12) return derived;
  const qf = (p.quarterFocus || '').toUpperCase();
  if (qf === 'Q1') return [1, 2, 3];
  if (qf === 'Q2') return [4, 5, 6];
  if (qf === 'Q3') return [7, 8, 9];
  if (qf === 'Q4') return [10, 11, 12];
  return [];
};

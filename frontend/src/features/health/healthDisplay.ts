/**
 * Shared display helpers for the Health / HIMS module.
 * Kept free of hard-coded municipality names so the module renders correctly
 * for every tenant configured in PostgreSQL.
 */

export const MONTHS_NEPALI = [
  'बैशाख', 'जेठ', 'असार', 'श्रावण', 'भाद्र', 'असोज',
  'कार्तिक', 'मंसिर', 'पौष', 'माघ', 'फाल्गुन', 'चैत',
];

export const toNepaliNumber = (num: number | string | undefined | null): string => {
  if (num === undefined || num === null || num === '') return '-';
  const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(num).replace(/[0-9]/g, (d) => nepaliDigits[parseInt(d, 10)]);
};

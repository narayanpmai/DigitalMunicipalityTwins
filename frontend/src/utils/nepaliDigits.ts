/**
 * Devanagari / Nepali Digits Formatter (lightweight shared utility so callers do not bundle DashboardOverview).
 */
export const toNepaliDigits = (val: number | string | undefined | null): string => {
  if (val === undefined || val === null) return '०';
  const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const formatted = typeof val === 'number'
    ? val.toLocaleString('en-IN')
    : String(val);
  return formatted.replace(/[0-9]/g, (d) => nepaliDigits[parseInt(d, 10)] ?? d);
};

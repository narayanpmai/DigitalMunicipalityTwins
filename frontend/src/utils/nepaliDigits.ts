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

/**
 * Convert Devanagari digits to ASCII and build a dialable `tel:` URI value.
 */
export const toTelHref = (phone?: string | null, fallback = '9749326606'): string => {
  const raw = (phone || '').trim() || fallback;
  const ascii = raw.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  const cleaned = ascii.replace(/[\s()-]/g, '');
  return cleaned || fallback;
};

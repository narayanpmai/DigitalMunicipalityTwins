export const toNepaliNumber = (num: number | string | undefined | null): string => {
  if (num === undefined || num === null || num === '') return '-';
  const nepaliDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(num).replace(/[0-9]/g, (d) => nepaliDigits[parseInt(d, 10)]);
};

export const WARD_NAMES: Record<number, string> = {
  1: 'बासखर्क',
  2: 'बरुवा',
  3: 'भोताङ',
  4: 'थाङपालकोट / मानेखर्क',
  5: 'गुन्सा',
  6: 'थाङपालधाप',
  7: 'भोटेनाम्लाङ / तिपेनी',
  8: 'लाँगर्चे',
};

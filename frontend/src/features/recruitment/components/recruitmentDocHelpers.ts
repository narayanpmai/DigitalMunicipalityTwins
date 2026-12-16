import { adToBs, bsToAd, toEnglishDigits, toNepaliDigits } from '../../../utils/nepaliCalendar';

/**
 * Formats an exam schedule string into bilingual BS and AD representations.
 */
export function getExamDateTimeDetails(app: any, vac: any): { bs: string; ad: string } {
  const rawDate = (vac?.examDateBs || vac?.exam_date_bs || app?.examDateTime || app?.exam_date_time || '').trim();
  if (!rawDate) {
    return { bs: '', ad: '' };
  }
  const western = toEnglishDigits(rawDate);
  const dateMatch = western.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);

  let adDateStr = '';
  if (dateMatch) {
    try {
      adDateStr = bsToAd(parseInt(dateMatch[1], 10), parseInt(dateMatch[2], 10), parseInt(dateMatch[3], 10));
    } catch {
      adDateStr = '';
    }
  }

  let timeAd = '';
  const timeMatch = western.match(/(\d{1,2}):(\d{2})/);
  if (rawDate.includes('बिहान') || rawDate.includes('विहान')) {
    timeAd = timeMatch ? `${timeMatch[1]}:${timeMatch[2]} AM` : '10:00 AM';
  } else if (
    rawDate.includes('दिउँसो') ||
    rawDate.includes('दिउसो') ||
    rawDate.includes('अपराह्न') ||
    rawDate.includes('साँझ')
  ) {
    timeAd = timeMatch ? `${timeMatch[1]}:${timeMatch[2]} PM` : '01:00 PM';
  } else if (timeMatch) {
    const hr = parseInt(timeMatch[1], 10);
    timeAd = `${timeMatch[1]}:${timeMatch[2]} ${hr >= 12 ? 'PM' : 'AM'}`;
  }

  return {
    bs: rawDate,
    ad: adDateStr ? `${adDateStr} ${timeAd}`.trim() : '',
  };
}

/**
 * Formats a date ISO string (or today) into Nepali BS and AD strings for official letters.
 */
export function getDynamicDocDates(dateSource?: string): { dateBs: string; dateAd: string } {
  try {
    const todayIso = new Date().toISOString().split('T')[0];
    const rawDate = dateSource ? dateSource.split('T')[0] : todayIso;
    const bsStr = adToBs(rawDate);
    const formattedBs = bsStr
      ? toNepaliDigits(bsStr.replace(/-/g, '/'))
      : toNepaliDigits(adToBs(todayIso).replace(/-/g, '/'));
    return {
      dateBs: formattedBs,
      dateAd: rawDate,
    };
  } catch {
    const fallbackAd = new Date().toISOString().split('T')[0];
    return {
      dateBs: '२०८३/०८/११',
      dateAd: fallbackAd,
    };
  }
}

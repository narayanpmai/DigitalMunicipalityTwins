import { adToBs, toNepaliDigits } from '../../utils/nepaliCalendar';

export const getInitialTodayBs = (): string => {
  try {
    const todayAd = new Date().toISOString().split('T')[0];
    const bsStr = adToBs(todayAd);
    if (bsStr) {
      return toNepaliDigits(bsStr);
    }
  } catch {
    // fallback
  }
  return '२०८१-०५-२०';
};

export const formatNepaliTime = (val?: string | Date | null): string => {
  if (!val) {
    return new Date().toLocaleTimeString('ne-NP', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  if (val instanceof Date) {
    return val.toLocaleTimeString('ne-NP', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  const str = String(val)
    .trim()
    .replace(/(\bAM\b|am)/gi, 'पूर्वाह्न')
    .replace(/(\bPM\b|pm)/gi, 'अपराह्न');
  return toNepaliDigits(str);
};

export const getCurrentTimeStr = (): string => {
  return new Date().toLocaleTimeString('ne-NP', { hour: '2-digit', minute: '2-digit', hour12: true });
};

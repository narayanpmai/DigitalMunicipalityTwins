import { useMemo } from 'react';
import { useTenant } from '../context/TenantContext';
import { getTenantId } from '../api/client';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNepaliNum = (v: number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

let _cachedWardCount: number | null = null;

export function setActiveTenantWardCount(count: number | undefined | null): void {
  const n = Number(count);
  if (Number.isFinite(n) && n >= 1 && n <= 50) {
    _cachedWardCount = Math.floor(n);
  }
}

export function getActiveTenantWardCount(fallbackCount = 8): number {
  if (_cachedWardCount !== null) return _cachedWardCount;
  if (typeof localStorage !== 'undefined') {
    try {
      const tid = getTenantId();
      const raw = localStorage.getItem(`palika_settings_${tid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        const n = Number(parsed?.total_wards);
        if (Number.isFinite(n) && n >= 1 && n <= 50) {
          return Math.floor(n);
        }
      }
    } catch {}
  }
  return fallbackCount;
}

/**
 * Safe to call anywhere (inside components, nested callbacks, or utility renderers).
 * Returns `[1, 2, ..., totalWards]` for the active municipality.
 */
export function getTenantWardNumbers(fallbackCount = 8): number[] {
  const count = getActiveTenantWardCount(fallbackCount);
  return Array.from({ length: count }, (_, i) => i + 1);
}

/**
 * React hook single source of truth for the active tenant's ward count and ward numbers.
 */
export function useTenantWards(fallbackCount = 8) {
  const { settings } = useTenant();
  const totalWards = useMemo(() => {
    const raw = Number(settings?.total_wards);
    if (Number.isFinite(raw) && raw >= 1 && raw <= 50) {
      const val = Math.floor(raw);
      _cachedWardCount = val;
      return val;
    }
    return getActiveTenantWardCount(fallbackCount);
  }, [settings?.total_wards, fallbackCount]);

  const wardNumbers = useMemo(
    () => Array.from({ length: totalWards }, (_, i) => i + 1),
    [totalWards]
  );

  const wardRangeLabelNp = useMemo(
    () => `१-${toNepaliNum(totalWards)}`,
    [totalWards]
  );

  return { totalWards, wardNumbers, wardRangeLabelNp };
}

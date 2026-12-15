import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api, getTenantId } from '../api/client';

export interface FiscalYear {
  id: string;
  name: string; // e.g. "२०८३/०८४"
  code?: string;
  startDateBs?: string;
  endDateBs?: string;
  startDateAd?: string;
  endDateAd?: string;
  isCurrent: boolean;
}

interface FiscalYearContextType {
  fiscalYears: FiscalYear[];
  activeFiscalYear: string;
  setActiveFiscalYear: (fy: string) => void;
  setFiscalYears: (fys: FiscalYear[]) => void;
  syncFiscalYears: (items: any[], activeName?: string) => void;
  isLoading: boolean;
  currentFiscalYear: FiscalYear | null;
}

const NEP_TO_ENG: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};
const ENG_TO_NEP: Record<string, string> = {
  '0': '०', '1': '१', '2': '२', '3': '३', '4': '४',
  '5': '५', '6': '६', '7': '७', '8': '८', '9': '९',
};

export function normalizeNepaliFy(raw?: string | null): string {
  const txt = String(raw || '').trim();
  if (!txt) return '';
  const m = txt.match(/([०-९0-9]{4})\s*[-/]\s*([०-९0-9]{2,3})/);
  if (!m) return txt;
  const y1 = m[1].replace(/[०-९]/g, (d) => NEP_TO_ENG[d] || d);
  let y2 = m[2].replace(/[०-९]/g, (d) => NEP_TO_ENG[d] || d);
  if (y2.length === 2) y2 = `0${y2}`;
  return `${y1}/${y2}`.replace(/[0-9]/g, (d) => ENG_TO_NEP[d] || d);
}

const DEFAULT_FISCAL_YEARS: FiscalYear[] = [
  { id: 'fy-84-85', name: '२०८४/०८५', code: '2084/085', startDateBs: '२०८४-०४-०१', endDateBs: '२०८५-०३-३१', isCurrent: false },
  { id: 'fy-83-84', name: '२०८३/०८४', code: '2083/084', startDateBs: '२०८३-०४-०१', endDateBs: '२०८४-०३-३२', isCurrent: true },
  { id: 'fy-82-83', name: '२०८२/०८३', code: '2082/083', startDateBs: '२०८२-०४-०१', endDateBs: '२०८३-०३-३१', isCurrent: false },
  { id: 'fy-81-82', name: '२०८१/०८२', code: '2081/082', startDateBs: '२०८१-०४-०१', endDateBs: '२०८२-०३-३१', isCurrent: false },
  { id: 'fy-80-81', name: '२०८०/०८१', code: '2080/081', startDateBs: '२०८०-०४-०१', endDateBs: '२०८१-०३-३१', isCurrent: false },
  { id: 'fy-79-80', name: '२०७९/०८०', code: '2079/080', startDateBs: '२०७९-०४-०१', endDateBs: '२०८०-०३-३१', isCurrent: false },
  { id: 'fy-78-79', name: '२०७८/०७९', code: '2078/079', startDateBs: '२०७८-०४-०१', endDateBs: '२०७९-०३-३१', isCurrent: false },
];

const getFyActiveStorageKey = (tenantKey: string) => `p5_active_fiscal_year_${tenantKey}`;
const getFyListStorageKey = (tenantKey: string) => `p5_fiscal_years_${tenantKey}`;

function getInitialFiscalYears(tenantKey?: string): { list: FiscalYear[]; activeName: string } {
  const tk = (tenantKey || getTenantId() || 'panchpokhari').toLowerCase();
  const savedActive = normalizeNepaliFy(
    typeof localStorage !== 'undefined' ? localStorage.getItem(getFyActiveStorageKey(tk)) : ''
  );
  const savedListRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(getFyListStorageKey(tk)) : null;
  let list: FiscalYear[] = [...DEFAULT_FISCAL_YEARS];

  if (savedListRaw) {
    try {
      const parsed = JSON.parse(savedListRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const seen = new Set<string>();
        const mapped: FiscalYear[] = [];
        for (const item of parsed) {
          const name = normalizeNepaliFy(item.name || item.yearNp);
          if (!name || seen.has(name)) continue;
          seen.add(name);
          mapped.push({
            id: item.id || `fy-${name}`,
            name,
            code: item.code || item.yearEn || name,
            startDateBs: item.startBs || item.startDateBs,
            endDateBs: item.endBs || item.endDateBs,
            startDateAd: item.startAd || item.startDateAd,
            endDateAd: item.endAd || item.endDateAd,
            isCurrent: Boolean(item.isActive || item.isCurrent),
          });
        }
        if (mapped.length > 0) list = mapped;
      }
    } catch (e) {
      console.warn('Could not parse tenant fiscal years from localStorage', e);
    }
  }

  let activeName = savedActive;
  if (!activeName) {
    const foundActive = list.find((x) => x.isCurrent);
    activeName = foundActive ? foundActive.name : '२०८३/०८४';
  }

  list = list.map((fy) => ({
    ...fy,
    isCurrent: fy.name === activeName,
  }));

  if (activeName && !list.some((fy) => fy.name === activeName)) {
    list.unshift({
      id: `fy-${activeName}`,
      name: activeName,
      isCurrent: true,
    });
  }

  return { list, activeName };
}

const initial = getInitialFiscalYears();

const FiscalYearContext = createContext<FiscalYearContextType>({
  fiscalYears: initial.list,
  activeFiscalYear: initial.activeName,
  setActiveFiscalYear: () => {},
  setFiscalYears: () => {},
  syncFiscalYears: () => {},
  isLoading: false,
  currentFiscalYear: initial.list.find((x) => x.isCurrent) || initial.list[0],
});

export const FiscalYearProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tenantKey, setTenantKey] = useState<string>(() => (getTenantId() || 'panchpokhari').toLowerCase());
  const [fiscalYears, setFiscalYearsState] = useState<FiscalYear[]>(() => getInitialFiscalYears().list);
  const [activeFiscalYear, setActiveFiscalYearState] = useState<string>(() => getInitialFiscalYears().activeName);
  const [isLoading, setIsLoading] = useState(false);
  const activeFyRef = useRef(activeFiscalYear);
  activeFyRef.current = activeFiscalYear;

  const persistTenantCache = useCallback((tk: string, list: FiscalYear[], activeName: string) => {
    try {
      localStorage.setItem(getFyActiveStorageKey(tk), activeName);
      localStorage.setItem(
        getFyListStorageKey(tk),
        JSON.stringify(
          list.map((f) => ({
            id: f.id,
            name: f.name,
            code: f.code,
            startBs: f.startDateBs,
            endBs: f.endDateBs,
            startAd: f.startDateAd,
            endAd: f.endDateAd,
            isActive: f.name === activeName,
          }))
        )
      );
    } catch {}
  }, []);

  // Fetch authoritative Fiscal Years + Active FY from backend for the active tenant
  const fetchFromBackend = useCallback(async (tk: string) => {
    setIsLoading(true);
    try {
      const res = await api.get<any[]>('/fiscal-years');
      const list = Array.isArray(res) ? res : ((res as any)?.data || []);
      if (list.length > 0) {
        const seen = new Set<string>();
        const mapped: FiscalYear[] = [];
        for (const item of list) {
          const name = normalizeNepaliFy(item.yearNp || item.name || item.code);
          if (!name || seen.has(name)) continue;
          seen.add(name);
          mapped.push({
            id: String(item.id || item.code || name),
            name,
            code: item.code || item.yearEn || name,
            startDateBs: item.startDateBs || item.startBs,
            endDateBs: item.endDateBs || item.endBs,
            startDateAd: item.startDateAd || item.startAd,
            endDateAd: item.endDateAd || item.endAd,
            isCurrent: Boolean(item.isCurrent),
          });
        }

        // Backend DB isCurrent is authoritative over any stale localStorage default
        const backendCurrent = mapped.find((m) => m.isCurrent)?.name || mapped[0]?.name || '२०८३/०८४';
        const normalized = mapped.map((fy) => ({
          ...fy,
          isCurrent: fy.name === backendCurrent,
        }));

        setFiscalYearsState(normalized);
        setActiveFiscalYearState(backendCurrent);
        persistTenantCache(tk, normalized, backendCurrent);

        if (backendCurrent !== activeFyRef.current) {
          window.dispatchEvent(new CustomEvent('fiscalYearChanged', { detail: { fiscalYear: backendCurrent } }));
        }
      }
    } catch (err) {
      console.warn('Could not fetch fiscal years from backend, using tenant cache/defaults', err);
    } finally {
      setIsLoading(false);
    }
  }, [persistTenantCache]);

  // Set active fiscal year and synchronize everywhere (Navbar, Admin, Letterhead, Backend)
  const setActiveFiscalYear = useCallback((fyName: string) => {
    const trimmed = normalizeNepaliFy(fyName);
    if (!trimmed) return;

    const tk = (getTenantId() || 'panchpokhari').toLowerCase();
    setActiveFiscalYearState(trimmed);

    setFiscalYearsState((prev) => {
      let exists = false;
      const updated = prev.map((item) => {
        const isMatch = item.name === trimmed;
        if (isMatch) exists = true;
        return { ...item, isCurrent: isMatch };
      });
      if (!exists) {
        updated.unshift({
          id: `fy-${trimmed}`,
          name: trimmed,
          isCurrent: true,
        });
      }
      persistTenantCache(tk, updated, trimmed);
      return updated;
    });

    window.dispatchEvent(new CustomEvent('fiscalYearChanged', { detail: { fiscalYear: trimmed } }));

    // Persist in PostgreSQL SystemSetting & FiscalYear when authenticated
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('p5_token') : null;
    if (token) {
      api.post('/fiscal-years/activate', { year: trimmed }).catch(() => {});
    }
  }, [persistTenantCache]);

  const setFiscalYears = useCallback((newFys: FiscalYear[]) => {
    const active = activeFyRef.current;
    const normalized = newFys.map((fy) => ({
      ...fy,
      name: normalizeNepaliFy(fy.name),
      isCurrent: normalizeNepaliFy(fy.name) === active,
    }));
    if (active && !normalized.some((fy) => fy.name === active)) {
      normalized.unshift({ id: `fy-${active}`, name: active, isCurrent: true });
    }
    setFiscalYearsState(normalized);
  }, []);

  // Synchronize in-memory from Admin Console / SuperAdmin without triggering infinite event loops
  const syncFiscalYears = useCallback((items: any[], activeName?: string) => {
    const tk = (getTenantId() || 'panchpokhari').toLowerCase();
    const targetActive = normalizeNepaliFy(activeName || activeFyRef.current || '२०८३/०८४');
    const seen = new Set<string>();
    const mapped: FiscalYear[] = [];

    for (const item of items) {
      const name = normalizeNepaliFy(item.name || item.yearNp);
      if (!name || seen.has(name)) continue;
      seen.add(name);
      mapped.push({
        id: item.id || `fy-${name}`,
        name,
        code: item.code || item.yearEn || name,
        startDateBs: item.startBs || item.startDateBs,
        endDateBs: item.endBs || item.endDateBs,
        startDateAd: item.startAd || item.startDateAd,
        endDateAd: item.endAd || item.endDateAd,
        isCurrent: name === targetActive,
      });
    }

    if (targetActive && !mapped.some((f) => f.name === targetActive)) {
      mapped.unshift({ id: `fy-${targetActive}`, name: targetActive, isCurrent: true });
    }

    setFiscalYearsState(mapped);
    setActiveFiscalYearState(targetActive);
    persistTenantCache(tk, mapped, targetActive);
  }, [persistTenantCache]);

  // Initial load + reload on tenant change
  useEffect(() => {
    fetchFromBackend(tenantKey);
  }, [tenantKey, fetchFromBackend]);

  // Event listeners for cross-component, tenant-switch, and multi-tab sync
  useEffect(() => {
    const handleFiscalYearChanged = (e: Event) => {
      const custom = e as CustomEvent;
      const fy = normalizeNepaliFy(custom.detail?.fiscalYear);
      if (fy && fy !== activeFyRef.current) {
        setActiveFiscalYearState(fy);
        setFiscalYearsState((prev) => {
          let found = false;
          const updated = prev.map((item) => {
            const isMatch = item.name === fy;
            if (isMatch) found = true;
            return { ...item, isCurrent: isMatch };
          });
          if (!found) {
            updated.unshift({ id: `fy-${fy}`, name: fy, isCurrent: true });
          }
          return updated;
        });
      }
    };

    const handleFiscalYearsListUpdated = (e: Event) => {
      const custom = e as CustomEvent;
      const fys = custom.detail?.fiscalYears;
      const act = normalizeNepaliFy(custom.detail?.activeFiscalYear);
      if (Array.isArray(fys) && fys.length > 0) {
        syncFiscalYears(fys, act || activeFyRef.current);
      } else if (act && act !== activeFyRef.current) {
        setActiveFiscalYearState(act);
      }
    };

    const handleTenantChange = (e: Event) => {
      const custom = e as CustomEvent;
      const nextTk = String(custom.detail?.tenantId || getTenantId() || 'panchpokhari').toLowerCase();
      setTenantKey(nextTk);
      const cached = getInitialFiscalYears(nextTk);
      setFiscalYearsState(cached.list);
      setActiveFiscalYearState(cached.activeName);
    };

    const handleStorageChange = (e: StorageEvent) => {
      const tk = (getTenantId() || 'panchpokhari').toLowerCase();
      if (e.key === 'tenant_id' || e.key === 'p5_user' || e.key === 'p5_token') {
        const nextTk = (getTenantId() || 'panchpokhari').toLowerCase();
        setTenantKey(nextTk);
        fetchFromBackend(nextTk);
        return;
      }
      if (e.key === getFyActiveStorageKey(tk) && e.newValue) {
        const norm = normalizeNepaliFy(e.newValue);
        setActiveFiscalYearState(norm);
        setFiscalYearsState((prev) => prev.map((item) => ({ ...item, isCurrent: item.name === norm })));
      } else if (e.key === getFyListStorageKey(tk) && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            const active = normalizeNepaliFy(localStorage.getItem(getFyActiveStorageKey(tk)) || activeFyRef.current);
            syncFiscalYears(parsed, active);
          }
        } catch {}
      }
    };

    window.addEventListener('fiscalYearChanged', handleFiscalYearChanged);
    window.addEventListener('fiscalYearsListUpdated', handleFiscalYearsListUpdated);
    window.addEventListener('tenantChanged', handleTenantChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('fiscalYearChanged', handleFiscalYearChanged);
      window.removeEventListener('fiscalYearsListUpdated', handleFiscalYearsListUpdated);
      window.removeEventListener('tenantChanged', handleTenantChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [fetchFromBackend, syncFiscalYears]);

  const currentFiscalYear = fiscalYears.find((fy) => fy.isCurrent) || fiscalYears[0] || null;

  return (
    <FiscalYearContext.Provider
      value={{
        fiscalYears,
        activeFiscalYear,
        setActiveFiscalYear,
        setFiscalYears,
        syncFiscalYears,
        isLoading,
        currentFiscalYear,
      }}
    >
      {children}
    </FiscalYearContext.Provider>
  );
};

export const useFiscalYear = () => useContext(FiscalYearContext);

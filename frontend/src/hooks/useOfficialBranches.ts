import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { branchesApi, type Branch } from '../api/branches';
import { useTenant } from '../context/TenantContext';

interface UseOfficialBranchesOptions {
  type?: 'all' | 'palika' | 'ward';
  includeInactive?: boolean;
  enabled?: boolean;
}

/**
 * Single Source of Truth (SSOT) hook for official municipal branches & ward offices
 * managed under `/app/admin?tab=branches` (`GET /api/v1/branches`).
 *
 * Every module (Action Plans, Procurement, Darta/Chalani, Circulars, Complaints,
 * Assets/PAMS, Open Data, Public Notices, Recruitment, Badapatra, HRMS, E-Office)
 * consumes this hook instead of hardcoded branch arrays.
 */
export function useOfficialBranches(options: UseOfficialBranchesOptions = {}) {
  const { type = 'all', includeInactive = false, enabled = true } = options;
  const { tenantId } = useTenant();

  const query = useQuery<Branch[]>({
    queryKey: ['official-branches', tenantId, type],
    queryFn: () => branchesApi.getAll(type === 'all' ? undefined : type),
    staleTime: 5 * 60 * 1000,
    enabled,
  });

  const branches = useMemo(() => {
    const raw = query.data || [];
    const filtered = includeInactive ? raw : raw.filter((b) => b.status !== 'inactive');
    return [...filtered].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'palika' ? -1 : 1;
      if (a.type === 'ward') {
        return Number(a.wardNumber || 999) - Number(b.wardNumber || 999);
      }
      return String(a.name || '').localeCompare(String(b.name || ''), 'ne');
    });
  }, [query.data, includeInactive]);

  const palikaBranches = useMemo(
    () => branches.filter((b) => (b.type || 'palika') === 'palika'),
    [branches]
  );

  const wardBranches = useMemo(
    () => branches.filter((b) => b.type === 'ward'),
    [branches]
  );

  const palikaBranchNames = useMemo(
    () => Array.from(new Set(palikaBranches.map((b) => b.name.trim()).filter(Boolean))),
    [palikaBranches]
  );

  const wardBranchNames = useMemo(
    () => Array.from(new Set(wardBranches.map((b) => b.name.trim()).filter(Boolean))),
    [wardBranches]
  );

  const branchNames = useMemo(
    () => Array.from(new Set([...palikaBranchNames, ...wardBranchNames])),
    [palikaBranchNames, wardBranchNames]
  );

  const defaultBranchName = useMemo(() => {
    const adminBr = palikaBranches.find((b) => {
      const n = String(b.name || '');
      const c = String(b.code || '').toUpperCase();
      return c === 'ADMIN' || n === 'प्रशासन शाखा' || n === 'सामान्य प्रशासन शाखा';
    });
    if (adminBr) return adminBr.name;
    const generalAdmin = palikaBranches.find(
      (b) => String(b.name || '').includes('प्रशासन') && !String(b.name || '').includes('आर्थिक')
    );
    if (generalAdmin) return generalAdmin.name;
    return palikaBranchNames[0] || branchNames[0] || '';
  }, [palikaBranches, palikaBranchNames, branchNames]);

  const findBranchByKeyword = (keywords: string[], fallback?: string): string => {
    const lowKws = keywords.map((k) => k.toLowerCase());
    const found = palikaBranches.find((b) => {
      const text = `${b.name} ${b.code || ''}`.toLowerCase();
      return lowKws.some((kw) => text.includes(kw));
    });
    return found?.name || fallback || defaultBranchName;
  };

  const withCurrentOption = (currentValue?: string | null, onlyPalika = false): string[] => {
    const base = onlyPalika ? palikaBranchNames : branchNames;
    const cur = String(currentValue || '').trim();
    if (!cur || base.includes(cur)) return base;
    return [cur, ...base];
  };

  return {
    branches,
    palikaBranches,
    wardBranches,
    branchNames,
    palikaBranchNames,
    wardBranchNames,
    defaultBranchName,
    findBranchByKeyword,
    withCurrentOption,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

export interface WardScopeInfo {
  assignedWard: number | null;
  isWardScopedUser: boolean;
  wardLabel: string;
}

/**
 * Resolves automatic ward scoping for Ward Chair / Ward Secretary (`ward_user`)
 * or any authenticated staff account linked to a specific `wardNumber`.
 */
export const useWardScope = (): WardScopeInfo => {
  const { user } = useAuth();

  return useMemo(() => {
    if (!user) {
      return { assignedWard: null, isWardScopedUser: false, wardLabel: '' };
    }
    const rawWard = user.wardNumber ?? (user as any).ward_number ?? null;
    const wardNum = rawWard !== null && rawWard !== undefined && Number(rawWard) > 0 ? Number(rawWard) : null;
    const isWardRole = user.role === 'ward_user' || user.role === 'ward_secretary';

    if (wardNum && (isWardRole || user.role === 'data_entry')) {
      return {
        assignedWard: wardNum,
        isWardScopedUser: true,
        wardLabel: `वडा नं. ${wardNum}`,
      };
    }

    return {
      assignedWard: wardNum,
      isWardScopedUser: isWardRole && wardNum !== null,
      wardLabel: wardNum ? `वडा नं. ${wardNum}` : '',
    };
  }, [user]);
};

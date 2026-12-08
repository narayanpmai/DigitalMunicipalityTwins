import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  tenantId?: string;
  wardNumber?: number | null;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from localStorage on mount
  useEffect(() => {
    try {
      const token = localStorage.getItem('p5_token');
      const storedUser = localStorage.getItem('p5_user');
      if (token && storedUser) {
        const parsed: AuthUser = JSON.parse(storedUser);
        setUser(parsed);
      }
    } catch {
      localStorage.removeItem('p5_token');
      localStorage.removeItem('p5_user');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback((userData: AuthUser, token: string) => {
    localStorage.setItem('p5_token', token);
    localStorage.setItem('p5_user', JSON.stringify(userData));
    localStorage.setItem('p5_role', userData.role || 'admin');
    localStorage.setItem('p5_email', userData.email || '');
    localStorage.setItem('p5_name', userData.fullName || '');

    // Synchronize tenant context immediately upon login for any municipality
    const userTenant = (userData as any).tenantSubdomain || (userData as any).tenant_subdomain || userData.tenantId || (userData as any).tenant_id;
    if (userTenant && userTenant !== 'all') {
      localStorage.setItem('tenant_id', userTenant.toLowerCase());
      window.dispatchEvent(new CustomEvent('tenantChanged', { detail: { tenantId: userTenant.toLowerCase() } }));
    }

    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('p5_token');
    localStorage.removeItem('p5_user');
    localStorage.removeItem('p5_role');
    localStorage.removeItem('p5_email');
    localStorage.removeItem('p5_name');
    localStorage.removeItem('tenant_id');
    localStorage.removeItem('active_palika');
    sessionStorage.clear();
    setUser(null);
  }, []);

  const updateUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...patch };
      try {
        localStorage.setItem('p5_user', JSON.stringify(merged));
        if (merged.fullName) localStorage.setItem('p5_name', merged.fullName);
      } catch {}
      return merged;
    });
  }, []);

  const hasRole = useCallback(
    (roles: string[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        updateUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const PALIKA_ADMIN_ROLES = ['super_admin', 'admin', 'cao', 'it_admin', 'planning_officer'] as const;

export const isPalikaAdminRole = (role?: string | null): boolean =>
  PALIKA_ADMIN_ROLES.includes(String(role || '').toLowerCase() as (typeof PALIKA_ADMIN_ROLES)[number]);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

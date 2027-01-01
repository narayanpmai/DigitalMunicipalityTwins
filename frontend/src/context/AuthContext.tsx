import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';

export const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // ३० मिनेट निष्क्रिय रहेमा स्वतः सेसन समाप्त
const IDLE_WARNING_BEFORE_MS = 60 * 1000; // सेसन समाप्त हुनु १ मिनेटअघि सूचना
const LAST_ACTIVITY_KEY = 'p5_last_activity';
const ACTIVITY_THROTTLE_MS = 5000;
const IDLE_CHECK_INTERVAL_MS = 15000;

export type LogoutReason = 'manual' | 'idle' | 'expired';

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
  login: (user: AuthUser, token: string, refreshToken?: string) => void;
  logout: (reason?: LogoutReason) => void;
  updateUser: (patch: Partial<AuthUser>) => void;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const isJwtTokenExpired = (token: string): boolean => {
  const parts = token.split('.');
  if (parts.length !== 3) return false; // Non-JWT tokens (e.g. test mocks) are not treated as expired here
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
  } catch {
    return true;
  }
  return false;
};

const clearStoredSession = (): void => {
  localStorage.removeItem('p5_token');
  localStorage.removeItem('p5_refresh_token');
  localStorage.removeItem('p5_user');
  localStorage.removeItem('p5_role');
  localStorage.removeItem('p5_email');
  localStorage.removeItem('p5_name');
  localStorage.removeItem(LAST_ACTIVITY_KEY);
  localStorage.removeItem('tenant_id');
  localStorage.removeItem('active_palika');
};

const redirectProtectedToLogin = (): void => {
  if (typeof window === 'undefined') return;
  const currentPath = window.location.pathname || '';
  if (
    currentPath.startsWith('/app') ||
    currentPath.startsWith('/super-admin') ||
    currentPath.startsWith('/admin')
  ) {
    window.location.href = '/login';
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const warningShownRef = useRef(false);
  const lastWriteRef = useRef(0);

  const performLogout = useCallback((reason: LogoutReason = 'manual') => {
    const activeToken = localStorage.getItem('p5_token');
    if (activeToken && !isJwtTokenExpired(activeToken) && activeToken.includes('.')) {
      try {
        fetch('/api/v1/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` },
          keepalive: true,
        }).catch(() => {});
      } catch {}
    }

    toast.dismiss('idle-warning');
    warningShownRef.current = false;
    clearStoredSession();
    setUser(null);

    if (reason === 'idle') {
      toast.error('३० मिनेटसम्म निष्क्रिय रहेकाले सेसन समाप्त भयो। कृपया पुनः लगइन गर्नुहोस्।', {
        id: 'session-expired',
        duration: 5000,
      });
      setTimeout(redirectProtectedToLogin, 1200);
    } else if (reason === 'expired') {
      toast.error('सेसनको अवधि समाप्त भयो। कृपया पुनः लगइन गर्नुहोस्।', {
        id: 'session-expired',
        duration: 5000,
      });
      setTimeout(redirectProtectedToLogin, 1200);
    }
  }, []);

  // Restore session from localStorage on mount with 30-min inactivity + JWT expiry validation
  useEffect(() => {
    try {
      const token = localStorage.getItem('p5_token');
      const storedUser = localStorage.getItem('p5_user');
      if (token && storedUser) {
        const lastActivityRaw = localStorage.getItem(LAST_ACTIVITY_KEY);
        const lastActivity = lastActivityRaw ? Number(lastActivityRaw) : NaN;
        const idleTimedOut = Number.isFinite(lastActivity) && Date.now() - lastActivity >= IDLE_TIMEOUT_MS;
        const hasRefreshToken = Boolean(localStorage.getItem('p5_refresh_token'));
        const jwtExpiredWithoutRefresh = isJwtTokenExpired(token) && !hasRefreshToken;

        if (idleTimedOut || jwtExpiredWithoutRefresh) {
          clearStoredSession();
          if (idleTimedOut) {
            toast.error('३० मिनेटसम्म निष्क्रिय रहेकाले सेसन समाप्त भयो। कृपया पुनः लगइन गर्नुहोस्।', {
              id: 'session-expired',
            });
          }
          setUser(null);
          return;
        }

        if (!Number.isFinite(lastActivity)) {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        }
        const parsed: AuthUser = JSON.parse(storedUser);
        setUser(parsed);
      }
    } catch {
      clearStoredSession();
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback((userData: AuthUser, token: string, refreshToken?: string) => {
    const nowStr = String(Date.now());
    lastWriteRef.current = Date.now();
    warningShownRef.current = false;
    toast.dismiss('idle-warning');

    localStorage.setItem('p5_token', token);
    if (refreshToken) {
      localStorage.setItem('p5_refresh_token', refreshToken);
    }
    localStorage.setItem('p5_user', JSON.stringify(userData));
    localStorage.setItem('p5_role', userData.role || 'admin');
    localStorage.setItem('p5_email', userData.email || '');
    localStorage.setItem('p5_name', userData.fullName || '');
    localStorage.setItem(LAST_ACTIVITY_KEY, nowStr);

    // Synchronize tenant context immediately upon login for any municipality
    const userTenant = (userData as any).tenantSubdomain || (userData as any).tenant_subdomain || userData.tenantId || (userData as any).tenant_id;
    if (userTenant && userTenant !== 'all') {
      localStorage.setItem('tenant_id', userTenant.toLowerCase());
      window.dispatchEvent(new CustomEvent('tenantChanged', { detail: { tenantId: userTenant.toLowerCase() } }));
    } else if (userTenant === 'all') {
      localStorage.removeItem('tenant_id');
      window.dispatchEvent(new CustomEvent('tenantChanged', { detail: { tenantId: 'all' } }));
    }

    setUser(userData);
  }, []);

  // 30-Minute Inactivity Tracker + Multi-Tab Sync + Computer-Sleep Guard
  useEffect(() => {
    if (!user) return;

    if (!localStorage.getItem(LAST_ACTIVITY_KEY)) {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    }

    const recordActivity = () => {
      const now = Date.now();
      if (warningShownRef.current) {
        warningShownRef.current = false;
        toast.dismiss('idle-warning');
      }
      if (now - lastWriteRef.current >= ACTIVITY_THROTTLE_MS) {
        lastWriteRef.current = now;
        try {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        } catch {}
      }
    };

    const checkInactivity = () => {
      const lastRaw = localStorage.getItem(LAST_ACTIVITY_KEY);
      if (!lastRaw) return;
      const elapsed = Date.now() - Number(lastRaw);
      if (!Number.isFinite(elapsed)) return;

      if (elapsed >= IDLE_TIMEOUT_MS) {
        performLogout('idle');
        return;
      }

      if (elapsed >= IDLE_TIMEOUT_MS - IDLE_WARNING_BEFORE_MS && !warningShownRef.current) {
        warningShownRef.current = true;
        toast(
          'तपाईं २९ मिनेटदेखि निष्क्रिय हुनुहुन्छ। १ मिनेटभित्र कुनै कार्य नगरे सेसन स्वतः समाप्त हुनेछ।',
          { id: 'idle-warning', duration: 60000, icon: '⏳' }
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkInactivity();
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'p5_token' && !e.newValue) {
        toast.dismiss('idle-warning');
        warningShownRef.current = false;
        setUser(null);
      } else if (e.key === LAST_ACTIVITY_KEY && e.newValue) {
        if (warningShownRef.current) {
          warningShownRef.current = false;
          toast.dismiss('idle-warning');
        }
      }
    };

    const handleForcedExpire = () => {
      toast.dismiss('idle-warning');
      warningShownRef.current = false;
      setUser(null);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'wheel',
    ];
    events.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('authSessionExpired', handleForcedExpire);

    const intervalId = window.setInterval(checkInactivity, IDLE_CHECK_INTERVAL_MS);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authSessionExpired', handleForcedExpire);
      window.clearInterval(intervalId);
    };
  }, [user, performLogout]);

  const logout = useCallback(
    (reason: LogoutReason = 'manual') => {
      performLogout(reason);
    },
    [performLogout]
  );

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

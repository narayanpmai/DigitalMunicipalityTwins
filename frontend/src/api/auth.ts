import { api } from './client';
import type { AuthResponse, User } from '../types/auth';

const persistAuthSession = (res: any, fallbackTenantId?: string) => {
  if (res?.accessToken) {
    localStorage.setItem('p5_token', res.accessToken);
    const refreshTok = res.refreshToken || res.refresh_token;
    if (refreshTok) {
      localStorage.setItem('p5_refresh_token', refreshTok);
    }
    localStorage.setItem('p5_user', JSON.stringify(res.user));
    localStorage.setItem('p5_last_activity', String(Date.now()));
    const effectiveTenant = res.tenantSubdomain || (fallbackTenantId && fallbackTenantId !== 'all' ? fallbackTenantId : null);
    if (effectiveTenant) {
      localStorage.setItem('tenant_id', effectiveTenant);
    } else {
      localStorage.removeItem('tenant_id');
    }
  }
};

export const authApi = {
  login: async (email: string, password: string, tenantId?: string): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>('/auth/login', { email, password, tenantId, tenant_subdomain: tenantId });
    persistAuthSession(res, tenantId);
    return res;
  },

  googleLogin: async (credential: string, tenantId?: string, extra?: { wardNumber?: number; phone?: string }): Promise<any> => {
    const res = await api.post<any>('/auth/google', {
      credential,
      tenant_subdomain: tenantId,
      wardNumber: extra?.wardNumber,
      phone: extra?.phone,
    });
    persistAuthSession(res, tenantId);
    return res;
  },

  citizenLogin: async (identifier: string, secret: string, tenantId?: string): Promise<any> => {
    const res = await api.post<any>('/auth/citizen-login', {
      identifier,
      secret,
      tenant_subdomain: tenantId,
    });
    persistAuthSession(res, tenantId);
    return res;
  },

  getGoogleConfig: async (): Promise<{ enabled: boolean; clientId: string }> => {
    return await api.get<{ enabled: boolean; clientId: string }>('/auth/google/config');
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('p5_token');
      localStorage.removeItem('p5_refresh_token');
      localStorage.removeItem('p5_user');
      localStorage.removeItem('p5_last_activity');
      localStorage.removeItem('tenant_id');
    }
  },

  getProfile: async (): Promise<User> => {
    return await api.get<User>('/auth/profile');
  },
};


import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const getAuthToken = (): string | null => {
  return localStorage.getItem('p5_token');
};

const SYSTEM_SUBDOMAINS = ['www', 'digitaltwin', 'app', 'portal', 'admin', 'dashboard', 'api', 'dev', 'stage', 'smartptrm', 'localhost'];

export const getTenantId = (): string => {
  // 1. Authenticated non-central municipal user is ALWAYS locked to their home tenant
  //    (prevents stale localStorage('tenant_id') from leaking another municipality's data).
  try {
    const storedUser = typeof localStorage !== 'undefined' ? localStorage.getItem('p5_user') : null;
    if (storedUser) {
      const parsed = JSON.parse(storedUser);
      const role = String(parsed?.role || '').toLowerCase();
      const userTenantRaw = String(
        parsed?.tenantSubdomain || parsed?.tenant_subdomain || parsed?.tenantId || parsed?.tenant_id || parsed?.subdomain || ''
      ).trim().toLowerCase();
      const isCentral =
        role === 'super_admin' ||
        (role === 'it_admin' && (userTenantRaw === 'all' || userTenantRaw === '*'));
      if (!isCentral && userTenantRaw && userTenantRaw !== 'all' && !SYSTEM_SUBDOMAINS.includes(userTenantRaw)) {
        return userTenantRaw;
      }
    }
  } catch {}

  // 2. URL parameter (?tenant=... or ?palika=...) for public portals or central admins
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlTenant = params.get('tenant') || params.get('palika');
      if (urlTenant && urlTenant !== 'all' && !SYSTEM_SUBDOMAINS.includes(urlTenant.toLowerCase())) {
        return urlTenant.toLowerCase();
      }
    } catch {}
  }

  // 3. Explicitly selected tenant in localStorage (public switcher or central Super Admin switcher)
  const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('tenant_id') : null;
  if (stored && stored !== 'all' && stored !== '' && !SYSTEM_SUBDOMAINS.includes(stored.toLowerCase())) {
    return stored.toLowerCase();
  }

  // 4. Dynamic extraction from subdomain (e.g. khadadevi.smartptrm.com)
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    // Do not parse IP addresses (e.g. 103.140.0.154) as subdomains
    if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname)) {
      const parts = hostname.split('.');
      if (parts.length > 2 && !SYSTEM_SUBDOMAINS.includes(parts[0].toLowerCase())) {
        return parts[0].toLowerCase();
      }
    }
  }

  return 'panchpokhari'; // Default public tenant fallback
};

export const isPanchpokhariTenant = (tid?: string): boolean => {
  const eff = (tid || getTenantId() || '').trim().toLowerCase();
  return !eff || eff === 'panchpokhari' || eff === 'f07c2bcc-81ad-4e27-aeff-1a65f04e9f06';
};

export const tenantStorageKey = (baseKey: string): string => {
  const tid = (getTenantId() || 'default').trim().toLowerCase();
  return `${tid}_${baseKey}`;
};

// Ensure raw window.fetch('/api/...') calls also carry X-Tenant-Id & Authorization
export const installTenantFetchInterceptor = (): void => {
  if (typeof window === 'undefined' || (window as any).__tenantFetchInstalled) return;
  const origFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
    if (urlStr.startsWith('/api') || urlStr.includes('/api/v1/')) {
      const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
      if (!headers.has('x-tenant-id') && !headers.has('X-Tenant-Id')) {
        headers.set('x-tenant-id', getTenantId());
      }
      const token = getAuthToken();
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return origFetch(input, { ...init, headers });
    }
    return origFetch(input, init);
  };
  (window as any).__tenantFetchInstalled = true;
};

let _singletonApiClient: AxiosInstance | null = null;

export const createApiClient = (): AxiosInstance => {
  if (_singletonApiClient) return _singletonApiClient;
  const instance = axios.create({
    baseURL: BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 120000,
  });

  // Request Interceptor: Attach Auth Token & Tenant ID + URL Normalization
  instance.interceptors.request.use(
    (config) => {
      const token = getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      config.headers['x-tenant-id'] = getTenantId();

      // Automatic FormData multipart header handling
      if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
        if (config.headers) {
          delete (config.headers as any)['Content-Type'];
        }
      }

      // Normalize relative paths so /api/v1 is always preserved
      if (config.url && !config.url.startsWith('http://') && !config.url.startsWith('https://')) {
        let clean = config.url.replace(/^\/+/, '');
        if (clean.startsWith('api/v1/')) {
          clean = clean.slice('api/v1/'.length);
        } else if (clean.startsWith('api/')) {
          clean = clean.slice('api/'.length);
        }
        config.url = clean;
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

// Utility to fix Mojibake (UTF-8 decoded as Latin-1 or CP437) strings
const cp437Map = "\x00\x01\x02\x03\x04\x05\x06\x07\x08\t\n\x0b\x0c\r\x0e\x0f\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1a\x1b\x1c\x1d\x1e\x1f !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~⌂ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\xa0";

const hasPossibleMojibake = (str: string): boolean => {
  // Skip ASCII and clean Unicode/Devanagari strings to avoid throwing URIError on every response
  if (!/[\u00c0-\u00ff\u0391-\u03c9\u2500-\u259f]/.test(str)) return false;
  // Common UTF-8-as-Latin1 lead markers (e.g. Devanagari UTF-8 starts with 0xE0 -> 'à')
  return /Ã|Â|â|à¤|à¥/.test(str);
};

const fixMojibakeString = (str: string): string => {
  if (!hasPossibleMojibake(str)) return str;
  // First, try standard Latin-1 mojibake fix
  try {
    return decodeURIComponent(escape(str));
  } catch (e) {
    // If it fails (e.g., contains CP437 characters like α (U+03B1)), try CP437 fix
    try {
      let isCP437 = true;
      let bytes = new Uint8Array(str.length);
      for(let i=0; i<str.length; i++) {
        let b = cp437Map.indexOf(str[i]);
        if(b === -1) {
          isCP437 = false;
          break;
        }
        bytes[i] = b;
      }
      if (isCP437 && typeof TextDecoder !== 'undefined') {
        const decoded = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
        if (decoded && decoded !== str) return decoded;
      }
    } catch (err) {
      // Ignore TextDecoder errors
    }
    return str; // Return original if all fixes fail (it's already correct text)
  }
};

const fixMojibake = (data: any): any => {
  if (typeof data === 'string') {
    return fixMojibakeString(data);
  }
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    return data;
  }
  if (typeof ArrayBuffer !== 'undefined' && data instanceof ArrayBuffer) {
    return data;
  }
  if (typeof FormData !== 'undefined' && data instanceof FormData) {
    return data;
  }
  if (typeof Uint8Array !== 'undefined' && data instanceof Uint8Array) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map(item => fixMojibake(item));
  }
  if (data !== null && typeof data === 'object') {
    const newData: any = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        newData[key] = fixMojibake(data[key]);
      }
    }
    return newData;
  }
  return data;
};

  let refreshPromise: Promise<string | null> | null = null;

  const trySilentRefresh = async (): Promise<string | null> => {
    const refreshToken = localStorage.getItem('p5_refresh_token');
    const storedUserRaw = localStorage.getItem('p5_user');
    const rawLastActivity = localStorage.getItem('p5_last_activity');
    if (!rawLastActivity) return null;
    const lastActivity = Number(rawLastActivity);
    const idleTimeoutMs = 30 * 60 * 1000;

    if (!refreshToken || !storedUserRaw || !Number.isFinite(lastActivity) || Date.now() - lastActivity >= idleTimeoutMs) {
      return null;
    }

    let userId = '';
    try {
      userId = String(JSON.parse(storedUserRaw)?.id || '');
    } catch {
      return null;
    }
    if (!userId) return null;

    if (!refreshPromise) {
      const tenantHeader = getTenantId();
      refreshPromise = axios
        .post<{ accessToken?: string; refreshToken?: string; refresh_token?: string }>(
          `${BASE_URL}/auth/refresh`,
          {
            user_id: userId,
            refresh_token: refreshToken,
          },
          tenantHeader ? { headers: { 'x-tenant-id': tenantHeader } } : undefined
        )
        .then((res) => {
          const nextToken = res.data?.accessToken || null;
          const nextRefresh = res.data?.refreshToken || res.data?.refresh_token || null;
          if (nextToken) {
            localStorage.setItem('p5_token', nextToken);
          }
          if (nextRefresh) {
            localStorage.setItem('p5_refresh_token', nextRefresh);
          }
          return nextToken;
        })
        .catch(() => null)
        .finally(() => {
          refreshPromise = null;
        });
    }
    return refreshPromise;
  };

  // Response Interceptor: Handle Global API Errors, Silent Token Refresh & Fix Mojibake
  instance.interceptors.response.use(
    (response: AxiosResponse) => {
      if (response.data) {
        response.data = fixMojibake(response.data);
      }
      return response;
    },
    async (error) => {
      if (error.response?.status === 401) {
        const originalRequest = (error.config || {}) as AxiosRequestConfig & { _retry?: boolean };
        const reqUrl = String(originalRequest.url || '');
        const isAuthEndpoint =
          reqUrl.includes('auth/login') ||
          reqUrl.includes('auth/refresh') ||
          reqUrl.includes('auth/google') ||
          reqUrl.includes('auth/citizen-login');

        if (!originalRequest._retry && !isAuthEndpoint) {
          originalRequest._retry = true;
          const freshToken = await trySilentRefresh();
          if (freshToken) {
            originalRequest.headers = {
              ...(originalRequest.headers || {}),
              Authorization: `Bearer ${freshToken}`,
            };
            return instance.request(originalRequest);
          }
        }

        console.warn('Unauthorized request - session may have expired.');
        const hadToken = !!localStorage.getItem('p5_token');

        // Clean up expired or corrupted session keys so requests don't keep failing
        localStorage.removeItem('p5_token');
        localStorage.removeItem('p5_refresh_token');
        localStorage.removeItem('p5_user');
        localStorage.removeItem('p5_role');
        localStorage.removeItem('p5_email');
        localStorage.removeItem('p5_name');
        localStorage.removeItem('p5_last_activity');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('authSessionExpired'));
        }

        const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
        const isAdminRoute =
          currentPath.startsWith('/app') ||
          currentPath.startsWith('/super-admin') ||
          currentPath.startsWith('/admin');

        // Only show session expired toast if the user was on an admin/protected route
        // and had an expired token. Never show on public portal routes.
        if (isAdminRoute && hadToken) {
          toast.error('सेसन समाप्त भयो। कृपया फेरि लगइन गर्नुहोस्।', { id: 'session-expired' });
          setTimeout(() => {
            if (
              window.location.pathname.startsWith('/app') ||
              window.location.pathname.startsWith('/super-admin') ||
              window.location.pathname.startsWith('/admin')
            ) {
              window.location.href = '/login';
            }
          }, 1500);
        }
      } else if (error.response?.status === 403) {
        const suppress = Boolean((error.config as any)?.headers?.['X-Suppress-Forbidden-Toast']);
        if (!suppress) {
          toast.error('तपाईंलाई यो कार्य गर्न अनुमति छैन।', { id: 'forbidden' });
        }
      } else if (error.response?.status >= 500) {
        toast.error('सर्भरमा समस्या आयो। कृपया केही समयपछि प्रयास गर्नुहोस्।', { id: 'server-error' });
      } else if (!error.response) {
        toast.error('इन्टरनेट जडान वा सर्भरसँग सम्पर्क हुन सकेन।', { id: 'network-error' });
      }
      return Promise.reject(error);
    }
  );

  _singletonApiClient = instance;
  return instance;
};

export const apiClient = createApiClient();

// Helper wrapper for typed API requests
export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(url, config).then((res) => res.data),

  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiClient.post<T>(url, data, config).then((res) => res.data),

  put: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiClient.put<T>(url, data, config).then((res) => res.data),

  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiClient.patch<T>(url, data, config).then((res) => res.data),

  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    apiClient.delete<T>(url, config).then((res) => res.data),
};

export default api;

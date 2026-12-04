import { api } from '../api/client';

declare global {
  interface Window {
    google?: any;
  }
}

export interface GoogleConfigResponse {
  enabled: boolean;
  clientId: string;
}

let gsiScriptPromise: Promise<void> | null = null;

export const loadGoogleIdentityScript = (): Promise<void> => {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[data-gsi-client="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Google script load failed')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.setAttribute('data-gsi-client', 'true');
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Google Identity Services script लोड हुन सकेन।'));
    document.head.appendChild(script);
  });
  return gsiScriptPromise;
};

export const fetchGoogleAuthConfig = async (): Promise<GoogleConfigResponse> => {
  try {
    const data = await api.get<GoogleConfigResponse>('/auth/google/config');
    return {
      enabled: Boolean(data?.enabled && data?.clientId),
      clientId: data?.clientId || '',
    };
  } catch {
    return { enabled: false, clientId: '' };
  }
};

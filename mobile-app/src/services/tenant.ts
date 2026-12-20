import { useEffect, useState } from 'react';

export const TENANT_STORAGE_KEY = 'digipalika_tenant_id';
export const TENANT_SETTINGS_KEY = 'digipalika_tenant_settings';
export const TENANT_SETTINGS_EVENT = 'digipalika_tenant_settings_updated';

export interface MobileTenantSettings {
  palika_name?: string;
  palika_name_en?: string;
  office_title?: string;
  slogan?: string;
  province?: string;
  district?: string;
  headquarters?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo_url?: string;
  emblem_url?: string;
  total_wards?: number | string;
}

export interface MobileTenantBranding {
  palikaName: string;
  palikaNameEn: string;
  locationBadge: string;
  logoUrl: string;
  slogan: string;
  settings: MobileTenantSettings;
}

export const getTenantId = (): string | null => {
  try {
    return localStorage.getItem(TENANT_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setTenantId = (tenantId: string) => {
  try {
    localStorage.setItem(TENANT_STORAGE_KEY, tenantId);
  } catch {}
};

export const removeTenantId = () => {
  try {
    localStorage.removeItem(TENANT_STORAGE_KEY);
  } catch {}
};

export const getCachedTenantSettings = (): MobileTenantSettings => {
  try {
    const raw = localStorage.getItem(TENANT_SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveCachedTenantSettings = (settings: MobileTenantSettings) => {
  try {
    localStorage.setItem(TENANT_SETTINGS_KEY, JSON.stringify(settings));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(TENANT_SETTINGS_EVENT, { detail: settings }));
    }
  } catch {}
};

export const resolveMobileTenantBranding = (
  settings: MobileTenantSettings
): MobileTenantBranding => {
  const tenantId = (getTenantId() || '').toLowerCase();
  const isPanchpokhari = !tenantId || tenantId === 'panchpokhari';

  const palikaName =
    settings.palika_name ||
    (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह नागरिक सेवा');

  const palikaNameEn =
    settings.palika_name_en || 'Municipal Digital Twins';

  const districtProvince = [settings.district, settings.province]
    .filter(Boolean)
    .join(' • ');

  const locationBadge =
    districtProvince || (isPanchpokhari ? 'सिन्धुपाल्चोक • बागमती' : 'नेपाल');

  const logoUrl = settings.logo_url || '/panchpokhari-logo.png';
  const slogan = settings.slogan || 'डिजिटल सुशासन र नागरिक सेवा';

  return {
    palikaName,
    palikaNameEn,
    locationBadge,
    logoUrl,
    slogan,
    settings,
  };
};

export const useMobileTenantBranding = (): MobileTenantBranding => {
  const [settings, setSettings] = useState<MobileTenantSettings>(() =>
    getCachedTenantSettings()
  );

  useEffect(() => {
    const handleUpdate = (event: Event) => {
      const custom = event as CustomEvent<MobileTenantSettings>;
      if (custom.detail && typeof custom.detail === 'object') {
        setSettings(custom.detail);
      } else {
        setSettings(getCachedTenantSettings());
      }
    };

    window.addEventListener(TENANT_SETTINGS_EVENT, handleUpdate);
    return () => window.removeEventListener(TENANT_SETTINGS_EVENT, handleUpdate);
  }, []);

  return resolveMobileTenantBranding(settings);
};

export const fetchLiveTenants = async (apiClient: any): Promise<Array<{ id: string; name: string }>> => {
  try {
    const res = await apiClient.get('/tenants');
    const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
    if (list.length > 0) {
      return list.map((t: any) => ({
        id: (t.subdomain || t.id || '').toLowerCase(),
        name: t.nameNp || t.name_np || t.nameEn || t.subdomain,
      }));
    }
  } catch {}
  return PALIKA_LIST;
};

export const fetchLiveTenantSettings = async (apiClient: any): Promise<MobileTenantSettings> => {
  try {
    const res = await apiClient.get('/settings/public');
    const data = res.data?.settings || res.data || {};
    if (data && typeof data === 'object' && Object.keys(data).length > 0) {
      saveCachedTenantSettings(data);
      return data;
    }
  } catch {}
  return getCachedTenantSettings();
};

// Offline fallback list only when backend is unreachable
export const PALIKA_LIST = [
  { id: 'panchpokhari', name: 'पाँचपोखरी थाङपाल गाउँपालिका' },
];

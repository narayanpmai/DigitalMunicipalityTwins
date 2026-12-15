export const TENANT_STORAGE_KEY = 'digipalika_tenant_id';
export const TENANT_SETTINGS_KEY = 'digipalika_tenant_settings';

export interface MobileTenantSettings {
  palika_name?: string;
  palika_name_en?: string;
  office_title?: string;
  province?: string;
  district?: string;
  headquarters?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  total_wards?: number | string;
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
  } catch {}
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

import { api } from './client';

export type SectoralModuleKey =
  | 'roads'
  | 'wash'
  | 'environment'
  | 'social_audit'
  | 'cflg_sports'
  | 'market_inspection'
  | 'legal_repository'
  | 'meetings';

export const sectoralModulesApi = {
  list: async <T = any>(
    moduleKey: SectoralModuleKey,
    recordType: string,
    params?: { ward?: number; fiscalYear?: string; search?: string }
  ): Promise<T[]> => {
    const res: any = await api.get(`/sectoral-modules/${moduleKey}/${recordType}`, { params });
    return Array.isArray(res) ? res : (res?.data || []);
  },

  create: async <T = any>(
    moduleKey: SectoralModuleKey,
    recordType: string,
    payload: Record<string, any>
  ): Promise<T> => {
    const res: any = await api.post(`/sectoral-modules/${moduleKey}/${recordType}`, payload);
    return res?.data || res;
  },

  update: async <T = any>(
    moduleKey: SectoralModuleKey,
    recordType: string,
    id: string,
    payload: Record<string, any>
  ): Promise<T> => {
    const res: any = await api.put(`/sectoral-modules/${moduleKey}/${recordType}/${id}`, payload);
    return res?.data || res;
  },

  remove: async (
    moduleKey: SectoralModuleKey,
    recordType: string,
    id: string
  ): Promise<{ success: boolean; id: string }> => {
    const res: any = await api.delete(`/sectoral-modules/${moduleKey}/${recordType}/${id}`);
    return res?.data || res;
  },
};

import { api } from './client';

export type PublicNoticeCategory = 'notice' | 'news' | 'press_release' | 'activity' | 'event';

export interface PublicNoticeNewsItem {
  id: string;
  tenantId: string;
  category: PublicNoticeCategory;
  referenceNo: string;
  title: string;
  summary: string;
  bodyContent: string;
  wardNo: number;
  branchName: string;
  publishedDateBs: string;
  expiryDateAd?: string | null;
  attachmentUrl?: string | null;
  coverImageUrl?: string | null;
  galleryImages: string[];
  isBreakingTicker: boolean;
  isPinned: boolean;
  publishStatus: 'draft' | 'published' | 'archived';
  viewCount: number;
  publishedBy: string;
  publishedAt?: string | null;
}

export const publicNoticesApi = {
  listPublic: (params?: {
    category?: string;
    wardNo?: number;
    tickerOnly?: boolean;
    search?: string;
    limit?: number;
  }): Promise<{
    municipalityName: string;
    province: string;
    address: string;
    total: number;
    items: PublicNoticeNewsItem[];
  }> => api.get('/public-notices/public', { params }),

  getPublicDetail: (id: string): Promise<{ municipalityName: string; item: PublicNoticeNewsItem }> =>
    api.get(`/public-notices/public/${id}`),

  listAdmin: (params?: { category?: string; publishStatus?: string; search?: string }): Promise<{ items: PublicNoticeNewsItem[] }> =>
    api.get('/public-notices', { params }),

  createAdmin: (payload: Record<string, any>): Promise<PublicNoticeNewsItem> =>
    api.post('/public-notices', payload),

  updateAdmin: (id: string, payload: Record<string, any>): Promise<PublicNoticeNewsItem> =>
    api.patch(`/public-notices/${id}`, payload),

  deleteAdmin: (id: string): Promise<{ success: boolean }> =>
    api.delete(`/public-notices/${id}`),

  uploadMedia: (file: File): Promise<{ url: string; filename: string; size: number }> => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/public-notices/upload', fd);
  },

  publishFromCircular: (circularId: string): Promise<PublicNoticeNewsItem> =>
    api.post(`/public-notices/from-circular/${circularId}`, {}),
};

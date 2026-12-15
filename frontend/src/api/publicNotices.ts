import { api } from './client';

export type PublicNoticeCategory =
  | 'notice'
  | 'service_delivery'
  | 'recruitment'
  | 'procurement'
  | 'training'
  | 'news'
  | 'press_release'
  | 'activity'
  | 'event'
  | 'emergency';

export interface PublicNoticeNewsItem {
  id: string;
  tenantId?: string;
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
  sourceModule?: string;
  sourceKey?: string;
  actionUrl?: string;
  isExternalFeed?: boolean;
  alreadyArchived?: boolean;
  eventDateBs?: string;
  startTime?: string;
  endTime?: string;
  venue?: string;
  organizer?: string;
  showOnTv?: boolean;
}

export interface TvBoardBundle {
  municipalityName: string;
  province: string;
  address: string;
  schedules: PublicNoticeNewsItem[];
  activities: PublicNoticeNewsItem[];
  notices: PublicNoticeNewsItem[];
  tickerItems: PublicNoticeNewsItem[];
  charterTotal: number;
  charterHighlights: any[];
}

export const publicNoticesApi = {
  listPublic: (params?: {
    category?: string;
    wardNo?: number;
    branchName?: string;
    tickerOnly?: boolean;
    includeLinkedFeeds?: boolean;
    search?: string;
    limit?: number;
  }): Promise<{
    municipalityName: string;
    province: string;
    address: string;
    branches?: string[];
    total: number;
    items: PublicNoticeNewsItem[];
  }> => api.get('/public-notices/public', { params }),

  getPublicDetail: (id: string): Promise<{ municipalityName: string; item: PublicNoticeNewsItem }> =>
    api.get(`/public-notices/public/${id}`),

  listAdmin: (params?: { category?: string; publishStatus?: string; search?: string }): Promise<{ items: PublicNoticeNewsItem[] }> =>
    api.get('/public-notices', { params }),

  listSourceCandidates: (): Promise<{ items: PublicNoticeNewsItem[] }> =>
    api.get('/public-notices/source-candidates'),

  syncSources: (payload: { syncAll?: boolean; sourceKeys?: string[] }): Promise<{
    archivedCount: number;
    skippedDuplicates: number;
    items: PublicNoticeNewsItem[];
  }> => api.post('/public-notices/sync-sources', payload),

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

  getTvBoard: (): Promise<TvBoardBundle> => api.get('/public-notices/tv-board'),
};

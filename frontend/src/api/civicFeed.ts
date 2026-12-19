import { api } from './client';

export interface CivicCommentItem {
  id: string;
  postId: string;
  author: string;
  authorRole?: string;
  wardNo: number;
  role: 'citizen' | 'official' | 'representative' | string;
  text: string;
  timeAgo: string;
  createdAt?: string | null;
}

export interface CivicPollOption {
  text: string;
  votes: number;
}

export interface CivicPollData {
  question: string;
  totalVotes: number;
  userVotedOption?: number;
  options: CivicPollOption[];
}

export interface CivicPostItem {
  id: string;
  author: string;
  authorRole: string;
  authorType: 'official' | 'citizen' | 'representative' | 'organization' | string;
  authorUserId?: string | null;
  wardNo: number;
  timeAgo: string;
  title: string;
  content: string;
  category: string;
  sector: string;
  fiscalYear?: string;
  estimatedBudgetHint?: string;
  relatedProjectName?: string;
  officialStatus: string;
  officialResponse?: string;
  reviewedBy?: string;
  likesCount: number;
  userLiked: boolean;
  bookmarked?: boolean;
  comments: CivicCommentItem[];
  tags: string[];
  pollData?: CivicPollData | null;
  actionLink?: { label: string; url: string } | null;
  createdAt?: string | null;
}

export interface CivicFeedStats {
  totalPosts: number;
  budgetSuggestions: number;
  developmentSuggestions: number;
  wardIssues: number;
  activePolls: number;
  totalPollVotes: number;
  totalLikes: number;
  totalComments: number;
  officialResponses: number;
  includedInPlanCount: number;
}

export interface CivicFeedListResponse {
  items: CivicPostItem[];
  stats: CivicFeedStats;
  sectorBreakdown: Array<{ sector: string; count: number }>;
  ongoingProjects: Array<{
    id: string;
    name: string;
    wardNumber: number;
    sector: string;
    progressPercent: number;
    status: string;
  }>;
}

const VISITOR_STORAGE_KEY = 'civic_visitor_key_v1';

export function getCivicVisitorKey(): string {
  try {
    let key = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!key) {
      key = `vis_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(VISITOR_STORAGE_KEY, key);
    }
    return key;
  } catch {
    return 'vis_guest';
  }
}

export const civicFeedApi = {
  listPosts: async (params?: {
    category?: string;
    ward?: number;
    sector?: string;
    search?: string;
  }): Promise<CivicFeedListResponse> => {
    const res: any = await api.get('/civic-feed/posts', {
      params,
      headers: { 'X-Civic-Visitor': getCivicVisitorKey() },
    });
    return res?.data || res;
  },

  createPost: async (payload: {
    title: string;
    content: string;
    category: string;
    sector: string;
    wardNo: number;
    authorName?: string;
    estimatedBudgetHint?: string;
    relatedProjectName?: string;
    pollQuestion?: string;
    pollOptions?: string[];
  }): Promise<{ success: boolean; item: CivicPostItem }> => {
    const res: any = await api.post('/civic-feed/posts', payload);
    return res?.data || res;
  },

  toggleLike: async (
    postId: string
  ): Promise<{ success: boolean; likesCount: number; userLiked: boolean }> => {
    const res: any = await api.post(
      `/civic-feed/posts/${postId}/like`,
      { visitorKey: getCivicVisitorKey() },
      { headers: { 'X-Civic-Visitor': getCivicVisitorKey() } }
    );
    return res?.data || res;
  },

  votePoll: async (
    postId: string,
    optionIndex: number
  ): Promise<{ success: boolean; pollData: CivicPollData; userVotedOption: number }> => {
    const res: any = await api.post(
      `/civic-feed/posts/${postId}/vote`,
      { optionIndex, visitorKey: getCivicVisitorKey() },
      { headers: { 'X-Civic-Visitor': getCivicVisitorKey() } }
    );
    return res?.data || res;
  },

  addComment: async (
    postId: string,
    payload: { content: string; authorName?: string; wardNo?: number }
  ): Promise<{ success: boolean; comment: CivicCommentItem; officialStatus?: string }> => {
    const res: any = await api.post(`/civic-feed/posts/${postId}/comments`, payload);
    return res?.data || res;
  },

  updateStatus: async (
    postId: string,
    payload: { officialStatus: string; officialResponse?: string }
  ): Promise<{ success: boolean; item: CivicPostItem }> => {
    const res: any = await api.patch(`/civic-feed/posts/${postId}/status`, payload);
    return res?.data || res;
  },

  deletePost: async (postId: string): Promise<{ success: boolean }> => {
    const res: any = await api.delete(`/civic-feed/posts/${postId}`);
    return res?.data || res;
  },
};

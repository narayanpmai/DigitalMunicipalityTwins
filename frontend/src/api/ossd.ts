import { api } from './client';

export interface OssdDesk {
  id: string;
  tenantId: string;
  wardNumber: number;
  deskCode: string;
  deskNameNp: string;
  deskNameEn: string;
  counterNo: string;
  stepOrder: number;
  responsibilityNp: string;
  assignedStaffName: string;
  isActive: boolean;
  updatedAt?: string | null;
}

export interface OssdPriorityCategory {
  code: string;
  label_np: string;
  label_en: string;
  is_priority: boolean;
  prefix: string;
}

export interface OssdTokenLog {
  id: string;
  tokenId: string;
  fromDeskCode: string;
  toDeskCode: string;
  action: string;
  counterNo: string;
  actedBy: string;
  durationMinutes?: number | null;
  remarks: string;
  createdAt?: string | null;
}

export interface OssdToken {
  id: string;
  tenantId: string;
  tokenNo: string;
  tokenDate: string;
  wardNumber: number;
  citizenName: string;
  citizenPhone: string;
  citizenshipNo: string;
  serviceName: string;
  serviceCategory: string;
  applicationNo: string;
  priorityType: string;
  priorityLabelNp: string;
  isPriority: boolean;
  currentDeskCode: string;
  currentDeskNameNp: string;
  currentStepOrder: number;
  currentCounterNo: string;
  assignedBranch: string;
  status: 'waiting' | 'called' | 'serving' | 'completed' | 'no_show' | 'cancelled';
  estimatedWaitMinutes: number;
  slaTargetMinutes: number;
  issuedAt?: string | null;
  calledAt?: string | null;
  serviceStartedAt?: string | null;
  completedAt?: string | null;
  waitMinutes?: number | null;
  totalServiceMinutes?: number | null;
  isWithinSla?: boolean | null;
  isOfflineBackentry: boolean;
  remarks: string;
  logs?: OssdTokenLog[];
}

export interface OssdLiveDisplayData {
  tokenDate: string;
  wardNumber: number;
  desks: OssdDesk[];
  nowServing: OssdToken[];
  priorityWaiting: OssdToken[];
  generalWaiting: OssdToken[];
  recentlyCompleted: OssdToken[];
  summary: {
    totalToday: number;
    waitingTotal: number;
    priorityWaiting: number;
    servingNow: number;
    completedToday: number;
    avgWaitMinutes: number;
    avgServiceMinutes: number;
    slaCompliancePct: number;
  };
  serverTime: string;
}

export interface OssdQueueStats {
  tokenDate: string;
  totalTokens: number;
  priorityTokens: number;
  waitingCount: number;
  servingCount: number;
  completedCount: number;
  noShowCount: number;
  avgWaitMinutes: number;
  avgServiceMinutes: number;
  slaCompliancePct: number;
  byDesk: Record<string, { waiting: number; serving: number; completed: number }>;
}

export interface IssueTokenPayload {
  citizenName?: string;
  citizenPhone?: string;
  citizenshipNo?: string;
  serviceName: string;
  serviceCategory?: string;
  applicationNo?: string;
  priorityType: string;
  wardNumber: number;
  startDeskCode?: string;
  slaTargetMinutes?: number;
  isOfflineBackentry?: boolean;
  sendSms?: boolean;
  remarks?: string;
}

export interface TokenActionPayload {
  action: 'call' | 'recall' | 'start_serving' | 'transfer' | 'complete' | 'no_show' | 'cancel';
  targetDeskCode?: string;
  counterNo?: string;
  assignedBranch?: string;
  applicationNo?: string;
  remarks?: string;
  sendSms?: boolean;
}

export interface OssdFeedback {
  id: string;
  tenantId: string;
  wardNumber: number;
  tokenNo: string;
  applicationNo: string;
  serviceName: string;
  deskCode: string;
  citizenName: string;
  citizenPhone: string;
  isAnonymous: boolean;
  satisfactionLevel: 'very_satisfied' | 'satisfied' | 'neutral' | 'dissatisfied';
  satisfactionLabelNp: string;
  ratingScore: number;
  channel: 'qr' | 'online' | 'feedback_box' | 'help_desk';
  channelLabelNp: string;
  feedbackType: 'feedback' | 'suggestion' | 'grievance';
  comment: string;
  fiscalYear: string;
  quarter: string;
  status: 'received' | 'reviewed' | 'addressed';
  grievanceOfficerNotes: string;
  addressedBy: string;
  addressedAt?: string | null;
  createdAt?: string | null;
}

export interface CreateFeedbackPayload {
  wardNumber?: number;
  tokenNo?: string;
  applicationNo?: string;
  serviceName?: string;
  deskCode?: string;
  citizenName?: string;
  citizenPhone?: string;
  isAnonymous?: boolean;
  satisfactionLevel: 'very_satisfied' | 'satisfied' | 'neutral' | 'dissatisfied';
  ratingScore?: number;
  channel?: 'qr' | 'online' | 'feedback_box' | 'help_desk';
  feedbackType?: 'feedback' | 'suggestion' | 'grievance';
  comment?: string;
  fiscalYear?: string;
  quarter?: string;
}

export interface QuarterlyFeedbackReport {
  fiscalYear: string;
  quarter: string;
  wardNumber: number;
  generatedAt: string;
  totalFeedbacks: number;
  satisfactionRatePct: number;
  avgRatingOutOf5: number;
  bySatisfactionLevel: Record<string, { labelNp: string; count: number; pct: number }>;
  byChannel: Record<string, { labelNp: string; count: number; pct: number }>;
  grievanceMetrics: {
    totalGrievances: number;
    resolvedGrievances: number;
    resolutionRatePct: number;
    avgResolutionHours: number;
  };
  grievanceOfficer: {
    fullName: string;
    designation: string;
    phone: string;
    email: string;
  } | null;
  recentComments: OssdFeedback[];
}

export const ossdApi = {
  getMeta: () =>
    api.get<{ desks: any[]; priorityCategories: OssdPriorityCategory[] }>('/ossd/meta'),

  lookupReturningCitizen: (q: string) =>
    api.get<{
      found: boolean;
      isReturningCitizen: boolean;
      fullName?: string;
      phone?: string;
      wardNumber?: number;
      tole?: string;
      citizenshipNo?: string;
      suggestedPriorityType?: string;
      suggestedPriorityLabelNp?: string;
      totalPreviousServices: number;
      ossdVisitsCount?: number;
      onlineApplicationsCount?: number;
      openComplaintsCount?: number;
      activeApplications?: Array<{ applicationNo: string; serviceName: string; status: string }>;
      recentServices: Array<{ source: string; referenceNo: string; serviceName: string; status: string; date: string }>;
      reusableDocuments: Array<{ name?: string; url?: string }>;
    }>('/ossd/citizen-lookup', { params: { q } }),

  getDesks: (wardNumber = 0) =>
    api.get<OssdDesk[]>('/ossd/desks', { params: { wardNumber } }),

  updateDesk: (deskId: string, payload: Partial<Pick<OssdDesk, 'counterNo' | 'assignedStaffName' | 'isActive' | 'deskNameNp'>>) =>
    api.put<OssdDesk>(`/ossd/desks/${deskId}`, payload),

  issueToken: (payload: IssueTokenPayload) =>
    api.post<OssdToken>('/ossd/tokens', payload),

  listTokens: (params?: {
    tokenDate?: string;
    wardNumber?: number;
    deskCode?: string;
    status?: string;
    priorityOnly?: boolean;
    search?: string;
  }) => api.get<OssdToken[]>('/ossd/tokens', { params }),

  trackToken: (tokenOrAppNo: string) =>
    api.get<OssdToken>(`/ossd/tokens/track/${encodeURIComponent(tokenOrAppNo)}`),

  getLiveDisplay: (wardNumber = 0) =>
    api.get<OssdLiveDisplayData>('/ossd/display/live', { params: { wardNumber } }),

  callNext: (deskCode: string, wardNumber = 0, counterNo?: string) =>
    api.post<OssdToken>(`/ossd/desks/${deskCode}/call-next`, {}, { params: { wardNumber, counterNo } }),

  performAction: (tokenId: string, payload: TokenActionPayload) =>
    api.post<OssdToken>(`/ossd/tokens/${tokenId}/action`, payload),

  getStats: (params?: { tokenDate?: string; wardNumber?: number }) =>
    api.get<OssdQueueStats>('/ossd/stats', { params }),

  submitFeedback: (payload: CreateFeedbackPayload) =>
    api.post<OssdFeedback>('/ossd/feedback', payload),

  listFeedback: (params?: {
    wardNumber?: number;
    channel?: string;
    satisfactionLevel?: string;
    quarter?: string;
    fiscalYear?: string;
    status?: string;
  }) => api.get<OssdFeedback[]>('/ossd/feedback', { params }),

  reviewFeedback: (feedbackId: string, payload: { status: string; grievanceOfficerNotes?: string }) =>
    api.patch<OssdFeedback>(`/ossd/feedback/${feedbackId}`, payload),

  getQuarterlyFeedbackReport: (params?: {
    fiscalYear?: string;
    quarter?: string;
    wardNumber?: number;
  }) => api.get<QuarterlyFeedbackReport>('/ossd/feedback/quarterly-report', { params }),

  getKpiDashboard: (params?: { fiscalYear?: string; wardNumber?: number }) =>
    api.get<any>('/ossd/kpi-dashboard', { params }),

  updateAnnualAssessment: (payload: Record<string, any>) =>
    api.put<any>('/ossd/annual-assessment', payload),

  getMinistryProgressReport: (params?: { fiscalYear?: string; wardNumber?: number }) =>
    api.get<{
      fiscalYear: string;
      wardNumber: number;
      generatedAt: string;
      kpiSummary: Record<string, any>;
      sections: Array<{ no: number; title: string; content: string }>;
    }>('/ossd/progress-report', { params }),

  getRoster: (wardNumber?: number) =>
    api.get<{ roles: Array<{ code: string; labelNp: string }>; items: any[] }>('/ossd/roster', {
      params: wardNumber !== undefined ? { wardNumber } : undefined,
    }),

  createRosterEntry: (payload: Record<string, any>) => api.post<any>('/ossd/roster', payload),

  deleteRosterEntry: (id: string) => api.delete<any>(`/ossd/roster/${id}`),

  getCommitteeMeetings: (fiscalYear?: string) =>
    api.get<{ nextSuggestedWardRotation: number; totalMeetings: number; items: any[] }>('/ossd/committee-meetings', {
      params: fiscalYear ? { fiscalYear } : undefined,
    }),

  createCommitteeMeeting: (payload: Record<string, any>) => api.post<any>('/ossd/committee-meetings', payload),

  getOnboardingForm: () => api.get<any>('/ossd/onboarding-form'),

  saveOnboardingForm: (payload: Record<string, any>) => api.put<any>('/ossd/onboarding-form', payload),

  getActiveMaintenance: () => api.get<any[]>('/ossd/maintenance/active'),

  createMaintenanceNotice: (payload: Record<string, any>) => api.post<any>('/ossd/maintenance', payload),

  deactivateMaintenanceNotice: (id: string) => api.patch<any>(`/ossd/maintenance/${id}/deactivate`, {}),
};

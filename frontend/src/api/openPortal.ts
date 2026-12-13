import { api } from './client';

export interface VendorRosterItem {
  id: string;
  firmName: string;
  contactPerson?: string;
  panVatNo?: string;
  registrationNo?: string;
  taxClearanceFy?: string;
  taxClearanceUrl?: string | null;
  registrationDocUrl?: string | null;
  vendorType: string;
  sectorCategory: string;
  wardNo: number;
  address: string;
  phone?: string;
  email?: string;
  rosterToken: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string | null;
  remarks?: string;
}

export interface BoqItem {
  itemName: string;
  unit: string;
  qty: number;
  spec?: string;
}

export interface ProcurementNoticeItem {
  id: string;
  fiscalYear: string;
  noticeNo: string;
  title: string;
  noticeType: 'goods' | 'works' | 'consulting';
  procurementMethod: string;
  estimatedAmountNpr: number;
  boqTorSummary: string;
  boqItems: BoqItem[];
  torDocUrl?: string | null;
  publishDateBs: string;
  deadlineDateBs: string;
  deadlineAt?: string | null;
  isAcceptingSubmissions: boolean;
  status: string;
  linkedProcurementId?: string | null;
  awardedSubmissionId?: string | null;
  submissionCount?: number;
}

export interface VendorSubmissionItem {
  id: string;
  noticeId: string;
  vendorName: string;
  panVatNo: string;
  phone: string;
  email: string;
  submissionCode: string;
  itemRates: Array<{ itemName: string; unit: string; qty: number; unitRate: number; lineTotal: number }>;
  quotedAmountNpr: number | null;
  technicalProposalSummary: string;
  technicalDocUrl?: string | null;
  financialDocUrl?: string | null;
  sealedLockStatus: 'sealed' | 'opened';
  technicalScore: number;
  financialScore: number;
  totalScore: number;
  evaluationRank?: number | null;
  selectionResult: string;
  evaluatorRemarks: string;
  submittedAt?: string | null;
}

export interface TrainingProgramItem {
  id: string;
  fiscalYear: string;
  programCode: string;
  title: string;
  sectorTheme: string;
  trainerOrInstitute: string;
  quotaSeats: number;
  targetGroup: string;
  venue: string;
  wardNo: number;
  startDateBs: string;
  endDateBs: string;
  applicationDeadlineBs: string;
  applicationDeadlineAt?: string | null;
  isAcceptingApplications: boolean;
  durationDays: number;
  description: string;
  status: string;
  applicantCount?: number;
  selectedCount?: number;
}

export interface TrainingCertificateItem {
  id: string;
  certificateNo: string;
  qrToken: string;
  participantName: string;
  citizenshipNo: string;
  wardNo: number;
  trainingTitle: string;
  trainerOrInstitute: string;
  startDateBs: string;
  endDateBs: string;
  attendancePercent: number;
  gradeOrRemark: string;
  issuedDateBs: string;
  issuedByName: string;
  isRevoked: boolean;
}

export interface TrainingApplicationItem {
  id: string;
  programId: string;
  registrationCode: string;
  applicantName: string;
  citizenshipNo: string;
  wardNo: number;
  phone: string;
  email: string;
  targetCategory: string;
  qualification: string;
  motivation: string;
  supportingDocUrl?: string | null;
  selectionStatus: 'applied' | 'shortlisted' | 'selected' | 'rejected';
  attendancePercent: number;
  completionResult: string;
  adminRemarks: string;
  appliedAt?: string | null;
  certificate?: TrainingCertificateItem | null;
}

export const openPortalApi = {
  // ---- Open Procurement & Consultancy ----
  getPublicProcurementOverview: (params?: { noticeType?: string; search?: string }): Promise<{
    municipalityName: string;
    province: string;
    address: string;
    fiscalYear: string;
    notices: ProcurementNoticeItem[];
    approvedVendors: VendorRosterItem[];
  }> => api.get('/open-procurement/public-overview', { params }),

  uploadProcurementDoc: (file: File): Promise<{ url: string; filename: string; size: number }> => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/open-procurement/upload-doc', fd);
  },

  registerVendorPublic: (payload: Record<string, any>): Promise<VendorRosterItem> =>
    api.post('/open-procurement/vendor-roster', payload),

  trackVendorPublic: (panOrToken: string): Promise<VendorRosterItem & { remarks?: string }> =>
    api.get('/open-procurement/vendor-track', { params: { panOrToken } }),

  submitBidPublic: (noticeId: string, payload: Record<string, any>): Promise<{
    submissionCode: string;
    vendorName: string;
    sealedLockStatus: string;
    selectionResult: string;
  }> => api.post(`/open-procurement/notices/${noticeId}/submit`, payload),

  trackSubmissionPublic: (code: string): Promise<{
    submissionCode: string;
    vendorName: string;
    sealedLockStatus: string;
    selectionResult: string;
    evaluationRank?: number | null;
    noticeTitle?: string;
    noticeStatus?: string;
  }> => api.get('/open-procurement/track', { params: { code } }),

  // Admin Procurement
  listRostersAdmin: (status?: string): Promise<{ items: VendorRosterItem[] }> =>
    api.get('/open-procurement/rosters', { params: status ? { status } : undefined }),

  decideRosterAdmin: (rosterId: string, payload: { decision: 'approved' | 'rejected' | 'pending'; remarks?: string }) =>
    api.post(`/open-procurement/rosters/${rosterId}/decision`, payload),

  listNoticesAdmin: (params?: { fiscalYear?: string; noticeType?: string }): Promise<{ items: ProcurementNoticeItem[] }> =>
    api.get('/open-procurement/notices', { params }),

  createNoticeAdmin: (payload: Record<string, any>): Promise<ProcurementNoticeItem> =>
    api.post('/open-procurement/notices', payload),

  listSubmissionsAdmin: (noticeId: string): Promise<{ notice: ProcurementNoticeItem; items: VendorSubmissionItem[] }> =>
    api.get(`/open-procurement/notices/${noticeId}/submissions`),

  openSealedSubmissions: (noticeId: string): Promise<{ openedCount: number; noticeStatus: string }> =>
    api.post(`/open-procurement/notices/${noticeId}/open-sealed`, {}),

  evaluateSubmissionsAdmin: (noticeId: string, evaluations: Array<Record<string, any>>) =>
    api.post(`/open-procurement/notices/${noticeId}/evaluate`, { evaluations }),

  awardNoticeWinner: (noticeId: string, submissionId: string) =>
    api.post(`/open-procurement/notices/${noticeId}/award`, { submissionId }),

  // ---- Open Citizen Training ----
  getPublicTrainingPrograms: (params?: { sectorTheme?: string; search?: string }): Promise<{
    municipalityName: string;
    province: string;
    address: string;
    logoUrl: string;
    fiscalYear: string;
    items: TrainingProgramItem[];
  }> => api.get('/open-training/public-programs', { params }),

  uploadTrainingDoc: (file: File): Promise<{ url: string; filename: string; size: number }> => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/open-training/upload-doc', fd);
  },

  applyTrainingPublic: (programId: string, payload: Record<string, any>): Promise<{
    registrationCode: string;
    applicantName: string;
    selectionStatus: string;
  }> => api.post(`/open-training/programs/${programId}/apply`, payload),

  trackTrainingPublic: (code: string): Promise<{
    registrationCode: string;
    applicantName: string;
    wardNo?: number;
    selectionStatus: string;
    attendancePercent: number;
    completionResult: string;
    programTitle?: string;
    startDateBs?: string;
    venue?: string;
    certificateQrToken?: string | null;
    certificateNo?: string | null;
  }> => api.get('/open-training/track', { params: { code } }),

  verifyCertificatePublic: (qrToken: string): Promise<{
    valid: boolean;
    certificate: TrainingCertificateItem;
    municipalityName: string;
    province: string;
    address: string;
    logoUrl: string;
  }> => api.get(`/open-training/verify-certificate/${encodeURIComponent(qrToken)}`),

  // Admin Training
  listProgramsAdmin: (fiscalYear?: string): Promise<{ items: TrainingProgramItem[] }> =>
    api.get('/open-training/programs', { params: fiscalYear ? { fiscalYear } : undefined }),

  createProgramAdmin: (payload: Record<string, any>): Promise<TrainingProgramItem> =>
    api.post('/open-training/programs', payload),

  updateProgramAdmin: (programId: string, payload: Record<string, any>): Promise<TrainingProgramItem> =>
    api.patch(`/open-training/programs/${programId}`, payload),

  listApplicationsAdmin: (programId: string, selectionStatus?: string): Promise<{
    program: TrainingProgramItem;
    items: TrainingApplicationItem[];
  }> => api.get(`/open-training/programs/${programId}/applications`, { params: selectionStatus ? { selectionStatus } : undefined }),

  updateApplicationStatusAdmin: (appId: string, payload: Record<string, any>): Promise<TrainingApplicationItem> =>
    api.post(`/open-training/applications/${appId}/status`, payload),

  issueCertificateAdmin: (programId: string, appId: string, payload: Record<string, any>): Promise<{
    certificate: TrainingCertificateItem;
    municipalityName: string;
    province: string;
    address: string;
    logoUrl: string;
  }> => api.post(`/open-training/programs/${programId}/issue-certificate/${appId}`, payload),
};

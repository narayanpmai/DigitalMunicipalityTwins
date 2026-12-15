import { api } from './client';

export interface EvaluationMetricsSnapshot {
  branchMatchedNames?: string[];
  hasBranchReportData?: boolean;
  planCount?: number;
  freezeRiskPlansCount?: number;
  quarterlyTargetNpr?: number;
  reportedExpenditureNpr?: number;
  financialProgressPercent?: number;
  avgPhysicalProgressPercent?: number;
  monthlyReportsCount?: number;
  onTimeReportsCount?: number;
  overdueReportsCount?: number;
  approvedReportsCount?: number;
  revisionRequestedCount?: number;
  personalSubmittedReportsCount?: number;
  personalOnTimeReportsCount?: number;
  totalTasks?: number;
  completedTasks?: number;
  inProgressTasks?: number;
  todoTasks?: number;
  syncedAt?: string;
}

export interface StaffPerformanceEvaluationItem {
  id: string;
  tenantId: string;
  employeeId: string;
  employeeCode?: string | null;
  employeeName: string;
  designation?: string | null;
  branchName: string;
  branchCode?: string | null;
  isDepartmentHead: boolean;
  fiscalYear: string;
  periodType: string;
  quarter: string;
  branchMaxScore: number;
  taskMaxScore: number;
  slaOnTimeScore: number;
  branchProgressScore: number;
  autoBranchScore: number;
  autoTaskScore: number;
  metricsSnapshot: EvaluationMetricsSnapshot;
  workingDays: number;
  presentDays: number;
  lateDays: number;
  leaveDays: number;
  absentDays: number;
  uniformCompliantDays: number;
  attendanceScore: number;
  dressCodeScore: number;
  conductScore: number;
  conductTotalScore: number;
  isAlwaysInUniform: boolean;
  isPunctual: boolean;
  citizenFriendlyBehavior: boolean;
  conductRemarks?: string | null;
  conductEvaluatedBy?: string | null;
  conductEvaluatedAt?: string | null;
  selfAppraisalNotes?: string | null;
  torHighlights?: string | null;
  selfSubmittedAt?: string | null;
  caoExecutionScore: number;
  caoDisciplineScore: number;
  caoSpecialScore: number;
  caoTotalScore: number;
  caoRemarks?: string | null;
  caoReviewerUserId?: string | null;
  caoReviewerName?: string | null;
  caoReviewedAt?: string | null;
  totalScore: number;
  grade: string;
  status: 'draft' | 'conduct_scored' | 'cao_approved' | 'revision_requested';
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface EvaluationListResponse {
  items: StaffPerformanceEvaluationItem[];
  municipalityName: string;
  summary: {
    totalEvaluations: number;
    approvedCount: number;
    pendingCaoCount: number;
    averageScore: number;
    averageConductScore: number;
    averageCaoScore: number;
    topPerformersCount: number;
    alwaysUniformCount: number;
  };
}

export interface EmployeeLiveMetricsResponse {
  employeeId: string;
  employeeCode?: string | null;
  employeeName: string;
  designation?: string | null;
  branchName: string;
  isDepartmentHead: boolean;
  fiscalYear: string;
  quarter: string;
  liveMetrics: {
    branchMaxScore: number;
    taskMaxScore: number;
    slaOnTimeScore: number;
    branchProgressScore: number;
    autoBranchScore: number;
    autoTaskScore: number;
    snapshot: EvaluationMetricsSnapshot;
  };
  evaluation: StaffPerformanceEvaluationItem | null;
}

export const employeeEvaluationsApi = {
  list: (params?: {
    fiscalYear?: string;
    quarter?: string;
    branchName?: string;
    status?: string;
    employeeId?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.fiscalYear) sp.set('fiscalYear', params.fiscalYear);
    if (params?.quarter) sp.set('quarter', params.quarter);
    if (params?.branchName) sp.set('branchName', params.branchName);
    if (params?.status) sp.set('status', params.status);
    if (params?.employeeId) sp.set('employeeId', params.employeeId);
    const qs = sp.toString();
    return api.get<EvaluationListResponse>(`/employee-evaluations${qs ? `?${qs}` : ''}`);
  },

  getEmployeeLiveMetrics: (
    employeeId: string,
    params?: { fiscalYear?: string; quarter?: string }
  ) => {
    const sp = new URLSearchParams();
    if (params?.fiscalYear) sp.set('fiscalYear', params.fiscalYear);
    if (params?.quarter) sp.set('quarter', params.quarter);
    const qs = sp.toString();
    return api.get<EmployeeLiveMetricsResponse>(
      `/employee-evaluations/employee/${encodeURIComponent(employeeId)}/live-metrics${qs ? `?${qs}` : ''}`
    );
  },

  generateQuarterly: (payload: {
    fiscalYear: string;
    quarter: string;
    branchName?: string;
    employeeId?: string;
  }) => api.post<{ createdCount: number; syncedCount: number; items: StaffPerformanceEvaluationItem[] }>('/employee-evaluations/generate-quarterly', payload),

  updateConduct: (
    evalId: string,
    payload: {
      refreshAutoMetrics?: boolean;
      autoComputeFromAttendanceDays?: boolean;
      workingDays?: number;
      presentDays?: number;
      lateDays?: number;
      leaveDays?: number;
      absentDays?: number;
      uniformCompliantDays?: number;
      attendanceScore?: number;
      dressCodeScore?: number;
      conductScore?: number;
      isAlwaysInUniform?: boolean;
      isPunctual?: boolean;
      citizenFriendlyBehavior?: boolean;
      conductRemarks?: string;
      selfAppraisalNotes?: string;
      torHighlights?: string;
    }
  ) => api.put<StaffPerformanceEvaluationItem>(`/employee-evaluations/${encodeURIComponent(evalId)}`, payload),

  caoReview: (
    evalId: string,
    payload: {
      caoExecutionScore: number;
      caoDisciplineScore: number;
      caoSpecialScore: number;
      caoRemarks?: string;
      decision: 'approved' | 'revision_requested' | 'draft_saved';
    }
  ) => api.post<StaffPerformanceEvaluationItem>(`/employee-evaluations/${encodeURIComponent(evalId)}/cao-review`, payload),

  remove: (evalId: string) =>
    api.delete<{ message: string; id: string }>(`/employee-evaluations/${encodeURIComponent(evalId)}`),
};

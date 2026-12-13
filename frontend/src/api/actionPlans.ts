import { api } from './client';

export interface ActionPlanItem {
  id: string;
  tenantId: string;
  fiscalYear: string;
  branchId?: string | null;
  branchName: string;
  budgetId?: string | null;
  subHeadNo?: string | null;
  programTitle: string;
  sector: string;
  wardNumber: number;
  measurableUnit: string;
  annualPhysicalTarget: number;
  annualBudgetNpr: number;
  q1PhysicalTarget: number;
  q2PhysicalTarget: number;
  q3PhysicalTarget: number;
  q4PhysicalTarget: number;
  q1FinancialTarget: number;
  q2FinancialTarget: number;
  q3FinancialTarget: number;
  q4FinancialTarget: number;
  procurementMethod: string;
  estimateTargetDateBs?: string | null;
  tenderPublishDateBs?: string | null;
  contractTargetDateBs?: string | null;
  completionTargetDateBs?: string | null;
  quarterFocus: string;
  freezeRiskFlag: boolean;
  pushedProcurementId?: string | null;
  status: string;
  remarks?: string | null;
}

export interface BranchMonthlyReportItem {
  id: string;
  actionPlanId?: string | null;
  branchName: string;
  fiscalYear: string;
  monthNepali: string;
  quarter: string;
  physicalAchievedQty: number;
  physicalProgressPercent: number;
  monthlyExpenditureNpr: number;
  cumulativeExpenditureNpr: number;
  challengesFaced?: string | null;
  correctiveActions?: string | null;
  nextMonthPlan?: string | null;
  submittedByName?: string | null;
  submittedAt?: string | null;
  slaDueDateAd?: string | null;
  isOnTime?: boolean | null;
  caoReviewStatus: 'draft' | 'submitted' | 'approved' | 'revision_requested';
  caoRemarks?: string | null;
  reviewedByName?: string | null;
  reviewedAt?: string | null;
}

export interface QuarterlyRollupResponse {
  fiscalYear: string;
  quarter: string;
  municipalityName: string;
  totals: {
    totalPlans: number;
    annualBudgetNpr: number;
    quarterlyTargetNpr: number;
    reportedExpenditureNpr: number;
    monthlyReportsCount: number;
    approvedReportsCount: number;
    onTimeReportsCount: number;
  };
  branches: Array<{
    branchName: string;
    planCount: number;
    annualBudgetNpr: number;
    quarterlyTargetNpr: number;
    reportedExpenditureNpr: number;
    avgPhysicalProgressPercent: number;
    financialProgressPercent: number;
    monthlyReportsCount: number;
    approvedReportsCount: number;
    onTimeReportsCount: number;
    freezeRiskPlansCount: number;
  }>;
}

export const actionPlansApi = {
  listPlans: (params?: {
    fiscalYear?: string;
    branchName?: string;
    quarterFocus?: string;
    freezeRiskOnly?: boolean;
    search?: string;
  }): Promise<{
    items: ActionPlanItem[];
    branches: string[];
    summary: {
      totalPlans: number;
      totalBudgetNpr: number;
      q1Q2TimelyCount: number;
      freezeRiskCount: number;
      pushedToProcurementCount: number;
    };
  }> => api.get('/action-plans', { params }),

  getUnlinkedBudgets: (fiscalYear?: string): Promise<{ fiscalYear: string; totalUnlinked: number; items: any[] }> =>
    api.get('/action-plans/unlinked-budgets', { params: fiscalYear ? { fiscalYear } : undefined }),

  createFromBudgets: (payload: {
    budgetIds?: string[];
    branchName: string;
    fiscalYear: string;
    quarterFocus?: string;
    contractTargetDateBs?: string;
    procurementMethod?: string;
    measurableUnit?: string;
    annualPhysicalTarget?: number;
  }): Promise<{ createdCount: number; items: ActionPlanItem[] }> =>
    api.post('/action-plans/from-budget', payload),

  createPlan: (payload: Partial<ActionPlanItem>): Promise<ActionPlanItem> =>
    api.post('/action-plans', payload),

  bulkImportPlans: (payload: { fiscalYear: string; rows: Partial<ActionPlanItem>[] }): Promise<{ success: boolean; inserted: number }> =>
    api.post('/action-plans/bulk-import', payload),

  deletePlan: (id: string): Promise<{ success: boolean }> =>
    api.delete(`/action-plans/${id}`),

  pushToProcurement: (id: string): Promise<{ alreadyPushed: boolean; procurementId: string; procurementNo?: string; actionPlan: ActionPlanItem }> =>
    api.post(`/action-plans/${id}/push-to-procurement`, {}),

  listMonthlyReports: (params?: {
    fiscalYear?: string;
    branchName?: string;
    quarter?: string;
    caoReviewStatus?: string;
  }): Promise<{
    items: BranchMonthlyReportItem[];
    slaSummary: {
      totalReports: number;
      onTimeCount: number;
      overdueCount: number;
      pendingCaoReviewCount: number;
      approvedCount: number;
    };
  }> => api.get('/action-plans/monthly-reports', { params }),

  createMonthlyReport: (payload: Partial<BranchMonthlyReportItem> & { submitImmediately?: boolean; slaDueDateAd?: string }): Promise<BranchMonthlyReportItem> =>
    api.post('/action-plans/monthly-reports', payload),

  submitMonthlyReport: (id: string): Promise<BranchMonthlyReportItem> =>
    api.post(`/action-plans/monthly-reports/${id}/submit`, {}),

  reviewMonthlyReportByCao: (id: string, payload: { decision: 'approved' | 'revision_requested'; caoRemarks?: string }): Promise<BranchMonthlyReportItem> =>
    api.post(`/action-plans/monthly-reports/${id}/cao-review`, payload),

  getQuarterlyRollup: (params?: { fiscalYear?: string; quarter?: string; branchName?: string }): Promise<QuarterlyRollupResponse> =>
    api.get('/action-plans/quarterly-rollup', { params }),

  saveQuarterlyExecutiveReport: (payload: { fiscalYear: string; quarter: string; branchScope?: string; executiveDecision?: string }): Promise<any> =>
    api.post('/action-plans/quarterly-executive-reports', payload),
};

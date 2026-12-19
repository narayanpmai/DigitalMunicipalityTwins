import { api } from './client';

export interface ActionPlanItem {
  id: string;
  tenantId: string;
  fiscalYear: string;
  branchId?: string | null;
  branchName: string;
  budgetId?: string | null;
  subHeadNo?: string | null;
  activityCode?: string | null;
  isHeading?: boolean;
  programTitle: string;
  sector: string;
  subSector?: string | null;
  sourceOfFund?: string | null;
  costCenter?: string | null;
  wardNumber: number;
  measurableUnit: string;
  annualPhysicalTarget: number;
  annualBudgetNpr: number;
  scheduleMonths?: number[];
  responsiblePerson?: string | null;
  sortOrder?: number;
  q1PhysicalTarget: number;
  q2PhysicalTarget: number;
  q3PhysicalTarget: number;
  q4PhysicalTarget: number;
  q1FinancialTarget: number;
  q2FinancialTarget: number;
  q3FinancialTarget: number;
  q4FinancialTarget: number;
  procurementCategory?: string | null;
  procurementInclusion?: string | null;
  isEgp?: boolean;
  packageNo?: string | null;
  implementationLocation?: string | null;
  procurementDecisionNote?: string | null;
  procurementMethod: string;
  estimateTargetDateBs?: string | null;
  tenderPublishDateBs?: string | null;
  contractTargetDateBs?: string | null;
  completionTargetDateBs?: string | null;
  quarterFocus: string;
  freezeRiskFlag: boolean;
  pushedProcurementId?: string | null;
  alreadySyncedToProject?: boolean;
  linkedProjectId?: string | null;
  linkedProjectCode?: string | null;
  status: string;
  implementationStage?: string;
  actualExpenditureNpr?: number;
  physicalProgressPercent?: number;
  lastProgressNote?: string | null;
  remarks?: string | null;
}

export type ImplementationStage =
  | 'not_started'
  | 'estimate_design'
  | 'procurement_contract'
  | 'ongoing'
  | 'completed'
  | 'stalled';

export type ReportingUnitType =
  | 'branch'
  | 'ward'
  | 'health'
  | 'livestock'
  | 'agriculture'
  | 'education'
  | 'infrastructure'
  | 'social';

export interface ProgressAccessProfile {
  userId: string;
  role: string;
  isCaoOrAdmin: boolean;
  isInfoOfficer: boolean;
  isOversightViewer: boolean;
  ownBranches: string[];
}

export interface ProgramProgressRow {
  actionPlanId: string;
  subHeadNo: string;
  programTitle: string;
  sector: string;
  wardNumber: number;
  measurableUnit?: string;
  annualPhysicalTarget?: number;
  annualBudgetNpr: number;
  quarterTargetNpr: number;
  implementationStage: ImplementationStage | string;
  expenditureNpr: number;
  physicalProgressPercent: number;
  remarks: string;
}

export interface BranchProgramPrefillResponse {
  fiscalYear: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  branchName: string;
  branchHeadName: string;
  unitType: ReportingUnitType;
  wardNumber: number;
  programItems: ProgramProgressRow[];
  unitIndicators: Record<string, number>;
  totals: {
    programCount: number;
    annualBudgetNpr: number;
    quarterTargetNpr: number;
    expenditureNpr: number;
    avgPhysicalProgressPercent: number;
    stageCounts: Record<string, number>;
  };
}

export interface WorksSyncCandidate extends ActionPlanItem {
  alreadySyncedToProject: boolean;
  linkedProjectId?: string | null;
  linkedProjectCode?: string | null;
  mappedMarfat: string;
  mappedExecutionMethod: string;
}

export type WorksIncludeScope = 'all_works' | 'included_only' | 'pending_only';

export interface WorksCandidatesResponse {
  fiscalYear: string;
  includeScope?: WorksIncludeScope;
  totalCandidates: number;
  totalAllActiveWorks?: number;
  includedWorksCount?: number;
  pendingReviewWorksCount?: number;
  alreadySyncedCount: number;
  pendingSyncCount: number;
  totalBudgetNpr: number;
  items: WorksSyncCandidate[];
}

export interface SyncWorksToProjectsResponse {
  fiscalYear: string;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  totalProcessed: number;
  syncedProjects: Array<{
    actionPlanId: string;
    projectId: string;
    projectCode: string;
    name: string;
    marfat?: string;
    executionMethod?: string;
    budget?: number;
    agreementStatus?: string;
    action: 'created' | 'updated' | 'skipped';
  }>;
}

export interface BudgetCascadeSummary {
  fiscalYear: string;
  budgetsCreated: number;
  budgetsUpdated: number;
  totalBudgetsAffected: number;
  budgetSourcesCreated: number;
  actionPlansCreated: number;
  actionPlansUpdated: number;
  totalActionPlansAffected: number;
  procurementIncludedCount: number;
  procurementWorksCount: number;
  procurementGoodsCount: number;
  procurementServicesCount: number;
  procurementPendingCount: number;
  procurementExcludedCount: number;
  projectsCreated: number;
  projectsUpdated: number;
  projectsSkipped: number;
  totalProjectsAffected: number;
  totalAllocatedBudgetNpr: number;
  freezeRiskCount: number;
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
  unitType?: ReportingUnitType | string;
  programUpdates?: ProgramProgressRow[];
  unitIndicators?: Record<string, number>;
  submittedByUserId?: string | null;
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
    completedPlansCount?: number;
    ongoingPlansCount?: number;
    notStartedPlansCount?: number;
    stalledPlansCount?: number;
  }>;
}

export interface ParsedBudgetExcelRow {
  serialNo?: string;
  subHeadNo: string;
  sector: string;
  subSector: string;
  branchName: string;
  programTitle: string;
  costCenter?: string;
  sourceOfFund?: string;
  wardNumber: number;
  measurableUnit: string;
  annualPhysicalTarget: number;
  annualBudgetNpr: number;
  q1FinancialTarget?: number | null;
  q2FinancialTarget?: number | null;
  q3FinancialTarget?: number | null;
  q4FinancialTarget?: number | null;
  procurementMethod: string;
  quarterFocus: string;
  freezeRiskFlag?: boolean;
}

export interface ParseBudgetExcelResponse {
  fileName: string;
  detectedFormat: string;
  detectedFiscalYear?: string;
  totalRawRows: number;
  looksLikeNonBudget: boolean;
  detectedBannerText?: string;
  warnings: string[];
  headerRowIndex: number;
  columns: Array<{ index: number; name: string }>;
  suggestedMapping: Record<string, number | null>;
  parsedItems: ParsedBudgetExcelRow[];
}

export interface SourceBudgetSummaryItem {
  sourceOfFund: string;
  planCount: number;
  q1Total: number;
  q2Total: number;
  q3Total: number;
  q4Total: number;
  totalBudgetNpr: number;
}

export interface ProcurementSummaryStats {
  rule8ThresholdNpr: number;
  totalRows: number;
  includedCount: number;
  mandatoryOver10LakhCount: number;
  mandatoryEgpUnder10LakhCount: number;
  pendingReviewCount: number;
  excludedCount: number;
  worksCount: number;
  goodsCount: number;
  servicesCount: number;
  programReviewCount: number;
  nonProcurementCount: number;
  includedBudgetNpr: number;
  multiSourceDuplicateCount: number;
}

export interface MultiSourceGroupItem {
  programTitle: string;
  subHeadNo: string;
  rowCount: number;
  combinedBudgetNpr: number;
  planIds: string[];
  sources: string[];
  alreadyMerged: boolean;
  packageNo: string;
}

export interface QuarterMetaItem {
  code: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  titleNp: string;
  monthsNp: string;
  labelNp: string;
  order: number;
}

export interface BranchQuarterlyReportItem {
  id: string;
  tenantId: string;
  branchId?: string | null;
  branchName: string;
  fiscalYear: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  periodLabelNp: string;
  majorActivitiesSummary: string;
  servicesDeliveredSummary: string;
  beneficiariesCount: number;
  allocatedBudgetNpr: number;
  expenditureNpr: number;
  financialProgressPercent: number;
  physicalProgressPercent: number;
  completedProgramsCount: number;
  ongoingProgramsCount: number;
  procurementContractsSummary: string;
  decisionsAndPoliciesSummary: string;
  challengesFaced: string;
  nextQuarterPlan: string;
  branchHeadName: string;
  submittedByUserId?: string | null;
  submittedByName?: string;
  submittedAt?: string | null;
  reviewStatus: 'draft' | 'submitted' | 'approved' | 'revision_requested';
  reviewRemarks?: string;
  reviewedByName?: string;
  reviewedAt?: string | null;
  includeInProactiveDisclosure: boolean;
  unitType?: ReportingUnitType | string;
  programUpdates?: ProgramProgressRow[];
  unitIndicators?: Record<string, number>;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface QuarterTrackerItem extends QuarterMetaItem {
  totalBranches: number;
  totalReports: number;
  submittedCount: number;
  approvedCount: number;
  draftCount: number;
  missingBranches: string[];
  totalExpenditureNpr: number;
  totalBeneficiaries: number;
}

export interface ProactiveDisclosureSectionItem {
  no: number;
  title: string;
  summary: string;
  status: string;
}

export interface ProactiveDisclosureBranchSnapshot {
  reportId?: string | null;
  branchName: string;
  branchHeadName?: string;
  reviewStatus: string;
  hasQuarterlySubmission: boolean;
  majorActivitiesSummary: string;
  servicesDeliveredSummary: string;
  beneficiariesCount: number;
  allocatedBudgetNpr: number;
  expenditureNpr: number;
  financialProgressPercent: number;
  physicalProgressPercent: number;
  completedProgramsCount: number;
  ongoingProgramsCount: number;
  procurementContractsSummary: string;
  decisionsAndPoliciesSummary: string;
  challengesFaced: string;
  nextQuarterPlan: string;
}

export interface ProactiveDisclosureItem {
  id: string;
  tenantId: string;
  fiscalYear: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  periodLabelNp: string;
  title: string;
  legalBasis: string;
  executiveSummary: string;
  informationOfficerName: string;
  informationOfficerDesignation: string;
  informationOfficerPhone: string;
  informationOfficerEmail: string;
  caoName: string;
  disclosureItems: ProactiveDisclosureSectionItem[];
  branchReports: ProactiveDisclosureBranchSnapshot[];
  financialSummary: {
    totalAnnualBudgetNpr?: number;
    quarterlyTargetNpr?: number;
    quarterlyExpenditureNpr?: number;
    financialProgressPercent?: number;
    avgPhysicalProgressPercent?: number;
    totalPlans?: number;
    totalProjects?: number;
    totalProcurements?: number;
    totalBeneficiaries?: number;
    reportingBranchesCount?: number;
    totalBranchesCount?: number;
  };
  serviceGovernance: {
    totalWards?: number;
    totalBranches?: number;
    totalEmployees?: number;
    citizenCharterServices?: number;
    complaintsTotal?: number;
    complaintsResolved?: number;
    rtiRequestsTotal?: number;
    rtiRequestsResolved?: number;
    publishedNoticesCount?: number;
  };
  publishStatus: 'draft' | 'published' | 'archived';
  publishedDateBs: string;
  publishedAt?: string | null;
  publishedByName?: string;
  publicNoticeId?: string | null;
  viewCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ProactiveDisclosureQuarterCard extends QuarterMetaItem {
  disclosureId?: string | null;
  publishStatus: 'not_compiled' | 'draft' | 'published' | 'archived';
  publishedDateBs?: string;
  publishedAt?: string | null;
  branchReportsSubmitted: number;
  branchReportsApproved: number;
  totalBranches: number;
  viewCount: number;
}

export interface PublicProactiveDisclosuresResponse {
  fiscalYear: string;
  activeFiscalYear: string;
  availableFiscalYears: string[];
  quartersMeta: QuarterMetaItem[];
  municipality: {
    nameNp: string;
    nameEn: string;
    province: string;
    district: string;
    address: string;
    phone: string;
    email: string;
    totalWards: number;
    informationOfficerName: string;
    informationOfficerDesignation: string;
  };
  items: ProactiveDisclosureItem[];
}

export const actionPlansApi = {
  listPlans: (params?: {
    fiscalYear?: string;
    branchName?: string;
    sourceOfFund?: string;
    subSector?: string;
    quarterFocus?: string;
    freezeRiskOnly?: boolean;
    search?: string;
  }): Promise<{
    items: ActionPlanItem[];
    branches: string[];
    sources?: string[];
    subSectors?: string[];
    sourceSummary?: SourceBudgetSummaryItem[];
    procurementSummary?: ProcurementSummaryStats;
    multiSourceGroups?: MultiSourceGroupItem[];
    summary: {
      totalPlans: number;
      totalBudgetNpr: number;
      q1TotalNpr?: number;
      q2TotalNpr?: number;
      q3TotalNpr?: number;
      q4TotalNpr?: number;
      distinctSourcesCount?: number;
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

  updatePlan: (
    id: string,
    payload: Partial<ActionPlanItem> & {
      syncQuarterlyTotal?: boolean;
      syncScheduleFromQuarters?: boolean;
      syncQuartersFromSchedule?: boolean;
    }
  ): Promise<ActionPlanItem> => api.put(`/action-plans/${id}`, payload),

  bulkImportPlans: (payload: { fiscalYear: string; rows: Partial<ActionPlanItem>[] }): Promise<{ success: boolean; inserted: number }> =>
    api.post('/action-plans/bulk-import', payload),

  parseBudgetExcel: (file: File, amountUnit = 'npr', columnMap?: Record<string, number | null>): Promise<ParseBudgetExcelResponse> => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('amountUnit', amountUnit);
    if (columnMap) {
      fd.append('columnMapJson', JSON.stringify(columnMap));
    }
    return api.post('/action-plans/parse-budget-excel', fd);
  },

  importBudgetRows: (payload: {
    fiscalYear: string;
    quarterSplitMode?: 'balanced' | 'equal';
    syncRedBook?: boolean;
    syncWorksToProjects?: boolean;
    defaultContractDateBs?: string;
    rows: ParsedBudgetExcelRow[];
  }): Promise<{
    fiscalYear: string;
    createdCount: number;
    updatedCount: number;
    budgetsCreated: number;
    budgetsUpdated: number;
    freezeRiskCount: number;
    budgetSourcesCreated?: number;
    projectsCreated?: number;
    projectsUpdated?: number;
    cascadeSummary?: BudgetCascadeSummary;
  }> => api.post('/action-plans/import-budget-rows', payload),

  getWorksCandidates: (
    fiscalYear?: string,
    includeScope: WorksIncludeScope = 'all_works'
  ): Promise<WorksCandidatesResponse> =>
    api.get('/action-plans/procurement/works-candidates', {
      params: {
        ...(fiscalYear ? { fiscal_year: fiscalYear } : {}),
        include_scope: includeScope,
      },
    }),

  syncWorksToProjects: (payload: {
    planIds?: string[];
    syncAll?: boolean;
    fiscalYear?: string;
    includeScope?: WorksIncludeScope;
    updateExistingBudget?: boolean;
  }): Promise<SyncWorksToProjectsResponse> =>
    api.post('/action-plans/procurement/sync-to-projects', payload),

  deletePlan: (id: string): Promise<{ success: boolean }> =>
    api.delete(`/action-plans/${id}`),

  pushToProcurement: (id: string): Promise<{ alreadyPushed: boolean; procurementId: string; procurementNo?: string; actionPlan: ActionPlanItem }> =>
    api.post(`/action-plans/${id}/push-to-procurement`, {}),

  autoClassifyProcurement: (payload: {
    fiscalYear: string;
    overwriteExisting?: boolean;
    autoMergeMultiSource?: boolean;
  }): Promise<{
    fiscalYear: string;
    classifiedCount: number;
    includedCount: number;
    pendingReviewCount: number;
    excludedCount: number;
    mergedPackages: number;
  }> => api.post('/action-plans/procurement/auto-classify', payload),

  mergeProcurementPackage: (payload: {
    planIds: string[];
    packageNo?: string;
    procurementMethod?: string;
    isEgp?: boolean;
    decisionNote?: string;
    unmerge?: boolean;
  }): Promise<{
    success: boolean;
    packageNo: string;
    mergedCount?: number;
    unmergedCount?: number;
    combinedBudgetNpr?: number;
  }> => api.post('/action-plans/procurement/merge-package', payload),

  listMonthlyReports: (params?: {
    fiscalYear?: string;
    branchName?: string;
    quarter?: string;
    caoReviewStatus?: string;
  }): Promise<{
    items: BranchMonthlyReportItem[];
    accessProfile?: ProgressAccessProfile;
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

  updateMonthlyReport: (
    id: string,
    payload: Partial<BranchMonthlyReportItem> & { submitImmediately?: boolean }
  ): Promise<BranchMonthlyReportItem> =>
    api.put(`/action-plans/monthly-reports/${id}`, payload),

  deleteMonthlyReport: (id: string): Promise<{ success: boolean; id: string }> =>
    api.delete(`/action-plans/monthly-reports/${id}`),

  submitMonthlyReport: (id: string): Promise<BranchMonthlyReportItem> =>
    api.post(`/action-plans/monthly-reports/${id}/submit`, {}),

  reviewMonthlyReportByCao: (id: string, payload: { decision: 'approved' | 'revision_requested'; caoRemarks?: string }): Promise<BranchMonthlyReportItem> =>
    api.post(`/action-plans/monthly-reports/${id}/cao-review`, payload),

  getQuarterlyRollup: (params?: { fiscalYear?: string; quarter?: string; branchName?: string }): Promise<QuarterlyRollupResponse> =>
    api.get('/action-plans/quarterly-rollup', { params }),

  saveQuarterlyExecutiveReport: (payload: { fiscalYear: string; quarter: string; branchScope?: string; executiveDecision?: string }): Promise<any> =>
    api.post('/action-plans/quarterly-executive-reports', payload),

  // ── 4-Quarter Branch Progress Reports (Q1-Q4) ────────────────────────
  listBranchQuarterlyReports: (params?: {
    fiscalYear?: string;
    quarter?: string;
    branchName?: string;
    reviewStatus?: string;
  }): Promise<{
    fiscalYear: string;
    quartersMeta: QuarterMetaItem[];
    officialBranches: string[];
    quarterTracker: QuarterTrackerItem[];
    accessProfile?: ProgressAccessProfile;
    publishedQuarters?: string[];
    items: BranchQuarterlyReportItem[];
    summary: {
      totalReports: number;
      approvedCount: number;
      submittedCount: number;
      draftCount: number;
      revisionRequestedCount: number;
    };
  }> => api.get('/action-plans/quarterly-branch-reports', { params }),

  prefillBranchPrograms: (params: {
    fiscalYear?: string;
    branchName: string;
    quarter?: string;
    monthNepali?: string;
  }): Promise<BranchProgramPrefillResponse> =>
    api.get('/action-plans/branch-programs/prefill', { params }),

  prefillBranchQuarterlyReport: (params: {
    fiscalYear?: string;
    quarter: string;
    branchName: string;
  }): Promise<Partial<BranchQuarterlyReportItem> & {
    monthlyReportsCount?: number;
    unitType?: ReportingUnitType;
    wardNumber?: number;
    programItems?: ProgramProgressRow[];
    unitIndicators?: Record<string, number>;
  }> =>
    api.get('/action-plans/quarterly-branch-reports/prefill', { params }),

  saveBranchQuarterlyReport: (
    payload: Partial<BranchQuarterlyReportItem> & { submitImmediately?: boolean }
  ): Promise<BranchQuarterlyReportItem> =>
    api.post('/action-plans/quarterly-branch-reports', payload),

  updateBranchQuarterlyReport: (
    id: string,
    payload: Partial<BranchQuarterlyReportItem> & { submitImmediately?: boolean }
  ): Promise<BranchQuarterlyReportItem> =>
    api.put(`/action-plans/quarterly-branch-reports/${id}`, payload),

  deleteBranchQuarterlyReport: (id: string): Promise<{ success: boolean; id: string }> =>
    api.delete(`/action-plans/quarterly-branch-reports/${id}`),

  submitBranchQuarterlyReport: (id: string): Promise<BranchQuarterlyReportItem> =>
    api.post(`/action-plans/quarterly-branch-reports/${id}/submit`, {}),

  reviewBranchQuarterlyReport: (
    id: string,
    payload: { decision: 'approved' | 'revision_requested'; reviewRemarks?: string }
  ): Promise<BranchQuarterlyReportItem> =>
    api.post(`/action-plans/quarterly-branch-reports/${id}/review`, payload),

  // ── RTI Act 2064 (Section 5) Quarterly Proactive Disclosures ───────────
  listProactiveDisclosures: (params?: { fiscalYear?: string }): Promise<{
    fiscalYear: string;
    quartersMeta: QuarterMetaItem[];
    quarterCards: ProactiveDisclosureQuarterCard[];
    accessProfile?: ProgressAccessProfile;
    items: ProactiveDisclosureItem[];
  }> => api.get('/action-plans/proactive-disclosures', { params }),

  compileProactiveDisclosure: (payload: {
    fiscalYear: string;
    quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
    includeSubmitted?: boolean;
    preserveCustomEdits?: boolean;
  }): Promise<ProactiveDisclosureItem> =>
    api.post('/action-plans/proactive-disclosures/compile', payload),

  updateProactiveDisclosure: (
    id: string,
    payload: Partial<ProactiveDisclosureItem>
  ): Promise<ProactiveDisclosureItem> =>
    api.put(`/action-plans/proactive-disclosures/${id}`, payload),

  publishProactiveDisclosure: (
    id: string,
    payload: { publishedDateBs?: string; alsoPublishNotice?: boolean; showInTicker?: boolean }
  ): Promise<ProactiveDisclosureItem> =>
    api.post(`/action-plans/proactive-disclosures/${id}/publish`, payload),

  unpublishProactiveDisclosure: (id: string): Promise<ProactiveDisclosureItem> =>
    api.post(`/action-plans/proactive-disclosures/${id}/unpublish`, {}),

  listPublicProactiveDisclosures: (params?: {
    fiscalYear?: string;
    quarter?: string;
  }): Promise<PublicProactiveDisclosuresResponse> =>
    api.get('/action-plans/public/proactive-disclosures', { params }),

  getPublicProactiveDisclosureDetail: (id: string): Promise<ProactiveDisclosureItem> =>
    api.get(`/action-plans/public/proactive-disclosures/${id}`),
};

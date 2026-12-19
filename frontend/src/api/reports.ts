import { api } from './client';

export interface ProgressKpiData {
  totalPopulation: number;
  totalHouseholds: number;
  populationDensity: number;
  areaSqKm: number;
  wardCount: number;
  schoolCount: number;
  healthFacilityCount: number;
  roadLengthKm: number;
  waterAccessPercent: number;
  internetAccessPercent: number;
  electrificationPercent: number;
  budgetUtilizationPercent: number;
  revenueGrowthPercent: number;
  allocatedBudgetTotal?: number;
  spentBudgetTotal?: number;
  totalRevenueCollected?: number;
  capitalExpenditurePercent: number;
  recurrentExpenditurePercent: number;
  completedProjectsCount: number;
  ongoingProjectsCount: number;
  totalBeneficiaries: number;
  totalBeneficiaryHHs: number;
  citizenSatisfactionIndex: number;
  representativePerformanceIndex: number;
  digitalGovernanceIndex: number;
  agricultureProductivityIndex: number;
  tourismDevelopmentIndex: number;
  disasterRiskIndex: number;
  socialInclusionIndex: number;
  suspensionBridgeCount: number;
  motorableBridgeCount: number;
  communityBuildingCount: number;
  heritageSitesCount: number;
  publicAssetManagementIndex: number;
  gisCoveragePercent: number;
  judicialCasesTotal?: number;
  judicialCasesResolved?: number;
  complaintsTotal?: number;
  complaintsResolved?: number;
  cooperativesCount?: number;
  businessesCount?: number;
  employmentProjectsCount?: number;
  employmentPersonDays?: number;
  vitalEventsCount?: number;
  ssaBeneficiariesCount?: number;
  eServicesIssuedCount?: number;
  ebpsApprovedCount?: number;
  disasterIncidentsCount?: number;
  vetAnimalsCount?: number;
  vetOpdVisitsCount?: number;
  healthPatientsCount?: number;
  destinationsCount?: number;
  hotelsCount?: number;
  bestPracticesCount?: number;
  fiveYearRecordsCount?: number;
  thematicRecordsCount?: number;
  assetConditionSummary?: {
    totalAssets: number;
    goodConditionCount: number;
    goodConditionPercent: number;
    fairConditionCount: number;
    fairConditionPercent: number;
    needsRepairCount: number;
    needsRepairPercent: number;
    bySector?: Array<{
      moduleKey?: number;
      sector: string;
      total: number;
      good: number;
      fair: number;
      critical: number;
    }>;
  };
  wardRankings: Array<{
    wardNumber: number;
    wardName: string;
    population?: number;
    households?: number;
    score: number;
    rank: number;
    completedProjects: number;
    totalProjects?: number;
    thematicRecords?: number;
    budgetUtil: number;
  }>;
}

export interface ThematicRecordItem {
  id: string;
  assetUniqueId: string;
  planCode?: string;
  fiscalYear: string;
  periodType: string;
  moduleKey: number;
  moduleTitleNepali: string;
  assetName: string;
  wardNumber: number;
  toleBasti?: string;
  lat?: number;
  lng?: number;
  gpsAccuracy?: number;
  elevationMeters?: number;
  geomType: string;
  startDate?: string;
  completionDate?: string;
  contractorOrCommittee?: string;
  constructionCost: number;
  expenditureAmount: number;
  physicalProgressPercent: number;
  beneficiaryHouseholds: number;
  beneficiaryPopulation: number;
  condition: 'excellent' | 'good' | 'fair' | 'needs_repair' | 'abandoned';
  lastMaintenanceDate?: string;
  responsibleAgency: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  extraPhotos?: string[];
  videoUrl?: string;
  dronePhotoUrl?: string;
  qrCodeToken?: string;
  digitalSignature?: string;
  thematicData: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface FoundationWardProfile {
  wardNumber: number;
  name: string;
  mainSettlement: string;
  areaSqKm: number;
  population: number;
  male: number;
  female: number;
  households: number;
  sharePercent: number;
  literacyRate?: number | null;
  schools: number;
  healthPosts: number;
  chairperson: string;
  secretary: string;
  phone: string;
  officeLocation: string;
}

export interface FoundationLeader {
  name: string;
  role: string;
  phone?: string;
  email?: string;
  badge?: string;
  color?: string;
  initials?: string;
  photoUrl?: string | null;
}

export interface PalikaFoundationContext {
  geography: {
    tenantSlug: string;
    municipalityName: string;
    municipalityNameEn: string;
    type: string;
    isUrban: boolean;
    officeTitle: string;
    district: string;
    province: string;
    headquarters: string;
    totalWards: number;
    areaSqKm: number;
    elevationMeters: string;
    coordinates: { lat: number; lng: number };
    introduction: string;
    geographyNote: string;
    majorRivers: string;
    majorReligiousSites: string;
    majorTouristSites: string;
    panoramaUrl?: string;
    galleryPhotos?: Array<{ title: string; caption: string; imageUrl: string }>;
    boundaries: {
      east: string;
      west: string;
      north: string;
      south: string;
    };
    culturalIdentity: Array<{ title: string; desc: string; icon?: string }>;
    website: string;
    leaders: FoundationLeader[];
    wards: FoundationWardProfile[];
  };
  demographics: {
    sourceAgency: string;
    censusYear: string;
    totalPopulation: number;
    malePopulation: number;
    femalePopulation: number;
    malePercent: number;
    femalePercent: number;
    sexRatio: number;
    totalHouseholds: number;
    averageHouseholdSize: number;
    populationDensity: number;
    annualGrowthRate?: number | null;
    literacyRate: number;
    maleLiteracyRate: number;
    femaleLiteracyRate: number;
    casteEthnicity: Array<{ name_np: string; name_en?: string; population: number; percentage: number }>;
    motherTongue: Array<{ name_np: string; name_en?: string; speakers: number; percentage: number }>;
    religion: Array<{ name_np: string; name_en?: string; population: number; percentage: number; color?: string }>;
    housingAmenities: Record<string, number>;
    wardDemographics: FoundationWardProfile[];
  };
  survey: {
    hasSurveyData: boolean;
    surveyTitle: string;
    surveySourceNote: string;
    surveyedHouseholds: number;
    officialHouseholds: number;
    coveragePercent: number;
    surveyedPopulation: number;
    gpsMappedHouseholds: number;
    gpsMappedPercent: number;
    verifiedHouseholds: number;
    verifiedPercent: number;
    standardizedMatrixPlates: number;
    femaleHeadedHouseholds: number;
    femaleHeadedPercent: number;
    atRiskHouseholds: number;
    disabilityPersonsCount: number;
    socialSecurityCount: number;
    foreignMigrantsCount: number;
    seniorCitizensCount: number;
    safeWaterPercent: number;
    toiletAccessPercent: number;
    electricityAccessPercent: number;
    housingTypes: Array<{ label: string; count: number; pct: number }>;
    waterSources: Array<{ label: string; count: number; pct: number }>;
    cookingFuels: Array<{ label: string; count: number; pct: number }>;
    wardSurveyBreakdown: Array<{
      wardNumber: number;
      wardName: string;
      surveyedHouseholds: number;
      surveyedPopulation: number;
      gpsMapped: number;
      verifiedCount: number;
      atRiskCount: number;
      sampleToles: string;
    }>;
    socioEconomicSurvey?: {
      hasSocioEconomicData: boolean;
      profiledHouseholds: number;
      bankAccountPercent: number;
      healthInsurancePercent: number;
      internetAccessPercent: number;
      primaryOccupations: Array<{ label: string; count: number; pct: number }>;
    };
    sectorProfiles?: Array<{
      sectorName: string;
      description: string;
      stats: Record<string, any>;
      highlights: any[];
    }>;
    landUseSurvey?: {
      hasLandSurvey: boolean;
      surveyName?: string;
      totalPolygons?: number;
      totalAreaHectare?: number;
      totalAreaRopani?: string;
      totalCadastreParcels?: number;
      cadastreAreaHectare?: number;
      cadastreAreaRopani?: string;
      zones: Array<{
        zoneCode: string;
        zoneNameNp: string;
        polygonCount: number;
        areaHectare: number;
        areaRopaniStr: string;
        percentage: number;
      }>;
    };
    baselineIndicators?: Array<{
      code: string;
      titleNp: string;
      category: string;
      baselineValue: string;
      currentValue: string;
      targetValue: string;
      unit: string;
      progressPercent: number;
      sdgGoal: string;
      sourceDepartment: string;
    }>;
  };
}

export interface GeneratedReportData {
  metadata: {
    reportType: '1_year' | '5_year' | '10_year' | 'best_practice';
    fiscalYear: string;
    activeFiscalYear?: string;
    isCurrentFiscalYearOnly?: boolean;
    period: string;
    wardNumber: number;
    title: string;
    subtitle: string;
    municipalityName: string;
    officeName: string;
    district: string;
    province: string;
    generatedAt: string;
    publishedDateNepali: string;
    motto: string;
  };
  foundationContext?: PalikaFoundationContext;
  kpis: ProgressKpiData;
  sectorSummaries: Array<{
    moduleKey: number;
    domain?: string;
    title: string;
    targetCount: number;
    completedCount: number;
    expenditure: string;
    utilization: string;
    achievementNote: string;
  }>;
  beforeAfterData: Array<{
    indicator: string;
    unit: string;
    baseline2074: number;
    midline2079: number;
    current2084: number;
    growthPercent: number;
    status: string;
  }>;
  topAchievements?: ThematicRecordItem[];
  bestPractices?: ThematicRecordItem[];
  fiveYearHighlights?: ThematicRecordItem[];
  records: ThematicRecordItem[];
  currentFyActivities?: {
    fiscalYear: string;
    actionPlans: {
      totalPrograms: number;
      totalBudgetNpr: number;
      topBranches: Array<{ branchName: string; programCount: number; budgetNpr: number }>;
    };
    budgets: {
      allocated: number;
      spent: number;
      capital: number;
      recurrent: number;
      burnRate: number;
      count: number;
    };
    projects: {
      total: number;
      completed: number;
      ongoing: number;
      totalBudget: number;
      paidAmount: number;
    };
    governance: {
      employees: number;
      branches: number;
      darta: number;
      chalani: number;
      circulars: number;
      publicNotices: number;
      procurement: number;
      vacancies: number;
      buildingPermits: number;
      vitalEvents: number;
      libraryBooks: number;
      museumAssets: number;
      openData: number;
    };
  };
}

export const reportsApi = {
  getDashboardKpis: (ward?: number, fiscalYear?: string): Promise<ProgressKpiData> =>
    api.get('/reports/kpis', { params: { ward, fiscalYear } }),

  getFoundationContext: (ward?: number): Promise<PalikaFoundationContext> =>
    api.get('/reports/foundation-context', { params: { ward } }),

  getStats: (): Promise<{
    totalIndicators: number;
    bestPracticesCount?: number;
    fiveYearCount?: number;
    oneYearCount?: number;
    byModuleKey?: Record<string, number>;
    byModule?: Record<string, number>;
    byLgoaDomain?: Record<string, number>;
  }> => api.get('/reports/stats'),

  getThematicRecords: (params?: {
    moduleKey?: number;
    lgoaDomain?: string;
    periodType?: string;
    bestPracticeOnly?: boolean;
    ward?: number;
    fiscalYear?: string;
    condition?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: ThematicRecordItem[]; total: number; page: number; limit: number; totalPages: number }> =>
    api.get('/reports/thematic-records', { params }),

  createThematicRecord: (data: Partial<ThematicRecordItem>): Promise<ThematicRecordItem> =>
    api.post('/reports/thematic-records', data),

  updateThematicRecord: (id: string, data: Partial<ThematicRecordItem>): Promise<ThematicRecordItem> =>
    api.put(`/reports/thematic-records/${id}`, data),

  quickUpdateThematicRecord: (
    id: string,
    data: {
      assetName?: string;
      wardNumber?: number;
      fiscalYear?: string;
      constructionCost?: number;
      expenditureAmount?: number;
      physicalProgressPercent?: number;
      condition?: string;
      achievedMilestone?: string;
      isBestPractice?: string;
    }
  ): Promise<ThematicRecordItem> => api.patch(`/reports/thematic-records/${id}/quick-update`, data),

  deleteThematicRecord: (id: string): Promise<{ success: boolean; message: string }> =>
    api.delete(`/reports/thematic-records/${id}`),

  generateReport: (params: {
    type: '1_year' | '5_year' | '10_year' | 'best_practice';
    fiscalYear?: string;
    period?: string;
    ward?: number;
    includeAllRecords?: boolean;
  }): Promise<GeneratedReportData> =>
    api.get('/reports/generate', { params }),

  getBeforeAfter: (): Promise<Array<{
    indicator: string;
    unit: string;
    baseline2074: number;
    midline2079: number;
    current2084: number;
    growthPercent: number;
    status: string;
  }>> =>
    api.get('/reports/before-after'),
};

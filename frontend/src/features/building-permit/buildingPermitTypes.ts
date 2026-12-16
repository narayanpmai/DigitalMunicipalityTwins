// Shared Building Permit (EBSPS) types and Guidance 2082 constants

export interface BuildingPermit {
  id: string;
  applicationNo: string;
  applicantName: string;
  applicantPhone?: string;
  applicantCitizenship?: string;
  landOwnerName: string;
  sheetNo?: string;
  kittaNo: string;
  landArea?: string;
  landAreaRopani?: string;
  fourBoundaries?: { east?: string; west?: string; north?: string; south?: string };
  wardNumber: number;
  toleAddress?: string;
  buildingClass?: string;
  usageType: string;
  structureType: string;
  totalFloors: number;
  plinthAreaSqFt: number;
  totalBuiltAreaSqFt: number;
  farRatio?: number;
  groundCoveragePct?: number;
  roadWidthFt?: number;
  setbackFrontFt?: number;
  setbackRearFt?: number;
  setbackSideFt?: number;
  gpsLat?: number;
  gpsLon?: number;
  designerName?: string;
  necLicenseNo?: string;
  // ── भवन निर्माण मार्गदर्शन, २०८२ (DUDBC Guidance 2082) Fields ──
  ownershipType?: string; // 'आफ्नै (Self-Owned)' | 'भाडा/लिज (Leased/Rented)' | 'पारिवारिक/मन्जुरीनामा (Family/Consent)'
  leasePeriodYears?: number;
  cadVersion?: string; // e.g. 'AutoCAD 2024 (.dwg)', 'AutoCAD 2021 (.dwg)', 'AutoCAD 2018 (.dwg)'
  hasStructuralDrawing?: string;
  structuralModelType?: string; // 'ETABS (.edb)' | 'SAP2000 (.sdb)'
  structuralModelFileUrl?: string;
  etabsChecks?: {
    structuralSoftware?: string;
    baseShearKn?: number;
    fundamentalTimePeriodSec?: number;
    maxDriftRatio?: number;
    driftCompliance?: { passed: boolean; maxAllowed: number; actual: number; note: string };
    massParticipationPct?: number;
    massCompliance?: { passed: boolean; minRequiredPct: number; actualPct: number; note: string };
    torsionalRatio?: number;
    torsionCompliance?: { passed: boolean; maxAllowed: number; actual: number; note: string };
    isCompliant?: boolean;
    verifiedByEngineer?: string;
    necLicenseNo?: string;
    verifiedAt?: string;
    remarks?: string;
  };
  partialCompletionDetails?: {
    certificateNo?: string;
    completedFloors?: number;
    totalAllowedFloors?: number;
    completedPlinthSqFt?: number;
    allowedUsage?: string;
    validityExpiryDateBs?: string;
    remainingFloors?: number;
    siteEngineerName?: string;
    engineerNecNo?: string;
    wardRecommendationNo?: string;
    issueDateBs?: string;
    remarks?: string;
  };
  status: string;
  ratePerSqFt?: number;
  serviceCharge?: number;
  permitFee: number;
  receiptNo?: string;
  paymentStatus?: string;
  applicationDateBs?: string;
  publicNoticeDateBs?: string;
  sarjaminDateBs?: string;
  plinthApprovalDateBs?: string;
  permanentApprovalDateBs?: string;
  completionCertificateDateBs?: string;
  certificateNo?: string;
  siteEngineerName?: string;
  technicalReport?: string;
  approvedBy?: string;
  qrCode?: string;
  createdAt?: string;
  documents?: {
    id: string;
    category: string;
    title: string;
    fileName: string;
    fileSize?: string;
    fileUrl?: string;
    status: 'approved' | 'pending' | 'rejected';
    remarks?: string;
    verifiedBy?: string;
    uploadedAt?: string;
  }[];
  objections?: {
    id: string;
    claimantName: string;
    claimantPhone: string;
    claimantCitizenship?: string;
    relationToProperty?: string;
    boundarySide?: string;
    reason: string;
    status: 'pending' | 'hearing_scheduled' | 'settled' | 'rejected';
    resolutionNotes?: string;
    filedDateBs: string;
  }[];
  approvals?: {
    role: string;
    roleTitleNepali: string;
    officerName: string;
    designation: string;
    status: 'approved' | 'rejected' | 'forwarded' | 'pending';
    signatureDateBs?: string;
    remarks?: string;
  }[];
  scrutinyResults?: {
    roadWidthCompliance: { passed: boolean; required: number; actual: number; note: string };
    frontSetbackCompliance: { passed: boolean; required: number; actual: number; note: string };
    rearSetbackCompliance: { passed: boolean; required: number; actual: number; note: string };
    sideSetbackCompliance: { passed: boolean; required: number; actual: number; note: string };
    coverageCompliance: { passed: boolean; maxAllowedPct: number; actualPct: number; note: string };
    farCompliance: { passed: boolean; maxAllowedFar: number; actualFar: number; note: string };
    soilTestRequired: boolean;
    structuralReportRequired: boolean;
    overallStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'WARNING';
    generatedAt?: string;
  };
}

export interface BpsStats {
  totalApplications: number;
  completedCertificates: number;
  partialCompletedCertificates?: number;
  plinthApproved: number;
  superstructureVerified: number;
  pendingInspections: number;
  totalPermitRevenue: number;
  totalBuiltAreaCoverage: number;
  complianceRate: number;
}

export interface BuildingPermitApplyFormState {
  applicantName: string;
  applicantPhone: string;
  applicantCitizenship: string;
  landOwnerName: string;
  sheetNo: string;
  kittaNo: string;
  landArea: string;
  landAreaRopani: string;
  wardNumber: number;
  toleAddress: string;
  buildingClass: string;
  usageType: string;
  structureType: string;
  totalFloors: number;
  plinthAreaSqFt: number;
  totalBuiltAreaSqFt: number;
  roadWidthFt: number;
  setbackFrontFt: number;
  setbackRearFt: number;
  setbackSideFt: number;
  farRatio: number;
  groundCoveragePct: number;
  gpsLat: number;
  gpsLon: number;
  designerName: string;
  necLicenseNo: string;
  ownershipType: string;
  leasePeriodYears: number;
  cadVersion: string;
  hasStructuralDrawing: string;
  structuralModelType: string;
  structuralModelFileUrl: string;
  eastBoundary: string;
  westBoundary: string;
  northBoundary: string;
  southBoundary: string;
  ratePerSqFt: number;
  serviceCharge: number;
  permitFee: number;
}

export interface EtabsScrutinyFormState {
  structuralSoftware: string;
  baseShearKn: number;
  fundamentalTimePeriodSec: number;
  maxDriftRatio: number;
  massParticipationPct: number;
  torsionalRatio: number;
  engineerName: string;
  necLicenseNo: string;
  remarks: string;
}

export interface PartialCompletionFormState {
  completedFloors: number;
  totalAllowedFloors: number;
  completedPlinthSqFt: number;
  allowedUsage: string;
  validityExpiryDateBs: string;
  siteEngineerName: string;
  engineerNecNo: string;
  wardRecommendationNo: string;
  remarks: string;
}

// ── भवन निर्माण मार्गदर्शन, २०८२ (DUDBC Guidance 2082) ७-चरण कार्यप्रवाह ──────────
export const WORKFLOW_STAGES = [
  'दरखास्त पेश भएको',
  'कागजात रुजु सम्पन्न',
  'स्थलगत नापजाँच सम्पन्न',
  'अस्थायी प्रथम चरण (DPC स्वीकृत)',
  'दोस्रो चरण (Super Structure इजाजत)',
  'आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी',
  'भवन निर्माण सम्पन्न प्रमाणपत्र जारी',
];

export const BUILDING_CLASSES = [
  { id: 'all', label: 'सबै वर्ग (All Classes)' },
  { id: 'क वर्ग', label: 'क वर्ग (विशिष्ट / >5 Storey)' },
  { id: 'ख वर्ग', label: 'ख वर्ग (पेशागत / RCC Frame)' },
  { id: 'ग वर्ग', label: 'ग वर्ग (मापदण्ड अनुरुप / MRT)' },
  { id: 'घ वर्ग', label: 'घ वर्ग (परम्परागत / सरल)' },
];

export const USAGE_TYPES = [
  'आवासीय (Residential)',
  'व्यापारिक (Commercial)',
  'मिश्रित (Mixed Use)',
  'संस्थागत / सार्वजनिक (Institutional)',
  'औद्योगिक (Industrial)',
];

export const STRUCTURE_TYPES = [
  'आरसीसी फ्रेम स्ट्रक्चर (RCC Frame)',
  'लोड बेयरिङ / ढुङ्गा-माटो-इँटा',
  'स्टील / ट्रस संरचना (Steel Structure)',
  'परम्परागत काठ-माटो संरचना',
];

export const CAD_VERSIONS = [
  'AutoCAD 2024 (.dwg)',
  'AutoCAD 2023 (.dwg)',
  'AutoCAD 2022 (.dwg)',
  'AutoCAD 2021 (.dwg)',
  'AutoCAD 2020 (.dwg)',
  'AutoCAD 2018 (.dwg)',
  'AutoCAD 2016 (.dwg)',
];

export const STRUCTURAL_SOFTWARE_TYPES = [
  'ETABS (.edb)',
  'SAP2000 (.sdb)',
  'STAAD.Pro (.std)',
  'अन्य प्राविधिक सफ्टवेयर',
];

export const OWNERSHIP_TYPES = [
  'आफ्नै (Self-Owned)',
  'भाडाको जग्गा (Leased Land)',
  'पारिवारिक / मन्जुरीनामा (Family / PoA)',
];


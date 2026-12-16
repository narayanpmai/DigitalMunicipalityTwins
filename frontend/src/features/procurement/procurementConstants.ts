export interface Bidder {
  name: string;
  bidAmount: number;
  discountPct: number;
  responsive: boolean;
  rank: number;
  remarks?: string;
  submissionNo?: string;
  panVat?: string;
  awardedVendorPan?: string;
  phone?: string;
}

export interface RunningBill {
  billNo: string;
  amount: number;
  paymentDate: string;
  physicalProgressPct: number;
  remarks?: string;
}

export interface Tender {
  id: string;
  procurementNo: string;
  tenderNumber?: string;
  title: string;
  description?: string;
  method?: string;
  procurementMethod?: string;
  status: string;
  stageLabel?: string;
  fiscalYear: string;
  sector?: string;
  wardNo?: string;
  estimatedAmount?: number;
  estimatedAmountNPR?: number;
  awardedAmount?: number;
  contractAmountNPR?: number;
  bidSecurityAmount?: number;
  bidSecurityAmountNPR?: number;
  performanceSecurityAmount?: number;
  performanceSecurityAmountNPR?: number;
  bidDocFee?: number;
  bidDocFeeNPR?: number;
  awardedTo?: string;
  awardedVendorName?: string;
  awardedVendorPan?: string;
  advertisedDate?: string;
  advertisedDateBs?: string;
  publishDateBs?: string;
  deadlineDate?: string;
  deadlineDateBs?: string;
  submissionDeadlineBs?: string;
  loiPublishDateBs?: string;
  contractDateBs?: string;
  completionDateBs?: string;
  biddersCount?: number;
  biddersList?: Bidder[];
  runningBills?: RunningBill[];
  bankDetails?: {
    bankName: string;
    depositAccountNo: string;
    revenueAccountNo: string;
    officeCode?: string;
  };
  costSavingsNPR?: number;
  costSavingsPct?: number;
  documents?: any[];
  requirements?: string[];
  proposalDetails?: string;
  documentUrl?: string;
  publishedDateBS?: string;
  contractDateBS?: string;
  completionDeadlineBS?: string;
  physicalProgress?: number;
  paidAmountNPR?: number;
}

export interface ProcurementStats {
  totalTenders: number;
  advertisedCount: number;
  evaluationCount: number;
  awardedCount: number;
  contractedCount: number;
  completedCount?: number;
  activeImplementations?: number;
  totalEstimatedBudget: number;
  totalAwardedBudget: number;
  totalCostSavings: number;
  savingsPercentage?: number;
}

export const TENDER_STAGES = [
  'मस्यौदा / स्वीकृतिको पर्खाइमा (Draft)',
  'बोलपत्र आह्वान प्रकाशित (IFB Published)',
  'प्राविधिक तथा आर्थिक मूल्याङ्कन (Bid Evaluation)',
  '७ दिने आशयको सूचना (Letter of Intent - LOI)',
  'ठेक्का सम्झौता तथा कार्यान्वयन (Contract Awarded)',
  'कार्य सम्पन्न तथा फरफारक (Work Completed)',
];

export const PROCUREMENT_METHODS = [
  'सबै खरिद विधिहरू (All Methods)',
  'खुला राष्ट्रिय बोलपत्र (NCB)',
  'सिलबन्दी दरभाउ पत्र (SQ)',
  'प्रत्यक्ष खरिद (Direct)',
  'उपभोक्ता समिति मार्फत',
  'परामर्श सेवा (Consulting)',
];


export const DEFAULT_REQUIREMENTS = [
  'अद्यावधिक कम्पनी/फर्म दर्ता प्रमाणपत्र (Valid Firm/Company Registration)',
  'स्थायी लेखा नम्बर (PAN/VAT) दर्ता प्रमाणपत्र',
  'आ.व. २०८०/०८१ को कर चुक्ता प्रमाणपत्र (Tax Clearance Certificate)',
  'बोलपत्र धरौटी बैंक ग्यारेन्टी (२.५% Bid Security Guarantee)',
  'विगत ३ वर्षको न्यूनतम औसत वार्षिक निर्माण कारोबार (Average Annual Turnover)',
  'समान प्रकृतिको सरकारी निर्माण कार्यको न्यूनतम १ वटा अनुभव (Similar Work Experience)',
  'मुख्य प्राविधिक जनशक्ति (ईन्जिनियर/सब-ईन्जिनियर) को व्यक्तिगत प्रतिबद्धता',
  'आवश्यक न्यूनतम उपकरण तथा मेशिनरी (टिप्पर, रोलर, मिक्सर)',
  'कालोसूचीमा नपरेको तथा कुनै विवाद नरहेको स्वघोषणा पत्र (Non-Blacklisting Declaration)'
];

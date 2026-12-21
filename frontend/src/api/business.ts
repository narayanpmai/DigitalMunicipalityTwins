import { api, tenantStorageKey } from './client';

// ── Business Categories (Local Government Act 2074, Sch. 8) ─────────────────
export const BUSINESS_CATEGORIES = [
  'व्यापार तथा किराना पसल (Retail & Wholesale)',
  'पर्यटन, होटल, रिसोर्ट तथा होमस्टे (Tourism & Hospitality)',
  'कृषि फर्म, नर्सरी तथा पशुपालन (Agriculture & Livestock)',
  'उत्पादन तथा साना उद्योग (Manufacturing & Small Industry)',
  'निर्माण सामग्री तथा हार्डवेयर (Construction & Hardware)',
  'स्वास्थ्य, फार्मेसी तथा क्लिनिक (Health & Pharmacy)',
  'शिक्षा, कोचिङ तथा प्रशिक्षण (Education & Training)',
  'यातायात तथा ढुवानी सेवा (Transport & Logistics)',
  'बैंकिङ, बीमा तथा वित्तीय सेवा (Banking & Finance)',
  'सूचना प्रविधि तथा दूरसञ्चार (ICT & Telecom)',
  'सेवामूलक व्यवसाय तथा परामर्श (Service & Consulting)',
  'अन्य व्यावसायिक गतिविधि (Other Business Activity)',
];

// ── Capital-based annual fee schedule (स्थानीय सरकार सञ्चालन ऐन, २०७४) ─────
export const ANNUAL_FEE_SCHEDULE = [
  { label: 'रु. ५ लाख सम्म', maxCapital: 500_000, fee: 1_500 },
  { label: 'रु. ५–२५ लाख', maxCapital: 2_500_000, fee: 3_500 },
  { label: 'रु. २५–५० लाख', maxCapital: 5_000_000, fee: 6_500 },
  { label: 'रु. ५०–१ करोड', maxCapital: 10_000_000, fee: 12_000 },
  { label: 'रु. १ करोड माथि', maxCapital: Infinity, fee: 20_000 },
];

export const calculateAnnualFee = (capital: number): number => {
  if (!capital || capital <= 0) return 0;
  const row = ANNUAL_FEE_SCHEDULE.find((r) => capital <= r.maxCapital);
  return row?.fee ?? 20_000;
};

// ── TypeScript Interfaces ────────────────────────────────────────────────────
export interface Business {
  id: string;
  registrationNo: string;
  businessName: string;
  businessNameEn?: string;
  proprietorName: string;
  proprietorPhone?: string;
  proprietorEmail?: string;
  altPhone?: string;
  proprietorCitizenshipNo?: string;
  panNumber?: string;
  vatNumber?: string;
  category: string;
  subCategory?: string;
  firmType?: string;
  wardNumber: number;
  wardUnspecified?: boolean;
  tole?: string;
  toleAddress?: string;
  district?: string;
  municipality?: string;
  landOwner?: string;
  buildingKittaNo?: string;
  capitaInvestmentNPR: number;
  capitalRecorded?: boolean;
  employeeCount?: number;
  femaleEmployeeCount?: number;
  registrationDateBs: string;
  renewalDueDateBs: string;
  lastRenewalDateBs?: string;
  expiryDateBs?: string;
  annualFeeNPR: number;
  fineNPR?: number;
  status: 'दर्ता सम्पन्न' | 'नवीकरण बाँकी' | 'नवीकृत' | 'निलम्बित' | 'रद्द';
  paymentStatus?: 'भुक्तानी बाँकी' | 'भुक्तानी सम्पन्न' | 'अभिलेख अद्यावधिक बाँकी' | string;
  lastReceiptNo?: string;
  lastPaymentGateway?: string;
  inspectionDateBs?: string;
  inspectionOfficer?: string;
  inspectionRemarks?: string;
  environmentalStatus?: 'प्रभाव नगर्ने (Green)' | 'अनुमति आवश्यक (Amber)' | 'EIA अनिवार्य (Red)';
  dataSource?: string;
  certQrUrl?: string;
}

export interface BusinessRenewalRecord {
  id: string;
  businessId: string;
  registrationNo: string;
  businessName: string;
  proprietorName: string;
  wardNumber: number;
  fiscalYear: string;
  renewalDateBs: string;
  annualFeeNPR: number;
  fineNPR: number;
  totalPaidNPR: number;
  paymentGateway: string;
  receiptNo: string;
  renewedByOfficer: string;
}

export interface BusinessInspectionRecord {
  id: string;
  businessId: string;
  registrationNo: string;
  businessName: string;
  wardNumber: number;
  inspectionDateBs: string;
  inspectionType: 'नियमित वार्षिक' | 'विशेष तथा उजुरीमा' | 'पुन: जाँच' | 'पर्यावरण निरीक्षण';
  inspectorName: string;
  inspectorDesignation: string;
  complianceStatus: 'अनुपालन सम्पन्न ✅' | 'सुधारको सुचना दिइएको ⚠️' | 'कारवाहीको लागि पठाइएको 🔴';
  remarks: string;
  followUpDateBs?: string;
}

export interface BusinessStats {
  totalRegistered: number;
  activeCount: number;
  renewedCount: number;
  pendingRenewalCount: number;
  suspendedCount: number;
  cancelledCount: number;
  totalCapitalInvestedNPR: number;
  totalEmployeeCount: number;
  totalRevenueThisFyNPR: number;
  categoryBreakdown: Record<string, number>;
  wardBreakdown: Record<string, number>;
}

// Clear legacy hardcoded demo localStorage caches so browsers always show live DB data.
const clearLegacyDemoCache = () => {
  try {
    ['biz_businesses_v1', 'biz_renewals_v1', 'biz_inspections_v1'].forEach((k) => {
      localStorage.removeItem(tenantStorageKey(k));
      localStorage.removeItem(k);
    });
  } catch {
    // ignore storage errors
  }
};

// ── Business API Layer (PostgreSQL Single Source of Truth) ───────────────────
export const businessApi = {
  async getAll(): Promise<Business[]> {
    clearLegacyDemoCache();
    const res: any = await api.get('/businesses');
    const data = res?.data ?? res;
    return Array.isArray(data) ? data : [];
  },

  async create(data: Partial<Business>): Promise<Business> {
    const cap = Number(data.capitaInvestmentNPR || 0);
    const fee = data.annualFeeNPR !== undefined ? Number(data.annualFeeNPR) : calculateAnnualFee(cap);
    const res: any = await api.post('/businesses', {
      businessName: data.businessName || '',
      businessNameEn: data.businessNameEn || '',
      proprietorName: data.proprietorName || '',
      proprietorPhone: data.proprietorPhone || '',
      proprietorEmail: data.proprietorEmail || '',
      proprietorCitizenshipNo: data.proprietorCitizenshipNo || '',
      panNumber: data.panNumber || '',
      vatNumber: data.vatNumber || '',
      category: data.category || BUSINESS_CATEGORIES[0],
      subCategory: data.subCategory || '',
      wardNumber: Number(data.wardNumber ?? 1),
      tole: data.tole || '',
      capitaInvestmentNPR: cap,
      annualFeeNPR: fee,
      employeeCount: Number(data.employeeCount || 0),
      femaleEmployeeCount: Number(data.femaleEmployeeCount || 0),
      environmentalStatus: data.environmentalStatus || 'प्रभाव नगर्ने (Green)',
    });
    return (res?.data ?? res) as Business;
  },

  async renew(id: string, officerName: string, paymentGateway = 'FONEPAY'): Promise<void> {
    await api.post(`/businesses/${id}/renew`, {
      officerName: officerName || 'वडा सचिव / राजस्व अधिकृत',
      paymentGateway,
      fiscalYear: '२०८३/०८४',
    });
  },

  async suspend(id: string, reason: string): Promise<void> {
    await api.post(`/businesses/${id}/status`, {
      status: 'निलम्बित',
      reason,
    });
  },

  async cancel(id: string, reason: string): Promise<void> {
    await api.post(`/businesses/${id}/status`, {
      status: 'रद्द',
      reason,
    });
  },

  async getRenewals(): Promise<BusinessRenewalRecord[]> {
    const res: any = await api.get('/businesses/renewals');
    const data = res?.data ?? res;
    return Array.isArray(data) ? data : [];
  },

  async getInspections(): Promise<BusinessInspectionRecord[]> {
    const res: any = await api.get('/businesses/inspections');
    const data = res?.data ?? res;
    return Array.isArray(data) ? data : [];
  },

  async addInspection(data: Partial<BusinessInspectionRecord>): Promise<BusinessInspectionRecord> {
    const res: any = await api.post('/businesses/inspections', data);
    return (res?.data ?? res) as BusinessInspectionRecord;
  },

  async getStats(): Promise<BusinessStats> {
    const res: any = await api.get('/businesses/stats');
    const data = res?.data ?? res;
    return data as BusinessStats;
  },
};

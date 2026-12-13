import { api } from './client';
import { VetVaccinationRecord } from './agriculture';

export interface VetAnimalRecord {
  id: string;
  tenantId?: string;
  registrationNo: string;
  tagNumber?: string;
  animalName?: string;
  species: string;
  breed?: string;
  ageDisplay?: string;
  ageMonths: number;
  gender?: string;
  colorMarkings?: string;
  weightKg: number;
  ownerName: string;
  ownerPhone?: string;
  ownerCitizenshipNo?: string;
  ownerWard: number;
  ownerTole?: string;
  ownerAddress?: string;
  notes?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface VetOpdVisit {
  id: string;
  tenantId?: string;
  opdNo: string;
  tokenNumber: number;
  visitDate: string;
  visitDateBs?: string;
  animalId?: string;
  ownerName: string;
  ownerPhone?: string;
  ownerWard: number;
  animalSpecies: string;
  animalBreed?: string;
  animalNameOrTag?: string;
  chiefComplaint: string;
  temperatureC?: string;
  pulseBpm?: string;
  respirationRpm?: string;
  weightKg: number;
  assignedVet?: string;
  consultationFee: number;
  priority: 'normal' | 'urgent' | 'emergency';
  status: 'waiting' | 'in_consultation' | 'completed' | 'cancelled';
  createdAt?: string;
  updatedAt?: string;
}

export interface VetPrescriptionItem {
  medicineId?: string;
  medicineName: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
  quantity: number;
  instructions?: string;
}

export interface VetEhrRecord {
  id: string;
  tenantId?: string;
  recordNo: string;
  animalId: string;
  opdVisitId?: string;
  visitDateBs?: string;
  chiefComplaints?: string;
  clinicalFindings?: string;
  pastIllnessHistory?: string;
  diagnosis: string;
  differentialDiagnosis?: string;
  treatmentGiven: string;
  labTestsOrdered?: string;
  labResults?: string;
  prescriptions: VetPrescriptionItem[];
  vaccinationNote?: string;
  followUpDateBs?: string;
  attendingVet?: string;
  outcome: 'under_treatment' | 'recovered' | 'referred' | 'critical';
  animal?: VetAnimalRecord;
  createdAt?: string;
  updatedAt?: string;
}

export interface VetPharmacyCatalogItem {
  id: string;
  medicineName: string;
  batchNumber?: string;
  manufactureDate?: string;
  expiryDate?: string;
  stockQuantity: number;
  unit: string;
  unitPriceNpr: number;
  taxPercent: number;
  reorderLevel: number;
  manufacturer?: string;
  category?: string;
  isFreeMunicipal: boolean;
}

export interface VetBillLineItem {
  itemType: 'consultation' | 'lab' | 'procedure' | 'medicine' | 'service';
  medicineId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
  batchNumber?: string;
}

export interface VetBillRecord {
  id: string;
  tenantId?: string;
  billNo: string;
  animalId?: string;
  opdVisitId?: string;
  ownerName: string;
  ownerPhone?: string;
  ownerWard: number;
  billDateBs?: string;
  consultationFee: number;
  labFee: number;
  procedureFee: number;
  medicineSubtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'qr' | 'free_subsidy' | 'insurance';
  paymentStatus: 'paid' | 'pending' | 'waived';
  items: VetBillLineItem[];
  cashierName?: string;
  remarks?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VetAnimalFullHistory {
  animal: VetAnimalRecord;
  opdVisits: VetOpdVisit[];
  ehrRecords: VetEhrRecord[];
  vaccinations: VetVaccinationRecord[];
  bills: VetBillRecord[];
  summary: {
    totalOpdVisits: number;
    totalClinicalRecords: number;
    totalVaccinations: number;
    totalBills: number;
    totalAmountPaidNpr: number;
  };
}

export interface VetPublicSummary {
  registeredAnimals: number;
  opdTodayCount: number;
  opdWaitingCount: number;
  ehrTotalRecords: number;
  totalBillsCount: number;
  vaccinationsCount: number;
  aiRecordsCount: number;
  medicinesCount: number;
  totalStockUnits: number;
  lowStockMedicines: number;
  expiringSoonMedicines: number;
  speciesBreakdown: { species: string; count: number }[];
}

export const vetHospitalApi = {
  getPublicSummary: () => api.get<VetPublicSummary>('/vet-hospital/public-summary'),

  // 1. Animal & Owner Registry
  listAnimals: (params?: { ward?: number; species?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.ward) q.append('ward', String(params.ward));
    if (params?.species && params.species !== 'all') q.append('species', params.species);
    if (params?.search) q.append('search', params.search);
    const qs = q.toString();
    return api.get<VetAnimalRecord[]>(`/vet-hospital/animals${qs ? `?${qs}` : ''}`);
  },
  createAnimal: (data: Partial<VetAnimalRecord>) => api.post<VetAnimalRecord>('/vet-hospital/animals', data),
  updateAnimal: (id: string, data: Partial<VetAnimalRecord>) => api.put<VetAnimalRecord>(`/vet-hospital/animals/${id}`, data),
  deleteAnimal: (id: string) => api.delete<{ deleted: boolean; id: string }>(`/vet-hospital/animals/${id}`),
  getAnimalHistory: (id: string) => api.get<VetAnimalFullHistory>(`/vet-hospital/animals/${id}/ehr-history`),

  // 2. OPD & Token Queue
  listOpdVisits: (params?: { visitDate?: string; status?: string; ward?: number; animalId?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.visitDate) q.append('visit_date', params.visitDate);
    if (params?.status && params.status !== 'all') q.append('status', params.status);
    if (params?.ward) q.append('ward', String(params.ward));
    if (params?.animalId) q.append('animal_id', params.animalId);
    if (params?.search) q.append('search', params.search);
    const qs = q.toString();
    return api.get<VetOpdVisit[]>(`/vet-hospital/opd-visits${qs ? `?${qs}` : ''}`);
  },
  createOpdVisit: (data: Partial<VetOpdVisit>) => api.post<VetOpdVisit>('/vet-hospital/opd-visits', data),
  updateOpdVisit: (id: string, data: Partial<VetOpdVisit>) => api.patch<VetOpdVisit>(`/vet-hospital/opd-visits/${id}`, data),
  deleteOpdVisit: (id: string) => api.delete<{ deleted: boolean; id: string }>(`/vet-hospital/opd-visits/${id}`),

  // 3. Veterinary EHR Records
  listEhrRecords: (params?: { animalId?: string; outcome?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.animalId) q.append('animal_id', params.animalId);
    if (params?.outcome && params.outcome !== 'all') q.append('outcome', params.outcome);
    if (params?.search) q.append('search', params.search);
    const qs = q.toString();
    return api.get<VetEhrRecord[]>(`/vet-hospital/ehr-records${qs ? `?${qs}` : ''}`);
  },
  createEhrRecord: (data: Partial<VetEhrRecord> & { markOpdCompleted?: boolean }) =>
    api.post<VetEhrRecord>('/vet-hospital/ehr-records', data),
  updateEhrRecord: (id: string, data: Partial<VetEhrRecord>) => api.put<VetEhrRecord>(`/vet-hospital/ehr-records/${id}`, data),
  deleteEhrRecord: (id: string) => api.delete<{ deleted: boolean; id: string }>(`/vet-hospital/ehr-records/${id}`),

  // 4. Pharmacy Catalog Pricing & Billing
  getPharmacyCatalog: () => api.get<VetPharmacyCatalogItem[]>('/vet-hospital/pharmacy/catalog'),
  updatePharmacyPricing: (
    medicineId: string,
    data: {
      unitPriceNpr: number;
      taxPercent: number;
      reorderLevel: number;
      manufacturer?: string;
      category?: string;
      isFreeMunicipal: boolean;
    }
  ) => api.put<VetPharmacyCatalogItem>(`/vet-hospital/pharmacy/catalog/${medicineId}`, data),
  listBills: (params?: { animalId?: string; paymentStatus?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.animalId) q.append('animal_id', params.animalId);
    if (params?.paymentStatus && params.paymentStatus !== 'all') q.append('payment_status', params.paymentStatus);
    if (params?.search) q.append('search', params.search);
    const qs = q.toString();
    return api.get<VetBillRecord[]>(`/vet-hospital/bills${qs ? `?${qs}` : ''}`);
  },
  createBill: (data: {
    animalId?: string;
    opdVisitId?: string;
    ownerName?: string;
    ownerPhone?: string;
    ownerWard?: number;
    billDateBs?: string;
    consultationFee: number;
    labFee: number;
    procedureFee: number;
    discountAmount: number;
    paymentMethod: string;
    paymentStatus: string;
    items: VetBillLineItem[];
    cashierName?: string;
    remarks?: string;
  }) => api.post<VetBillRecord>('/vet-hospital/bills', data),
  updateBillStatus: (id: string, data: { paymentStatus: string; paymentMethod?: string; remarks?: string }) =>
    api.patch<VetBillRecord>(`/vet-hospital/bills/${id}/status`, data),
};

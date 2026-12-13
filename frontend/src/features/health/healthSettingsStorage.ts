import type {
  DoctorMaster,
  LabTestCatalogItem,
  MedicineCategoryItem,
  MedicineUnitItem,
  HospitalDepartmentItem,
  IpdWardItem,
} from '../../types/health';
import { sectoralApi } from '../../api/sectoral';

// ── TENANT HOSPITAL CONFIGURATION (PostgreSQL-backed) ─────────────────
//
// Departments, wards/beds, medicine categories and medicine units are stored
// per tenant in PostgreSQL and served by the FastAPI `/api/v1/health/hospital/*`
// endpoints. They are never read from localStorage or static seed data.
//
// Doctors and lab-test catalogue entries remain lightweight local master data
// (they are not part of the tenant hospital configuration tables); no
// municipality-specific names are seeded.

export const DEFAULT_DOCTORS: DoctorMaster[] = [];

export const DEFAULT_LAB_TESTS: LabTestCatalogItem[] = [
  {
    id: 'lab-1',
    testName: 'Complete Blood Count (CBC & Hb)',
    category: 'Hematology',
    sampleType: 'रगत (EDTA Purple Tube)',
    normalRange: 'WBC: 4000-11000 /cumm, Hb: 12-16 g/dL',
    unit: '/cumm',
    price: 300,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-2',
    testName: 'Random Blood Sugar (RBS)',
    category: 'Biochemistry',
    sampleType: 'रगत (Fluoride Grey Tube)',
    normalRange: '70 - 140 mg/dL',
    unit: 'mg/dL',
    price: 100,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-3',
    testName: 'Fasting Blood Sugar (FBS)',
    category: 'Biochemistry',
    sampleType: 'रगत (Fluoride Grey Tube)',
    normalRange: '70 - 100 mg/dL',
    unit: 'mg/dL',
    price: 100,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-4',
    testName: 'Urine Routine & Microscopic (Urine R/E)',
    category: 'Clinical Pathology',
    sampleType: 'पिसाब (Yellow Cup)',
    normalRange: 'Pus cells: 0-5 /hpf, RBC: Nil, Protein: Nil',
    unit: '/hpf',
    price: 150,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-5',
    testName: 'Dengue NS1 Antigen & IgM/IgG Rapid',
    category: 'Serology',
    sampleType: 'रगत (Serum Red Tube)',
    normalRange: 'Negative (गैर-सक्रिय)',
    unit: 'Index',
    price: 600,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-6',
    testName: 'Widal Test (Typhoid Slide/Tube)',
    category: 'Serology',
    sampleType: 'रगत (Serum Red Tube)',
    normalRange: 'TO & TH: < 1:80 Titer',
    unit: 'Titer',
    price: 250,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-7',
    testName: 'Blood Grouping & Rh Factor',
    category: 'Hematology',
    sampleType: 'रगत (EDTA Purple Tube)',
    normalRange: 'ABO Rh Positive/Negative',
    unit: 'Type',
    price: 100,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-8',
    testName: 'Lipid Profile (Total Cholesterol, Triglycerides)',
    category: 'Biochemistry',
    sampleType: 'रगत (Serum Red Tube)',
    normalRange: 'Cholesterol: < 200 mg/dL, TG: < 150 mg/dL',
    unit: 'mg/dL',
    price: 750,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-9',
    testName: 'Renal Function Test (RFT - Urea & Creatinine)',
    category: 'Biochemistry',
    sampleType: 'रगत (Serum Red Tube)',
    normalRange: 'Urea: 15-45 mg/dL, Creatinine: 0.6-1.2 mg/dL',
    unit: 'mg/dL',
    price: 350,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-10',
    testName: 'Liver Function Test (LFT - SGPT, SGOT, Bilirubin)',
    category: 'Biochemistry',
    sampleType: 'रगत (Serum Red Tube)',
    normalRange: 'SGPT: < 45 U/L, Total Bilirubin: < 1.2 mg/dL',
    unit: 'U/L',
    price: 500,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-11',
    testName: 'Uric Acid Serum',
    category: 'Biochemistry',
    sampleType: 'रगत (Serum Red Tube)',
    normalRange: 'Male: 3.4-7.0, Female: 2.4-6.0 mg/dL',
    unit: 'mg/dL',
    price: 250,
    isInsuranceCovered: true,
  },
  {
    id: 'lab-12',
    testName: 'Stool Routine & Occult Blood Examination',
    category: 'Microbiology',
    sampleType: 'दिसा (Stool Container)',
    normalRange: 'Ova/Cyst: Not Seen, Occult Blood: Negative',
    unit: 'Micro',
    price: 150,
    isInsuranceCovered: true,
  },
];

// ── LOCAL STORAGE KEYS (doctors & lab catalogue only) ─────────────────
const STORAGE_KEYS = {
  DOCTORS: 'p5_health_settings_doctors',
  LAB_TESTS: 'p5_health_settings_lab_tests',
};

// ── SERVER CACHE (populated from tenant-scoped REST APIs) ─────────────
type SettingsCache = {
  departments: HospitalDepartmentItem[];
  medCategories: MedicineCategoryItem[];
  medUnits: MedicineUnitItem[];
  ipdWards: IpdWardItem[];
};

const cache: SettingsCache = {
  departments: [],
  medCategories: [],
  medUnits: [],
  ipdWards: [],
};

let loaded = false;
let loadPromise: Promise<void> | null = null;

const emitChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('p5-health-settings-changed'));
  }
};

const safeList = <T,>(res: any): T[] => {
  const list = Array.isArray(res) ? res : res?.data || [];
  return Array.isArray(list) ? list : [];
};

/**
 * Fetch all tenant hospital configuration from PostgreSQL. Safe to call from
 * multiple components; concurrent calls share one in-flight request.
 */
export const loadHealthSettings = async (force = false): Promise<void> => {
  if (loadPromise && !force) return loadPromise;
  loadPromise = (async () => {
    try {
      const [departments, medCategories, medUnits, ipdWards] = await Promise.all([
        sectoralApi.getHospitalDepartments(),
        sectoralApi.getHospitalMedicineCategories(),
        sectoralApi.getHospitalMedicineUnits(),
        sectoralApi.getHospitalWards(),
      ]);
      cache.departments = safeList<HospitalDepartmentItem>(departments);
      cache.medCategories = safeList<MedicineCategoryItem>(medCategories);
      cache.medUnits = safeList<MedicineUnitItem>(medUnits);
      cache.ipdWards = safeList<IpdWardItem>(ipdWards);
      loaded = true;
      emitChange();
    } catch {
      // Keep the previous cache; the caller may retry.
    } finally {
      loadPromise = null;
    }
  })();
  return loadPromise;
};

const ensureLoaded = () => {
  if (!loaded) void loadHealthSettings();
};

// ── DIFF SYNC HELPERS ────────────────────────────────────────────────
type CrudOps = {
  create: (payload: any) => Promise<any>;
  update: (id: string, payload: any) => Promise<any>;
  remove: (id: string) => Promise<any>;
};

async function reconcile<T extends { id: string }>(
  prev: T[],
  next: T[],
  ops: CrudOps,
  toPayload: (item: T, index: number) => any,
): Promise<void> {
  const prevById = new Map(prev.map((item) => [item.id, item]));
  const nextById = new Map(next.map((item) => [item.id, item]));
  const requests: Promise<any>[] = [];

  next.forEach((item, index) => {
    const existing = prevById.get(item.id);
    if (!existing) {
      requests.push(ops.create(toPayload(item, index)));
    } else if (JSON.stringify(existing) !== JSON.stringify(item)) {
      requests.push(ops.update(item.id, toPayload(item, index)));
    }
  });

  prev.forEach((item) => {
    if (!nextById.has(item.id)) requests.push(ops.remove(item.id));
  });

  await Promise.allSettled(requests);
}

// ── DOCTORS (local master data) ──────────────────────────────────────
export const getHealthDoctors = (): DoctorMaster[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DOCTORS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_DOCTORS;
};

export const saveHealthDoctors = (list: DoctorMaster[]) => {
  localStorage.setItem(STORAGE_KEYS.DOCTORS, JSON.stringify(list));
  emitChange();
};

// ── LAB TEST CATALOGUE (local master data) ───────────────────────────
export const getHealthLabTests = (): LabTestCatalogItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LAB_TESTS);
    if (raw) return JSON.parse(raw);
  } catch {}
  localStorage.setItem(STORAGE_KEYS.LAB_TESTS, JSON.stringify(DEFAULT_LAB_TESTS));
  return DEFAULT_LAB_TESTS;
};

export const saveHealthLabTests = (list: LabTestCatalogItem[]) => {
  localStorage.setItem(STORAGE_KEYS.LAB_TESTS, JSON.stringify(list));
  emitChange();
};

// ── MEDICINE CATEGORIES (PostgreSQL) ─────────────────────────────────
export const getHealthMedCategories = (): MedicineCategoryItem[] => {
  ensureLoaded();
  return cache.medCategories;
};

export const saveHealthMedCategories = (list: MedicineCategoryItem[]) => {
  const prev = cache.medCategories;
  cache.medCategories = list;
  emitChange();
  void reconcile<MedicineCategoryItem>(
    prev,
    list,
    {
      create: (payload) => sectoralApi.createHospitalMedicineCategory(payload),
      update: (id, payload) => sectoralApi.updateHospitalMedicineCategory(id, payload),
      remove: (id) => sectoralApi.deleteHospitalMedicineCategory(id),
    },
    (item, index) => ({
      name: item.name,
      nameNepali: item.nameNepali,
      description: item.description,
      orderNo: index,
    }),
  ).then(() => loadHealthSettings(true));
};

// ── MEDICINE UNITS (PostgreSQL) ──────────────────────────────────────
export const getHealthMedUnits = (): MedicineUnitItem[] => {
  ensureLoaded();
  return cache.medUnits;
};

export const saveHealthMedUnits = (list: MedicineUnitItem[]) => {
  const prev = cache.medUnits;
  cache.medUnits = list;
  emitChange();
  void reconcile<MedicineUnitItem>(
    prev,
    list,
    {
      create: (payload) => sectoralApi.createHospitalMedicineUnit(payload),
      update: (id, payload) => sectoralApi.updateHospitalMedicineUnit(id, payload),
      remove: (id) => sectoralApi.deleteHospitalMedicineUnit(id),
    },
    (item, index) => ({
      name: item.name,
      nameNepali: item.nameNepali,
      description: item.description,
      orderNo: index,
    }),
  ).then(() => loadHealthSettings(true));
};

export const getHealthUnits = getHealthMedUnits;
export const saveHealthUnits = saveHealthMedUnits;

// ── DEPARTMENTS + CONSULTATION FEES (PostgreSQL) ─────────────────────
export const getHealthDepartments = (): HospitalDepartmentItem[] => {
  ensureLoaded();
  return cache.departments;
};

export const saveHealthDepartments = (list: HospitalDepartmentItem[]) => {
  const prev = cache.departments;
  cache.departments = list;
  emitChange();
  void reconcile<HospitalDepartmentItem>(
    prev,
    list,
    {
      create: (payload) => sectoralApi.createHospitalDepartment(payload),
      update: (id, payload) => sectoralApi.updateHospitalDepartment(id, payload),
      remove: (id) => sectoralApi.deleteHospitalDepartment(id),
    },
    (item, index) => ({
      name: item.name,
      roomNo: item.roomNo,
      fee: item.fee,
      inChargeName: item.inChargeName,
      orderNo: index,
    }),
  ).then(() => loadHealthSettings(true));
};

// ── IPD WARDS & BEDS (PostgreSQL) ────────────────────────────────────
export const getHealthIpdWards = (): IpdWardItem[] => {
  ensureLoaded();
  return cache.ipdWards;
};

export const saveHealthIpdWards = (list: IpdWardItem[]) => {
  const prev = cache.ipdWards;
  cache.ipdWards = list;
  emitChange();
  void reconcile<IpdWardItem>(
    prev,
    list,
    {
      create: (payload) => sectoralApi.createHospitalWard(payload),
      update: (id, payload) => sectoralApi.updateHospitalWard(id, payload),
      remove: (id) => sectoralApi.deleteHospitalWard(id),
    },
    (item, index) => ({
      wardName: item.wardName,
      bedPrefix: item.bedPrefix,
      totalBeds: item.totalBeds,
      ratePerDay: item.ratePerDay,
      orderNo: index + 1,
    }),
  ).then(() => loadHealthSettings(true));
};

// ── RESET ────────────────────────────────────────────────────────────
export const resetHealthSettingsToDefault = () => {
  localStorage.removeItem(STORAGE_KEYS.DOCTORS);
  localStorage.removeItem(STORAGE_KEYS.LAB_TESTS);
  loaded = false;
  void loadHealthSettings(true);
  emitChange();
};

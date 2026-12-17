export interface VitalEvent {
  id: string;
  registrationNumber: string;
  eventType: string;
  personName: string;
  personNameEn?: string;
  eventDateBs: string;
  eventDateAd?: string;
  wardNumber: number;
  informantName: string;
  informantCitizenshipNo?: string;
  fatherOrHusbandName?: string;
  motherName?: string;
  status: string;
  remarks?: string;
}

export interface WardVitalData {
  ward: number;
  ward_label: string;
  birth: { male: number; female: number; third_gender: number; total: number };
  death: { male: number; female: number; third_gender: number; total: number };
  divorce: number;
  marriage: number;
  migration_in: { cases: number; members: number };
  migration_out: { cases: number; members: number };
  unclaimed: number;
  total_events: number;
}

export interface Beneficiary {
  id: string;
  beneficiary_id: string;
  full_name: string;
  full_name_en?: string;
  citizenship_or_nid_no?: string;
  category: string;
  ward_number: number;
  tole_village?: string;
  gender?: string;
  date_of_birth_bs?: string;
  contact_phone?: string;
  guardian_name?: string;
  bank_name?: string;
  bank_account_no?: string;
  monthly_allowance_npr?: number;
  quarterly_allowance_npr?: number;
  status: string;
  fiscal_year?: string;
  renewal_date_bs?: string;
}

export const BENEFICIARY_CATEGORIES = [
  'जेष्ठ नागरिक (६८ वर्ष माथि)',
  'जेष्ठ नागरिक दलित (६० वर्ष माथि)',
  'एकल महिला / विधवा (६० वर्ष माथि)',
  'पूर्ण अपाङ्गता (क वर्ग - रातो कार्ड)',
  'अति अशक्त अपाङ्गता (ख वर्ग - नीलो कार्ड)',
  'बालबालिका पोषण भत्ता (५ वर्ष मुनि)',
  'लोपोन्मुख आदिवासी / जनजाति'
];

export const CATEGORY_RATES: Record<string, number> = {
  'जेष्ठ नागरिक (६८ वर्ष माथि)': 4000,
  'जेष्ठ नागरिक दलित (६० वर्ष माथि)': 2660,
  'एकल महिला / विधवा (६० वर्ष माथि)': 2660,
  'पूर्ण अपाङ्गता (क वर्ग - रातो कार्ड)': 3990,
  'अति अशक्त अपाङ्गता (ख वर्ग - नीलो कार्ड)': 2128,
  'बालबालिका पोषण भत्ता (५ वर्ष मुनि)': 532,
  'लोपोन्मुख आदिवासी / जनजाति': 3990
};

export const EVENT_TYPES = [
  'जन्म दर्ता (Birth Registration)',
  'मृत्यु दर्ता (Death Registration)',
  'विवाह दर्ता (Marriage Registration)',
  'बसाइँसराइ दर्ता (Migration Registration)',
  'सम्बन्ध विच्छेद (Divorce Registration)',
];

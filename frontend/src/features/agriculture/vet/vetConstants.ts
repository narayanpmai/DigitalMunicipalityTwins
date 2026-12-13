import { getNepalTodayBs, toNepaliDigits } from '../../../utils/nepaliCalendar';

export const VET_SPECIES_OPTIONS = [
  { label: 'गाई (Cow)', icon: '🐄' },
  { label: 'भैंसी (Buffalo)', icon: '🐃' },
  { label: 'बाख्रा (Goat)', icon: '🐐' },
  { label: 'याक / चौँरी (Yak/Chauri)', icon: '🐂' },
  { label: 'भेडा (Sheep)', icon: '🐑' },
  { label: 'कुखुरा / हाँस (Poultry)', icon: '🐔' },
  { label: 'सुँगुर / बङ्गुर (Pig)', icon: '🐖' },
  { label: 'कुकुर / बिरालो (Canine/Feline)', icon: '🐕' },
  { label: 'घोडा / खच्चड (Equine)', icon: '🐴' },
  { label: 'अन्य (Other)', icon: '🐾' },
];

export const VET_GENDER_OPTIONS = [
  'पोथी (Female)',
  'भाले (Male)',
  'बधिया (Castrated)',
  'मिश्रित बथान (Flock)',
];

export const OPD_STATUS_META: Record<string, { label: string; bg: string; color: string }> = {
  waiting: { label: 'प्रतीक्षामा (Waiting)', bg: '#fef3c7', color: '#92400e' },
  in_consultation: { label: 'जाँच भइरहेको', bg: '#dbeafe', color: '#1e40af' },
  completed: { label: 'सम्पन्न (Done)', bg: '#d1fae5', color: '#065f46' },
  cancelled: { label: 'रद्द (Cancelled)', bg: '#f1f5f9', color: '#475569' },
};

export const EHR_OUTCOME_META: Record<string, { label: string; bg: string; color: string }> = {
  under_treatment: { label: 'उपचार जारी (Under Treatment)', bg: '#fef3c7', color: '#92400e' },
  recovered: { label: 'निको भएको (Recovered)', bg: '#d1fae5', color: '#065f46' },
  referred: { label: 'रिफर गरिएको (Referred)', bg: '#e0e7ff', color: '#3730a3' },
  critical: { label: 'गम्भीर (Critical)', bg: '#fee2e2', color: '#991b1b' },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'नगद (Cash)',
  qr: 'QR / डिजिटल भुक्तानी',
  free_subsidy: 'निःशुल्क पालिका अनुदान',
  insurance: 'पशुधन बीमा (Insurance)',
};

export function getTodayBsNepali(): string {
  return toNepaliDigits(getNepalTodayBs().replace(/-/g, '/'));
}

export function getTodayAdIso(): string {
  const nstNow = new Date(Date.now() + (5 * 60 + 45) * 60 * 1000);
  return nstNow.toISOString().split('T')[0];
}

export interface VetHospitalBranding {
  municipalityName: string;
  officeTitle: string;
  province: string;
  vetCenterName: string;
  address: string;
  phone: string;
  wardCount: number;
  tagPrefix: string;
}

export function getVetHospitalBranding(settings: any, tenantId?: string): VetHospitalBranding {
  const s = settings || {};
  const municipalityName = s.palika_name || 'स्थानीय तह कार्यालय';
  const localGovType = s.local_gov_type || 'स्थानीय सरकार';
  const officeTitle =
    s.office_title ||
    (municipalityName.includes('नगरपालिका')
      ? 'नगर कार्यपालिकाको कार्यालय'
      : 'गाउँ कार्यपालिकाको कार्यालय');
  const province = s.province ? `${localGovType} • ${s.province}` : localGovType;
  const vetCenterName = s.vet_hospital_name || 'भेटेरिनरी अस्पताल तथा पशु सेवा शाखा';
  const address = s.headquarters || s.address || s.district || '';
  const phone = s.phone || '';
  const parsedWards = Number(s.ward_count || s.total_wards || 0);
  const wardCount = Number.isFinite(parsedWards) && parsedWards > 0 ? Math.min(35, parsedWards) : 10;
  const rawSlug = (tenantId || 'MUN').replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'MUN';
  return {
    municipalityName,
    officeTitle,
    province,
    vetCenterName,
    address,
    phone,
    wardCount,
    tagPrefix: `NP-${rawSlug}-`,
  };
}

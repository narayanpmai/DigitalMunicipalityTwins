/**
 * LGOA 2074 (स्थानीय सरकार सञ्चालन ऐन, २०७४) Statutory Progress & Best Practices Schema
 *
 * Designed for ALL 753 Local Governments of Nepal without tenant-specific hardcoding.
 * Covers 5 Constitutional/Statutory LGOA Pillars across 19 Universal Municipal Sectors,
 * plus 1-Year Annual, 5-Year Term (जनप्रतिनिधि कार्यकाल), 10-Year Perspective, and Best Practices tracking.
 */

import { isPanchpokhariTenant } from '../../api/client';

export type LgoaDomainId = 'economic' | 'social' | 'infrastructure' | 'environment' | 'governance';

export interface LgoaDomainDef {
  id: LgoaDomainId;
  titleNp: string;
  titleEn: string;
  legalRef: string;
  color: string;
  bgSoft: string;
  borderColor: string;
  description: string;
}

export const LGOA_DOMAINS: LgoaDomainDef[] = [
  {
    id: 'economic',
    titleNp: 'आर्थिक विकास क्षेत्र',
    titleEn: 'Economic Development',
    legalRef: 'दफा ११(२) कृषि, पशु, सहकारी, पर्यटन, उद्योग र रोजगारी',
    color: '#059669',
    bgSoft: '#ECFDF5',
    borderColor: '#A7F3D0',
    description: 'कृषि, सिँचाइ, पशुपन्छी, सहकारी, लघु-उद्यम, पर्यटन र रोजगार प्रवर्द्धन',
  },
  {
    id: 'social',
    titleNp: 'सामाजिक विकास क्षेत्र',
    titleEn: 'Social Development',
    legalRef: 'दफा ११(२) शिक्षा, स्वास्थ्य, खानेपानी, समावेशीकरण र घटना दर्ता',
    color: '#2563EB',
    bgSoft: '#EFF6FF',
    borderColor: '#BFDBFE',
    description: 'शिक्षा, खेलकुद, स्वास्थ्य (HIMS), खानेपानी (WASH), GESI, SSA र व्यक्तिगत घटना दर्ता',
  },
  {
    id: 'infrastructure',
    titleNp: 'पूर्वाधार विकास क्षेत्र',
    titleEn: 'Infrastructure Development',
    legalRef: 'दफा ११(२) सडक, पुल, भवन, घरनक्सा र ऊर्जा/सञ्चार',
    color: '#D97706',
    bgSoft: '#FFFBEB',
    borderColor: '#FDE68A',
    description: 'सडक, मोटरेबल/झोलुङ्गे पुल, सरकारी/सामुदायिक भवन, e-BPS र ऊर्जा/ICT',
  },
  {
    id: 'environment',
    titleNp: 'वन, वातावरण तथा विपद् व्यवस्थापन',
    titleEn: 'Environment & DRRM',
    legalRef: 'दफा ११(२) वन, जलाधार, जलवायु, फोहोरमैला र विपद् व्यवस्थापन',
    color: '#0D9488',
    bgSoft: '#F0FDFA',
    borderColor: '#99F6E4',
    description: 'वन तथा जैविक विविधता, जलाधार/ताल संरक्षण, विपद् पूर्वसूचना र फोहोरमैला व्यवस्थापन',
  },
  {
    id: 'governance',
    titleNp: 'सुशासन, न्यायिक र ५ वर्षे असल अभ्यास',
    titleEn: 'Governance, Judicial & Term Showcase',
    legalRef: 'दफा ११, १२ तथा दफा ४७ (न्यायिक समिति र संस्थागत सुशासन)',
    color: '#7C3AED',
    bgSoft: '#F5F3FF',
    borderColor: '#DDD6FE',
    description: 'न्यायिक समिति, राजस्व/बेरुजु, डिजिटल सुशासन र जनप्रतिनिधिको ५ वर्षे असल अभ्यास',
  },
];

export interface ThematicFieldDef {
  id: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'textarea' | 'date';
  unit?: string;
  options?: { value: string; label: string }[];
  defaultValue?: any;
  required?: boolean;
  placeholder?: string;
}

export interface ThematicModuleDef {
  key: number;
  lgoaDomain: LgoaDomainId;
  lgoaSectionRef: string;
  category: string;
  title: string;
  titleEn: string;
  desc: string;
  color: string;
  bgColor: string;
  iconName: string;
  fields: ThematicFieldDef[];
}

export const TEN_YEAR_FISCAL_YEARS = [
  '२०७४/०७५',
  '२०७५/०७६',
  '२०७६/०७७',
  '२०७७/०७८',
  '२०७८/०७९',
  '२०७९/०८०',
  '२०८०/०८१',
  '२०८१/०८२',
  '२०८२/०८३',
  '२०८३/०८४',
];

export const PERIOD_TYPES = [
  { value: '1_year', label: '१ वर्षे (वार्षिक प्रगति)', badgeColor: '#0F4C81' },
  { value: '5_year', label: '५ वर्षे (जनप्रतिनिधि आवधिक)', badgeColor: '#7C3AED' },
  { value: '10_year', label: '१० वर्षे (निरन्तर दोहोरो कार्यकाल: २०७४–२०८४)', badgeColor: '#D97706' },
  { value: 'best_practice', label: 'असल अभ्यास / उल्लेखनीय कार्य', badgeColor: '#059669' },
];

export const BEST_PRACTICE_CATEGORIES = [
  { value: 'digital_governance', label: 'डिजिटल सुशासन, ई-सेवा र प्रविधि नवप्रवर्तन', color: '#0F4C81', bg: '#EFF6FF' },
  { value: 'policy_legal', label: 'नीति, ऐन, कार्यविधि तथा संस्थागत सुधार', color: '#6D28D9', bg: '#F5F3FF' },
  { value: 'service_delivery', label: 'नागरिकमैत्री सेवा प्रवाह र कार्यप्रक्रिया सरलीकरण', color: '#0284C7', bg: '#F0F9FF' },
  { value: 'infrastructure_flagship', label: 'गौरवको पूर्वाधार तथा दिगो इन्जिनियरिङ', color: '#B45309', bg: '#FFFBEB' },
  { value: 'socio_economic', label: 'कृषि, पर्यटन, शिक्षा/स्वास्थ्य र सामाजिक-आर्थिक रूपान्तरण', color: '#059669', bg: '#ECFDF5' },
  { value: 'environment_drrm', label: 'वातावरण, सम्पदा संरक्षण र विपद् उत्थानशीलता', color: '#0D9488', bg: '#F0FDFA' },
];

export function getBestPracticeCategoryMeta(catValue?: string) {
  return (
    BEST_PRACTICE_CATEGORIES.find((c) => c.value === catValue) || {
      value: 'general',
      label: 'स्थानीय तह नमुना असल अभ्यास',
      color: '#059669',
      bg: '#ECFDF5',
    }
  );
}

export interface TenantTenureConfig {
  tenureYears: 5 | 10;
  isTenYear: boolean;
  defaultPeriodType: '10_year' | '5_year';
  termRangeLabel: string;
  shortTermLabel: string;
  achievementTabLabel: string;
}

/**
 * Resolves whether a municipality tracks a 10-year continuous leadership term (e.g. Panchpokhari Thangpal 2074-2084)
 * or a standard 5-year term (2079-2084).
 */
export function getTenantTenureConfig(
  tenantId?: string,
  settings?: Record<string, any> | null,
): TenantTenureConfig {
  const configuredYears = Number(settings?.leadership_tenure_years ?? settings?.tenure_years ?? 0);
  const isTenYear =
    configuredYears >= 10 || (configuredYears === 0 && isPanchpokhariTenant(tenantId));

  if (isTenYear) {
    return {
      tenureYears: 10,
      isTenYear: true,
      defaultPeriodType: '10_year',
      termRangeLabel: '१० वर्षे निरन्तर कार्यकाल (२०७४–२०८४)',
      shortTermLabel: '१० वर्षे दोहोरो कार्यकाल',
      achievementTabLabel: '१० वर्षे गौरव र असल अभ्यास',
    };
  }

  return {
    tenureYears: 5,
    isTenYear: false,
    defaultPeriodType: '5_year',
    termRangeLabel: '५ वर्षे जनप्रतिनिधि कार्यकाल (२०७९–२०८४)',
    shortTermLabel: '५ वर्षे आवधिक',
    achievementTabLabel: '५ वर्षे गौरव र असल अभ्यास',
  };
}

const IMPACT_COMMON_FIELDS: ThematicFieldDef[] = [
  {
    id: 'baselineStatus',
    label: 'आधारभूत अवस्था (कार्यकाल/वर्ष सुरु)',
    type: 'text',
    placeholder: 'उदा: ४५% पहुँच / कच्ची संरचना',
  },
  {
    id: 'midterm2079Status',
    label: 'प्रथम कार्यकाल उपलब्धि (२०७४–२०७९)',
    type: 'text',
    placeholder: 'उदा: २०७९ सम्म ७०% वडामा ग्राभेल / सेवा सुरु',
  },
  {
    id: 'fiveYearTarget',
    label: '५ वर्षे प्रतिबद्धता / लक्ष्य',
    type: 'text',
    placeholder: 'उदा: १००% वडामा पक्की पहुँच',
  },
  {
    id: 'achievedMilestone',
    label: 'हालसम्मको मुख्य उपलब्धि',
    type: 'text',
    placeholder: 'उदा: ८८% सम्पन्न, नागरिक सेवा सुरु',
  },
  {
    id: 'isBestPractice',
    label: 'असल अभ्यास / गौरवको कार्यको रूपमा सूचीकृत?',
    type: 'select',
    defaultValue: 'no',
    options: [
      { value: 'yes', label: 'हो — असल अभ्यास / गौरवको कार्य' },
      { value: 'no', label: 'सामान्य नियमित प्रगति' },
    ],
  },
  {
    id: 'narrativeHighlight',
    label: 'सकारात्मक प्रभाव र उल्लेखनीय कथा (Narrative)',
    type: 'textarea',
    placeholder: 'जनजीविका, समय/लागत बचत वा सुशासनमा आएको ठोस परिवर्तन लेख्नुहोस्...',
  },
];

export const THEMATIC_MODULE_SCHEMAS: ThematicModuleDef[] = [
  // ════════════════════════════════════════════════════════════════════════════
  // १. आर्थिक विकास क्षेत्र (ECONOMIC DEVELOPMENT)
  // ════════════════════════════════════════════════════════════════════════════
  {
    key: 5,
    lgoaDomain: 'economic',
    lgoaSectionRef: 'दफा ११(२) खण्ड ज, ड',
    category: 'कृषि र सिँचाइ',
    title: 'कृषि, सिँचाइ र खाद्य सुरक्षा',
    titleEn: 'Agriculture, Irrigation & Food Security',
    desc: 'पकेट क्षेत्र, सिँचाइ कुलो/लिफ्ट, शीतभण्डार, बीउ/मल अनुदान र उत्पादकत्व वृद्धि',
    color: '#15803D',
    bgColor: '#F0FDF4',
    iconName: 'Sprout',
    fields: [
      {
        id: 'subSector',
        label: 'उप-क्षेत्र',
        type: 'select',
        options: [
          { value: 'pocket_crop', label: 'बाली पकेट क्षेत्र / व्यावसायिक खेती' },
          { value: 'irrigation', label: 'सिँचाइ कुलो / लिफ्ट सिँचाइ' },
          { value: 'cold_storage', label: 'शीतभण्डार / संकलन केन्द्र' },
          { value: 'mechanization', label: 'कृषि यान्त्रिकीकरण तथा बीउ-मल' },
        ],
      },
      { id: 'irrigatedOrPocketArea', label: 'सिञ्चित / पकेट क्षेत्रफल', type: 'number', unit: 'हेक्टर/रोपनी' },
      { id: 'productionGrowthPercent', label: 'उत्पादन वृद्धिदर', type: 'number', unit: '%' },
      { id: 'subsidyFarmersCount', label: 'अनुदान/सेवा प्राप्त कृषक संख्या', type: 'number', unit: 'जना' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 6,
    lgoaDomain: 'economic',
    lgoaSectionRef: 'दफा ११(२) खण्ड ज, ट',
    category: 'पशुपन्छी र भेटेरिनरी',
    title: 'पशुपन्छी तथा भेटेरिनरी अस्पताल सेवा',
    titleEn: 'Livestock & Veterinary Services',
    desc: 'भेटेरिनरी OPD, खोप अभियान, नश्ल सुधार (AI), दुग्ध/मासु/मत्स्य उत्पादन र पशु बीमा',
    color: '#0369A1',
    bgColor: '#F0F9FF',
    iconName: 'Stethoscope',
    fields: [
      {
        id: 'serviceFocus',
        label: 'मुख्य कार्यक्रम',
        type: 'select',
        options: [
          { value: 'vet_hospital', label: 'भेटेरिनरी अस्पताल / OPD उपचार' },
          { value: 'vaccination_ai', label: 'पशु खोप तथा कृत्रिम गर्भाधान (AI)' },
          { value: 'dairy_meat_fish', label: 'दुग्ध, बाख्रा, कुखुरा वा मत्स्य पकेट' },
          { value: 'livestock_insurance', label: 'पशुधन बीमा तथा अनुदान' },
        ],
      },
      { id: 'treatedOrVaccinatedAnimals', label: 'उपचार / खोप प्राप्त पशु संख्या', type: 'number', unit: 'संख्या' },
      { id: 'improvedBreedCount', label: 'नश्ल सुधार (AI) / फार्म संख्या', type: 'number', unit: 'संख्या' },
      { id: 'milkOrFishOutput', label: 'वार्षिक उत्पादन (दूध/माछा/मासु)', type: 'number', unit: 'मे.टन/लि.' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 34,
    lgoaDomain: 'economic',
    lgoaSectionRef: 'दफा ११(२) खण्ड ञ, ण',
    category: 'सहकारी र उद्यम',
    title: 'सहकारी, लघु-उद्यम, उद्योग र वाणिज्य',
    titleEn: 'Cooperatives, MSMEs & Local Commerce',
    desc: 'सहकारी नियमन (COPOMIS), एक गाउँ एक उत्पादन, कोसेली घर, बाजार अनुगमन र उद्यमशीलता',
    color: '#047857',
    bgColor: '#ECFDF5',
    iconName: 'Store',
    fields: [
      {
        id: 'sectorType',
        label: 'उप-क्षेत्र',
        type: 'select',
        options: [
          { value: 'cooperative', label: 'सहकारी दर्ता, अडिट र नियमन' },
          { value: 'msme', label: 'लघु/घरेलु उद्यम तथा कोसेली घर' },
          { value: 'market_monitoring', label: 'बजार अनुगमन तथा उपभोक्ता हित' },
          { value: 'startup_grant', label: 'बीउ पूँजी / सहुलियतपूर्ण कर्जा' },
        ],
      },
      { id: 'activeEnterprisesCount', label: 'सक्रिय सहकारी / उद्यम संख्या', type: 'number', unit: 'वटा' },
      { id: 'womenYouthLedCount', label: 'महिला/युवा नेतृत्व उद्यम', type: 'number', unit: 'वटा' },
      { id: 'annualTurnoverLakhs', label: 'अनुमानित वार्षिक कारोबार', type: 'number', unit: 'लाख रु.' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 7,
    lgoaDomain: 'economic',
    lgoaSectionRef: 'दफा ११(२) खण्ड ढ, त',
    category: 'पर्यटन र संस्कृति',
    title: 'पर्यटन, संस्कृति, सम्पदा र स्थानीय पहिचान',
    titleEn: 'Tourism, Culture & Heritage Preservation',
    desc: 'पदमार्ग, होमस्टे, सांस्कृतिक संग्रहालय, मठ-मन्दिर/गुम्बा, पार्क र आन्तरिक/बाह्य पर्यटक वृद्धि',
    color: '#B45309',
    bgColor: '#FFFBEB',
    iconName: 'Mountain',
    fields: [
      {
        id: 'heritageCategory',
        label: 'क्षेत्रको प्रकार',
        type: 'select',
        options: [
          { value: 'trekking_eco', label: 'पदमार्ग / दृश्य अवलोकन / इको-पार्क' },
          { value: 'heritage_temple', label: 'मन्दिर, गुम्बा, पाटी-पौवा र संग्रहालय' },
          { value: 'homestay_hotel', label: 'होमस्टे / पर्यटन सूचना केन्द्र' },
          { value: 'festival_promotion', label: 'महोत्सव तथा सांस्कृतिक प्रवर्द्धन' },
        ],
      },
      { id: 'annualVisitors', label: 'वार्षिक पर्यटक / आगन्तुक संख्या', type: 'number', unit: 'जना' },
      { id: 'trailLengthKm', label: 'निर्माण/सुधार पदमार्ग वा क्षेत्र', type: 'number', unit: 'कि.मि./वटा' },
      { id: 'homestayBeds', label: 'सञ्चालित होमस्टे / शय्या', type: 'number', unit: 'वटा' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 35,
    lgoaDomain: 'economic',
    lgoaSectionRef: 'दफा ११(२) खण्ड ध, न',
    category: 'रोजगारी र सीप',
    title: 'रोजगारी (PMEP), सीप विकास र श्रम प्रवर्द्धन',
    titleEn: 'Employment (PMEP), Skills & Labor',
    desc: 'प्रधानमन्त्री रोजगार कार्यक्रम, रोजगार सेवा केन्द्र, वैदेशिक रोजगार सीप र युवा स्वरोजगार',
    color: '#0D9488',
    bgColor: '#F0FDFA',
    iconName: 'Briefcase',
    fields: [
      { id: 'pmepPersonDays', label: 'सिर्जित रोजगारी कार्यदिन (Person-Days)', type: 'number', unit: 'कार्यदिन' },
      { id: 'employedYouthCount', label: 'रोजगारी प्राप्त व्यक्ति संख्या', type: 'number', unit: 'जना' },
      { id: 'skillTrainedCount', label: 'व्यावसायिक सीप तालिम प्राप्त', type: 'number', unit: 'जना' },
      { id: 'foreignReturneeReintegrated', label: 'वैदेशिक रोजगारबाट फर्किएकाको पुनर्स्थापना', type: 'number', unit: 'जना' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },

  // ════════════════════════════════════════════════════════════════════════════
  // २. सामाजिक विकास क्षेत्र (SOCIAL DEVELOPMENT)
  // ════════════════════════════════════════════════════════════════════════════
  {
    key: 3,
    lgoaDomain: 'social',
    lgoaSectionRef: 'दफा ११(२) खण्ड ज, ब',
    category: 'शिक्षा र खेलकुद',
    title: 'शिक्षा, साक्षरता र युवा तथा खेलकुद',
    titleEn: 'Education, Literacy, Youth & Sports',
    desc: 'विद्यालय पूर्वाधार, ICT प्रयोगशाला, दिवा खाजा, छात्रवृत्ति, खेलकुद रंगशाला र गुणस्तर सुधार',
    color: '#1D4ED8',
    bgColor: '#EFF6FF',
    iconName: 'GraduationCap',
    fields: [
      {
        id: 'focusArea',
        label: 'कार्यक्रमको क्षेत्र',
        type: 'select',
        options: [
          { value: 'school_infra', label: 'विद्यालय भवन / कक्षाकोठा / खेलमैदान' },
          { value: 'ict_stem', label: 'ICT ल्याब, विज्ञान प्रयोगशाला र डिजिटल शिक्षा' },
          { value: 'scholarship_retention', label: 'छात्रवृत्ति, दिवा खाजा र भर्ना अभियान' },
          { value: 'youth_sports', label: 'खेलकुद प्रतियोगिता र युवा क्लब' },
        ],
      },
      { id: 'benefitedSchools', label: 'समेटिएका विद्यालय / संस्था', type: 'number', unit: 'वटा' },
      { id: 'benefitedStudents', label: 'लाभान्वित विद्यार्थी / युवा', type: 'number', unit: 'जना' },
      { id: 'passOrLiteracyRate', label: 'उत्तीर्ण दर / साक्षरता उपलब्धि', type: 'number', unit: '%' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 4,
    lgoaDomain: 'social',
    lgoaSectionRef: 'दफा ११(२) खण्ड झ, प',
    category: 'स्वास्थ्य र पोषण',
    title: 'स्वास्थ्य, अस्पताल (HIMS) तथा पोषण',
    titleEn: 'Health, Hospital (HIMS) & Nutrition',
    desc: 'आधारभूत अस्पताल, बर्थिङ सेन्टर, एम्बुलेन्स, निःशुल्क औषधि, खोप र स्वास्थ्य बीमा पहुँच',
    color: '#DC2626',
    bgColor: '#FEF2F2',
    iconName: 'HeartPulse',
    fields: [
      {
        id: 'healthProgram',
        label: 'सेवा प्रकार',
        type: 'select',
        options: [
          { value: 'hospital_hims', label: 'अस्पताल / स्वास्थ्य चौकी / HIMS' },
          { value: 'maternal_child', label: 'मातृ-शिशु, बर्थिङ सेन्टर र पूर्ण खोप' },
          { value: 'ambulance_emergency', label: 'एम्बुलेन्स, ल्याब र आकस्मिक सेवा' },
          { value: 'nutrition_hib', label: 'पोषण अभियान तथा स्वास्थ्य बीमा' },
        ],
      },
      { id: 'opdOrServicePatients', label: 'वार्षिक सेवाप्राप्त बिरामी/नागरिक', type: 'number', unit: 'जना' },
      { id: 'institutionalDeliveryRate', label: 'संस्थागत सुत्केरी / पूर्ण खोप दर', type: 'number', unit: '%' },
      { id: 'freeMedicineTypes', label: 'उपलब्ध निःशुल्क औषधि प्रकार', type: 'number', unit: 'प्रकार' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 9,
    lgoaDomain: 'social',
    lgoaSectionRef: 'दफा ११(२) खण्ड ब, ख',
    category: 'खानेपानी र WASH',
    title: 'खानेपानी, सरसफाइ तथा स्वच्छता (WASH)',
    titleEn: 'Drinking Water & WASH',
    desc: 'एक घर एक धारा अभियान, लिफ्ट खानेपानी, मुहान संरक्षण, पूर्ण सरसफाइ र सार्वजनिक शौचालय',
    color: '#0284C7',
    bgColor: '#E0F2FE',
    iconName: 'Droplets',
    fields: [
      { id: 'tapsInstalled', label: 'जडान गरिएका निजी धारा संख्या', type: 'number', unit: 'धारा' },
      { id: 'pipelineLengthKm', label: 'पाइपलाइन विस्तार लम्बाइ', type: 'number', unit: 'कि.मि.' },
      { id: 'reservoirsBuilt', label: 'इन्टेक / ट्याङ्की निर्माण', type: 'number', unit: 'वटा' },
      { id: 'waterQualityTested', label: 'पानी गुणस्तर परीक्षण स्थिति', type: 'text', placeholder: 'WHO मापदण्ड अनुरूप' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 13,
    lgoaDomain: 'social',
    lgoaSectionRef: 'दफा ११(२) खण्ड ल, स',
    category: 'समावेशीकरण र SSA',
    title: 'सामाजिक समावेशीकरण, लक्षित वर्ग र घटना दर्ता',
    titleEn: 'Social Inclusion, SSA & Vital Events',
    desc: 'महिला, बालबालिका, ज्येष्ठ नागरिक, अपाङ्गता, दलित/आदिवासी लक्षित कार्यक्रम, सामाजिक सुरक्षा र घटना दर्ता',
    color: '#9333EA',
    bgColor: '#FAF5FF',
    iconName: 'Users',
    fields: [
      {
        id: 'targetGroup',
        label: 'लक्षित क्षेत्र',
        type: 'select',
        options: [
          { value: 'women_child', label: 'महिला सशक्तीकरण तथा बालमैत्री स्थानीय तह' },
          { value: 'ssa_vital', label: 'सामाजिक सुरक्षा भत्ता (SSA) तथा घटना दर्ता' },
          { value: 'disability_senior', label: 'ज्येष्ठ नागरिक तथा अपाङ्गता सहायता' },
          { value: 'dalit_marginalized', label: 'दलित, जनजाति र विपन्न उत्थान' },
        ],
      },
      { id: 'ssaRecipientsCount', label: 'भत्ता / कार्ड प्राप्त लाभग्राही', type: 'number', unit: 'जना' },
      { id: 'vitalEventsRegistered', label: 'दर्ता गरिएका व्यक्तिगत घटना', type: 'number', unit: 'संख्या' },
      { id: 'inclusionGrantAmount', label: 'लक्षित वर्ग सशक्तीकरण खर्च', type: 'number', unit: 'रु.' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },

  // ════════════════════════════════════════════════════════════════════════════
  // ३. पूर्वाधार विकास क्षेत्र (INFRASTRUCTURE DEVELOPMENT)
  // ════════════════════════════════════════════════════════════════════════════
  {
    key: 8,
    lgoaDomain: 'infrastructure',
    lgoaSectionRef: 'दफा ११(२) खण्ड ढ, ट',
    category: 'सडक र पुल',
    title: 'सडक, मोटरेबल/झोलुङ्गे पुल तथा यातायात',
    titleEn: 'Roads, Bridges & Rural Transport',
    desc: 'कालोपत्रे/ढलान/ग्राभेल सडक, बाह्रै महिना चल्ने वडा पहुँच मार्ग, मोटरेबल तथा झोलुङ्गे पुल',
    color: '#D97706',
    bgColor: '#FFFBEB',
    iconName: 'Navigation',
    fields: [
      {
        id: 'infraSubType',
        label: 'पूर्वाधारको प्रकार',
        type: 'select',
        options: [
          { value: 'blacktop_rcc', label: 'कालोपत्रे / RCC ढलान सडक' },
          { value: 'gravel_drain', label: 'ग्राभेल / स्तरोन्नति र नाला' },
          { value: 'motorable_bridge', label: 'मोटरेबल पुल / कल्भर्ट' },
          { value: 'suspension_bridge', label: 'झोलुङ्गे पुल / यात्रु प्रतिक्षालय' },
        ],
      },
      { id: 'lengthOrSpanMeters', label: 'लम्बाइ / स्पान', type: 'number', unit: 'कि.मि. / मि.' },
      { id: 'allWeatherWardsConnected', label: 'बाह्रमासे यातायात जोडिएका वडा', type: 'number', unit: 'वडा' },
      { id: 'technicalAuditStatus', label: 'ल्याब / प्राविधिक परीक्षण स्थिति', type: 'text', placeholder: 'पास / गुणस्तर प्रमाणित' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 33,
    lgoaDomain: 'infrastructure',
    lgoaSectionRef: 'दफा ११(२) खण्ड ड, ढ',
    category: 'भवन र e-BPS',
    title: 'प्रशासनिक/सामुदायिक भवन, सहरी विकास र घरनक्सा',
    titleEn: 'Buildings, Urban Planning & e-BPS',
    desc: 'पालिका तथा वडा कार्यालय भवन, सामुदायिक हल, भूकम्प प्रतिरोधी मापदण्ड र अनलाइन नक्सापास (e-BPS)',
    color: '#4F46E5',
    bgColor: '#EEF2FF',
    iconName: 'Building2',
    fields: [
      {
        id: 'buildingCategory',
        label: 'भवन / सेवा प्रकार',
        type: 'select',
        options: [
          { value: 'admin_building', label: 'पालिका / वडा प्रशासनिक भवन' },
          { value: 'community_hall', label: 'सामुदायिक भवन / सभाहल' },
          { value: 'ebps_urban', label: 'अनलाइन घरनक्सा (e-BPS) तथा सहरी योजना' },
          { value: 'land_use', label: 'भू-उपयोग नक्सा र जग्गा वर्गीकरण' },
        ],
      },
      { id: 'buildingCountOrPermits', label: 'निर्मित भवन / स्वीकृत नक्सा संख्या', type: 'number', unit: 'संख्या' },
      { id: 'earthquakeCodeCompliant', label: 'भूकम्प प्रतिरोधी (NBC) पालना %', type: 'number', unit: '%' },
      { id: 'disabilityFriendly', label: 'अपाङ्गता तथा बालमैत्री संरचना', type: 'boolean', defaultValue: true },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 10,
    lgoaDomain: 'infrastructure',
    lgoaSectionRef: 'दफा ११(२) खण्ड त, थ',
    category: 'ऊर्जा र ICT',
    title: 'विद्युत, वैकल्पिक ऊर्जा तथा सूचना-सञ्चार (ICT)',
    titleEn: 'Electrification, Clean Energy & ICT',
    desc: 'ग्रामीण विद्युतीकरण, कालो तार (ABC Cable), सौर्य ऊर्जा, सडक बत्ती र वडा/विद्यालयमा ब्रोडब्यान्ड इन्टरनेट',
    color: '#EA580C',
    bgColor: '#FFF7ED',
    iconName: 'Zap',
    fields: [
      {
        id: 'energyCategory',
        label: 'ऊर्जा / सञ्चार प्रकार',
        type: 'select',
        options: [
          { value: 'abc_grid', label: 'विद्युत लाइन विस्तार / कालो तार (ABC)' },
          { value: 'solar_micro', label: 'सौर्य बत्ती / लघुजलविद्युत / बायोग्यास' },
          { value: 'broadband_ict', label: 'फाइबर इन्टरनेट / निःशुल्क वाइफाइ / CCTV' },
        ],
      },
      { id: 'electrifiedHouseholds', label: 'लाभान्वित घरधुरी / कार्यालय', type: 'number', unit: 'संख्या' },
      { id: 'cableOrFiberKm', label: 'तार / अप्टिकल फाइबर लम्बाइ', type: 'number', unit: 'कि.मि.' },
      { id: 'coveragePercent', label: 'वडा/पालिका कुल पहुँच %', type: 'number', unit: '%' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },

  // ════════════════════════════════════════════════════════════════════════════
  // ४. वन, वातावरण तथा विपद् व्यवस्थापन (ENVIRONMENT & DRRM)
  // ════════════════════════════════════════════════════════════════════════════
  {
    key: 11,
    lgoaDomain: 'environment',
    lgoaSectionRef: 'दफा ११(२) खण्ड द, ध',
    category: 'वन र जलवायु',
    title: 'वन, जलाधार, ताल-पोखरी र जलवायु अनुकूलन',
    titleEn: 'Forests, Watersheds, Lakes & Climate',
    desc: 'सामुदायिक वन, वृक्षारोपण, मुहान र ताल/पोखरी संरक्षण, तटबन्धन र हरित ग्यास न्यूनीकरण पहल',
    color: '#059669',
    bgColor: '#ECFDF5',
    iconName: 'Leaf',
    fields: [
      { id: 'treesPlanted', label: 'वृक्षारोपण संख्या', type: 'number', unit: 'बिरुवा' },
      { id: 'conservedSourcesOrLakes', label: 'संरक्षित ताल, पोखरी र पानी मुहान', type: 'number', unit: 'वटा' },
      { id: 'greenAreaHectares', label: 'संरक्षित वन / हरियाली क्षेत्रफल', type: 'number', unit: 'हेक्टर' },
      { id: 'climateAdaptationPlan', label: 'LAPA / जलवायु अनुकूलन कार्यान्वयन', type: 'boolean', defaultValue: true },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 12,
    lgoaDomain: 'environment',
    lgoaSectionRef: 'दफा ११(२) खण्ड प',
    category: 'विपद् व्यवस्थापन',
    title: 'विपद् जोखिम न्यूनीकरण, पूर्वसूचना र प्रतिकार्य',
    titleEn: 'DRRM, Early Warning & Rescue',
    desc: 'विपद् कोष परिचालन, आश्रय स्थल, भू-क्षय/पहिरो रोकथाम (Gabion), पूर्वसूचना साइरन र खोज-उद्धार सामग्री',
    color: '#B91C1C',
    bgColor: '#FEF2F2',
    iconName: 'ShieldAlert',
    fields: [
      { id: 'mitigationStructures', label: 'नियन्त्रण संरचना (ग्याबियन/रिटेनिङ)', type: 'number', unit: 'वटा' },
      { id: 'safeSheltersCount', label: 'तयार आश्रय स्थल / राहत गोदाम', type: 'number', unit: 'वटा' },
      { id: 'earlyWarningStations', label: 'पूर्वसूचना प्रणाली / वेदर स्टेसन', type: 'number', unit: 'वटा' },
      { id: 'drrmFundSpent', label: 'विपद् कोष परिचालन रकम', type: 'number', unit: 'रु.' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 36,
    lgoaDomain: 'environment',
    lgoaSectionRef: 'दफा ११(२) खण्ड ब',
    category: 'फोहोरमैला व्यवस्थापन',
    title: 'फोहोरमैला व्यवस्थापन तथा हरित स्वच्छता',
    titleEn: 'Solid Waste Management & Green Sanitation',
    desc: 'फोहोर वर्गीकरण, संकलन सवारी, कम्पोस्ट मल प्लान्ट, प्लास्टिक न्यूनीकरण र हरित वडा घोषणा',
    color: '#0F766E',
    bgColor: '#F0FDFA',
    iconName: 'Recycle',
    fields: [
      { id: 'collectionTrucksOrBins', label: 'संकलन सवारी / डस्टबिन', type: 'number', unit: 'संख्या' },
      { id: 'segregationRatePercent', label: 'कुहिने/नकुहिने वर्गीकरण दर', type: 'number', unit: '%' },
      { id: 'compostOrLandfillSites', label: 'प्रशोधन केन्द्र / ल्यान्डफिल साइट', type: 'number', unit: 'वटा' },
      { id: 'coveredMarketWards', label: 'नियमित संकलन क्षेत्र / वडा', type: 'number', unit: 'वडा' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },

  // ════════════════════════════════════════════════════════════════════════════
  // ५. सुशासन, न्यायिक, संस्थागत विकास र ५ वर्षे असल अभ्यास (GOVERNANCE)
  // ════════════════════════════════════════════════════════════════════════════
  {
    key: 37,
    lgoaDomain: 'governance',
    lgoaSectionRef: 'दफा ४७ (न्यायिक समिति)',
    category: 'न्यायिक समिति',
    title: 'न्यायिक समिति, मेलमिलाप तथा कानुनी सुशासन',
    titleEn: 'Judicial Committee & Mediation (Sec. 47)',
    desc: 'वडा मेलमिलाप केन्द्र, इजलास व्यवस्थापन, विवाद दर्ता र छिटो न्याय निरुपण/मेलमिलाप प्रगति',
    color: '#6D28D9',
    bgColor: '#F5F3FF',
    iconName: 'Scale',
    fields: [
      { id: 'casesRegistered', label: 'दर्ता भएका कुल विवाद संख्या', type: 'number', unit: 'मुद्दा' },
      { id: 'casesResolvedByMediation', label: 'मेलमिलापबाट समाधान भएका', type: 'number', unit: 'मुद्दा' },
      { id: 'mediationCentersActive', label: 'सक्रिय वडा मेलमिलाप केन्द्र', type: 'number', unit: 'वडा' },
      { id: 'trainedMediators', label: 'सूचीकृत तालिमप्राप्त मेलमिलापकर्ता', type: 'number', unit: 'जना' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 14,
    lgoaDomain: 'governance',
    lgoaSectionRef: 'दफा ११(२) खण्ड घ, ७१',
    category: 'वित्तीय र राजस्व',
    title: 'वित्तीय प्रगति, आन्तरिक राजस्व र बेरुजु फस्र्यौट',
    titleEn: 'Finance, Internal Revenue & Audit',
    desc: 'e-Tax कर संकलन, पूँजीगत खर्च प्रगति, आन्तरिक आय वृद्धि र महालेखा बेरुजु न्यूनीकरण',
    color: '#4338CA',
    bgColor: '#EEF2FF',
    iconName: 'Landmark',
    fields: [
      { id: 'allocatedBudgetRs', label: 'कुल विनियोजित बजेट', type: 'number', unit: 'रु.' },
      { id: 'capitalExpPercent', label: 'पूँजीगत खर्च प्रगति', type: 'number', unit: '%' },
      { id: 'internalRevenueCollected', label: 'संकलित आन्तरिक राजस्व', type: 'number', unit: 'रु.' },
      { id: 'auditArrearReductionPct', label: 'बेरुजु फस्र्यौट प्रतिशत', type: 'number', unit: '%' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 15,
    lgoaDomain: 'governance',
    lgoaSectionRef: 'दफा ११(२) खण्ड छ, ७७',
    category: 'डिजिटल सुशासन',
    title: 'डिजिटल सुशासन, ई-सेवा र नागरिक सन्तुष्टि',
    titleEn: 'Digital Governance & e-Services',
    desc: 'अनलाइन ई-सिफारिस, दर्ता-चलानी, ई-अफिस टिप्पणी, सूचनाको हक (RTI), सार्वजनिक सुनुवाइ र गुनासो समाधान',
    color: '#0F4C81',
    bgColor: '#F0F9FF',
    iconName: 'Globe',
    fields: [
      { id: 'onlineServicesCount', label: 'डिजिटलाइज्ड सेवा संख्या', type: 'number', unit: 'सेवा' },
      { id: 'grievancesResolvedPercent', label: 'नागरिक गुनासो फर्स्यौट दर', type: 'number', unit: '%' },
      { id: 'socialAuditCount', label: 'सार्वजनिक सुनुवाइ / सामाजिक परीक्षण', type: 'number', unit: 'पटक' },
      { id: 'citizenSatisfactionScore', label: 'नागरिक सन्तुष्टि सूचकाङ्क', type: 'number', unit: '/१००' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
  {
    key: 19,
    lgoaDomain: 'governance',
    lgoaSectionRef: 'आवधिक तथा ५ वर्षे जनप्रतिनिधि प्रतिवेदन',
    category: '५ वर्षे गौरव र असल अभ्यास',
    title: 'जनप्रतिनिधिको ५ वर्षे प्रतिबद्धता बनाम उपलब्धि र असल अभ्यास',
    titleEn: '5-Year Term Manifesto vs Achievement & Best Practices',
    desc: 'जनप्रतिनिधिले ५ वर्षे कार्यकालमा गरेका प्रतिबद्धता, नीतिगत सुधार, नवप्रवर्तन र नमुना असल अभ्यासहरू',
    color: '#BE123C',
    bgColor: '#FFF1F2',
    iconName: 'Award',
    fields: [
      {
        id: 'initiativeType',
        label: 'नवप्रवर्तन / कार्यको प्रकृति',
        type: 'select',
        required: true,
        options: [
          { value: 'manifesto_flagship', label: '५ वर्षे घोषणापत्र / गौरवको आयोजना' },
          { value: 'policy_reform', label: 'नीतिगत / कानुनी तथा प्रणाली सुधार' },
          { value: 'service_innovation', label: 'डिजिटल / नागरिकमैत्री सेवा नवप्रवर्तन' },
          { value: 'social_transformation', label: 'सामाजिक-आर्थिक रूपान्तरण (Best Practice)' },
        ],
      },
      { id: 'manifestoTotalPledges', label: 'लक्ष्य / प्रतिबद्धता संख्या', type: 'number', unit: 'वटा' },
      { id: 'manifestoCompletedPledges', label: 'पूरा भएका प्रतिबद्धता संख्या', type: 'number', unit: 'वटा' },
      { id: 'costOrTimeSavingNote', label: 'बचत / कार्यक्षमता लाभ', type: 'text', placeholder: 'उदा: सेवा समय ३ दिनबाट ३० मिनेटमा घट्यो' },
      { id: 'replicabilityNote', label: 'अन्य पालिकाले सिक्न सक्ने पक्ष', type: 'text', placeholder: 'नमुना अभ्यासको अनुकरणीय पक्ष' },
      ...IMPACT_COMMON_FIELDS,
    ],
  },
];

/**
 * Resolves any legacy moduleKey (1..33) to its consolidated LGOA 2074 canonical module key
 * so historical database rows never get orphaned or hidden in UI/reports.
 */
export const LEGACY_MODULE_KEY_MAP: Record<number, number> = {
  1: 15,  // Profile -> Digital Governance / Summary
  2: 33,  // GIS Infra -> Buildings & Infra
  16: 19, // Ward progress -> 5-Year Term Showcase
  17: 15, // Citizen satisfaction -> Digital Governance & e-Services
  18: 19, // Before vs After -> 5-Year Term Showcase
  20: 8,  // Suspension Bridge -> Roads & Bridges
  21: 8,  // Motorable Bridge -> Roads & Bridges
  22: 33, // Community Building -> Buildings & Urban Planning
  23: 7,  // Cultural Heritage -> Tourism, Culture & Heritage
  24: 8,  // Waiting Shelter -> Roads & Bridges
  25: 7,  // Parks -> Tourism, Culture & Heritage
  26: 5,  // Irrigation -> Agriculture & Irrigation
  27: 10, // ABC Cable -> Energy & ICT
  28: 11, // Lakes Conservation -> Environment & Watershed
  29: 7,  // Waterfalls -> Tourism & Heritage
  30: 5,  // Tea Gardens -> Agriculture & Irrigation
  31: 7,  // Souvenir House -> Tourism & Heritage
  32: 6,  // Fisheries -> Livestock & Veterinary
};

export function resolveCanonicalModuleKey(moduleKey: number): number {
  return LEGACY_MODULE_KEY_MAP[moduleKey] || moduleKey;
}

export function getModuleSchema(moduleKey: number): ThematicModuleDef {
  const canonical = resolveCanonicalModuleKey(moduleKey);
  return (
    THEMATIC_MODULE_SCHEMAS.find((m) => m.key === canonical) ||
    THEMATIC_MODULE_SCHEMAS[THEMATIC_MODULE_SCHEMAS.length - 1]
  );
}

export function getImpactFieldLabel(
  field: Pick<ThematicFieldDef, 'id' | 'label'>,
  isTenYearContext: boolean,
): string {
  if (!isTenYearContext) return field.label;
  if (field.id === 'baselineStatus') return 'आधारभूत अवस्था (२०७४ / सुरुवात)';
  if (field.id === 'fiveYearTarget') return '१० वर्षे प्रतिबद्धता / दीर्घकालीन लक्ष्य (२०८४ सम्म)';
  return field.label;
}

export function getLgoaDomain(domainId: LgoaDomainId): LgoaDomainDef {
  return LGOA_DOMAINS.find((d) => d.id === domainId) || LGOA_DOMAINS[0];
}

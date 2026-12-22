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

export interface ThematicIndicatorGroupDef {
  id: string;
  order: number;
  title: string;
  subtitle?: string;
}

export interface ThematicFieldDef {
  id: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'textarea' | 'date';
  unit?: string;
  options?: { value: string; label: string }[];
  defaultValue?: any;
  required?: boolean;
  placeholder?: string;
  groupId?: string;
  helperText?: string;
  computed?: boolean;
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
  indicatorGroups?: ThematicIndicatorGroupDef[];
  legacyFieldDefs?: ThematicFieldDef[];
}

export const EDUCATION_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'edu_stats', order: 1, title: '१. शैक्षिक तथ्याङ्क तथा अवस्था', subtitle: 'विद्यालय, विद्यार्थी (ECD/आधारभूत/मावि) र शिक्षक विवरण' },
  { id: 'edu_infra', order: 2, title: '२. भौतिक पूर्वाधार विकास', subtitle: 'भवन, मर्मत, शौचालय, खानेपानी र ECD कक्षा व्यवस्थापन' },
  { id: 'edu_ict', order: 3, title: '३. सूचना प्रविधि तथा आधुनिक शिक्षण', subtitle: 'कम्प्युटर/विज्ञान ल्याब, पुस्तकालय, इन्टरनेट र स्मार्ट बोर्ड' },
  { id: 'edu_scholarship', order: 4, title: '४. छात्रवृत्ति तथा प्रोत्साहन कार्यक्रम', subtitle: 'छात्रवृत्ति, पाठ्यपुस्तक/पोशाक, दिवा खाजा र सेनेटरी प्याड' },
  { id: 'edu_quality', order: 5, title: '५. गुणस्तर सुधार तथा क्षमता विकास', subtitle: 'तालिम, स्थानीय पाठ्यक्रम र कार्यसम्पादन करार' },
  { id: 'edu_results', order: 6, title: '६. परीक्षा तथा शैक्षिक उपलब्धि', subtitle: 'कक्षा ८ (BLE), SEE र कक्षा १२ को तुलनात्मक नतिजा' },
  { id: 'edu_nonformal', order: 7, title: '७. अनौपचारिक तथा वैकल्पिक शिक्षा', subtitle: 'साक्षरता अभियान, CLC र वैकल्पिक सिकाइ कार्यक्रम' },
  { id: 'edu_sports', order: 8, title: '८. अतिरिक्त क्रियाकलाप तथा खेलकुद', subtitle: 'राष्ट्रपति रनिङ शिल्ड, CCA, बाल क्लब, भ्रमण र विद्यालय बस' },
  { id: 'edu_governance', order: 9, title: '९. अनुगमन, नियमन तथा नीतिगत कार्य', subtitle: 'शिक्षा ऐन/कार्यविधि, समायोजन र नियमित अनुगमन' },
  { id: 'edu_finance', order: 10, title: '१०. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय सशर्त अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'edu_best_practice', order: 11, title: '११. असल अभ्यासहरू', subtitle: 'शिक्षा, युवा तथा खेलकुद अन्तर्गतका असल अभ्यासहरू' },
];

export const ROADS_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'road_policy', order: 1, title: '१. नीतिगत तथा गुरुयोजना व्यवस्था', subtitle: 'सडक गुरुयोजना (MTMP), मापदण्ड तथा कार्यविधि निर्माण' },
  { id: 'road_network', order: 2, title: '२. सडक निर्माण तथा स्तरोन्नति', subtitle: 'नयाँ ट्र्याक, ग्राभेल, कालोपत्रे, आरसीसी/पीसीसी ढलान, नाली र सडक बत्ती' },
  { id: 'road_bridges', order: 3, title: '३. पुल, पुलेसा तथा पदमार्ग', subtitle: 'मोटरेबल पुल, झोलुङ्गे पुल, कल्भर्ट, कजवे, साँघु र सिँढी बाटो' },
  { id: 'road_safety', order: 4, title: '४. पहुँच, सडक सुरक्षा र गुणस्तर', subtitle: 'बाह्रमासे पहुँच, सुरक्षा संरचना, यात्रु प्रतिक्षालय र ल्याब परीक्षण' },
  { id: 'road_finance', order: 5, title: '५. वित्तीय प्रगति तथा कार्यान्वयन तुलना', subtitle: 'बजेट, खर्च, वित्तीय प्रगति %, उपभोक्ता समिति vs ठेक्का तुलना' },
  { id: 'road_challenges', order: 6, title: '६. समस्या, चुनौती, १० वर्षे लक्ष्य र असल अभ्यास', subtitle: 'जग्गा प्राप्ति, सामग्री अभाव, आगामी लक्ष्य र असल अभ्यास' },
];

export const BUILDINGS_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'bldg_policy', order: 1, title: '१. नीतिगत व्यवस्था तथा भवन आचारसंहिता', subtitle: 'पूर्वाधार गुरुयोजना, NBC आचारसंहिता, मापदण्ड र कार्यविधि' },
  { id: 'bldg_public', order: 2, title: '२. सरकारी तथा सार्वजनिक भवन पूर्वाधार', subtitle: 'पालिका/वडा भवन, स्वास्थ्य, विद्यालय, सामुदायिक भवन र विपन्न आवास' },
  { id: 'bldg_urban', order: 3, title: '३. सहरी, पर्यटन तथा सार्वजनिक पूर्वाधार', subtitle: 'एकीकृत बस्ती, सभाहल, पार्क, खेलमैदान, हाटबजार, ढल निकास र बसपार्क' },
  { id: 'bldg_ebps', order: 4, title: '४. घरनक्सा पास (e-BPS), सुरक्षा र स्वामित्व', subtitle: 'NBC पालना, पहुँचमैत्री संरचना, लालपुर्जा र हरित भवन' },
  { id: 'bldg_finance', order: 5, title: '५. वित्तीय प्रगति तथा कार्यान्वयन तुलना', subtitle: 'बजेट, खर्च, वित्तीय प्रगति %, उपभोक्ता समिति vs ठेक्का तुलना' },
  { id: 'bldg_challenges', order: 6, title: '६. समस्या, चुनौती, १० वर्षे लक्ष्य र असल अभ्यास', subtitle: 'जग्गा प्राप्ति, सामग्री/जनशक्ति, आगामी लक्ष्य र असल अभ्यास' },
];

export const ENERGY_ICT_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'energy_policy', order: 1, title: '१. नीतिगत तथा गुरुयोजना व्यवस्था', subtitle: 'ग्रामीण विद्युतीकरण, वैकल्पिक ऊर्जा तथा ICT कार्यविधि' },
  { id: 'energy_power', order: 2, title: '२. विद्युतीकरण तथा वैकल्पिक ऊर्जा', subtitle: 'विद्युत् लाइन, काठे पोल विस्थापन, ABC केबल, सोलार र लघु जलविद्युत्' },
  { id: 'energy_ict', order: 3, title: '३. सूचना तथा सञ्चार पूर्वाधार (ICT)', subtitle: 'अप्टिकल फाइबर, मोबाइल टावर, इन्टरनेट, सार्वजनिक वाइफाइ र CCTV' },
  { id: 'energy_access', order: 4, title: '४. पहुँच, सुरक्षा तथा विपद् कनेक्टिभिटी', subtitle: 'विद्युतीकरण पहुँच %, ट्रान्सफर्मर, IoT सेन्सर/साइरन र 4G कभरेज' },
  { id: 'energy_finance', order: 5, title: '५. वित्तीय प्रगति तथा कार्यान्वयन तुलना', subtitle: 'बजेट, खर्च, वित्तीय प्रगति %, उपभोक्ता समिति vs ठेक्का तुलना' },
  { id: 'energy_challenges', order: 6, title: '६. समस्या, चुनौती, १० वर्षे लक्ष्य र असल अभ्यास', subtitle: 'भौगोलिक दुर्गमता, मर्मतसम्भार, आगामी लक्ष्य र असल अभ्यास' },
];

export const EMPLOYMENT_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'emp_domestic', order: 1, title: '१. आन्तरिक रोजगारी (PMEP / रोजगार सेवा केन्द्र)', subtitle: 'बेरोजगार सूचीकरण, आयोजना, न्यूनतम रोजगारी, औसत दिन र बजेट/खर्च संरचना' },
  { id: 'emp_foreign', order: 2, title: '२. वैदेशिक रोजगारी तथा सुरक्षित आप्रवासन', subtitle: 'जानेको संख्या, वित्तीय/मनोसामाजिक परामर्श, अनलाइन श्रम स्वीकृति, बोर्ड र कन्सुलर सेवा' },
  { id: 'emp_skills', order: 3, title: '३. सीप तथा उद्यमशीलता विकास', subtitle: 'उद्यमशीलता/सीप तालिम (महिला/पुरुष), लघु उद्यम, बजारीकरण र आंशिक/पूर्ण रोजगारी' },
  { id: 'emp_best_practice', order: 4, title: '४. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'रोजगारी तथा श्रम प्रवर्द्धन सम्बन्धी मुख्य चुनौती र असल अभ्यास' },
];

export const HEALTH_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'hlth_inst', order: 1, title: '१. स्वास्थ्य संस्था, जनशक्ति र HIMS सेवा', subtitle: 'अस्पताल/स्वास्थ्य चौकी, जनशक्ति र वार्षिक OPD/सेवा प्रवाह' },
  { id: 'hlth_maternal', order: 2, title: '२. मातृ-शिशु, खोप र पोषण कार्यक्रम', subtitle: 'संस्थागत सुत्केरी, ANC/PNC, पूर्ण खोप र पोषण अभियान' },
  { id: 'hlth_emergency', order: 3, title: '३. निःशुल्क औषधि, ल्याब र आकस्मिक सेवा', subtitle: 'औषधि उपलब्धता, प्रयोगशाला परीक्षण र एम्बुलेन्स सेवा' },
  { id: 'hlth_insurance', order: 4, title: '४. स्वास्थ्य बीमा र जनस्वास्थ्य अभियान', subtitle: 'बीमा आवद्धता, नसर्ने रोग स्क्रिनिङ र सचेतना कार्यक्रम' },
  { id: 'hlth_finance', order: 5, title: '५. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'hlth_challenges', order: 6, title: '६. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const AGRI_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'agri_production', order: 1, title: '१. कृषि तथ्याङ्क, पकेट क्षेत्र र उत्पादन', subtitle: 'बाली पकेट क्षेत्र, व्यावसायिक खेती र उत्पादन वृद्धि' },
  { id: 'agri_irrigation', order: 2, title: '२. सिँचाइ कुलो, पोखरी/बाँध र नदी नियन्त्रण', subtitle: 'पक्की कुलो, लिफ्ट सिँचाइ, पोखरी/बाँध र सिञ्चित क्षेत्रफल' },
  { id: 'agri_inputs', order: 3, title: '३. यान्त्रिकीकरण, बीउ-मल, शीतभण्डार र अनुदान', subtitle: 'कृषि उपकरण, संकलन केन्द्र, बीउ/मल वितरण र अनुदान कृषक' },
  { id: 'agri_food', order: 4, title: '४. माटो परीक्षण, बजारीकरण र खाद्य सुरक्षा', subtitle: 'माटो कार्ड, कृषि बीमा, हाटबजार र खाद्य आत्मनिर्भरता' },
  { id: 'agri_finance', order: 5, title: '५. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'agri_challenges', order: 6, title: '६. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const WASH_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'wash_infra', order: 1, title: '१. एक घर एक धारा तथा खानेपानी पूर्वाधार', subtitle: 'निजी धारा, पाइपलाइन, इन्टेक/ट्याङ्की र लिफ्ट खानेपानी' },
  { id: 'wash_quality', order: 2, title: '२. पानी गुणस्तर परीक्षण तथा मुहान संरक्षण', subtitle: 'WHO मापदण्ड परीक्षण, प्रशोधन केन्द्र र मुहान संरक्षण' },
  { id: 'wash_sanitation', order: 3, title: '३. सरसफाइ, शौचालय र ढल निकास', subtitle: 'पूर्ण सरसफाइ, सार्वजनिक शौचालय र ढल निकास व्यवस्थापन' },
  { id: 'wash_wusc', order: 4, title: '४. उपभोक्ता समिति व्यवस्थापन र दिगोपना', subtitle: 'WUSC दर्ता, मर्मत कोष र हेरालु परिचालन' },
  { id: 'wash_finance', order: 5, title: '५. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'wash_challenges', order: 6, title: '६. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const FOREST_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'for_biodiversity', order: 1, title: '१. वन संरक्षण, वृक्षारोपण र जैविक विविधता', subtitle: 'सामुदायिक वन, वृक्षारोपण, नर्सरी र हरियाली क्षेत्रफल' },
  { id: 'for_watershed', order: 2, title: '२. जलाधार, ताल-पोखरी र पानी मुहान संरक्षण', subtitle: 'ताल/पोखरी संरक्षण, सिमसार र पानी रिचार्ज पोखरी' },
  { id: 'for_river', order: 3, title: '३. तटबन्ध, पहिरो नियन्त्रण र नदीजन्य स्रोत', subtitle: 'ग्याबियन वाल, जैविक इन्जिनियरिङ र नदीजन्य उत्खनन नियमन' },
  { id: 'for_climate', order: 4, title: '४. जलवायु अनुकूलन (LAPA) र वातावरण सचेतना', subtitle: 'LAPA/LDCRP कार्यान्वयन, डढेलो नियन्त्रण र कार्बन/हरित पहल' },
  { id: 'for_finance', order: 5, title: '५. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'for_challenges', order: 6, title: '६. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const LIVESTOCK_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'liv_vet', order: 1, title: '१. भेटेरिनरी सेवा, उपचार र खोप अभियान', subtitle: 'पशु OPD, खोप, परजीवी नियन्त्रण र शिविर' },
  { id: 'liv_breed', order: 2, title: '२. नश्ल सुधार (AI), फार्म र उत्पादन', subtitle: 'कृत्रिम गर्भाधान, दुग्ध/मासु/अण्डा/मत्स्य उत्पादन' },
  { id: 'liv_insure', order: 3, title: '३. पशुधन बीमा, घाँस/आहारा र अनुदान', subtitle: 'बीमा आवद्ध पशु, उन्नत घाँस खेती र अनुदान कृषक' },
  { id: 'liv_finance', order: 4, title: '४. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'liv_challenges', order: 5, title: '५. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const COOP_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'coop_reg', order: 1, title: '१. सहकारी दर्ता, नियमन र COPOMIS', subtitle: 'सक्रिय सहकारी, अडिट, साधारणसभा र COPOMIS प्रविष्टि' },
  { id: 'coop_msme', order: 2, title: '२. लघु/घरेलु उद्यम र महिला/युवा नेतृत्व', subtitle: 'दर्ता उद्योग, कोसेली घर, बीउ पूँजी र वार्षिक कारोबार' },
  { id: 'coop_market', order: 3, title: '३. बजार अनुगमन र उपभोक्ता हित संरक्षण', subtitle: 'अनुगमन पटक, कारबाही/सचेतना र मूल्य/गुणस्तर नियमन' },
  { id: 'coop_finance', order: 4, title: '४. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'coop_challenges', order: 5, title: '५. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const TOURISM_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'tour_infra', order: 1, title: '१. पर्यटकीय पूर्वाधार, पदमार्ग र होमस्टे', subtitle: 'पदमार्ग, भ्यू टावर, पार्क, होमस्टे/होटल र शय्या क्षमता' },
  { id: 'tour_heritage', order: 2, title: '२. कला, संस्कृति र ऐतिहासिक सम्पदा संरक्षण', subtitle: 'मन्दिर, गुम्बा, पाटी-पौवा, संग्रहालय र जात्रा/महोत्सव' },
  { id: 'tour_visitors', order: 3, title: '३. पर्यटक आगमन र स्थानीय आय प्रवर्द्धन', subtitle: 'आन्तरिक र बाह्य पर्यटक, पर्यटन सूचना केन्द्र र प्रवर्द्धन' },
  { id: 'tour_finance', order: 4, title: '४. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'tour_challenges', order: 5, title: '५. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const INCLUSION_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'inc_ssa', order: 1, title: '१. सामाजिक सुरक्षा भत्ता (SSA) र व्यक्तिगत घटना दर्ता', subtitle: 'भत्ता लाभग्राही, अनलाइन बैंकिङ वितरण र घटना दर्ता' },
  { id: 'inc_women', order: 2, title: '२. महिला, बालबालिका र बालमैत्री स्थानीय तह', subtitle: 'लैङ्गिक सशक्तीकरण, बालमैत्री वडा र संरक्षण कार्यक्रम' },
  { id: 'inc_marginal', order: 3, title: '३. ज्येष्ठ नागरिक, अपाङ्गता, दलित र आदिवासी उत्थान', subtitle: 'परिचयपत्र वितरण, सहायता सामग्री र लक्षित सशक्तीकरण' },
  { id: 'inc_finance', order: 4, title: '४. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'inc_challenges', order: 5, title: '५. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const DRRM_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'drrm_mitigation', order: 1, title: '१. विपद् जोखिम न्यूनीकरण र पूर्वतयारी', subtitle: 'ग्याबियन/नियन्त्रण संरचना, आश्रय स्थल र राहत गोदाम' },
  { id: 'drrm_ews', order: 2, title: '२. पूर्वसूचना प्रणाली र खोज-उद्धार प्रतिकार्य', subtitle: 'साइरन/वेदर स्टेशन, उद्धार सामग्री, तालिम र प्रभावित राहत' },
  { id: 'drrm_finance', order: 3, title: '३. विपद् कोष तथा वित्तीय प्रगति', subtitle: 'विपद् कोष परिचालन, अनुदान/आन्तरिक स्रोत र वित्तीय प्रगति %' },
  { id: 'drrm_challenges', order: 4, title: '४. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const WASTE_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'wst_collect', order: 1, title: '१. फोहोर संकलन, वर्गीकरण र सवारी साधन', subtitle: 'नियमित संकलन वडा/बजार, सवारी/डस्टबिन र वर्गीकरण दर' },
  { id: 'wst_process', order: 2, title: '२. प्रशोधन, कम्पोस्ट मल र ल्यान्डफिल साइट', subtitle: 'कम्पोस्ट प्लान्ट, पुनःप्रयोग, प्लास्टिक न्यूनीकरण र हरित वडा' },
  { id: 'wst_finance', order: 3, title: '३. बजेट, सरसफाइ शुल्क तथा वित्तीय प्रगति', subtitle: 'विनियोजित बजेट, खर्च, शुल्क संकलन र वित्तीय प्रगति %' },
  { id: 'wst_challenges', order: 4, title: '४. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const JUDICIAL_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'jud_cases', order: 1, title: '१. विवाद दर्ता, मेलमिलाप र न्याय निरुपण', subtitle: 'दर्ता मुद्दा, मेलमिलाप समाधान, फैसला र सफलता दर %' },
  { id: 'jud_centers', order: 2, title: '२. मेलमिलाप केन्द्र, इजलास र कानुनी साक्षरता', subtitle: 'सक्रिय वडा केन्द्र, तालिमप्राप्त मेलमिलापकर्ता र सचेतना' },
  { id: 'jud_finance', order: 3, title: '३. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'jud_challenges', order: 4, title: '४. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const FINANCE_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'fin_rev', order: 1, title: '१. आन्तरिक राजस्व र e-Tax परिचालन', subtitle: 'राजस्व लक्ष्य, संकलन, e-Tax वृद्धि र कर दायरा विस्तार' },
  { id: 'fin_exp', order: 2, title: '२. बजेट खर्च, पूँजीगत प्रगति र बेरुजु फस्र्यौट', subtitle: 'चालु/पूँजीगत बजेट, खर्च प्रतिशत र महालेखा बेरुजु' },
  { id: 'fin_audit', order: 3, title: '३. वित्तीय पारदर्शिता, सुशासन र चुनौती/असल अभ्यास', subtitle: 'आन्तरिक लेखापरीक्षण, सूत्र (SuTRA), चुनौती र असल अभ्यास' },
];

export const DIGITAL_GOV_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'dgov_eservice', order: 1, title: '१. ई-सेवा, ई-अफिस र डिजिटल प्रणाली विस्तार', subtitle: 'अनलाइन ई-सिफारिस, दर्ता-चलानी, ई-अफिस र डिजिटल फाइल' },
  { id: 'dgov_rti', order: 2, title: '२. पारदर्शिता, RTI, गुनासो र नागरिक सन्तुष्टि', subtitle: 'सूचनाको हक, सार्वजनिक सुनुवाइ, गुनासो फर्स्यौट र सन्तुष्टि सूचकाङ्क' },
  { id: 'dgov_finance', order: 3, title: '३. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
  { id: 'dgov_challenges', order: 4, title: '४. चुनौती, १० वर्षे लक्ष्य र असल अभ्यासहरू', subtitle: 'समस्या, दीर्घकालीन लक्ष्य र असल अभ्यास विवरण' },
];

export const TERM_SHOWCASE_INDICATOR_GROUPS: ThematicIndicatorGroupDef[] = [
  { id: 'term_pledges', order: 1, title: '१. प्रतिबद्धता बनाम उपलब्धि र गौरवका आयोजना', subtitle: 'घोषणापत्र लक्ष्य, पूरा संख्या, प्रगति % र मुख्य उपलब्धि' },
  { id: 'term_reform', order: 2, title: '२. नीतिगत सुधार, नवप्रवर्तन र अनुकरणीय पक्ष', subtitle: 'समय/लागत बचत, प्रणाली सुधार र अन्य पालिकाले सिक्न सक्ने पक्ष' },
  { id: 'term_finance', order: 3, title: '३. बजेट तथा वित्तीय प्रगति', subtitle: 'सङ्घीय/प्रदेश अनुदान, आन्तरिक स्रोत, खर्च र वित्तीय प्रगति %' },
];

function makeSectorFinanceAndChallengesFields(
  finGroupId: string,
  chalGroupId: string,
  sectorLabel: string
): ThematicFieldDef[] {
  return [
    { id: 'budgetFederalOrProvince', groupId: finGroupId, label: 'सङ्घीय / प्रदेश अनुदान बजेट', type: 'number', unit: 'रु.' },
    { id: 'budgetInternalSource', groupId: finGroupId, label: 'पालिकाको आन्तरिक स्रोत बजेट', type: 'number', unit: 'रु.' },
    { id: 'budgetTotalAllocated', groupId: finGroupId, label: 'कुल विनियोजित बजेट (स्वतः गणना)', type: 'number', unit: 'रु.', computed: true },
    { id: 'budgetTotalExpenditure', groupId: finGroupId, label: 'कुल खर्च रकम', type: 'number', unit: 'रु.' },
    { id: 'financialProgressPercent', groupId: finGroupId, label: 'वित्तीय प्रगति (स्वतः गणना)', type: 'number', unit: '%', computed: true },
    { id: 'sectorChallengesNote', groupId: chalGroupId, label: 'मुख्य समस्या तथा चुनौतीहरू', type: 'textarea', placeholder: `${sectorLabel} क्षेत्रका मुख्य अवरोधहरू` },
    { id: 'tenYearTargetNote', groupId: chalGroupId, label: 'आगामी १० वर्षे लक्ष्य तथा कार्यदिशा', type: 'textarea', placeholder: `${sectorLabel} का लागि दीर्घकालीन लक्ष्य` },
    { id: 'sectorBestPracticeTitle', groupId: chalGroupId, label: 'असल अभ्यासको शीर्षक', type: 'text', placeholder: `उदा: नमुना ${sectorLabel} पहल` },
    { id: 'sectorBestPracticeSummary', groupId: chalGroupId, label: 'असल अभ्यासको विवरण र प्रभाव', type: 'textarea', placeholder: 'नवप्रवर्तनशील कार्य र नागरिकमा परेको सकारात्मक प्रभाव' },
  ];
}

function makeInfraFinanceAndChallengesFields(
  finGroupId: string,
  chalGroupId: string,
  sectorLabel: string
): ThematicFieldDef[] {
  return [
    { id: 'budgetFederalOrProvince', groupId: finGroupId, label: 'सङ्घीय / प्रदेश अनुदान बजेट', type: 'number', unit: 'रु.' },
    { id: 'budgetInternalSource', groupId: finGroupId, label: 'पालिकाको आन्तरिक स्रोत बजेट', type: 'number', unit: 'रु.' },
    { id: 'budgetTotalAllocated', groupId: finGroupId, label: 'कुल विनियोजित बजेट (स्वतः गणना)', type: 'number', unit: 'रु.', computed: true },
    { id: 'budgetTotalExpenditure', groupId: finGroupId, label: 'कुल खर्च रकम', type: 'number', unit: 'रु.' },
    { id: 'financialProgressPercent', groupId: finGroupId, label: 'वित्तीय प्रगति (स्वतः गणना)', type: 'number', unit: '%', computed: true },
    { id: 'schemesByUserCommittee', groupId: finGroupId, label: 'उपभोक्ता समितिमार्फत सम्पन्न योजना', type: 'number', unit: 'वटा' },
    { id: 'schemesByUserCommitteeAmt', groupId: finGroupId, label: 'उपभोक्ता समितिमार्फत खर्च रकम', type: 'number', unit: 'रु.' },
    { id: 'schemesByContract', groupId: finGroupId, label: 'ठेक्कामार्फत सम्पन्न योजना', type: 'number', unit: 'वटा' },
    { id: 'schemesByContractAmt', groupId: finGroupId, label: 'ठेक्कामार्फत खर्च रकम', type: 'number', unit: 'रु.' },
    { id: 'totalCompletedSchemesCount', groupId: finGroupId, label: 'कुल सम्पन्न योजना (स्वतः गणना)', type: 'number', unit: 'वटा', computed: true },
    { id: 'landAndMaterialChallenges', groupId: chalGroupId, label: 'जग्गा प्राप्ति / निर्माण सामग्री / जनशक्ति चुनौती', type: 'textarea', placeholder: 'मुख्य समस्या तथा अवरोधहरू लेख्नुहोस्' },
    { id: 'tenYearTargetNote', groupId: chalGroupId, label: 'आगामी १० वर्षे लक्ष्य तथा कार्यदिशा', type: 'textarea', placeholder: `${sectorLabel} का लागि दीर्घकालीन लक्ष्य` },
    { id: 'sectorBestPracticeTitle', groupId: chalGroupId, label: 'असल अभ्यासको शीर्षक', type: 'text', placeholder: `उदा: नमुना ${sectorLabel} पहल` },
    { id: 'sectorBestPracticeSummary', groupId: chalGroupId, label: 'असल अभ्यासको विवरण र प्रभाव', type: 'textarea', placeholder: 'नवप्रवर्तनशील कार्य र नागरिकमा परेको सकारात्मक प्रभाव' },
  ];
}

function numVal(v: any): number | null {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Pure helper computing derived read-only indicator values for grouped modules.
 * Never mutates input; returns only keys that have at least one numeric input.
 */
export function computeDerivedThematicValues(
  moduleKey: number,
  values: Record<string, any>
): Record<string, number> {
  const out: Record<string, number> = {};

  const sumIfAny = (keys: string[], targetKey: string): number | null => {
    const nums = keys.map((k) => numVal(values[k]));
    if (nums.every((n) => n === null)) return null;
    const total = nums.reduce<number>((acc, n) => acc + (n ?? 0), 0);
    out[targetKey] = Number(total.toFixed(2));
    return out[targetKey];
  };

  if (moduleKey === 3) {
    sumIfAny(['communitySchoolsCount', 'institutionalSchoolsCount', 'religiousSchoolsCount'], 'totalSchoolsCount');
    sumIfAny(['ecdBoys', 'ecdGirls', 'basicBoys', 'basicGirls', 'secondaryBoys', 'secondaryGirls'], 'totalStudentsCount');
    sumIfAny(['teachersDarbandi', 'teachersRahat', 'teachersGrant', 'teachersLocalSource'], 'totalTeachersCount');
    const totalBudget = sumIfAny(['budgetFederalConditional', 'budgetInternalSource'], 'budgetTotalAllocated');
    const totalExp = numVal(values.budgetTotalExpenditure);
    if (totalBudget !== null && totalBudget > 0 && totalExp !== null) {
      out.financialProgressPercent = Number(((totalExp / totalBudget) * 100).toFixed(2));
    } else if (totalBudget !== null && totalBudget === 0 && totalExp !== null) {
      out.financialProgressPercent = 0;
    }
    return out;
  }

  if (moduleKey === 8 || moduleKey === 33 || moduleKey === 10) {
    if (moduleKey === 8) {
      sumIfAny(['newTrackKm', 'gravelKm', 'blacktopKm', 'rccPccKm'], 'totalRoadLengthKm');
    }
    if (moduleKey === 10) {
      sumIfAny(['gridElectrifiedHouseholds', 'solarMicroHouseholds'], 'totalElectrifiedHouseholds');
    }
    sumIfAny(['schemesByUserCommittee', 'schemesByContract'], 'totalCompletedSchemesCount');
    const totalBudget = sumIfAny(['budgetFederalOrProvince', 'budgetInternalSource'], 'budgetTotalAllocated');
    const totalExp = numVal(values.budgetTotalExpenditure);
    if (totalBudget !== null && totalBudget > 0 && totalExp !== null) {
      out.financialProgressPercent = Number(((totalExp / totalBudget) * 100).toFixed(2));
    } else if (totalBudget !== null && totalBudget === 0 && totalExp !== null) {
      out.financialProgressPercent = 0;
    }
    return out;
  }

  if (moduleKey === 35) {
    sumIfAny(['skillTrainedFemale', 'skillTrainedMale'], 'skillTrainedTotal');
    sumIfAny(['partialEmploymentCreated', 'fullEmploymentCreated'], 'totalSkillEmploymentCreated');
    const totalBudget = sumIfAny(['budgetFederalOrProvince', 'budgetInternalSource'], 'budgetTotalAllocated');
    const totalExp = numVal(values.budgetTotalExpenditure);
    if (totalBudget !== null && totalBudget > 0 && totalExp !== null) {
      out.financialProgressPercent = Number(((totalExp / totalBudget) * 100).toFixed(2));
    } else if (totalBudget !== null && totalBudget === 0 && totalExp !== null) {
      out.financialProgressPercent = 0;
    }
    return out;
  }

  if (moduleKey === 7) {
    sumIfAny(['domesticVisitorsCount', 'foreignVisitorsCount'], 'totalVisitorsCount');
  }
  if (moduleKey === 37) {
    const reg = numVal(values.casesRegisteredTotal);
    const resolved = numVal(values.casesResolvedByMediationCount);
    if (reg !== null && reg > 0 && resolved !== null) {
      out.mediationSuccessPercent = Number(((resolved / reg) * 100).toFixed(2));
    }
  }
  if (moduleKey === 19) {
    const total = numVal(values.manifestoTotalPledgesCount);
    const done = numVal(values.manifestoCompletedPledgesCount);
    if (total !== null && total > 0 && done !== null) {
      out.pledgeCompletionPercent = Number(((done / total) * 100).toFixed(2));
    }
  }
  if ([4, 5, 6, 7, 9, 11, 12, 13, 14, 15, 19, 34, 36, 37].includes(moduleKey)) {
    const totalBudget = sumIfAny(['budgetFederalOrProvince', 'budgetInternalSource'], 'budgetTotalAllocated');
    const totalExp = numVal(values.budgetTotalExpenditure);
    if (totalBudget !== null && totalBudget > 0 && totalExp !== null) {
      out.financialProgressPercent = Number(((totalExp / totalBudget) * 100).toFixed(2));
    } else if (totalBudget !== null && totalBudget === 0 && totalExp !== null) {
      out.financialProgressPercent = 0;
    }
  }

  return out;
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
    desc: 'पकेट क्षेत्र, सिँचाइ कुलो/लिफ्ट/बाँध, यान्त्रिकीकरण, शीतभण्डार, बीउ/मल अनुदान, माटो परीक्षण र खाद्य सुरक्षा',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Sprout',
    indicatorGroups: AGRI_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'subSector',
        label: 'उप-क्षेत्र (पुरानो)',
        type: 'select',
        options: [
          { value: 'pocket_crop', label: 'बाली पकेट क्षेत्र / व्यावसायिक खेती' },
          { value: 'irrigation', label: 'सिँचाइ कुलो / लिफ्ट सिँचाइ' },
          { value: 'cold_storage', label: 'शीतभण्डार / संकलन केन्द्र' },
          { value: 'mechanization', label: 'कृषि यान्त्रिकीकरण तथा बीउ-मल' },
        ],
      },
      { id: 'irrigatedOrPocketArea', label: 'सिञ्चित / पकेट क्षेत्रफल (पुरानो)', type: 'number', unit: 'हेक्टर/रोपनी' },
      { id: 'productionGrowthPercent', label: 'उत्पादन वृद्धिदर (पुरानो)', type: 'number', unit: '%' },
      { id: 'subsidyFarmersCount', label: 'अनुदान/सेवा प्राप्त कृषक संख्या (पुरानो)', type: 'number', unit: 'जना' },
    ],
    fields: [
      // १. कृषि तथ्याङ्क, पकेट क्षेत्र र उत्पादन
      { id: 'pocketZonesCount', groupId: 'agri_production', label: 'सञ्चालित बाली पकेट क्षेत्र संख्या', type: 'number', unit: 'वटा' },
      { id: 'commercialFarmingArea', groupId: 'agri_production', label: 'व्यावसायिक खेती क्षेत्रफल', type: 'number', unit: 'हेक्टर' },
      { id: 'agriProductionGrowthPercent', groupId: 'agri_production', label: 'प्रमुख बाली उत्पादन वृद्धिदर', type: 'number', unit: '%' },
      { id: 'registeredFarmersCount', groupId: 'agri_production', label: 'दर्ता / सूचीकृत कृषक संख्या', type: 'number', unit: 'जना' },

      // २. सिँचाइ कुलो, पोखरी/बाँध र नदी नियन्त्रण
      { id: 'concreteCanalsCount', groupId: 'agri_irrigation', label: 'पक्की सिँचाइ कुलो निर्माण / मर्मत', type: 'number', unit: 'वटा' },
      { id: 'irrigationCanalMeters', groupId: 'agri_irrigation', label: 'सिँचाइ कुलो / पाइपलाइन लम्बाइ', type: 'number', unit: 'मि.' },
      { id: 'liftIrrigationSchemes', groupId: 'agri_irrigation', label: 'लिफ्ट सिँचाइ योजना संख्या', type: 'number', unit: 'वटा' },
      { id: 'pondsAndDamsCount', groupId: 'agri_irrigation', label: 'सिँचाइ पोखरी / बाँध निर्माण', type: 'number', unit: 'वटा' },
      { id: 'irrigatedAreaHectares', groupId: 'agri_irrigation', label: 'थप सिञ्चित क्षेत्रफल', type: 'number', unit: 'हेक्टर' },

      // ३. यान्त्रिकीकरण, बीउ-मल, शीतभण्डार र अनुदान
      { id: 'machineryDistributedCount', groupId: 'agri_inputs', label: 'कृषि उपकरण (मिनी टिलर/थ्रेसर आदि) वितरण', type: 'number', unit: 'वटा' },
      { id: 'coldStorageAndCollectionCount', groupId: 'agri_inputs', label: 'शीतभण्डार / संकलन केन्द्र निर्माण', type: 'number', unit: 'वटा' },
      { id: 'subsidizedSeedFertFarmers', groupId: 'agri_inputs', label: 'बीउ / मल / अनुदान प्राप्त कृषक', type: 'number', unit: 'जना' },
      { id: 'polyhouseTunnelCount', groupId: 'agri_inputs', label: 'प्लास्टिक टनेल / ग्रिनहाउस वितरण', type: 'number', unit: 'वटा' },

      // ४. माटो परीक्षण, बजारीकरण र खाद्य सुरक्षा
      { id: 'soilHealthCardsIssued', groupId: 'agri_food', label: 'माटो परीक्षण तथा कार्ड वितरण', type: 'number', unit: 'कृषक' },
      { id: 'cropInsuranceCount', groupId: 'agri_food', label: 'बाली बीमा आबद्ध कृषक', type: 'number', unit: 'जना' },
      { id: 'agriMarketLinkageNote', groupId: 'agri_food', label: 'बजारीकरण, हाटबजार र खाद्य सुरक्षा स्थिति', type: 'textarea', placeholder: 'स्थानीय उत्पादन बिक्री र खाद्य पर्याप्तता विवरण' },

      ...makeSectorFinanceAndChallengesFields('agri_finance', 'agri_challenges', 'कृषि/सिँचाइ'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Stethoscope',
    indicatorGroups: LIVESTOCK_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'serviceFocus',
        label: 'मुख्य कार्यक्रम (पुरानो)',
        type: 'select',
        options: [
          { value: 'vet_hospital', label: 'भेटेरिनरी अस्पताल / OPD उपचार' },
          { value: 'vaccination_ai', label: 'पशु खोप तथा कृत्रिम गर्भाधान (AI)' },
          { value: 'dairy_meat_fish', label: 'दुग्ध, बाख्रा, कुखुरा वा मत्स्य पकेट' },
          { value: 'livestock_insurance', label: 'पशुधन बीमा तथा अनुदान' },
        ],
      },
      { id: 'treatedOrVaccinatedAnimals', label: 'उपचार / खोप प्राप्त पशु संख्या (पुरानो)', type: 'number', unit: 'संख्या' },
      { id: 'improvedBreedCount', label: 'नश्ल सुधार (AI) / फार्म संख्या (पुरानो)', type: 'number', unit: 'संख्या' },
      { id: 'milkOrFishOutput', label: 'वार्षिक उत्पादन (दूध/माछा/मासु) (पुरानो)', type: 'number', unit: 'मे.टन/लि.' },
    ],
    fields: [
      { id: 'vetOpdAnimalsCount', groupId: 'liv_vet', label: 'भेटेरिनरी OPD / उपचार गरिएका पशु', type: 'number', unit: 'पशु' },
      { id: 'animalsVaccinatedCount', groupId: 'liv_vet', label: 'खोप तथा परजीवी नियन्त्रण प्राप्त पशु', type: 'number', unit: 'पशु' },
      { id: 'vetCampsConducted', groupId: 'liv_vet', label: 'पशु स्वास्थ्य शिविर सञ्चालन', type: 'number', unit: 'पटक' },
      { id: 'aiBreedingCount', groupId: 'liv_breed', label: 'कृत्रिम गर्भाधान (AI) / नश्ल सुधार संख्या', type: 'number', unit: 'संख्या' },
      { id: 'commercialLivestockFarms', groupId: 'liv_breed', label: 'व्यावसायिक पशु/कुखुरा/मत्स्य फार्म', type: 'number', unit: 'वटा' },
      { id: 'dairyMeatFishOutputNote', groupId: 'liv_breed', label: 'वार्षिक उत्पादन (दूध/मासु/अण्डा/माछा)', type: 'text', placeholder: 'परिमाण र एकाइ लेख्नुहोस्' },
      { id: 'insuredAnimalsCount', groupId: 'liv_insure', label: 'पशुधन बीमा गरिएका पशु', type: 'number', unit: 'पशु' },
      { id: 'forageGrassFarmersCount', groupId: 'liv_insure', label: 'उन्नत घाँस / आहारा / अनुदान लाभान्वित कृषक', type: 'number', unit: 'जना' },
      ...makeSectorFinanceAndChallengesFields('liv_finance', 'liv_challenges', 'पशुपन्छी/भेटेरिनरी'),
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
    desc: 'सहकारी नियमन (COPOMIS), लघु उद्यम, कोसेली घर, बजार अनुगमन र उपभोक्ता हित संरक्षण',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Store',
    indicatorGroups: COOP_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'sectorType',
        label: 'उप-क्षेत्र (पुरानो)',
        type: 'select',
        options: [
          { value: 'cooperative', label: 'सहकारी दर्ता, अडिट र नियमन' },
          { value: 'msme', label: 'लघु/घरेलु उद्यम तथा कोसेली घर' },
          { value: 'market_monitoring', label: 'बजार अनुगमन तथा उपभोक्ता हित' },
          { value: 'startup_grant', label: 'बीउ पूँजी / सहुलियतपूर्ण कर्जा' },
        ],
      },
      { id: 'activeEnterprisesCount', label: 'सक्रिय सहकारी / उद्यम संख्या (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'womenYouthLedCount', label: 'महिला/युवा नेतृत्व उद्यम (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'annualTurnoverLakhs', label: 'अनुमानित वार्षिक कारोबार (पुरानो)', type: 'number', unit: 'लाख रु.' },
    ],
    fields: [
      { id: 'activeCooperativesCount', groupId: 'coop_reg', label: 'सक्रिय सहकारी संस्था संख्या', type: 'number', unit: 'वटा' },
      { id: 'copomisUpdatedCount', groupId: 'coop_reg', label: 'COPOMIS प्रविष्टि तथा नियमित अडिट भएका', type: 'number', unit: 'वटा' },
      { id: 'registeredMsmeCount', groupId: 'coop_msme', label: 'सक्रिय लघु/घरेलु उद्यम र उद्योग', type: 'number', unit: 'वटा' },
      { id: 'womenYouthEnterprisesCount', groupId: 'coop_msme', label: 'महिला / युवा नेतृत्व उद्यम', type: 'number', unit: 'वटा' },
      { id: 'estimatedAnnualTurnoverLakhs', groupId: 'coop_msme', label: 'अनुमानित वार्षिक कारोबार', type: 'number', unit: 'लाख रु.' },
      { id: 'marketInspectionsCount', groupId: 'coop_market', label: 'बजार अनुगमन पटक', type: 'number', unit: 'पटक' },
      { id: 'consumerProtectionNote', groupId: 'coop_market', label: 'उपभोक्ता हित संरक्षण र कारबाही विवरण', type: 'textarea', placeholder: 'मूल्यसूची, गुणस्तर जाँच र सचेतना' },
      ...makeSectorFinanceAndChallengesFields('coop_finance', 'coop_challenges', 'सहकारी/उद्यम'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Mountain',
    indicatorGroups: TOURISM_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'heritageCategory',
        label: 'क्षेत्रको प्रकार (पुरानो)',
        type: 'select',
        options: [
          { value: 'trekking_eco', label: 'पदमार्ग / दृश्य अवलोकन / इको-पार्क' },
          { value: 'heritage_temple', label: 'मन्दिर, गुम्बा, पाटी-पौवा र संग्रहालय' },
          { value: 'homestay_hotel', label: 'होमस्टे / पर्यटन सूचना केन्द्र' },
          { value: 'festival_promotion', label: 'महोत्सव तथा सांस्कृतिक प्रवर्द्धन' },
        ],
      },
      { id: 'annualVisitors', label: 'वार्षिक पर्यटक / आगन्तुक संख्या (पुरानो)', type: 'number', unit: 'जना' },
      { id: 'trailLengthKm', label: 'निर्माण/सुधार पदमार्ग वा क्षेत्र (पुरानो)', type: 'number', unit: 'कि.मि./वटा' },
      { id: 'homestayBeds', label: 'सञ्चालित होमस्टे / शय्या (पुरानो)', type: 'number', unit: 'वटा' },
    ],
    fields: [
      { id: 'trekkingTrailKm', groupId: 'tour_infra', label: 'निर्माण / सुधार गरिएको पदमार्ग', type: 'number', unit: 'कि.मि.' },
      { id: 'parksViewTowersBuilt', groupId: 'tour_infra', label: 'पार्क / भ्यू टावर / पर्यटकीय स्थल सुधार', type: 'number', unit: 'वटा' },
      { id: 'activeHomestaysHotels', groupId: 'tour_infra', label: 'सञ्चालित होमस्टे / होटल संख्या', type: 'number', unit: 'वटा' },
      { id: 'homestayTotalBeds', groupId: 'tour_infra', label: 'कुल शय्या क्षमता', type: 'number', unit: 'शय्या' },
      { id: 'heritageSitesConserved', groupId: 'tour_heritage', label: 'संरक्षित मन्दिर / गुम्बा / पाटी-पौवा / संग्रहालय', type: 'number', unit: 'वटा' },
      { id: 'festivalsAndCultureEvents', groupId: 'tour_heritage', label: 'महोत्सव तथा सांस्कृतिक प्रवर्द्धन कार्यक्रम', type: 'number', unit: 'वटा' },
      { id: 'domesticVisitorsCount', groupId: 'tour_visitors', label: 'आन्तरिक पर्यटक आगमन', type: 'number', unit: 'जना' },
      { id: 'foreignVisitorsCount', groupId: 'tour_visitors', label: 'बाह्य पर्यटक आगमन', type: 'number', unit: 'जना' },
      { id: 'totalVisitorsCount', groupId: 'tour_visitors', label: 'कुल पर्यटक आगमन (स्वतः गणना)', type: 'number', unit: 'जना', computed: true },
      { id: 'tourismPromotionNote', groupId: 'tour_visitors', label: 'पर्यटन सूचना केन्द्र र प्रचारप्रसार विवरण', type: 'text', placeholder: 'डिजिटल नक्सा, ब्रोसर, ब्रान्डिङ' },
      ...makeSectorFinanceAndChallengesFields('tour_finance', 'tour_challenges', 'पर्यटन/सम्पदा'),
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
    desc: 'आन्तरिक रोजगारी (PMEP), सुरक्षित वैदेशिक रोजगारी, अनलाइन श्रम स्वीकृति, सीप तथा उद्यमशीलता विकास',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Briefcase',
    indicatorGroups: EMPLOYMENT_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'pmepPersonDays', label: 'सिर्जित रोजगारी कार्यदिन (पुरानो)', type: 'number', unit: 'कार्यदिन' },
      { id: 'employedYouthCount', label: 'रोजगारी प्राप्त व्यक्ति संख्या (पुरानो)', type: 'number', unit: 'जना' },
      { id: 'skillTrainedCount', label: 'व्यावसायिक सीप तालिम प्राप्त (पुरानो)', type: 'number', unit: 'जना' },
      { id: 'foreignReturneeReintegrated', label: 'वैदेशिक रोजगारबाट फर्किएकाको पुनर्स्थापना (पुरानो)', type: 'number', unit: 'जना' },
    ],
    fields: [
      // १. आन्तरिक रोजगारी
      { id: 'unemployedListedCount', groupId: 'emp_domestic', label: 'बेरोजगार व्यक्तिको सूचीकरण', type: 'number', unit: 'जना' },
      { id: 'employmentProjectsCount', groupId: 'emp_domestic', label: 'रोजगारमुलक आयोजना सञ्चालन', type: 'number', unit: 'वटा' },
      { id: 'minEmploymentCreatedCount', groupId: 'emp_domestic', label: 'न्यूनतम रोजगारी सिर्जना (लाभान्वित)', type: 'number', unit: 'जना' },
      { id: 'avgEmploymentDays', groupId: 'emp_domestic', label: 'उपलब्ध रोजगारी / औसत रोजगारी दिन', type: 'number', unit: 'दिन' },
      { id: 'budgetFederalOrProvince', groupId: 'emp_domestic', label: 'सङ्घीय / प्रदेश अनुदान बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetInternalSource', groupId: 'emp_domestic', label: 'पालिकाको आन्तरिक स्रोत बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetTotalAllocated', groupId: 'emp_domestic', label: 'कुल विनियोजित बजेट (स्वतः गणना)', type: 'number', unit: 'रु.', computed: true },
      { id: 'budgetTotalExpenditure', groupId: 'emp_domestic', label: 'कुल खर्च रकम', type: 'number', unit: 'रु.' },
      { id: 'financialProgressPercent', groupId: 'emp_domestic', label: 'वित्तीय प्रगति (स्वतः गणना)', type: 'number', unit: '%', computed: true },
      { id: 'budgetExpenseStructureNote', groupId: 'emp_domestic', label: 'बजेट तथा खर्चको संरचना विवरण', type: 'textarea', placeholder: 'ज्याला, निर्माण सामग्री, प्रशासनिक र अन्य खर्च विवरण' },

      // २. वैदेशिक रोजगारी
      { id: 'foreignEmploymentCount', groupId: 'emp_foreign', label: 'वैदेशिक रोजगारीमा जानेको संख्या', type: 'number', unit: 'जना' },
      { id: 'financialLiteracyCount', groupId: 'emp_foreign', label: 'वित्तीय साक्षरता लाभान्वित', type: 'number', unit: 'जना' },
      { id: 'psychosocialCounselingCount', groupId: 'emp_foreign', label: 'मनोसामाजिक परामर्श प्राप्त', type: 'number', unit: 'जना' },
      { id: 'safeMigrationAwarenessCount', groupId: 'emp_foreign', label: 'सुरक्षित वैदेशिक रोजगारी सचेतना लाभान्वित', type: 'number', unit: 'जना' },
      { id: 'onlineLaborApprovalCount', groupId: 'emp_foreign', label: 'अनलाइन श्रम स्वीकृति सेवा प्रदान', type: 'number', unit: 'जना' },
      { id: 'febWelfareServiceCount', groupId: 'emp_foreign', label: 'वैदेशिक रोजगार बोर्ड कल्याणकारी सेवा सहजीकरण', type: 'number', unit: 'केस/जना' },
      { id: 'consularServiceCount', groupId: 'emp_foreign', label: 'कन्सुलर सेवा विभागको सेवा सहजीकरण', type: 'number', unit: 'केस/जना' },

      // ३. सीप तथा उद्यमशीलता विकास
      { id: 'entrepreneurshipTrainingCount', groupId: 'emp_skills', label: 'उद्यमशीलता तालिम प्राप्त गर्नेको संख्या', type: 'number', unit: 'जना' },
      { id: 'skillTrainingTopic', groupId: 'emp_skills', label: 'सीप विकास तालिमको विषय', type: 'text', placeholder: 'उदा: प्लम्बिङ, इलेक्ट्रिकल, सिलाइकटाइ, कृषि प्रशोधन' },
      { id: 'skillTrainedFemale', groupId: 'emp_skills', label: 'सीप विकास तालिम लाभान्वित — महिला', type: 'number', unit: 'जना' },
      { id: 'skillTrainedMale', groupId: 'emp_skills', label: 'सीप विकास तालिम लाभान्वित — पुरुष', type: 'number', unit: 'जना' },
      { id: 'skillTrainedTotal', groupId: 'emp_skills', label: 'कुल सीप तालिम लाभान्वित (स्वतः गणना)', type: 'number', unit: 'जना', computed: true },
      { id: 'microEnterprisesStartedCount', groupId: 'emp_skills', label: 'तालिमपश्चात् सञ्चालनमा आएका लघु उद्यम संख्या', type: 'number', unit: 'वटा' },
      { id: 'enterpriseMarketStatus', groupId: 'emp_skills', label: 'उत्पादन तथा बजारीकरणको अवस्था', type: 'textarea', placeholder: 'उत्पादन परिणाम, बिक्री माध्यम र बजार पहुँच' },
      { id: 'partialEmploymentCreated', groupId: 'emp_skills', label: 'आंशिक रोजगारी सिर्जना', type: 'number', unit: 'जना' },
      { id: 'fullEmploymentCreated', groupId: 'emp_skills', label: 'पूर्ण रोजगारी सिर्जना', type: 'number', unit: 'जना' },
      { id: 'totalSkillEmploymentCreated', groupId: 'emp_skills', label: 'कुल सीप/उद्यम रोजगारी सिर्जना (स्वतः गणना)', type: 'number', unit: 'जना', computed: true },

      // ४. चुनौती, लक्ष्य र असल अभ्यास
      { id: 'sectorChallengesNote', groupId: 'emp_best_practice', label: 'मुख्य समस्या तथा चुनौतीहरू', type: 'textarea', placeholder: 'बेरोजगारी, बजार पहुँच वा आप्रवासन सम्बन्धी चुनौती' },
      { id: 'tenYearTargetNote', groupId: 'emp_best_practice', label: 'आगामी १० वर्षे लक्ष्य तथा कार्यदिशा', type: 'textarea', placeholder: 'दीर्घकालीन रोजगारी र सीप विकास लक्ष्य' },
      { id: 'sectorBestPracticeTitle', groupId: 'emp_best_practice', label: 'असल अभ्यासको शीर्षक', type: 'text', placeholder: 'उदा: एक वडा एक उद्यम वा सुरक्षित आप्रवासन हेल्पडेस्क' },
      { id: 'sectorBestPracticeSummary', groupId: 'emp_best_practice', label: 'असल अभ्यासको विवरण र प्रभाव', type: 'textarea', placeholder: 'प्राप्त सकारात्मक नतिजा र प्रभाव' },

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
    desc: 'शैक्षिक तथ्याङ्क, पूर्वाधार, ICT, छात्रवृत्ति, गुणस्तर सुधार, नतिजा, अनौपचारिक शिक्षा, खेलकुद, नीति/अनुगमन, बजेट तथा असल अभ्यास',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'GraduationCap',
    indicatorGroups: EDUCATION_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'focusArea',
        label: 'कार्यक्रमको क्षेत्र (पुरानो)',
        type: 'select',
        options: [
          { value: 'school_infra', label: 'विद्यालय भवन / कक्षाकोठा / खेलमैदान' },
          { value: 'ict_stem', label: 'ICT ल्याब, विज्ञान प्रयोगशाला र डिजिटल शिक्षा' },
          { value: 'scholarship_retention', label: 'छात्रवृत्ति, दिवा खाजा र भर्ना अभियान' },
          { value: 'youth_sports', label: 'खेलकुद प्रतियोगिता र युवा क्लब' },
        ],
      },
      { id: 'benefitedSchools', label: 'समेटिएका विद्यालय / संस्था (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'benefitedStudents', label: 'लाभान्वित विद्यार्थी / युवा (पुरानो)', type: 'number', unit: 'जना' },
      { id: 'passOrLiteracyRate', label: 'उत्तीर्ण दर / साक्षरता उपलब्धि (पुरानो)', type: 'number', unit: '%' },
    ],
    fields: [
      // १. शैक्षिक तथ्याङ्क तथा अवस्था
      { id: 'communitySchoolsCount', groupId: 'edu_stats', label: 'सामुदायिक विद्यालय सङ्ख्या', type: 'number', unit: 'वटा' },
      { id: 'institutionalSchoolsCount', groupId: 'edu_stats', label: 'संस्थागत (निजी) विद्यालय सङ्ख्या', type: 'number', unit: 'वटा' },
      { id: 'religiousSchoolsCount', groupId: 'edu_stats', label: 'धार्मिक विद्यालय सङ्ख्या', type: 'number', unit: 'वटा' },
      { id: 'totalSchoolsCount', groupId: 'edu_stats', label: 'कुल विद्यालय सङ्ख्या (स्वतः गणना)', type: 'number', unit: 'वटा', computed: true },
      { id: 'ecdBoys', groupId: 'edu_stats', label: 'बालविकास केन्द्र (ECD) — छात्र', type: 'number', unit: 'जना' },
      { id: 'ecdGirls', groupId: 'edu_stats', label: 'बालविकास केन्द्र (ECD) — छात्रा', type: 'number', unit: 'जना' },
      { id: 'basicBoys', groupId: 'edu_stats', label: 'आधारभूत तह — छात्र', type: 'number', unit: 'जना' },
      { id: 'basicGirls', groupId: 'edu_stats', label: 'आधारभूत तह — छात्रा', type: 'number', unit: 'जना' },
      { id: 'secondaryBoys', groupId: 'edu_stats', label: 'माध्यमिक तह — छात्र', type: 'number', unit: 'जना' },
      { id: 'secondaryGirls', groupId: 'edu_stats', label: 'माध्यमिक तह — छात्रा', type: 'number', unit: 'जना' },
      { id: 'totalStudentsCount', groupId: 'edu_stats', label: 'कुल विद्यार्थी सङ्ख्या (स्वतः गणना)', type: 'number', unit: 'जना', computed: true },
      { id: 'teachersDarbandi', groupId: 'edu_stats', label: 'शिक्षक दरबन्दी', type: 'number', unit: 'जना' },
      { id: 'teachersRahat', groupId: 'edu_stats', label: 'राहत शिक्षक', type: 'number', unit: 'जना' },
      { id: 'teachersGrant', groupId: 'edu_stats', label: 'अनुदान शिक्षक', type: 'number', unit: 'जना' },
      { id: 'teachersLocalSource', groupId: 'edu_stats', label: 'पालिका स्रोतका शिक्षक', type: 'number', unit: 'जना' },
      { id: 'totalTeachersCount', groupId: 'edu_stats', label: 'कुल शिक्षक सङ्ख्या (स्वतः गणना)', type: 'number', unit: 'जना', computed: true },

      // २. भौतिक पूर्वाधार विकास
      { id: 'newBuildingConstructed', groupId: 'edu_infra', label: 'नयाँ विद्यालय भवन निर्माण', type: 'number', unit: 'वटा' },
      { id: 'buildingMaintainedOrFenced', groupId: 'edu_infra', label: 'मर्मत सम्भार तथा घेराबार गरिएका विद्यालय', type: 'number', unit: 'वटा' },
      { id: 'genderFriendlyToilets', groupId: 'edu_infra', label: 'छात्रछात्रा मैत्री शौचालय निर्माण', type: 'number', unit: 'वटा' },
      { id: 'drinkingWaterManaged', groupId: 'edu_infra', label: 'खानेपानी व्यवस्थापन गरिएका विद्यालय', type: 'number', unit: 'वटा' },
      { id: 'ecdClassroomManaged', groupId: 'edu_infra', label: 'बालविकास कक्षाकोठा व्यवस्थापन (बसाइ/सजावट)', type: 'number', unit: 'वटा' },

      // ३. सूचना प्रविधि तथा आधुनिक शिक्षण
      { id: 'computerLabsCount', groupId: 'edu_ict', label: 'कम्प्युटर ल्याब स्थापना', type: 'number', unit: 'वटा' },
      { id: 'scienceLabsCount', groupId: 'edu_ict', label: 'विज्ञान प्रयोगशाला स्थापना', type: 'number', unit: 'वटा' },
      { id: 'librariesCount', groupId: 'edu_ict', label: 'पुस्तकालय स्थापना', type: 'number', unit: 'वटा' },
      { id: 'internetConnectedSchools', groupId: 'edu_ict', label: 'इन्टरनेट जडान भएका विद्यालय', type: 'number', unit: 'वटा' },
      { id: 'smartBoardsCount', groupId: 'edu_ict', label: 'स्मार्ट बोर्ड जडान / वितरण', type: 'number', unit: 'वटा' },
      { id: 'digitalMaterialDistributed', groupId: 'edu_ict', label: 'डिजिटल शिक्षण सामग्री वितरण विवरण', type: 'textarea', placeholder: 'वितरण गरिएका सामग्री र विद्यालय सङ्ख्या लेख्नुहोस्' },

      // ४. छात्रवृत्ति तथा प्रोत्साहन कार्यक्रम
      { id: 'scholarshipDalit', groupId: 'edu_scholarship', label: 'दलित छात्रवृत्ति लाभान्वित विद्यार्थी', type: 'number', unit: 'जना' },
      { id: 'scholarshipDisability', groupId: 'edu_scholarship', label: 'अपाङ्गता छात्रवृत्ति लाभान्वित विद्यार्थी', type: 'number', unit: 'जना' },
      { id: 'scholarshipPoorMerit', groupId: 'edu_scholarship', label: 'गरिब तथा जेहेन्दार छात्रवृत्ति लाभान्वित', type: 'number', unit: 'जना' },
      { id: 'freeTextbooksUniformsCount', groupId: 'edu_scholarship', label: 'निःशुल्क पाठ्यपुस्तक, पोशाक तथा शैक्षिक सामग्री वितरण', type: 'number', unit: 'जना' },
      { id: 'middayMealStudents', groupId: 'edu_scholarship', label: 'दिवा खाजा कार्यक्रम लाभान्वित विद्यार्थी', type: 'number', unit: 'जना' },
      { id: 'sanitaryPadSchoolsOrGirls', groupId: 'edu_scholarship', label: 'निःशुल्क सेनेटरी प्याड वितरण लाभान्वित छात्रा', type: 'number', unit: 'जना' },

      // ५. गुणस्तर सुधार तथा क्षमता विकास
      { id: 'teacherTrainingsConducted', groupId: 'edu_quality', label: 'शिक्षक पेसागत तालिम, कार्यशाला र गोष्ठी', type: 'number', unit: 'पटक' },
      { id: 'trainedTeachersCount', groupId: 'edu_quality', label: 'प्रशिक्षित शिक्षक सङ्ख्या', type: 'number', unit: 'जना' },
      {
        id: 'localCurriculumStatus',
        groupId: 'edu_quality',
        label: 'स्थानीय पाठ्यक्रम (Local Curriculum) अवस्था',
        type: 'select',
        options: [
          { value: '', label: '— छान्नुहोस् —' },
          { value: 'implemented', label: 'कार्यान्वयनमा रहेको' },
          { value: 'prepared', label: 'निर्माण भइसकेको' },
          { value: 'in_progress', label: 'निर्माणको प्रक्रियामा' },
          { value: 'not_started', label: 'सुरु नभएको' },
        ],
      },
      { id: 'localCurriculumNote', groupId: 'edu_quality', label: 'स्थानीय पाठ्यक्रम कार्यान्वयन विवरण', type: 'text', placeholder: 'कक्षागत वा विषयगत विवरण' },
      { id: 'headmasterPerformanceContracts', groupId: 'edu_quality', label: 'प्रधानाध्यापकसँग कार्यसम्पादन करार सम्झौता', type: 'number', unit: 'जना' },

      // ६. परीक्षा तथा शैक्षिक उपलब्धि
      { id: 'blePassRate', groupId: 'edu_results', label: 'आधारभूत तह (कक्षा ८ / BLE) उत्तीर्ण दर', type: 'number', unit: '%' },
      { id: 'bleAnalysisNote', groupId: 'edu_results', label: 'कक्षा ८ परीक्षा सञ्चालन र नतिजा विश्लेषण', type: 'textarea', placeholder: 'कुल सहभागी, उत्तीर्ण र सुधार क्षेत्र' },
      { id: 'seePassRate', groupId: 'edu_results', label: 'माध्यमिक शिक्षा परीक्षा (SEE) उत्तीर्ण दर', type: 'number', unit: '%' },
      { id: 'grade12PassRate', groupId: 'edu_results', label: 'कक्षा १२ उत्तीर्ण दर', type: 'number', unit: '%' },
      { id: 'secondaryResultComparison', groupId: 'edu_results', label: 'SEE र कक्षा १२ को तुलनात्मक नतिजा विवरण', type: 'textarea', placeholder: 'अघिल्लो वर्षसँगको तुलनात्मक प्रगति' },

      // ७. अनौपचारिक तथा वैकल्पिक शिक्षा
      {
        id: 'literacyCampaignStatus',
        groupId: 'edu_nonformal',
        label: 'पूर्ण साक्षर पालिका घोषणा सम्बन्धी प्रगति',
        type: 'select',
        options: [
          { value: '', label: '— छान्नुहोस् —' },
          { value: 'declared', label: 'पूर्ण साक्षर घोषित' },
          { value: 'in_process', label: 'घोषणाको प्रक्रियामा' },
          { value: 'ongoing', label: 'साक्षरता अभियान चालु' },
        ],
      },
      { id: 'literacyRatePercent', groupId: 'edu_nonformal', label: 'साक्षरता दर', type: 'number', unit: '%' },
      { id: 'clcCount', groupId: 'edu_nonformal', label: 'सामुदायिक सिकाइ केन्द्र (CLC) सङ्ख्या', type: 'number', unit: 'वटा' },
      { id: 'alternativeSchoolPrograms', groupId: 'edu_nonformal', label: 'खुला विद्यालय वा वैकल्पिक सिकाइ कार्यक्रम विवरण', type: 'textarea', placeholder: 'सञ्चालित केन्द्र र लाभान्वित विवरण' },

      // ८. अतिरिक्त क्रियाकलाप तथा खेलकुद
      { id: 'presidentRunningShieldNote', groupId: 'edu_sports', label: 'राष्ट्रपति रनिङ शिल्ड तथा अन्तर-विद्यालय खेलकुद', type: 'textarea', placeholder: 'आयोजित प्रतियोगिता र सहभागी सङ्ख्या' },
      { id: 'ccaProgramsCount', groupId: 'edu_sports', label: 'हाजिरीजवाफ, वक्तृत्वकला र सांस्कृतिक कार्यक्रम', type: 'number', unit: 'वटा' },
      { id: 'outsidePalikaSportsParticipation', groupId: 'edu_sports', label: 'पालिका बाहिरको खेलकुदमा सहभागिताको अवस्था', type: 'textarea', placeholder: 'जिल्ला/प्रदेश/राष्ट्रिय सहभागिता र पदक' },
      { id: 'childClubsCount', groupId: 'edu_sports', label: 'बाल क्लब गठन तथा परिचालन', type: 'number', unit: 'वटा' },
      { id: 'educationalToursCount', groupId: 'edu_sports', label: 'शैक्षिक भ्रमण कार्यक्रम', type: 'number', unit: 'वटा' },
      { id: 'schoolBusesCount', groupId: 'edu_sports', label: 'विद्यालय बस सञ्चालन', type: 'number', unit: 'वटा' },

      // ९. अनुगमन, नियमन तथा नीतिगत कार्य
      { id: 'educationPoliciesNote', groupId: 'edu_governance', label: 'शिक्षा ऐन, नियमावली तथा कार्यविधि निर्माण', type: 'textarea', placeholder: 'बनेका ऐन/नियमावली/कार्यविधिको नाम र मिति' },
      { id: 'schoolMergingAndLevelChange', groupId: 'edu_governance', label: 'विद्यालय समायोजन (Merging) तथा तह घटुवा/बढुवा विवरण', type: 'textarea', placeholder: 'समायोजन वा तह परिवर्तन भएका विद्यालय' },
      { id: 'schoolInspectionsCount', groupId: 'edu_governance', label: 'नियमित विद्यालय अनुगमन तथा निरीक्षण सङ्ख्या', type: 'number', unit: 'पटक' },
      { id: 'inspectionReportSummary', groupId: 'edu_governance', label: 'अनुगमन तथा निरीक्षण प्रतिवेदनको सार', type: 'textarea', placeholder: 'मुख्य निष्कर्ष र सुधारात्मक निर्देशन' },

      // १०. बजेट तथा वित्तीय प्रगति
      { id: 'budgetFederalConditional', groupId: 'edu_finance', label: 'सङ्घीय सशर्त अनुदान बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetInternalSource', groupId: 'edu_finance', label: 'पालिकाको आन्तरिक स्रोत बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetTotalAllocated', groupId: 'edu_finance', label: 'कुल विनियोजित बजेट (स्वतः गणना)', type: 'number', unit: 'रु.', computed: true },
      { id: 'budgetTotalExpenditure', groupId: 'edu_finance', label: 'कुल खर्च रकम', type: 'number', unit: 'रु.' },
      { id: 'financialProgressPercent', groupId: 'edu_finance', label: 'वित्तीय प्रगति (स्वतः गणना)', type: 'number', unit: '%', computed: true },

      // ११. असल अभ्यासहरू
      { id: 'eduBestPracticeTitle', groupId: 'edu_best_practice', label: 'असल अभ्यासको शीर्षक', type: 'text', placeholder: 'उदा: नमुना डिजिटल कक्षाकोठा वा शून्य ड्रपआउट अभियान' },
      { id: 'eduBestPracticeSummary', groupId: 'edu_best_practice', label: 'शिक्षा, युवा तथा खेलकुद अन्तर्गतका असल अभ्यासहरूको विवरण', type: 'textarea', placeholder: 'पालिकाको नवप्रवर्तनशील प्रयास र प्राप्त सकारात्मक प्रभाव लेख्नुहोस्' },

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
    desc: 'अस्पताल/स्वास्थ्य चौकी, मातृ-शिशु, पूर्ण खोप, पोषण, निःशुल्क औषधि, ल्याब, एम्बुलेन्स र स्वास्थ्य बीमा',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'HeartPulse',
    indicatorGroups: HEALTH_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'healthProgram',
        label: 'सेवा प्रकार (पुरानो)',
        type: 'select',
        options: [
          { value: 'hospital_hims', label: 'अस्पताल / स्वास्थ्य चौकी / HIMS' },
          { value: 'maternal_child', label: 'मातृ-शिशु, बर्थिङ सेन्टर र पूर्ण खोप' },
          { value: 'ambulance_emergency', label: 'एम्बुलेन्स, ल्याब र आकस्मिक सेवा' },
          { value: 'nutrition_hib', label: 'पोषण अभियान तथा स्वास्थ्य बीमा' },
        ],
      },
      { id: 'opdOrServicePatients', label: 'वार्षिक सेवाप्राप्त बिरामी/नागरिक (पुरानो)', type: 'number', unit: 'जना' },
      { id: 'institutionalDeliveryRate', label: 'संस्थागत सुत्केरी / पूर्ण खोप दर (पुरानो)', type: 'number', unit: '%' },
      { id: 'freeMedicineTypes', label: 'उपलब्ध निःशुल्क औषधि प्रकार (पुरानो)', type: 'number', unit: 'प्रकार' },
    ],
    fields: [
      // १. स्वास्थ्य संस्था, जनशक्ति र HIMS सेवा
      { id: 'healthFacilitiesCount', groupId: 'hlth_inst', label: 'अस्पताल / स्वास्थ्य चौकी / आधारभूत केन्द्र संख्या', type: 'number', unit: 'वटा' },
      { id: 'healthWorkersCount', groupId: 'hlth_inst', label: 'कार्यरत चिकित्सक / स्वास्थ्यकर्मी संख्या', type: 'number', unit: 'जना' },
      { id: 'fchvVolunteersCount', groupId: 'hlth_inst', label: 'महिला स्वास्थ्य स्वयंसेविका (FCHV)', type: 'number', unit: 'जना' },
      { id: 'annualOpdPatients', groupId: 'hlth_inst', label: 'वार्षिक OPD / सेवाप्राप्त बिरामी', type: 'number', unit: 'जना' },

      // २. मातृ-शिशु, खोप र पोषण कार्यक्रम
      { id: 'birthingCentersCount', groupId: 'hlth_maternal', label: 'सञ्चालित बर्थिङ सेन्टर संख्या', type: 'number', unit: 'वटा' },
      { id: 'instDeliveryRatePercent', groupId: 'hlth_maternal', label: 'संस्थागत सुत्केरी दर', type: 'number', unit: '%' },
      { id: 'fullImmunizationPercent', groupId: 'hlth_maternal', label: 'पूर्ण खोप कभरेज दर', type: 'number', unit: '%' },
      { id: 'nutritionBeneficiariesCount', groupId: 'hlth_maternal', label: 'पोषण कार्यक्रम लाभान्वित आमा/बालबालिका', type: 'number', unit: 'जना' },

      // ३. निःशुल्क औषधि, ल्याब र आकस्मिक सेवा
      { id: 'freeMedicinesAvailableTypes', groupId: 'hlth_emergency', label: 'उपलब्ध निःशुल्क औषधि प्रकार', type: 'number', unit: 'प्रकार' },
      { id: 'labTestsConductedCount', groupId: 'hlth_emergency', label: 'वार्षिक प्रयोगशाला (Lab) परीक्षण संख्या', type: 'number', unit: 'पटक' },
      { id: 'ambulancesActiveCount', groupId: 'hlth_emergency', label: 'सक्रिय एम्बुलेन्स संख्या', type: 'number', unit: 'वटा' },
      { id: 'ambulanceTripsCount', groupId: 'hlth_emergency', label: 'आकस्मिक एम्बुलेन्स सेवा पटक', type: 'number', unit: 'पटक' },

      // ४. स्वास्थ्य बीमा र जनस्वास्थ्य अभियान
      { id: 'hibEnrolledHouseholds', groupId: 'hlth_insurance', label: 'स्वास्थ्य बीमामा आबद्ध घरधुरी', type: 'number', unit: 'घरधुरी' },
      { id: 'ncdScreeningCount', groupId: 'hlth_insurance', label: 'नसर्ने रोग (उच्च रक्तचाप/मधुमेह) स्क्रिनिङ', type: 'number', unit: 'जना' },
      { id: 'publicHealthCampaignsNote', groupId: 'hlth_insurance', label: 'स्वास्थ्य शिविर र सचेतना अभियान विवरण', type: 'textarea', placeholder: 'सञ्चालित शिविर, लाभान्वित र मुख्य उपलब्धि' },

      ...makeSectorFinanceAndChallengesFields('hlth_finance', 'hlth_challenges', 'स्वास्थ्य'),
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
    desc: 'एक घर एक धारा, लिफ्ट खानेपानी, मुहान संरक्षण, पानी गुणस्तर परीक्षण, ढल निकास र उपभोक्ता समिति दिगोपना',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Droplets',
    indicatorGroups: WASH_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'tapsInstalled', label: 'जडान गरिएका निजी धारा संख्या (पुरानो)', type: 'number', unit: 'धारा' },
      { id: 'pipelineLengthKm', label: 'पाइपलाइन विस्तार लम्बाइ (पुरानो)', type: 'number', unit: 'कि.मि.' },
      { id: 'reservoirsBuilt', label: 'इन्टेक / ट्याङ्की निर्माण (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'waterQualityTested', label: 'पानी गुणस्तर परीक्षण स्थिति (पुरानो)', type: 'text' },
    ],
    fields: [
      // १. एक घर एक धारा तथा खानेपानी पूर्वाधार
      { id: 'privateTapsInstalled', groupId: 'wash_infra', label: 'जडान गरिएका निजी धारा (एक घर एक धारा)', type: 'number', unit: 'धारा' },
      { id: 'washPipelineKm', groupId: 'wash_infra', label: 'पाइपलाइन विस्तार लम्बाइ', type: 'number', unit: 'कि.मि.' },
      { id: 'intakeAndReservoirsCount', groupId: 'wash_infra', label: 'इन्टेक / रिजर्भ ट्याङ्की निर्माण', type: 'number', unit: 'वटा' },
      { id: 'liftWaterSchemesCount', groupId: 'wash_infra', label: 'लिफ्ट खानेपानी योजना संख्या', type: 'number', unit: 'वटा' },
      { id: 'safeWaterCoveragePercent', groupId: 'wash_infra', label: 'सुरक्षित खानेपानी पहुँच दर', type: 'number', unit: '%' },

      // २. पानी गुणस्तर परीक्षण तथा मुहान संरक्षण
      { id: 'waterQualityTestsCount', groupId: 'wash_quality', label: 'पानी गुणस्तर परीक्षण संख्या', type: 'number', unit: 'पटक' },
      { id: 'waterQualityStatus', groupId: 'wash_quality', label: 'WHO / राष्ट्रिय मापदण्ड अनुरूप स्थिति', type: 'text', placeholder: 'सुरक्षित / प्रशोधन आवश्यक' },
      { id: 'waterTreatmentPlantsCount', groupId: 'wash_quality', label: 'पानी प्रशोधन केन्द्र संख्या', type: 'number', unit: 'वटा' },
      { id: 'protectedWaterSourcesCount', groupId: 'wash_quality', label: 'संरक्षित खानेपानी मुहान संख्या', type: 'number', unit: 'वटा' },

      // ३. सरसफाइ, शौचालय र ढल निकास
      { id: 'publicToiletsBuiltCount', groupId: 'wash_sanitation', label: 'सार्वजनिक / संस्थागत शौचालय निर्माण', type: 'number', unit: 'वटा' },
      { id: 'drainageNetworkMeters', groupId: 'wash_sanitation', label: 'ढल निकास निर्माण लम्बाइ', type: 'number', unit: 'मि.' },
      { id: 'totalSanitationStatusNote', groupId: 'wash_sanitation', label: 'पूर्ण सरसफाइ तथा स्वच्छता अभियान प्रगति', type: 'textarea', placeholder: 'खुला दिसामुक्त दिगोपना र पूर्ण सरसफाइ वडा स्थिति' },

      // ४. उपभोक्ता समिति व्यवस्थापन र दिगोपना
      { id: 'wuscRegisteredCount', groupId: 'wash_wusc', label: 'सक्रिय खानेपानी उपभोक्ता समिति (WUSC)', type: 'number', unit: 'वटा' },
      { id: 'wuscMaintenanceFundStatus', groupId: 'wash_wusc', label: 'मर्मत कोष र हेरालु परिचालन स्थिति', type: 'text', placeholder: 'उदा: नियमित महसुल संकलन चालु' },

      ...makeSectorFinanceAndChallengesFields('wash_finance', 'wash_challenges', 'खानेपानी/WASH'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Users',
    indicatorGroups: INCLUSION_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'targetGroup',
        label: 'लक्षित क्षेत्र (पुरानो)',
        type: 'select',
        options: [
          { value: 'women_child', label: 'महिला सशक्तीकरण तथा बालमैत्री स्थानीय तह' },
          { value: 'ssa_vital', label: 'सामाजिक सुरक्षा भत्ता (SSA) तथा घटना दर्ता' },
          { value: 'disability_senior', label: 'ज्येष्ठ नागरिक तथा अपाङ्गता सहायता' },
          { value: 'dalit_marginalized', label: 'दलित, जनजाति र विपन्न उत्थान' },
        ],
      },
      { id: 'ssaRecipientsCount', label: 'भत्ता / कार्ड प्राप्त लाभग्राही (पुरानो)', type: 'number', unit: 'जना' },
      { id: 'vitalEventsRegistered', label: 'दर्ता गरिएका व्यक्तिगत घटना (पुरानो)', type: 'number', unit: 'संख्या' },
      { id: 'inclusionGrantAmount', label: 'लक्षित वर्ग सशक्तीकरण खर्च (पुरानो)', type: 'number', unit: 'रु.' },
    ],
    fields: [
      { id: 'ssaBeneficiariesCount', groupId: 'inc_ssa', label: 'सामाजिक सुरक्षा भत्ता लाभग्राही संख्या', type: 'number', unit: 'जना' },
      { id: 'vitalEventsRegisteredCount', groupId: 'inc_ssa', label: 'दर्ता गरिएका व्यक्तिगत घटना (जन्म/मृत्यु/विवाह आदि)', type: 'number', unit: 'संख्या' },
      { id: 'womenEmpowermentBeneficiaries', groupId: 'inc_women', label: 'महिला सशक्तीकरण कार्यक्रम लाभान्वित', type: 'number', unit: 'जना' },
      { id: 'childFriendlyWardsCount', groupId: 'inc_women', label: 'बालमैत्री स्थानीय तह उन्मुख / घोषित वडा', type: 'number', unit: 'वडा' },
      { id: 'disabilityCardsIssued', groupId: 'inc_marginal', label: 'अपाङ्गता / ज्येष्ठ नागरिक परिचयपत्र वितरण', type: 'number', unit: 'जना' },
      { id: 'dalitJanajatiProgramsCount', groupId: 'inc_marginal', label: 'दलित, आदिवासी जनजाति र विपन्न उत्थान कार्यक्रम', type: 'number', unit: 'वटा' },
      ...makeSectorFinanceAndChallengesFields('inc_finance', 'inc_challenges', 'समावेशीकरण/SSA'),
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
    desc: 'सडक गुरुयोजना, कालोपत्रे/ढलान/ग्राभेल, पुल/कल्भर्ट/पदमार्ग, सडक सुरक्षा, वित्तीय तुलना र १० वर्षे लक्ष्य',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Navigation',
    indicatorGroups: ROADS_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'infraSubType',
        label: 'पूर्वाधारको प्रकार (पुरानो)',
        type: 'select',
        options: [
          { value: 'blacktop_rcc', label: 'कालोपत्रे / RCC ढलान सडक' },
          { value: 'gravel_drain', label: 'ग्राभेल / स्तरोन्नति र नाला' },
          { value: 'motorable_bridge', label: 'मोटरेबल पुल / कल्भर्ट' },
          { value: 'suspension_bridge', label: 'झोलुङ्गे पुल / यात्रु प्रतिक्षालय' },
        ],
      },
      { id: 'lengthOrSpanMeters', label: 'लम्बाइ / स्पान (पुरानो)', type: 'number', unit: 'कि.मि. / मि.' },
      { id: 'allWeatherWardsConnected', label: 'बाह्रमासे यातायात जोडिएका वडा (पुरानो)', type: 'number', unit: 'वडा' },
      { id: 'technicalAuditStatus', label: 'ल्याब / प्राविधिक परीक्षण स्थिति (पुरानो)', type: 'text' },
    ],
    fields: [
      // १. नीतिगत तथा गुरुयोजना व्यवस्था
      {
        id: 'roadMasterPlanStatus',
        groupId: 'road_policy',
        label: 'सडक गुरुयोजना (MTMP) निर्माण अवस्था',
        type: 'select',
        options: [
          { value: '', label: '— छान्नुहोस् —' },
          { value: 'approved', label: 'स्वीकृत भई कार्यान्वयनमा' },
          { value: 'updating', label: 'अद्यावधिक प्रक्रियामा' },
          { value: 'draft', label: 'मस्यौदा तयार' },
          { value: 'not_started', label: 'सुरु नभएको' },
        ],
      },
      { id: 'roadStandardsPolicyNote', groupId: 'road_policy', label: 'सडक मापदण्ड तथा कार्यविधि निर्माण विवरण', type: 'textarea', placeholder: 'बनेका मापदण्ड, कार्यविधि र निर्णय मिति' },

      // २. सडक निर्माण तथा स्तरोन्नति
      { id: 'newTrackKm', groupId: 'road_network', label: 'नयाँ ट्र्याक खोल्ने', type: 'number', unit: 'कि.मि.' },
      { id: 'gravelKm', groupId: 'road_network', label: 'ग्राभेल स्तरोन्नति', type: 'number', unit: 'कि.मि.' },
      { id: 'blacktopKm', groupId: 'road_network', label: 'कालोपत्रे (अस्फाल्ट / प्रिमिक्स)', type: 'number', unit: 'कि.मि.' },
      { id: 'rccPccKm', groupId: 'road_network', label: 'आरसीसी / पीसीसी ढलान', type: 'number', unit: 'कि.मि.' },
      { id: 'totalRoadLengthKm', groupId: 'road_network', label: 'कुल सडक लम्बाइ (स्वतः गणना)', type: 'number', unit: 'कि.मि.', computed: true },
      { id: 'regularMaintenanceKm', groupId: 'road_network', label: 'नियमित मर्मतसम्भार', type: 'number', unit: 'कि.मि.' },
      { id: 'drainAndRetainingWallMeters', groupId: 'road_network', label: 'नाली तथा रिटेनिङ वाल निर्माण', type: 'number', unit: 'मि.' },
      { id: 'roadStreetLightsCount', groupId: 'road_network', label: 'सडक बत्ती जडान', type: 'number', unit: 'वटा' },

      // ३. पुल, पुलेसा तथा पदमार्ग
      { id: 'motorableBridgesCount', groupId: 'road_bridges', label: 'मोटरेबल / पक्की पुल निर्माण', type: 'number', unit: 'वटा' },
      { id: 'suspensionBridgesCount', groupId: 'road_bridges', label: 'झोलुङ्गे पुल निर्माण', type: 'number', unit: 'वटा' },
      { id: 'culvertAndCausewayCount', groupId: 'road_bridges', label: 'स्ल्याब / ह्युम पाइप कल्भर्ट र कजवे', type: 'number', unit: 'वटा' },
      { id: 'steelWoodenFootbridgeCount', groupId: 'road_bridges', label: 'फलामे / काठे साँघु निर्माण', type: 'number', unit: 'वटा' },
      { id: 'touristTrailStepsMeters', groupId: 'road_bridges', label: 'पर्यटकीय तथा ग्रामीण सिँढी बाटो / पदमार्ग', type: 'number', unit: 'मि.' },

      // ४. पहुँच, सडक सुरक्षा र गुणस्तर
      { id: 'allWeatherWardsCount', groupId: 'road_safety', label: 'बाह्रमासे यातायात जोडिएका वडा', type: 'number', unit: 'वडा' },
      { id: 'allWeatherCoveragePercent', groupId: 'road_safety', label: 'मुख्य बस्ती बाह्रमासे पहुँच', type: 'number', unit: '%' },
      { id: 'safetyBarriersAndSignsCount', groupId: 'road_safety', label: 'क्र्यास ब्यारियर, प्यारापेट र संकेत चिन्ह', type: 'number', unit: 'वटा' },
      { id: 'passengerWaitSheltersCount', groupId: 'road_safety', label: 'यात्रु प्रतिक्षालय / पार्किङ / हेलिप्याड पहुँच', type: 'number', unit: 'वटा' },
      { id: 'avgRoadClearanceHours', groupId: 'road_safety', label: 'विपद्मा अवरुद्ध सडक खुल्ने औसत समय', type: 'number', unit: 'घण्टा' },
      { id: 'roadLabAuditStatus', groupId: 'road_safety', label: 'ल्याब / गुणस्तर परीक्षण स्थिति', type: 'text', placeholder: 'पास / क्युब टेस्ट प्रमाणित' },

      ...makeInfraFinanceAndChallengesFields('road_finance', 'road_challenges', 'सडक/यातायात'),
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
    desc: 'भवन आचारसंहिता, प्रशासकीय/वडा/स्वास्थ्य/विद्यालय भवन, सहरी व पर्यटन पूर्वाधार, e-BPS, NBC र वित्तीय तुलना',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Building2',
    indicatorGroups: BUILDINGS_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'buildingCategory',
        label: 'भवन / सेवा प्रकार (पुरानो)',
        type: 'select',
        options: [
          { value: 'admin_building', label: 'पालिका / वडा प्रशासनिक भवन' },
          { value: 'community_hall', label: 'सामुदायिक भवन / सभाहल' },
          { value: 'ebps_urban', label: 'अनलाइन घरनक्सा (e-BPS) तथा सहरी योजना' },
          { value: 'land_use', label: 'भू-उपयोग नक्सा र जग्गा वर्गीकरण' },
        ],
      },
      { id: 'buildingCountOrPermits', label: 'निर्मित भवन / स्वीकृत नक्सा संख्या (पुरानो)', type: 'number', unit: 'संख्या' },
      { id: 'earthquakeCodeCompliant', label: 'भूकम्प प्रतिरोधी (NBC) पालना % (पुरानो)', type: 'number', unit: '%' },
      { id: 'disabilityFriendly', label: 'अपाङ्गता तथा बालमैत्री संरचना (पुरानो)', type: 'boolean' },
    ],
    fields: [
      // १. नीतिगत व्यवस्था तथा भवन आचारसंहिता
      {
        id: 'nbcPolicyStatus',
        groupId: 'bldg_policy',
        label: 'भवन निर्माण आचारसंहिता (NBC) कार्यान्वयन अवस्था',
        type: 'select',
        options: [
          { value: '', label: '— छान्नुहोस् —' },
          { value: 'implemented', label: 'पूर्ण कार्यान्वयनमा' },
          { value: 'partial', label: 'आंशिक कार्यान्वयनमा' },
          { value: 'draft', label: 'निर्माण/स्वीकृति प्रक्रियामा' },
          { value: 'not_started', label: 'सुरु नभएको' },
        ],
      },
      { id: 'infraMasterPlanNote', groupId: 'bldg_policy', label: 'पूर्वाधार गुरुयोजना, मापदण्ड र कार्यविधि विवरण', type: 'textarea', placeholder: 'गुरुयोजना तथा कार्यविधि निर्माण स्थिति' },

      // २. सरकारी तथा सार्वजनिक भवन पूर्वाधार
      { id: 'palikaAdminBuildingsCount', groupId: 'bldg_public', label: 'पालिका प्रशासकीय भवन निर्माण', type: 'number', unit: 'वटा' },
      { id: 'wardOfficeBuildingsCount', groupId: 'bldg_public', label: 'वडा कार्यालय भवन निर्माण', type: 'number', unit: 'वटा' },
      { id: 'healthBuildingsCount', groupId: 'bldg_public', label: 'स्वास्थ्य चौकी / बर्थिङ सेन्टर / अस्पताल भवन', type: 'number', unit: 'वटा' },
      { id: 'schoolBlocksCount', groupId: 'bldg_public', label: 'विद्यालय ब्लक निर्माण', type: 'number', unit: 'वटा' },
      { id: 'communityBuildingsCount', groupId: 'bldg_public', label: 'सामुदायिक भवन निर्माण', type: 'number', unit: 'वटा' },
      { id: 'poorHousingUnitsCount', groupId: 'bldg_public', label: 'विपन्न आवास (जनता आवास) निर्माण', type: 'number', unit: 'घर' },

      // ३. सहरी, पर्यटन तथा सार्वजनिक पूर्वाधार
      { id: 'integratedSettlementsCount', groupId: 'bldg_urban', label: 'एकीकृत बस्ती विकास संख्या', type: 'number', unit: 'वटा' },
      { id: 'assemblyAndKoseliHallsCount', groupId: 'bldg_urban', label: 'सभाहल / कोसेली घर निर्माण', type: 'number', unit: 'वटा' },
      { id: 'viewTowerAndParksCount', groupId: 'bldg_urban', label: 'भ्यू टावर, पार्क र हरियाली प्रवर्द्धन', type: 'number', unit: 'वटा' },
      { id: 'sportsComplexCount', groupId: 'bldg_urban', label: 'खेलकुद रंगशाला / कभर्ड हल / खेलमैदान', type: 'number', unit: 'वटा' },
      { id: 'haatBazarAndSlaughterhouseCount', groupId: 'bldg_urban', label: 'हाटबजार / बधशाला निर्माण', type: 'number', unit: 'वटा' },
      { id: 'publicToiletsAndBusparkCount', groupId: 'bldg_urban', label: 'सार्वजनिक शौचालय र बसपार्क निर्माण', type: 'number', unit: 'वटा' },
      { id: 'urbanDrainageMeters', groupId: 'bldg_urban', label: 'सहरी ढल निकास र पानी प्रशोधन (WASH सन्दर्भ)', type: 'number', unit: 'मि.' },

      // ४. घरनक्सा पास (e-BPS), सुरक्षा र स्वामित्व
      { id: 'ebpsApplicationsCount', groupId: 'bldg_ebps', label: 'e-BPS कुल दर्ता आवेदन', type: 'number', unit: 'वटा' },
      { id: 'ebpsApprovedPermitsCount', groupId: 'bldg_ebps', label: 'स्वीकृत नक्सा पास संख्या', type: 'number', unit: 'वटा' },
      { id: 'ebpsCompletionCertCount', groupId: 'bldg_ebps', label: 'निर्माण सम्पन्न प्रमाणपत्र जारी', type: 'number', unit: 'वटा' },
      { id: 'ebpsRevenueCollected', groupId: 'bldg_ebps', label: 'घरनक्साबाट संकलित राजस्व', type: 'number', unit: 'रु.' },
      { id: 'nbcCompliancePercent', groupId: 'bldg_ebps', label: 'भूकम्प प्रतिरोधी (NBC) पालना दर', type: 'number', unit: '%' },
      { id: 'accessibleBuildingsCount', groupId: 'bldg_ebps', label: 'अपाङ्गता / बाल / लैङ्गिकमैत्री भवन', type: 'number', unit: 'वटा' },
      { id: 'landTitleOwnedBuildingsCount', groupId: 'bldg_ebps', label: 'लालपुर्जा प्राप्त सरकारी भवन', type: 'number', unit: 'वटा' },
      { id: 'rentedOfficesCount', groupId: 'bldg_ebps', label: 'भाडामा सञ्चालित वडा / कार्यालय', type: 'number', unit: 'वटा' },
      { id: 'greenSafetyBuildingsCount', groupId: 'bldg_ebps', label: 'वर्षा पानी संकलन / सोलार / फायर सेफ्टी जडान', type: 'number', unit: 'वटा' },

      ...makeInfraFinanceAndChallengesFields('bldg_finance', 'bldg_challenges', 'भवन/सहरी विकास'),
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
    desc: 'काठे पोल विस्थापन, ABC केबल, सौर्य ऊर्जा, लघु जलविद्युत्, अप्टिकल फाइबर, मोबाइल टावर, इन्टरनेट र IoT/CCTV',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Zap',
    indicatorGroups: ENERGY_ICT_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'energyCategory',
        label: 'ऊर्जा / सञ्चार प्रकार (पुरानो)',
        type: 'select',
        options: [
          { value: 'abc_grid', label: 'विद्युत लाइन विस्तार / कालो तार (ABC)' },
          { value: 'solar_micro', label: 'सौर्य बत्ती / लघुजलविद्युत / बायोग्यास' },
          { value: 'broadband_ict', label: 'फाइबर इन्टरनेट / निःशुल्क वाइफाइ / CCTV' },
        ],
      },
      { id: 'electrifiedHouseholds', label: 'लाभान्वित घरधुरी / कार्यालय (पुरानो)', type: 'number', unit: 'संख्या' },
      { id: 'cableOrFiberKm', label: 'तार / अप्टिकल फाइबर लम्बाइ (पुरानो)', type: 'number', unit: 'कि.मि.' },
      { id: 'coveragePercent', label: 'वडा/पालिका कुल पहुँच % (पुरानो)', type: 'number', unit: '%' },
    ],
    fields: [
      // १. नीतिगत तथा गुरुयोजना व्यवस्था
      {
        id: 'energyIctPolicyStatus',
        groupId: 'energy_policy',
        label: 'ग्रामीण विद्युतीकरण / वैकल्पिक ऊर्जा / ICT कार्यविधि',
        type: 'select',
        options: [
          { value: '', label: '— छान्नुहोस् —' },
          { value: 'implemented', label: 'स्वीकृत भई कार्यान्वयनमा' },
          { value: 'draft', label: 'मस्यौदा / प्रक्रियामा' },
          { value: 'not_started', label: 'सुरु नभएको' },
        ],
      },
      { id: 'energyIctPolicyNote', groupId: 'energy_policy', label: 'नीतिगत तथा गुरुयोजना विवरण', type: 'textarea', placeholder: 'गुरुयोजना तथा कार्यविधिको विवरण' },

      // २. विद्युतीकरण तथा वैकल्पिक ऊर्जा
      { id: 'electricLineExtensionKm', groupId: 'energy_power', label: 'विद्युत् लाइन विस्तार', type: 'number', unit: 'कि.मि.' },
      { id: 'woodenPolesReplacedCount', groupId: 'energy_power', label: 'काठे पोल विस्थापन (फलामे/सिमेन्ट पोल)', type: 'number', unit: 'वटा' },
      { id: 'abcCableKm', groupId: 'energy_power', label: 'कालो तार (ABC Cable) विस्तार', type: 'number', unit: 'कि.मि.' },
      { id: 'solarStreetLightsCount', groupId: 'energy_power', label: 'सौर्य सडक बत्ती जडान', type: 'number', unit: 'वटा' },
      { id: 'microHydroAndBiogasNote', groupId: 'energy_power', label: 'लघु जलविद्युत् / बायोग्यास / सुधारिएको चुलो विवरण', type: 'textarea', placeholder: 'क्षमता (kW), संख्या र लाभान्वित घरधुरी' },

      // ३. सूचना तथा सञ्चार पूर्वाधार (ICT)
      { id: 'opticalFiberKm', groupId: 'energy_ict', label: 'अप्टिकल फाइबर विस्तार', type: 'number', unit: 'कि.मि.' },
      { id: 'mobileTowersCount', groupId: 'energy_ict', label: 'मोबाइल टावर (BTS) स्थापना / विस्तार', type: 'number', unit: 'वटा' },
      { id: 'internetConnectedInstitutions', groupId: 'energy_ict', label: 'इन्टरनेट जोडिएका वडा / स्वास्थ्य / विद्यालय', type: 'number', unit: 'वटा' },
      { id: 'publicWifiZonesCount', groupId: 'energy_ict', label: 'निःशुल्क सार्वजनिक वाइफाइ क्षेत्र', type: 'number', unit: 'वटा' },
      { id: 'cctvCamerasCount', groupId: 'energy_ict', label: 'CCTV सुरक्षा क्यामेरा जडान', type: 'number', unit: 'वटा' },

      // ४. पहुँच, सुरक्षा तथा विपद् कनेक्टिभिटी
      { id: 'gridElectrifiedHouseholds', groupId: 'energy_access', label: 'राष्ट्रिय ग्रिड विद्युत् पुगेका घरधुरी', type: 'number', unit: 'घरधुरी' },
      { id: 'solarMicroHouseholds', groupId: 'energy_access', label: 'सोलार / लघुजलविद्युत् घरधुरी', type: 'number', unit: 'घरधुरी' },
      { id: 'totalElectrifiedHouseholds', groupId: 'energy_access', label: 'कुल विद्युत् पहुँच घरधुरी (स्वतः गणना)', type: 'number', unit: 'घरधुरी', computed: true },
      { id: 'electrificationCoveragePercent', groupId: 'energy_access', label: 'कुल विद्युतीकरण पहुँच दर', type: 'number', unit: '%' },
      { id: 'transformersUpgradedCount', groupId: 'energy_access', label: 'नयाँ / अपग्रेड गरिएका ट्रान्सफर्मर', type: 'number', unit: 'वटा' },
      { id: 'iotSirenStationsCount', groupId: 'energy_access', label: 'नदी / पहिरो साइरन तथा IoT सेन्सर स्टेशन', type: 'number', unit: 'वटा' },
      { id: 'onlineServiceWardsCount', groupId: 'energy_access', label: 'अनलाइन सेवा उपलब्ध वडा कार्यालय', type: 'number', unit: 'वडा' },
      { id: 'non4gSettlementsNote', groupId: 'energy_access', label: '4G / विद्युत् नपुगेका बस्ती विवरण', type: 'text', placeholder: 'प्राथमिकतामा रहेका बस्तीहरू' },

      ...makeInfraFinanceAndChallengesFields('energy_finance', 'energy_challenges', 'ऊर्जा/ICT'),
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
    desc: 'सामुदायिक वन, वृक्षारोपण, ताल/पोखरी संरक्षण, तटबन्ध/पहिरो नियन्त्रण, नदीजन्य स्रोत र जलवायु अनुकूलन (LAPA)',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Leaf',
    indicatorGroups: FOREST_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'treesPlanted', label: 'वृक्षारोपण संख्या (पुरानो)', type: 'number', unit: 'बिरुवा' },
      { id: 'conservedSourcesOrLakes', label: 'संरक्षित ताल, पोखरी र पानी मुहान (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'greenAreaHectares', label: 'संरक्षित वन / हरियाली क्षेत्रफल (पुरानो)', type: 'number', unit: 'हेक्टर' },
      { id: 'climateAdaptationPlan', label: 'LAPA / जलवायु अनुकूलन कार्यान्वयन (पुरानो)', type: 'boolean' },
    ],
    fields: [
      // १. वन संरक्षण, वृक्षारोपण र जैविक विविधता
      { id: 'communityForestsCount', groupId: 'for_biodiversity', label: 'सक्रिय सामुदायिक वन संख्या', type: 'number', unit: 'वटा' },
      { id: 'seedlingsPlantedCount', groupId: 'for_biodiversity', label: 'वृक्षारोपण संख्या', type: 'number', unit: 'बिरुवा' },
      { id: 'nurseriesEstablishedCount', groupId: 'for_biodiversity', label: 'स्थापित नर्सरी संख्या', type: 'number', unit: 'वटा' },
      { id: 'conservedForestAreaHa', groupId: 'for_biodiversity', label: 'संरक्षित वन / हरियाली क्षेत्रफल', type: 'number', unit: 'हेक्टर' },

      // २. जलाधार, ताल-पोखरी र पानी मुहान संरक्षण
      { id: 'lakesAndPondsConserved', groupId: 'for_watershed', label: 'संरक्षित ताल / पोखरी संख्या', type: 'number', unit: 'वटा' },
      { id: 'springsProtectedCount', groupId: 'for_watershed', label: 'संरक्षित पानी मुहान / सिमसार', type: 'number', unit: 'वटा' },
      { id: 'rechargePondsBuiltCount', groupId: 'for_watershed', label: 'पानी रिचार्ज पोखरी निर्माण', type: 'number', unit: 'वटा' },

      // ३. तटबन्ध, पहिरो नियन्त्रण र नदीजन्य स्रोत
      { id: 'gabionEmbankmentMeters', groupId: 'for_river', label: 'तटबन्ध (ग्याबियन वाल) निर्माण', type: 'number', unit: 'मि.' },
      { id: 'landslideBioEngCount', groupId: 'for_river', label: 'पहिरो नियन्त्रण / जैविक इन्जिनियरिङ स्थल', type: 'number', unit: 'वटा' },
      { id: 'riverMaterialMonitoringNote', groupId: 'for_river', label: 'नदीजन्य पदार्थ उत्खनन तथा अनुगमन विवरण', type: 'textarea', placeholder: 'IEE / वातावरणीय मापदण्ड र राजस्व नियमन' },

      // ४. जलवायु अनुकूलन (LAPA) र वातावरण सचेतना
      { id: 'lapaImplemented', groupId: 'for_climate', label: 'LAPA / जलवायु अनुकूलन योजना कार्यान्वयन', type: 'boolean', defaultValue: true },
      { id: 'forestFireControlPrograms', groupId: 'for_climate', label: 'वन डढेलो नियन्त्रण तथा सचेतना कार्यक्रम', type: 'number', unit: 'पटक' },
      { id: 'climateInitiativesNote', groupId: 'for_climate', label: 'हरित पालिका तथा कार्बन न्यूनीकरण पहल', type: 'textarea', placeholder: 'प्लास्टिक न्यूनीकरण, हरित ऊर्जा वा सचेतना कार्यक्रम' },

      ...makeSectorFinanceAndChallengesFields('for_finance', 'for_challenges', 'वन/वातावरण'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'ShieldAlert',
    indicatorGroups: DRRM_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'mitigationStructures', label: 'नियन्त्रण संरचना (ग्याबियन/रिटेनिङ) (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'safeSheltersCount', label: 'तयार आश्रय स्थल / राहत गोदाम (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'earlyWarningStations', label: 'पूर्वसूचना प्रणाली / वेदर स्टेसन (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'drrmFundSpent', label: 'विपद् कोष परिचालन रकम (पुरानो)', type: 'number', unit: 'रु.' },
    ],
    fields: [
      { id: 'gabionMitigationCount', groupId: 'drrm_mitigation', label: 'नियन्त्रण संरचना (ग्याबियन / रिटेनिङ वाल)', type: 'number', unit: 'वटा' },
      { id: 'preparedSheltersCount', groupId: 'drrm_mitigation', label: 'तयार आश्रय स्थल / राहत गोदाम', type: 'number', unit: 'वटा' },
      { id: 'earlyWarningStationsCount', groupId: 'drrm_ews', label: 'पूर्वसूचना प्रणाली / साइरन / वेदर स्टेशन', type: 'number', unit: 'वटा' },
      { id: 'rescueDrillsAndTrainings', groupId: 'drrm_ews', label: 'खोज-उद्धार तालिम तथा पूर्वतयारी अभ्यास', type: 'number', unit: 'पटक' },
      { id: 'affectedHouseholdsAssisted', groupId: 'drrm_ews', label: 'राहत / पुनर्स्थापना प्राप्त प्रभावित घरधुरी', type: 'number', unit: 'घरधुरी' },
      ...makeSectorFinanceAndChallengesFields('drrm_finance', 'drrm_challenges', 'विपद् व्यवस्थापन'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Recycle',
    indicatorGroups: WASTE_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'collectionTrucksOrBins', label: 'संकलन सवारी / डस्टबिन (पुरानो)', type: 'number', unit: 'संख्या' },
      { id: 'segregationRatePercent', label: 'कुहिने/नकुहिने वर्गीकरण दर (पुरानो)', type: 'number', unit: '%' },
      { id: 'compostOrLandfillSites', label: 'प्रशोधन केन्द्र / ल्यान्डफिल साइट (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'coveredMarketWards', label: 'नियमित संकलन क्षेत्र / वडा (पुरानो)', type: 'number', unit: 'वडा' },
    ],
    fields: [
      { id: 'wasteVehiclesCount', groupId: 'wst_collect', label: 'संकलन सवारी साधन संख्या', type: 'number', unit: 'वटा' },
      { id: 'wasteBinsDistributedCount', groupId: 'wst_collect', label: 'वितरित डस्टबिन संख्या', type: 'number', unit: 'वटा' },
      { id: 'wasteSegregationPercent', groupId: 'wst_collect', label: 'कुहिने / नकुहिने वर्गीकरण दर', type: 'number', unit: '%' },
      { id: 'regularCollectionWardsCount', groupId: 'wst_collect', label: 'नियमित संकलन क्षेत्र / वडा', type: 'number', unit: 'वडा' },
      { id: 'compostLandfillSitesCount', groupId: 'wst_process', label: 'कम्पोस्ट मल / प्रशोधन केन्द्र / ल्यान्डफिल साइट', type: 'number', unit: 'वटा' },
      { id: 'plasticReductionNote', groupId: 'wst_process', label: 'प्लास्टिक न्यूनीकरण र हरित स्वच्छता अभियान', type: 'textarea', placeholder: 'सचेतना र हरित वडा घोषणा प्रगति' },
      { id: 'wasteFeeCollectedRs', groupId: 'wst_finance', label: 'संकलित सरसफाइ सेवा शुल्क', type: 'number', unit: 'रु.' },
      ...makeSectorFinanceAndChallengesFields('wst_finance', 'wst_challenges', 'फोहोरमैला व्यवस्थापन'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Scale',
    indicatorGroups: JUDICIAL_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'casesRegistered', label: 'दर्ता भएका कुल विवाद संख्या (पुरानो)', type: 'number', unit: 'मुद्दा' },
      { id: 'casesResolvedByMediation', label: 'मेलमिलापबाट समाधान भएका (पुरानो)', type: 'number', unit: 'मुद्दा' },
      { id: 'mediationCentersActive', label: 'सक्रिय वडा मेलमिलाप केन्द्र (पुरानो)', type: 'number', unit: 'वडा' },
      { id: 'trainedMediators', label: 'सूचीकृत तालिमप्राप्त मेलमिलापकर्ता (पुरानो)', type: 'number', unit: 'जना' },
    ],
    fields: [
      { id: 'casesRegisteredTotal', groupId: 'jud_cases', label: 'दर्ता भएका कुल विवाद संख्या', type: 'number', unit: 'मुद्दा' },
      { id: 'casesResolvedByMediationCount', groupId: 'jud_cases', label: 'मेलमिलाप / फैसलाबाट समाधान भएका', type: 'number', unit: 'मुद्दा' },
      { id: 'mediationSuccessPercent', groupId: 'jud_cases', label: 'न्याय निरुपण सफलता दर (स्वतः गणना)', type: 'number', unit: '%', computed: true },
      { id: 'activeMediationCentersCount', groupId: 'jud_centers', label: 'सक्रिय वडा मेलमिलाप केन्द्र', type: 'number', unit: 'वडा' },
      { id: 'trainedMediatorsCount', groupId: 'jud_centers', label: 'सूचीकृत तालिमप्राप्त मेलमिलापकर्ता', type: 'number', unit: 'जना' },
      { id: 'legalAwarenessEventsCount', groupId: 'jud_centers', label: 'कानुनी साक्षरता तथा इजलास कार्यक्रम', type: 'number', unit: 'पटक' },
      ...makeSectorFinanceAndChallengesFields('jud_finance', 'jud_challenges', 'न्यायिक/कानुनी'),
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Landmark',
    indicatorGroups: FINANCE_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'allocatedBudgetRs', label: 'कुल विनियोजित बजेट (पुरानो)', type: 'number', unit: 'रु.' },
      { id: 'capitalExpPercent', label: 'पूँजीगत खर्च प्रगति (पुरानो)', type: 'number', unit: '%' },
      { id: 'internalRevenueCollected', label: 'संकलित आन्तरिक राजस्व (पुरानो)', type: 'number', unit: 'रु.' },
      { id: 'auditArrearReductionPct', label: 'बेरुजु फस्र्यौट प्रतिशत (पुरानो)', type: 'number', unit: '%' },
    ],
    fields: [
      { id: 'revenueTargetRs', groupId: 'fin_rev', label: 'आन्तरिक राजस्व लक्ष्य', type: 'number', unit: 'रु.' },
      { id: 'revenueCollectedRs', groupId: 'fin_rev', label: 'संकलित आन्तरिक राजस्व', type: 'number', unit: 'रु.' },
      { id: 'etaxUsersOrCount', groupId: 'fin_rev', label: 'e-Tax डिजिटल करदाता / कारोबार', type: 'number', unit: 'संख्या' },
      { id: 'budgetFederalOrProvince', groupId: 'fin_exp', label: 'सङ्घीय / प्रदेश अनुदान बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetInternalSource', groupId: 'fin_exp', label: 'आन्तरिक स्रोत बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetTotalAllocated', groupId: 'fin_exp', label: 'कुल विनियोजित बजेट (स्वतः गणना)', type: 'number', unit: 'रु.', computed: true },
      { id: 'budgetTotalExpenditure', groupId: 'fin_exp', label: 'कुल खर्च रकम', type: 'number', unit: 'रु.' },
      { id: 'financialProgressPercent', groupId: 'fin_exp', label: 'वित्तीय प्रगति (स्वतः गणना)', type: 'number', unit: '%', computed: true },
      { id: 'capitalProgressPercent', groupId: 'fin_exp', label: 'पूँजीगत खर्च प्रगति', type: 'number', unit: '%' },
      { id: 'auditArrearClearedPercent', groupId: 'fin_exp', label: 'महालेखा बेरुजु फस्र्यौट प्रतिशत', type: 'number', unit: '%' },
      { id: 'sectorChallengesNote', groupId: 'fin_audit', label: 'वित्तीय चुनौती तथा सुधार योजना', type: 'textarea', placeholder: 'बेरुजु न्यूनीकरण र राजस्व विस्तार उपाय' },
      { id: 'sectorBestPracticeTitle', groupId: 'fin_audit', label: 'असल अभ्यासको शीर्षक', type: 'text', placeholder: 'उदा: शून्य बेरुजु अभियान / e-Tax सुधार' },
      { id: 'sectorBestPracticeSummary', groupId: 'fin_audit', label: 'असल अभ्यास विवरण र प्रभाव', type: 'textarea', placeholder: 'प्राप्त पारदर्शिता र आय वृद्धि' },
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
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Globe',
    indicatorGroups: DIGITAL_GOV_INDICATOR_GROUPS,
    legacyFieldDefs: [
      { id: 'onlineServicesCount', label: 'डिजिटलाइज्ड सेवा संख्या (पुरानो)', type: 'number', unit: 'सेवा' },
      { id: 'grievancesResolvedPercent', label: 'नागरिक गुनासो फर्स्यौट दर (पुरानो)', type: 'number', unit: '%' },
      { id: 'socialAuditCount', label: 'सार्वजनिक सुनुवाइ / सामाजिक परीक्षण (पुरानो)', type: 'number', unit: 'पटक' },
      { id: 'citizenSatisfactionScore', label: 'नागरिक सन्तुष्टि सूचकाङ्क (पुरानो)', type: 'number', unit: '/१००' },
    ],
    fields: [
      { id: 'digitizedServicesCount', groupId: 'dgov_eservice', label: 'डिजिटलाइज्ड ई-सेवा संख्या', type: 'number', unit: 'सेवा' },
      { id: 'eofficeFilesProcessed', groupId: 'dgov_eservice', label: 'ई-अफिस / डिजिटल दर्ता-चलानी फाइल', type: 'number', unit: 'फाइल' },
      { id: 'rtiDisclosuresCount', groupId: 'dgov_rti', label: 'सूचनाको हक (RTI) स्वतः प्रकाशन', type: 'number', unit: 'पटक' },
      { id: 'publicHearingsCount', groupId: 'dgov_rti', label: 'सार्वजनिक सुनुवाइ / सामाजिक परीक्षण', type: 'number', unit: 'पटक' },
      { id: 'grievanceResolutionPercent', groupId: 'dgov_rti', label: 'नागरिक गुनासो फर्स्यौट दर', type: 'number', unit: '%' },
      { id: 'satisfactionIndexScore', groupId: 'dgov_rti', label: 'नागरिक सन्तुष्टि सूचकाङ्क', type: 'number', unit: '/१००' },
      ...makeSectorFinanceAndChallengesFields('dgov_finance', 'dgov_challenges', 'डिजिटल सुशासन'),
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
    desc: 'जनप्रतिनिधिले ५/१० वर्षे कार्यकालमा गरेका प्रतिबद्धता, नीतिगत सुधार, नवप्रवर्तन र नमुना असल अभ्यासहरू',
    color: '#264F8B',
    bgColor: '#F4F8FF',
    iconName: 'Award',
    indicatorGroups: TERM_SHOWCASE_INDICATOR_GROUPS,
    legacyFieldDefs: [
      {
        id: 'initiativeType',
        label: 'नवप्रवर्तन / कार्यको प्रकृति (पुरानो)',
        type: 'select',
        options: [
          { value: 'manifesto_flagship', label: '५ वर्षे घोषणापत्र / गौरवको आयोजना' },
          { value: 'policy_reform', label: 'नीतिगत / कानुनी तथा प्रणाली सुधार' },
          { value: 'service_innovation', label: 'डिजिटल / नागरिकमैत्री सेवा नवप्रवर्तन' },
          { value: 'social_transformation', label: 'सामाजिक-आर्थिक रूपान्तरण (Best Practice)' },
        ],
      },
      { id: 'manifestoTotalPledges', label: 'लक्ष्य / प्रतिबद्धता संख्या (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'manifestoCompletedPledges', label: 'पूरा भएका प्रतिबद्धता संख्या (पुरानो)', type: 'number', unit: 'वटा' },
      { id: 'costOrTimeSavingNote', label: 'बचत / कार्यक्षमता लाभ (पुरानो)', type: 'text' },
      { id: 'replicabilityNote', label: 'अन्य पालिकाले सिक्न सक्ने पक्ष (पुरानो)', type: 'text' },
    ],
    fields: [
      {
        id: 'termInitiativeType',
        groupId: 'term_pledges',
        label: 'नवप्रवर्तन / कार्यको प्रकृति',
        type: 'select',
        options: [
          { value: 'manifesto_flagship', label: 'घोषणापत्र / गौरवको आयोजना' },
          { value: 'policy_reform', label: 'नीतिगत / कानुनी तथा प्रणाली सुधार' },
          { value: 'service_innovation', label: 'डिजिटल / नागरिकमैत्री सेवा नवप्रवर्तन' },
          { value: 'social_transformation', label: 'सामाजिक-आर्थिक रूपान्तरण (Best Practice)' },
        ],
      },
      { id: 'manifestoTotalPledgesCount', groupId: 'term_pledges', label: 'लक्ष्य / प्रतिबद्धता संख्या', type: 'number', unit: 'वटा' },
      { id: 'manifestoCompletedPledgesCount', groupId: 'term_pledges', label: 'पूरा भएका प्रतिबद्धता संख्या', type: 'number', unit: 'वटा' },
      { id: 'pledgeCompletionPercent', groupId: 'term_pledges', label: 'प्रतिबद्धता पूर्ति दर (स्वतः गणना)', type: 'number', unit: '%', computed: true },
      { id: 'efficiencySavingSummary', groupId: 'term_reform', label: 'समय / लागत बचत तथा कार्यक्षमता लाभ', type: 'text', placeholder: 'उदा: सेवा समय ३ दिनबाट ३० मिनेटमा घट्यो' },
      { id: 'replicabilitySummary', groupId: 'term_reform', label: 'अन्य पालिकाले सिक्न सक्ने अनुकरणीय पक्ष', type: 'textarea', placeholder: 'नमुना अभ्यासको दिगोपना र अनुकरणीय पक्ष' },
      { id: 'budgetFederalOrProvince', groupId: 'term_finance', label: 'सङ्घीय / प्रदेश अनुदान बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetInternalSource', groupId: 'term_finance', label: 'पालिकाको आन्तरिक स्रोत बजेट', type: 'number', unit: 'रु.' },
      { id: 'budgetTotalAllocated', groupId: 'term_finance', label: 'कुल विनियोजित बजेट (स्वतः गणना)', type: 'number', unit: 'रु.', computed: true },
      { id: 'budgetTotalExpenditure', groupId: 'term_finance', label: 'कुल खर्च रकम', type: 'number', unit: 'रु.' },
      { id: 'financialProgressPercent', groupId: 'term_finance', label: 'वित्तीय प्रगति (स्वतः गणना)', type: 'number', unit: '%', computed: true },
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

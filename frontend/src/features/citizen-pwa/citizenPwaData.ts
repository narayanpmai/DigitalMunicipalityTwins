import { SIFARISH_TEMPLATES, type SifarishTemplate } from '../citizen-services/sifarishTemplates';

// --- Badapatra Service Interface ---
export interface BadapatraService {
  id: number;
  type: 'ward' | 'palika';
  category: string;
  title: string;
  price: string;
  serviceTime: string;
  provider: string;
  official: string;
  room: string;
  document: string;
  remarks?: string;
}

// Fallback embedded essential services
export const FALLBACK_SERVICES: BadapatraService[] = [
  {
    id: 1,
    type: 'ward',
    category: 'वडा कार्यालय',
    title: 'नागरिकता प्रमाणपत्रको लागि सिफारिस',
    price: 'रु. १०० (आर्थिक ऐन अनुसार)',
    serviceTime: 'प्रक्रिया पूरा भएमा सोही दिन',
    provider: 'सम्बन्धित वडा कार्यालय (वडा १-८)',
    official: 'वडा अध्यक्ष / वडा सचिव',
    room: 'वडा प्रशासन कक्ष',
    document: '१) जन्म दर्ता प्रमाणपत्र २) बाबु-आमाको नागरिकता प्रमाणपत्रको प्रतिलिपि ३) विवाह दर्ता (विवाहित महिलाको हकमा) ४) बसाइसराइ भए सोको प्रमाणपत्र ५) २ प्रति पासपोर्ट साइजको फोटो।',
    remarks: 'अनलाइन ई-सिफारिस मार्फत मोबाइलबाटै आवेदन दिन सकिन्छ।'
  },
  {
    id: 2,
    type: 'ward',
    category: 'वडा कार्यालय',
    title: 'पारिवारिक नाता प्रमाणित प्रमाणपत्र',
    price: 'रु. २००',
    serviceTime: 'सोही दिन',
    provider: 'सम्बन्धित वडा कार्यालय',
    official: 'वडा अध्यक्ष / वडा सचिव',
    room: 'वडा प्रशासन कक्ष',
    document: '१) निवेदकको नागरिकता २) परिवारका सदस्यहरूको नागरिकता वा जन्मदर्ता प्रतिलिपि ३) पासपोर्ट साइजको फोटो।',
    remarks: 'स्थलगत मुचुल्का पश्चात तत्काल प्रमाणित पत्र जारी हुन्छ।'
  },
  {
    id: 3,
    type: 'ward',
    category: 'वडा कार्यालय',
    title: 'जग्गाधनी दर्ता स्रेस्ता / घरबाटो प्रमाणित सिफारिस',
    price: 'रु. ३००',
    serviceTime: 'सोही दिन',
    provider: 'वडा कार्यालय',
    official: 'वडा अध्यक्ष / प्राविधिक सहायक',
    room: 'वडा प्रशासन कक्ष',
    document: '१) जग्गाधनी दर्ता प्रमाण पुर्जा (लालपुर्जा) २) चालु आ.व. को सम्पत्ति तथा मालपोत कर चुक्ता रसिद ३) नागरिकता प्रमाणपत्रको प्रतिलिपि।',
    remarks: 'बैंक कर्जा प्रयोजनका लागि उपयोगी।'
  },
  {
    id: 4,
    type: 'palika',
    category: 'राजस्व शाखा',
    title: 'एकीकृत सम्पत्ति कर तथा मालपोत कर संकलन',
    price: 'क्षेत्रफल र संरचना अनुसार',
    serviceTime: 'तत्काल अनलाइन',
    provider: 'राजस्व तथा आन्तरिक लेखा शाखा',
    official: 'राजस्व अधिकृत',
    room: 'कोठा नं. १०२ (राजस्व शाखा)',
    document: '१) लालपुर्जा प्रतिलिपि २) अघिल्लो वर्षको कर चुक्ता रसिद ३) नागरिकता प्रतिलिपि।',
    remarks: 'Fonepay QR, eSewa, Khalti, ConnectIPS बाट तत्काल भुक्तानी।'
  },
  {
    id: 5,
    type: 'palika',
    category: 'राजस्व शाखा',
    title: 'व्यवसाय दर्ता तथा नवीकरण प्रमाणपत्र',
    price: 'लगानी अनुसार रु. ५०० देखि ५,०००',
    serviceTime: 'सोही दिन',
    provider: 'गाउँपालिका राजस्व तथा उद्योग शाखा',
    official: 'राजस्व अधिकृत / उद्योग सहायक',
    room: 'कोठा नं. १०२ (राजस्व शाखा)',
    document: '१) व्यवसाय सञ्चालन दरखास्त फारम २) नागरिकता प्रतिलिपि ३) घरबहाल सम्झौता पत्र ४) वडा कार्यालयको सिफारिस।',
    remarks: 'क्युआर कोड सहितको डिजिटल व्यवसाय प्रमाणपत्र जारी गरिन्छ।'
  },
  {
    id: 6,
    type: 'palika',
    category: 'विपद् व्यवस्थापन शाखा',
    title: 'विपद् राहत तथा पुनर्निर्माण सहायता सिफारिस',
    price: 'निःशुल्क',
    serviceTime: 'स्थलगत मुचुल्का पश्चात तत्काल',
    provider: 'गाउँपालिका विपद् व्यवस्थापन सेल',
    official: 'विपद् अधिकृत / प्रमुख प्रशासकीय अधिकृत',
    room: 'आपतकालीन कार्यसञ्चालन केन्द्र (LEOC)',
    document: '१) प्रहरी मुचुल्का प्रतिवेदन २) वडा विपद् व्यवस्थापन समितिको मुचुल्का ३) नागरिकता र क्षति भएको तस्विर ४) बैंक खाता नम्बर।',
    remarks: 'बाढी, पहिरो तथा आगलागी पीडितका लागि प्राथमिकता सेवा।'
  }
];

export const matchServiceToTemplate = (serviceTitle: string, _category?: string): SifarishTemplate => {
  const t = serviceTitle.toLowerCase();
  if (t.includes('नागरिकता')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_citizenship') || SIFARISH_TEMPLATES[0];
  if (t.includes('नाता')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_relationship') || SIFARISH_TEMPLATES[0];
  if (t.includes('चार किल्ला') || t.includes('चारकिल्ला') || t.includes('घरबाटो'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_four_boundaries') || SIFARISH_TEMPLATES[0];
  if (t.includes('अविवाहित')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_unmarried') || SIFARISH_TEMPLATES[0];
  if (t.includes('विवाह')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_marriage') || SIFARISH_TEMPLATES[0];
  if (t.includes('विद्युत') || t.includes('बिजुली'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_electricity') || SIFARISH_TEMPLATES[0];
  if (t.includes('खानेपानी') || t.includes('धारा'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_water') || SIFARISH_TEMPLATES[0];
  if (t.includes('व्यवसाय')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_business') || SIFARISH_TEMPLATES[0];
  if (t.includes('विपन्न')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_deprivation') || SIFARISH_TEMPLATES[0];
  if (t.includes('नामसारी') || t.includes('हस्तान्तरण'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_land_transfer') || SIFARISH_TEMPLATES[0];
  if (t.includes('पेन्सन') || t.includes('जीवित'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_life_cert') || SIFARISH_TEMPLATES[0];
  if (t.includes('बसोबास')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_residency') || SIFARISH_TEMPLATES[0];
  if (t.includes('छात्रवृत्ति')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_scholarship') || SIFARISH_TEMPLATES[0];
  if (t.includes('धितो') || t.includes('बन्धकी'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_land_mortgage') || SIFARISH_TEMPLATES[0];
  if (t.includes('कित्ताकाट') || t.includes('अंशबन्डा'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_land_partition') || SIFARISH_TEMPLATES[0];
  if (t.includes('अपाङ्गता')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_disability') || SIFARISH_TEMPLATES[0];
  if (t.includes('ज्येष्ठ नागरिक'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_senior_citizen') || SIFARISH_TEMPLATES[0];
  if (t.includes('कर चुक्ता')) return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_tax_clearance') || SIFARISH_TEMPLATES[0];
  if (t.includes('राहत') || t.includes('विपद्'))
    return SIFARISH_TEMPLATES.find((x) => x.id === 'sif_disaster_relief') || SIFARISH_TEMPLATES[0];
  return SIFARISH_TEMPLATES[0];
};

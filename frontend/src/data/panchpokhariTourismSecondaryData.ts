// --- Five Sacred Lakes (पाँचपोखरीका ५ पवित्र कुण्डहरू) ---
export interface SacredLake {
  id: string;
  name: string;
  nameEn: string;
  altitudeMeters: number;
  depthMeters: number;
  areaRopani: number;
  waterColor: string;
  colorHex: string;
  deitySignificance: string;
  description: string;
  mythology: string;
  rituals: string;
  imageUrl: string;
  coordinates: { lat: number; lng: number };
}

export const FIVE_SACRED_LAKES: SacredLake[] = [
  {
    id: 'bhairav-kunda',
    name: '१. भैरव कुण्ड (Bhairav Kunda)',
    nameEn: 'Bhairav Lake (The Fierce Protector)',
    altitudeMeters: 4100,
    depthMeters: 32,
    areaRopani: 42,
    waterColor: 'गाढा गाजले नीलो (Deep Navy Blue)',
    colorHex: '#1e3a8a',
    deitySignificance: 'भगवान शिवको उग्र एवं संहारक भैरव स्वरूप',
    description: 'पाँचपोखरीका पाँच कुण्डहरूमध्ये सबैभन्दा विशाल, गहिरो र मुख्य कुण्ड हो। यसको पानी गाढा निलो र रहस्यमयी देखिन्छ। वरिपरि काला चट्टानी पहाडहरू र जुगल हिमालको प्रतिविम्ब यस कुण्डमा झल्किन्छ।',
    mythology: 'समुन्द्र मन्थनबाट निस्किएको कालकूट विष सेवन गरेपछि घाँटीको जलन शान्त पार्न महादेवले त्रिशूल प्रहार गरी जल निकालेको र यहाँ ध्यानलीन भएको पौराणिक मान्यता छ।',
    rituals: 'भैरव कुण्डको तटमा रहेको शिव मन्दिरमा जनैपूर्णिमाका दिन विशेष पूजाअर्चना गरिन्छ। धामीझाँक्रीहरूले यहाँ विशेष अनुष्ठान गरी शक्ति जगाउने परम्परा छ।',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=700&q=80',
    coordinates: { lat: 28.0425, lng: 85.7140 }
  },
  {
    id: 'saraswati-kunda',
    name: '२. सरस्वती कुण्ड (Saraswati Kunda)',
    nameEn: 'Saraswati Lake (The Lake of Wisdom)',
    altitudeMeters: 4095,
    depthMeters: 18,
    areaRopani: 26,
    waterColor: 'कञ्चन स्फटिक सेतो/पारदर्शी (Crystal Clear White)',
    colorHex: '#38bdf8',
    deitySignificance: 'विद्या, बुद्धि, वाणी र संगीतकी देवी माँ सरस्वती',
    description: 'भैरव कुण्डको नजिकै रहेको यो कुण्ड अत्यन्त शान्त र कञ्चन छ। पानी यति सफा छ कि पिंधका ढुङ्गाहरू स्पष्ट देखिन्छन्। यसलाई पवित्र ज्ञानको मुहान मानिन्छ।',
    mythology: 'यस कुण्डको जल आचमन गर्नाले बुद्धि, वाणी र वाकसिद्धि प्राप्त हुने जनविश्वास छ। लामा गुरुहरूले साधना अघि यस कुण्डको जल अभिषेक गर्ने गर्दछन्।',
    rituals: 'विद्यार्थी तथा साधकहरूले कलम, कापी र रुद्राक्ष यस कुण्डको जलमा छोएर संकल्प लिने गर्दछन्।',
    imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=700&q=80',
    coordinates: { lat: 28.0435, lng: 85.7130 }
  },
  {
    id: 'surya-kunda',
    name: '३. सूर्य कुण्ड (Surya Kunda)',
    nameEn: 'Surya Lake (The Lake of Radiance)',
    altitudeMeters: 4110,
    depthMeters: 24,
    areaRopani: 31,
    waterColor: 'सुनौलो चम्किलो (Golden Reflected)',
    colorHex: '#eab308',
    deitySignificance: 'प्रत्यक्ष देवता भगवान सूर्य नारायण',
    description: 'बिहानीपख जुगल हिमालबाट झुल्कने सूर्यको पहिलो सुनौलो किरण सिधै यस कुण्डमा ठोकिँदा कुण्डको पानी सुन जस्तै चम्किन्छ। यो दृश्य हेर्न बिहानै पदयात्रीहरू भेला हुन्छन्।',
    mythology: 'भगवान सूर्यले यस स्थानमा उर्जा संकलन गरी हिमालयको हिउँ पगाल्न र जगतलाई जीवन प्रदान गर्न प्रार्थना गरेको जनविश्वास छ।',
    rituals: 'बिहानी सूर्योदयको समयमा सूर्यलाई अर्घ्य दिने र कुण्डको दर्शन गर्ने परम्परा छ। यसले आँखाको ज्योति र शरीरमा तेज बढाउने विश्वास गरिन्छ।',
    imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=700&q=80',
    coordinates: { lat: 28.0445, lng: 85.7155 }
  },
  {
    id: 'ganesh-kunda',
    name: '४. गणेश कुण्ड (Ganesh Kunda)',
    nameEn: 'Ganesh Lake (The Remover of Obstacles)',
    altitudeMeters: 4085,
    depthMeters: 15,
    areaRopani: 22,
    waterColor: 'हल्का हरियो/फिरोजा (Turquoise Emerald)',
    colorHex: '#0d9488',
    deitySignificance: 'विघ्नहर्ता प्रथम पूज्य भगवान श्री गणेश',
    description: 'यस कुण्डको एकातर्फको प्राकृतिक चट्टानको बनावट भगवान गणेशको सुँड र कान जस्तो देखिने अनौठो प्राकृतिक आकृति रहेको छ। पानी हरियो फिरोजा रङ्गको छ।',
    mythology: 'कुनै पनि शुभ यात्रा वा कार्य सुरु गर्नु अघि विघ्न-बाधा नआओस् भनी देवताहरूले यहाँ गणेशजीको आव्हान गरेको किंवदन्ती छ।',
    rituals: 'पाँचपोखरी पुग्ने भक्तजनहरूले सबैभन्दा पहिले गणेश कुण्डको दर्शन गरी यात्राको पूर्णताको कामना गर्दछन्। लड्डु र फलफूल चढाउने गरिन्छ।',
    imageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=700&q=80',
    coordinates: { lat: 28.0410, lng: 85.7125 }
  },
  {
    id: 'tara-kunda',
    name: '५. तारा कुण्ड (Tara Kunda)',
    nameEn: 'Tara Lake (The Goddess of Compassion)',
    altitudeMeters: 4090,
    depthMeters: 12,
    areaRopani: 19,
    waterColor: 'आकाशीय नीलो (Sky Cerulean Blue)',
    colorHex: '#0284c7',
    deitySignificance: 'करुणा र मुक्तिकी प्रतीक देवी आर्य तारा (Jetsun Dolma)',
    description: 'बौद्ध धर्मावलम्बीहरूका लागि अत्यन्त पावन कुण्ड। यसलाई हरित तारा (Green Tara) र श्वेत तारा (White Tara) को करुणाको प्रतीक मानिन्छ। यसको वरपर सधैँ शान्ति र आनन्दको अनुभूति हुन्छ।',
    mythology: 'बोदिसत्व अवलोकितेश्वरको आँसुबाट तारा देवीको उत्पत्ति भई यहाँका प्राणीहरूको दु:ख निवारण गर्न वास गरेको बौद्ध दर्शनको मान्यता छ।',
    rituals: 'कुण्ड वरिपरि बौद्ध ध्वजा (लुङदार) टाँगिने र "ॐ तारे तुत्तारे तुरे सोहा" मन्त्र जप गर्दै परिक्रमा गर्ने गरिन्छ।',
    imageUrl: 'https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?w=700&q=80',
    coordinates: { lat: 28.0418, lng: 85.7160 }
  }
];

// --- Live Mountain Weather Stations ---
export interface WeatherStation {
  id: string;
  name: string;
  altitudeMeters: number;
  tempCurrent: string;
  tempRange: string;
  weatherCondition: string;
  windSpeed: string;
  windChill: string;
  barometricPressure: string;
  oxygenLevel: string;
  amsRiskLevel: 'उच्च (High Risk)' | 'मध्यम (Moderate)' | 'न्यून (Safe)';
  clothingAdvice: string;
  updatedAt: string;
}

export const MOUNTAIN_WEATHER_STATIONS: WeatherStation[] = [
  {
    id: 'panchpokhari-base',
    name: 'पाँचपोखरी कुण्ड तथा बेस क्याम्प',
    altitudeMeters: 4100,
    tempCurrent: '३°C',
    tempRange: '-४°C देखि ९°C',
    weatherCondition: 'सफा / पारिलो घाम',
    windSpeed: '१८ कि.मि./घण्टा (उ.पू.)',
    windChill: '-२°C',
    barometricPressure: '६१२ hPa',
    oxygenLevel: '६१% (समुद्र सतहको तुलनामा)',
    amsRiskLevel: 'उच्च (High Risk)',
    clothingAdvice: 'थर्मल इनर, डाउन ज्याकेट, विन्डप्रुफ ट्राउजर, स्लिपिङ ब्याग, ऊनी टोपी र पञ्जा अनिवार्य।',
    updatedAt: 'आज बिहान ७:०० बजे (Live Sensor)'
  },
  {
    id: 'aama-yangri-summit',
    name: 'आमा याङ्ग्री कुलदेवी पिक शिखर',
    altitudeMeters: 3771,
    tempCurrent: '६°C',
    tempRange: '०°C देखि १२°C',
    weatherCondition: 'आंशिक बदली / सफा हिमाल',
    windSpeed: '२२ कि.मि./घण्टा (पश्चिमी हावा)',
    windChill: '२°C',
    barometricPressure: '६३८ hPa',
    oxygenLevel: '६५%',
    amsRiskLevel: 'मध्यम (Moderate)',
    clothingAdvice: 'विन्डचिटर ज्याकेट, ट्रेकिङ बुट, पोलाराइज्ड सनग्लास, वाटरप्रुफ टोपी।',
    updatedAt: 'आज बिहान ७:३० बजे'
  },
  {
    id: 'bhotang-base',
    name: 'भोताङ प्रवेशद्वार तथा तिपेनी बेस',
    altitudeMeters: 2100,
    tempCurrent: '१६°C',
    tempRange: '११°C देखि २२°C',
    weatherCondition: 'सुहाउँदो पारिलो घाम',
    windSpeed: '८ कि.मि./घण्टा',
    windChill: '१६°C',
    barometricPressure: '७८५ hPa',
    oxygenLevel: '८२%',
    amsRiskLevel: 'न्यून (Safe)',
    clothingAdvice: 'सामान्य ट्रेकिङ टी-सर्ट, हलुका ज्याकेट, आरामदायी जुत्ता।',
    updatedAt: 'आज बिहान ८:०० बजे'
  }
];

// --- 12 Months Trekking Calendar ---
export interface MonthSeason {
  nepaliMonth: string;
  englishMonth: string;
  seasonName: string;
  suitabilityScore: number;
  statusBadge: string;
  temperature: string;
  highlights: string;
  precautions: string;
}

export const SEASONAL_TREK_CALENDAR: MonthSeason[] = [
  {
    nepaliMonth: 'वैशाख',
    englishMonth: 'Mid Apr - Mid May',
    seasonName: 'वसन्त (Spring)',
    suitabilityScore: 5,
    statusBadge: 'सर्वोत्कृष्ट (Best)',
    temperature: '५° देखि १५°C',
    highlights: 'लालीगुराँस ढकमक्क फुल्ने, हिमाल छर्लङ्ग देखिने, न्यानो पदयात्रा।',
    precautions: 'दिउँसो हल्का बादल लाग्न सक्छ, सनस्क्रीन र पानी पर्याप्त बोक्नुहोस्।'
  },
  {
    nepaliMonth: 'जेठ',
    englishMonth: 'Mid May - Mid Jun',
    seasonName: 'ग्रीष्म (Summer)',
    suitabilityScore: 4,
    statusBadge: 'उत्कृष्ट (Good)',
    temperature: '८° देखि १८°C',
    highlights: 'लामो दिन, उच्च खर्कहरूमा चौंरी चराउने मौसम, हरियाली वातावरण।',
    precautions: 'महिनाको अन्त्यतिर पूर्व-मनसुन वर्षा हुन सक्छ, रेनकोट साथमा राख्नुहोस्।'
  },
  {
    nepaliMonth: 'असार',
    englishMonth: 'Mid Jun - Mid Jul',
    seasonName: 'वर्षा (Monsoon)',
    suitabilityScore: 2,
    statusBadge: 'वर्षा / सतर्कता',
    temperature: '१०° देखि १७°C',
    highlights: 'झरनाहरू उर्लने, उच्च लेकमा विभिन्न रङ्गीन हिमाली फूलहरू फुल्ने।',
    precautions: 'चिप्लो बाटो, जुका (Leeches) को उच्च जोखिम, पहिरो सतर्कता अनिवार्य।'
  },
  {
    nepaliMonth: 'साउन',
    englishMonth: 'Mid Jul - Mid Aug',
    seasonName: 'वर्षा (Monsoon)',
    suitabilityScore: 2,
    statusBadge: 'वर्षा / सतर्कता',
    temperature: '९° देखि १६°C',
    highlights: 'धार्मिक रुपमा शिव आराधना महिना, साउन पूर्णिमा जनैपूर्णिमा मेलाको तयारी।',
    precautions: 'नदी खोलामा बाढी, बाटोमा पहिरो, वाटरप्रुफ बन्दोबस्ती अनिवार्य।'
  },
  {
    nepaliMonth: 'भदौ',
    englishMonth: 'Mid Aug - Mid Sep',
    seasonName: 'शरद पूर्व (Post Monsoon)',
    suitabilityScore: 5,
    statusBadge: 'सर्वोत्कृष्ट (Best)',
    temperature: '६° देखि १५°C',
    highlights: 'पाँचपोखरीको महान् जनैपूर्णिमा मेला, हजारौँ धामीझाँक्री र तीर्थयात्रीको उत्सव।',
    precautions: 'मेलामा भीडभाड हुने हुँदा धर्मशाला र क्याम्पिङ व्यवस्था अग्रिम मिलाउनुहोस्।'
  },
  {
    nepaliMonth: 'असोज',
    englishMonth: 'Mid Sep - Mid Oct',
    seasonName: 'शरद (Autumn Peak)',
    suitabilityScore: 5,
    statusBadge: 'सर्वोत्कृष्ट (Best)',
    temperature: '४° देखि १३°C',
    highlights: 'वर्षकै सबैभन्दा सफा नीलो आकाश, जुगल र लाङटाङको स्वर्णिम पानोरामा।',
    precautions: 'राति चिसो बढ्ने हुँदा डाउन ज्याकेट र न्यानो लुगा तयार राख्नुहोस्।'
  },
  {
    nepaliMonth: 'कात्तिक',
    englishMonth: 'Mid Oct - Mid Nov',
    seasonName: 'शरद (Late Autumn)',
    suitabilityScore: 5,
    statusBadge: 'सर्वोत्कृष्ट (Best)',
    temperature: '२° देखि १०°C',
    highlights: 'उत्कृष्ट फोटोग्राफी मौसम, स्थिर हावापानी, चाडपर्वको उल्लास।',
    precautions: 'बिहान र बेलुकी तापक्रम शून्य नजिक झर्न सक्छ।'
  },
  {
    nepaliMonth: 'मंसिर',
    englishMonth: 'Mid Nov - Mid Dec',
    seasonName: 'हेमन्त (Pre-Winter)',
    suitabilityScore: 4,
    statusBadge: 'उत्कृष्ट (Good)',
    temperature: '-२° देखि ८°C',
    highlights: 'सफा हिउँको पहिलो तह, शान्त पदमार्ग, काठमाडौं नजिकै हिउँ हेर्न मिल्ने।',
    precautions: 'उच्च लेकमा टी-हाउस बन्द हुन थाल्ने हुँदा बन्दोबस्ती यकिन गरेर मात्र जानुहोस्।'
  },
  {
    nepaliMonth: 'पुस',
    englishMonth: 'Mid Dec - Mid Jan',
    seasonName: 'शिशिर (Winter)',
    suitabilityScore: 3,
    statusBadge: 'मध्यम / चिसो',
    temperature: '-८° देखि ३°C',
    highlights: 'पाँचपोखरीका कुण्डहरू पूर्ण हिउँले जम्ने (Frozen Lakes), असाधारण स्नो दृश्य।',
    precautions: 'कडा जाडो, हिउँमा चिप्लिने जोखिम (क्र्याम्पोन/लौरी आवश्यक), अनुभवी गाइड अनिवार्य।'
  },
  {
    nepaliMonth: 'माघ',
    englishMonth: 'Mid Jan - Mid Feb',
    seasonName: 'शिशिर (Peak Winter)',
    suitabilityScore: 3,
    statusBadge: 'मध्यम / चिसो',
    temperature: '-१०° देखि २°C',
    highlights: 'हिउँका थुप्राहरू, सोनम ल्होसार ह्योल्मो सांस्कृतिक महोत्सव गाउँहरूमा।',
    precautions: '४,००० मिटरमा भारी हिमपात भएमा बाटो अवरुद्ध हुन सक्छ।'
  },
  {
    nepaliMonth: 'फागुन',
    englishMonth: 'Mid Feb - Mid Mar',
    seasonName: 'वसन्त पूर्व (Early Spring)',
    suitabilityScore: 4,
    statusBadge: 'उत्कृष्ट (Good)',
    temperature: '०° देखि १०°C',
    highlights: 'हिउँ पग्लिन सुरु हुने, तल्लो भेगमा गुराँसका कोपिलाहरू लाग्ने।',
    precautions: 'बिहानीपख हिउँ जमेको बाटोमा सतर्कता अपनाउनुहोस्।'
  },
  {
    nepaliMonth: 'चैत',
    englishMonth: 'Mid Mar - Mid Apr',
    seasonName: 'वसन्त (Spring Bloom)',
    suitabilityScore: 5,
    statusBadge: 'सर्वोत्कृष्ट (Best)',
    temperature: '३° देखि १३°C',
    highlights: 'रातो, सेतो र गुलाबी गुराँसले डाँडाहरू राताम्मे हुने, आमा याङ्ग्री पूजा।',
    precautions: 'हावा चल्न सक्छ, विन्डप्रुफ कपडा आवश्यक।'
  }
];

// --- Registered Homestays & Lodges Directory ---
export interface HomestayItem {
  id: string;
  name: string;
  type: 'homestay' | 'hotel';
  wardNo: number;
  village: string;
  operatorName: string;
  phone: string;
  roomsCount: number;
  bedsCount: number;
  ratePerPerson: string;
  specialDishes: string[];
  amenities: string[];
  rating: number;
  imageUrl: string;
}

export const REGISTERED_HOMESTAYS: HomestayItem[] = [
  {
    id: 'hs-bhotang-1',
    name: 'भोताङ ड्रागन सामुदायिक होमस्टे नं. १',
    type: 'homestay',
    wardNo: 3,
    village: 'भोताङ',
    operatorName: 'दावा दावा शेर्पा',
    phone: '९८४१५२६३७४',
    roomsCount: 6,
    bedsCount: 16,
    ratePerPerson: 'रु १,२०० (कोठा + साँझको खाना + खाजा)',
    specialDishes: ['तामाङ फापरको ढिँडो', 'अर्गानिक सिस्नोको सुप', 'लोकल कुखुराको झोल', 'किवी वाइन'],
    amenities: ['तातो पानी (Solar)', 'NTC 4G WiFi', 'चार्जिङ सुविधा', 'स्थानीय गाइड समन्वय'],
    rating: 4.8,
    imageUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600&q=80'
  },
  {
    id: 'hs-bhotang-2',
    name: 'याङ्ग्री भ्याली इको होमस्टे',
    type: 'homestay',
    wardNo: 3,
    village: 'भोताङ',
    operatorName: 'निमा तामाङ',
    phone: '९८६०९८७६५४',
    roomsCount: 5,
    bedsCount: 12,
    ratePerPerson: 'रु १,१५०',
    specialDishes: ['रातो आलुको दम', 'गुन्द्रुक-भटमास', 'मकैको च्याँख्ला', 'हिमाली मह'],
    amenities: ['तातो पानी', 'क्याम्पफायर थलो', 'पार्किङ', 'प्राङ्गारिक तरकारी'],
    rating: 4.7,
    imageUrl: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=600&q=80'
  },
  {
    id: 'hs-tarkegyang-1',
    name: 'तार्केघ्याङ ह्योल्मो हेरिटेज होमस्टे',
    type: 'homestay',
    wardNo: 1,
    village: 'तार्केघ्याङ',
    operatorName: 'कर्मा छेवाङ ह्योल्मो',
    phone: '९८५१०२३४५६',
    roomsCount: 8,
    bedsCount: 22,
    ratePerPerson: 'रु १,५०० (ह्योल्मो सांस्कृतिक प्याकेज)',
    specialDishes: ['ह्योल्मो स्याम्बाक (परम्परागत रोटी)', 'तेन्दु (नुडल्स सुप)', 'चौंरीको शुद्ध घिउ', 'छुर्पीको तरकारी'],
    amenities: ['गुम्बा दृश्य रुम', 'परम्परागत काष्ठकला', 'ह्योल्मो सांस्कृतिक नाच', 'WiFi'],
    rating: 4.9,
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80'
  },
  {
    id: 'hs-tarkegyang-2',
    name: 'आमा याङ्ग्री पिक भ्यु लज एण्ड होमस्टे',
    type: 'homestay',
    wardNo: 2,
    village: 'तार्केघ्याङ / मेलम्चीघ्याङ',
    operatorName: 'पेम्बा दोर्जे लामा',
    phone: '९८४९०१२३४५',
    roomsCount: 6,
    bedsCount: 15,
    ratePerPerson: 'रु १,४००',
    specialDishes: ['सुक्खा मासु र फापर', 'तिब्बती नुनिलो चिया (सुज्या)', 'चौंरीको दही', 'जौको सातु'],
    amenities: ['३६०° हिम-दृश्य छत', 'अक्सिजन सिलिन्डर', 'ट्रेकिङ पोल भाडामा', 'तातो पानी'],
    rating: 4.8,
    imageUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80'
  },
  {
    id: 'hs-manekharka-1',
    name: 'मानेखर्क तामाङ सांस्कृतिक होमस्टे',
    type: 'homestay',
    wardNo: 4,
    village: 'मानेखर्क',
    operatorName: 'सानुकान्छा तामाङ',
    phone: '९८४३४५६७८९',
    roomsCount: 5,
    bedsCount: 14,
    ratePerPerson: 'रु १,१००',
    specialDishes: ['कोदोको ढिँडो', 'अर्गानिक रायोको साग', 'सिस्नो सुप', 'तामाङ सेलरोटी'],
    amenities: ['डम्फु नाच प्रस्तुति', 'तामाङ वेशभूषा फोटो सेसन', 'WiFi', 'तातो पानी'],
    rating: 4.7,
    imageUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&q=80'
  },
  {
    id: 'hs-chhimti-1',
    name: 'छिम्ती झरना इको क्याम्प एण्ड होमस्टे',
    type: 'homestay',
    wardNo: 3,
    village: 'छिम्ती',
    operatorName: 'ल्हाक्पा रिन्जी शेर्पा',
    phone: '९८६११२२३३४',
    roomsCount: 4,
    bedsCount: 10,
    ratePerPerson: 'रु १,१५० (टेन्ट क्याम्पिङ रु ९००)',
    specialDishes: ['पहाडी खोलाको ताजा असला माछा', 'किवी अचार', 'ढिँडो र सिस्नो', 'गुन्द्रुक'],
    amenities: ['झरना छेउ टेन्ट क्याम्पिङ', 'क्याम्पफायर', 'लोकल गाइड', 'सौर्य बत्ती'],
    rating: 4.8,
    imageUrl: 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?w=600&q=80'
  },
  {
    id: 'hs-gunsa-1',
    name: 'गुन्सा सौर्य हरियाली होमस्टे',
    type: 'homestay',
    wardNo: 5,
    village: 'गुन्सा',
    operatorName: 'विष्णु माया श्रेष्ठ',
    phone: '९८५११३३४४५',
    roomsCount: 5,
    bedsCount: 12,
    ratePerPerson: 'रु १,०५०',
    specialDishes: ['नेवारी खाजा सेट', 'ताजा घ्यू र आलु', 'फापरको रोटी', 'अर्गानिक मह'],
    amenities: ['चिया बगान अवलोकन', 'शान्त वातावरण', 'WiFi', 'तातो पानी'],
    rating: 4.6,
    imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80'
  },
  {
    id: 'hs-tipeni-1',
    name: 'इन्द्रावती भ्याली लज एण्ड रिसोर्ट',
    type: 'hotel',
    wardNo: 6,
    village: 'तिपेनी बजार',
    operatorName: 'राजकुमार दाहाल',
    phone: '९८५१२२३३४४',
    roomsCount: 12,
    bedsCount: 28,
    ratePerPerson: 'रु १,६०० (अट्याच बाथरुम)',
    specialDishes: ['ताजा ट्राउट माछा रोस्ट', 'लोकल खसीको मासु', 'दालभात तरकारी', 'चिसो पेय पदार्थ'],
    amenities: ['अट्याच बाथरुम', 'चौबीसै घण्टा वाइफाइ', 'विशाल पार्किङ', 'नदी किनार दृश्य'],
    rating: 4.7,
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&q=80'
  }
];

// Cultural Heritage Data
export const CULTURAL_HERITAGES = [
  {
    id: 'heritage-1',
    title: 'तार्केघ्याङ ऐतिहासिक गुम्बा (Tarkegyang Monastery)',
    type: 'ऐतिहासिक गुम्बा',
    wardNo: 1,
    altitude: '२,६०० मी.',
    description: 'ह्योल्मो क्षेत्रकै सबैभन्दा पुरानो र प्रमुख बौद्ध गुम्बा। यो बुद्ध धर्मको ञिङ्मा परम्परासँग सम्बन्धित छ र यहाँ सयौँ वर्ष पुराना थाङ्का चित्र, बुद्धमूर्ति तथा प्राचीन हस्तलिखित पाण्डुलिपिहरू संरक्षित छन्।',
    festival: 'सोनम ल्होसार, बुद्ध जयन्ती, मणि डुम्डु',
    imageUrl: 'https://images.unsplash.com/photo-1605640840605-14ac1855827b?w=600&q=80',
    tags: ['प्राचीन पाण्डुलिपि', 'ञिङ्मा सम्प्रदाय', 'काष्ठकला', 'ह्योल्मो केन्द्र']
  },
  {
    id: 'heritage-2',
    title: 'आमा याङ्ग्री कुलदेवी छोर्तेन (Protectress Chorten)',
    type: 'पवित्र शक्तिपीठ / छोर्तेन',
    wardNo: 2,
    altitude: '३,७७१ मी.',
    description: 'ह्योल्मो जातिकी संरक्षक देवी आमा याङ्ग्रीको वासस्थान मानिने शिखर। यहाँ स्थापित विशाल छोर्तेन र बौद्ध ध्वजाहरूले सम्पूर्ण उपत्यकाको सुख, शान्ति र समृद्धिको रक्षा गर्ने जनविश्वास छ।',
    festival: 'चैत्र पूर्णिमा विशेष पूजा, लामा पूजा',
    imageUrl: 'https://images.unsplash.com/photo-1526772662000-3f88f10405ff?w=600&q=80',
    tags: ['कुलदेवी पीठ', '३६०° हिमालयन भ्यु', 'शान्ति ध्वजा', 'तपस्या स्थल']
  },
  {
    id: 'heritage-3',
    title: 'गुरु पद्मसम्भव (गुरु रिन्पोछे) ध्यान गुफा',
    type: 'पवित्र साधना गुफा',
    wardNo: 3,
    altitude: '२,८०० मी.',
    description: 'आठौँ शताब्दीमा तिब्बत प्रस्थान गर्ने क्रममा महान तान्त्रिक गुरु पद्मसंभवले यहाँ गुप्त रूपमा लामो समय ध्यान तथा साधना गर्नुभएको विश्वास गरिन्छ। यो गुफा ह्योल्मो बेयुल (Beyul) को अभिन्न अङ्ग हो।',
    festival: 'गुरु रिन्पोछे त्सेचु (दशमी तिथि)',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&q=80',
    tags: ['बेयुल गुप्त उपत्यका', 'ध्यान साधना', 'पदचिन्ह', 'तान्त्रिक इतिहास']
  },
  {
    id: 'heritage-4',
    title: 'पाँचपोखरीका ५ पवित्र कुण्डहरू (Five Sacred Lakes)',
    type: 'धार्मिक हिमताल संगम',
    wardNo: 3,
    altitude: '४,१०० मी.',
    description: 'भैरव कुण्ड, सरस्वती कुण्ड, सूर्य कुण्ड, गणेश कुण्ड, र तारा कुण्ड गरी ५ वटा प्राकृतिक हिमकुण्डहरूको अलौकिक संगम। जनैपूर्णिमा मेलामा यहाँ स्नान गर्नाले पाप नष्ट भई मनोकांक्षा पूरा हुने विश्वास छ।',
    festival: 'जनैपूर्णिमा मेला (भाद्र शुक्ल पूर्णिमा)',
    imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=700&q=80',
    tags: ['५ कुण्ड', 'शिव मन्दिर', 'धामीझाँक्री नाच', 'जनैपूर्णिमा']
  }
];

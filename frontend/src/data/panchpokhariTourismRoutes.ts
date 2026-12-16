// --- Types for Trekking & Cultural Route Twin ---
export interface RouteStage {
  id: string;
  stageNo: number;
  title: string;
  altitudeMeters: number;
  elevationGain: string;
  distanceKm: number;
  durationHours: string;
  terrainType: string;
  waterSupply: string;
  networkStatus: 'ntc_4g' | 'ntc_weak' | 'ncell_4g' | 'no_network';
  accommodation: string;
  caution: string;
  highlights: string[];
  lat: number;
  lng: number;
  wardNo: number;
}

export interface TrekRoute {
  id: string;
  name: string;
  subtitle: string;
  maxAltitude: number;
  durationDays: number;
  difficulty: 'moderate' | 'challenging' | 'easy';
  bestSeason: string;
  description: string;
  stages: RouteStage[];
}

// 1. Panchpokhari Sacred Lakes Trek (Classical Circuit)
export const PANCHPOKHARI_ROUTE: TrekRoute = {
  id: 'panchpokhari-circuit',
  name: 'पवित्र पाँचपोखरी तीर्थ पदमार्ग (Panchpokhari Sacred Trek)',
  subtitle: 'विश्वकै नवौँ उच्च स्थानको पवित्र कुण्ड तथा जुगल हिमाल काखको ५ दिने शास्त्रीय यात्रा',
  maxAltitude: 4100,
  durationDays: 5,
  difficulty: 'challenging',
  bestSeason: 'भदौ - कात्तिक (शरद) तथा चैत - जेठ (वसन्त)',
  description: 'सिन्धुपाल्चोकको उत्तरी सीमानामा अवस्थित पाँचपोखरी (४,१०० मी.) हिन्दु तथा बौद्ध धर्मावलम्बीहरूको परम पवित्र तीर्थस्थल हो। जनैपूर्णिमा मेलामा यहाँ हजारौँ भक्तजन र धामीझाँक्रीहरूको भव्य जमघट हुन्छ।',
  stages: [
    {
      id: 'stage-1',
      stageNo: 1,
      title: 'काठमाडौं -> मेलम्चीपुल -> भोताङ (प्रवेशद्वार)',
      altitudeMeters: 2100,
      elevationGain: '+७०० मी. (सवारी/पैदल)',
      distanceKm: 65,
      durationHours: 'जिप ४-५ घण्टा, पैदल १ घण्टा',
      terrainType: 'पक्की/ग्राभेल सडक, हरियाली पहाड, तामाङ र शेर्पा बस्ती',
      waterSupply: 'प्रशस्त (पाइपलाइन तथा मूलको पानी)',
      networkStatus: 'ntc_4g',
      accommodation: 'भोताङ सामुदायिक होमस्टे तथा स्थानीय होटल (२५+ बेड)',
      caution: 'भोताङबाट माथि गाडी चल्दैन, यहाँबाट सम्पूर्ण आवश्यक बन्दोबस्तीका सामान र औषधि रुजु गर्नुहोस्।',
      highlights: ['भोताङ ड्रागन गुफा', 'किवी तथा रातो आलु खेती', 'सामुदायिक ह्योल्मो स्वागत'],
      lat: 27.9790,
      lng: 85.6580,
      wardNo: 3,
    },
    {
      id: 'stage-2',
      stageNo: 2,
      title: 'भोताङ -> छिमिटि झरना -> देउराली',
      altitudeMeters: 2200,
      elevationGain: '+१०० मी. (नदी किनार हुँदै उकालो)',
      distanceKm: 7.5,
      durationHours: '३.५ - ४ घण्टा',
      terrainType: 'घना सल्ला तथा गुराँसको जङ्गल, छिमिटि खोला, झोलुङ्गे पुल',
      waterSupply: 'छिमिटि झरना तथा मूलको पानी (उमालेर पिउने)',
      networkStatus: 'ntc_weak',
      accommodation: 'छिमिटि टी-हाउस तथा टेन्ट क्याम्पिङ स्थल',
      caution: 'वर्षायाममा बाटो चिप्लो हुन सक्छ, लौरी (Trekking pole) प्रयोग गर्नुहोस्।',
      highlights: ['छिमिटि प्राकृतिक झरना', 'क्याम्पिङ ग्राउन्ड', 'जङ्गली पन्छी र वनस्पति'],
      lat: 27.9810,
      lng: 85.6620,
      wardNo: 3,
    },
    {
      id: 'stage-3',
      stageNo: 3,
      title: 'देउराली -> नोस्यामपाटी (लेक सुरु विन्दु)',
      altitudeMeters: 3300,
      elevationGain: '+१,१०० मी. (ठाडो उकालो)',
      distanceKm: 9.0,
      durationHours: '५ - ६ घण्टा',
      terrainType: 'अल्पाइन बुट्यान, गुराँसको फेद, हावा चल्ने डाँडा',
      waterSupply: 'मुहानको पानी (नोस्यामपाटी नजिक सीमित)',
      networkStatus: 'ntc_weak',
      accommodation: 'सिजनल टी-हाउस शेल्टर तथा सामुदायिक पाटी',
      caution: '⚠️ ३,००० मिटर पार भएपछि लेक लाग्ने (AMS) जोखिम हुन्छ। छिटो नहिँड्नुहोस्, प्रशस्त पानी (४ लिटर) पिउनुहोस्।',
      highlights: ['लाङटाङ र जुगल हिमश्रृङ्खलाको पहिलो दृश्य', 'चौंरी खर्क', 'बादलभन्दा माथिको दृश्य'],
      lat: 28.0080,
      lng: 85.6850,
      wardNo: 3,
    },
    {
      id: 'stage-4',
      stageNo: 4,
      title: 'नोस्यामपाटी -> लौरीविनायक',
      altitudeMeters: 3700,
      elevationGain: '+४०० मी. (ढुङ्गेनी सिँढी र रिज ट्रेक)',
      distanceKm: 5.2,
      durationHours: '३ - ४ घण्टा',
      terrainType: 'रूखविहीन अल्पाइन रिज, ढुङ्गेनी ठाडो उकालो, धार्मिक लौरी थलो',
      waterSupply: 'सीमित (बोकेर लैजान सिफारिस)',
      networkStatus: 'ntc_weak',
      accommodation: 'तीर्थयात्री पाटी / सिजनल टिन शेल्टर',
      caution: 'हावाको चाप न्यून हुन्छ। टाउको दुख्ने वा वाकवाकी लागेमा आराम गर्नुहोस्, अक्सिजन सतर्कता अपनाउनुहोस्।',
      highlights: ['धार्मिक लौरी विसाउने पवित्र थलो', 'सूर्योदय दर्शन', 'अद्भूत हिम दृश्य'],
      lat: 28.0260,
      lng: 85.7010,
      wardNo: 3,
    },
    {
      id: 'stage-5',
      stageNo: 5,
      title: 'लौरीविनायक -> पवित्र पाँचपोखरी कुण्ड (अन्तिम गन्तव्य)',
      altitudeMeters: 4100,
      elevationGain: '+४०० मी.',
      distanceKm: 4.0,
      durationHours: '२.५ - ३ घण्टा',
      terrainType: 'उच्च हिमाली हिउँद/चट्टानी उपत्यका, ५ वटा पवित्र कुण्डको बेसिन',
      waterSupply: 'पवित्र कुण्ड (धार्मिक मर्यादा अनुसार पिउन योग्य, नुहाउन/फोहोर गर्न निषेध)',
      networkStatus: 'ntc_weak',
      accommodation: 'धर्मशाला, स्थानीय सिजनल लज तथा क्याम्पिङ',
      caution: 'राति अत्यधिक चिसो (-५° देखि -१०°C)। डाउन ज्याकेट, स्लिपिङ ब्याग अनिवार्य। पोखरीमा खुट्टा हाल्न वा फोहोर गर्न पूर्ण निषेध।',
      highlights: ['५ पवित्र कुण्ड (भैरव, सरस्वती, सूर्य, गणेश, तारा)', 'भगवान शिव मन्दिर', 'जुगल हिमालको काख'],
      lat: 28.0425,
      lng: 85.7140,
      wardNo: 3,
    }
  ]
};

// 2. Aama Yangri Peak Trek
export const AAMA_YANGRI_ROUTE: TrekRoute = {
  id: 'aama-yangri-peak',
  name: 'आमा याङ्ग्री पिक तथा ह्योल्मो सांस्कृतिक पदमार्ग (Aama Yangri Peak)',
  subtitle: 'ह्योल्मो कुलदेवी शिखर (३,७७१ मी.), ऐतिहासिक तार्केघ्याङ गुम्बा र ३६०° हिम-पानोरामा',
  maxAltitude: 3771,
  durationDays: 3,
  difficulty: 'moderate',
  bestSeason: 'असोज - मंसिर तथा फागुन - जेठ',
  description: 'ह्योल्मो जातिकी संरक्षक देवीको रूपमा पुजिने आमा याङ्ग्री पिक काठमाडौं उपत्यका नजिकैको उत्कृष्ट ३६० डिग्री भ्यु-पोइन्ट हो। यहाँबाट जुगल, गणेश, लाङटाङ र दोर्जे लाक्पा हिमाल आँखै अगाडि देखिन्छन्।',
  stages: [
    {
      id: 'ay-stage-1',
      stageNo: 1,
      title: 'काठमाडौं -> मेलम्चीघ्याङ / तार्केघ्याङ',
      altitudeMeters: 2600,
      elevationGain: '+१,२०० मी. (सवारी/पैदल)',
      distanceKm: 75,
      durationHours: 'सवारी ५-६ घण्टा',
      terrainType: 'पहाडी सडक, ह्योल्मो शेर्पा गाउँ, पुराना काष्ठकला घरहरू',
      waterSupply: 'प्रशस्त (गाउँको मूल र पाइपलाइन)',
      networkStatus: 'ntc_4g',
      accommodation: 'तार्केघ्याङ ह्योल्मो पारिवारिक होमस्टे (१५+ घर)',
      caution: 'ह्योल्मो संस्कृति र परम्परागत शिष्टाचारको सम्मान गर्नुहोस्।',
      highlights: ['सयौँ वर्ष पुरानो तार्केघ्याङ गुम्बा', 'ह्योल्मो मौलिक खाना (स्याम्बाक, तेन्दु)', 'माने र छोर्तेन'],
      lat: 28.0120,
      lng: 85.6940,
      wardNo: 1,
    },
    {
      id: 'ay-stage-2',
      stageNo: 2,
      title: 'तार्केघ्याङ -> झाँक्री डाँडा / चौंरी खर्क',
      altitudeMeters: 3100,
      elevationGain: '+५०० मी. (उकालो पदमार्ग)',
      distanceKm: 4.8,
      durationHours: '२.५ - ३ घण्टा',
      terrainType: 'बाक्लो लालीगुराँस, धुपी र सल्लाको जङ्गल, काठे गोठहरू',
      waterSupply: 'बाटोको मूल धारा',
      networkStatus: 'ntc_4g',
      accommodation: 'सिजनल गोठ तथा चिया पसल (दिवा विश्राम)',
      caution: 'जङ्गली बाटोमा एक्लै नहिँड्नुहोस्, बाटो स्पष्ट चिह्न पछ्याउनुहोस्।',
      highlights: ['गुराँसको फुल (वसन्तमा)', 'कस्तुरी मृग र डाँफे विचरण क्षेत्र', 'चौंरी पालन'],
      lat: 28.0090,
      lng: 85.6880,
      wardNo: 2,
    },
    {
      id: 'ay-stage-3',
      stageNo: 3,
      title: 'झाँक्री डाँडा -> आमा याङ्ग्री पिक (३,७७१ मी.)',
      altitudeMeters: 3771,
      elevationGain: '+६७१ मी. (अन्तिम उकालो)',
      distanceKm: 3.8,
      durationHours: '२ - २.५ घण्टा',
      terrainType: 'रिज ट्रेक, हावा चल्ने चट्टानी चुचुरो, बौद्ध लुङदार (शान्ति ध्वजा)',
      waterSupply: 'चुचुरोमा पानी छैन (बोकेर लैजान अनिवार्य)',
      networkStatus: 'ntc_4g',
      accommodation: 'डे-हाइक (दिउँसो तार्केघ्याङ वा मेलम्चीघ्याङ फर्किने)',
      caution: 'शिखरमा तीव्र हावा चल्छ। विन्डप्रुफ ज्याकेट, टोपी र चश्मा अनिवार्य।',
      highlights: ['आमा याङ्ग्री कुलदेवी छोर्तेन', '३६०° जुगल, गणेश र लाङटाङ हिमश्रृङ्खला', 'सूर्योदयको स्वर्णिम दृश्य'],
      lat: 28.0062,
      lng: 85.6795,
      wardNo: 2,
    }
  ]
};

// 3. Tipeni - Chhimti - Manekharka Cultural Circuit (NEW 3rd Route)
export const TIPENI_CHHIMTI_ROUTE: TrekRoute = {
  id: 'tipeni-chhimti-circuit',
  name: 'तिपेनी–छिम्ती–मानेखर्क सम्पदा पदमार्ग (Cultural Circuit)',
  subtitle: 'मेलम्ची नदी किनार, हरियाली चिया/किवी बगान, तामाङ र ह्योल्मो मौलिक बस्ती तथा छिम्ती झरनाको ४ दिने यात्रा',
  maxAltitude: 2200,
  durationDays: 4,
  difficulty: 'easy',
  bestSeason: 'वर्षैभरी (विशेषगरी असोज - वैशाख)',
  description: 'पाँचपोखरीको तल्लो तथा मध्य पहाडी भूभाग समेटिएको यो पदमार्ग स्थानीय संस्कृति, कृषि पर्यटन, झरना र सामुदायिक होमस्टे अनुभवका लागि उत्कृष्ट छ। यो पदयात्रा जुनसुकै उमेर समूहका पदयात्रीहरूका लागि सुरक्षित र सहज छ।',
  stages: [
    {
      id: 'tc-stage-1',
      stageNo: 1,
      title: 'काठमाडौं -> मेलम्ची -> तिपेनी बजार',
      altitudeMeters: 1200,
      elevationGain: '+४०० मी. (सवारी)',
      distanceKm: 52,
      durationHours: 'सवारी ३.५ - ४ घण्टा',
      terrainType: 'कालोपत्रे/ग्राभेल सडक, मेलम्ची र इन्द्रावती नदी किनार, बजार बस्ती',
      waterSupply: 'प्रशस्त (होटल तथा बजार)',
      networkStatus: 'ntc_4g',
      accommodation: 'तिपेनी स्थानीय लज तथा होटलहरू (४०+ बेड)',
      caution: 'मेलम्ची–तिपेनी सडक खण्डमा वर्षायाममा सामान्य हिलो र पहिरो सतर्कता राख्नुहोस्।',
      highlights: ['इन्द्रावती नदी संगम', 'तिपेनी बजार चहलपहल', 'स्थानीय ताजा ट्राउट माछा'],
      lat: 27.9150,
      lng: 85.6020,
      wardNo: 6,
    },
    {
      id: 'tc-stage-2',
      stageNo: 2,
      title: 'तिपेनी -> थाङपालधाप -> मानेखर्क तामाङ सम्पदा',
      altitudeMeters: 1850,
      elevationGain: '+६५० मी. (पदमार्ग तथा ग्रामीण सडक)',
      distanceKm: 9.2,
      durationHours: '३.५ - ४ घण्टा',
      terrainType: 'पहाडी सिँढी बाटो, परम्परागत ढुङ्गाका घरहरू, तामाङ बस्ती, खेतबारी',
      waterSupply: 'सामुदायिक धारा तथा मूलको पानी',
      networkStatus: 'ntc_4g',
      accommodation: 'मानेखर्क सामुदायिक होमस्टे (१०+ घर, ३५ बेड)',
      caution: 'उकालो बाटोमा बिस्तारै हिँड्नुहोस्, स्थानीय सांस्कृतिक परम्पराको सम्मान गर्नुहोस्।',
      highlights: ['मानेखर्क ऐतिहासिक तामाङ बस्ती', 'परम्परागत बौद्ध माने र छोर्तेन', 'अर्गानिक तामाङ खाना'],
      lat: 27.9480,
      lng: 85.6240,
      wardNo: 4,
    },
    {
      id: 'tc-stage-3',
      stageNo: 3,
      title: 'मानेखर्क -> छिम्ती प्राकृतिक झरना तथा क्याम्पिङ',
      altitudeMeters: 2200,
      elevationGain: '+३५० मी.',
      distanceKm: 6.8,
      durationHours: '३ घण्टा',
      terrainType: 'घना पाइन र गुराँसको जङ्गल, छिम्ती खोला कोरिडोर, ढुङ्गेनी गोरेटो',
      waterSupply: 'कञ्चन पहाडी झरनाको पानी (उमालेर पिउन योग्य)',
      networkStatus: 'ntc_weak',
      accommodation: 'छिम्ती इको टी-हाउस तथा क्याम्पिङ साइट',
      caution: 'झरना नजिक ढुङ्गा चिप्लो हुन सक्छ, पौडी खेल्दा गहिरो दहमा सतर्क रहनुहोस्।',
      highlights: ['१००+ मिटर अग्लो छिम्ती झरना', 'टेन्ट क्याम्पिङ र क्याम्पफायर', 'नदी किनार पदयात्रा'],
      lat: 27.9750,
      lng: 85.6540,
      wardNo: 3,
    },
    {
      id: 'tc-stage-4',
      stageNo: 4,
      title: 'छिम्ती -> भोताङ ड्रागन गुफा तथा किवी बगान -> काठमाडौं फिर्ता',
      altitudeMeters: 2100,
      elevationGain: '-१०० मी. (ओरालो/समतल)',
      distanceKm: 4.5,
      durationHours: '२ घण्टा पैदल + सवारी ५ घण्टा',
      terrainType: 'कृषि भूभाग, किवी बगान, तामाङ-ह्योल्मो बस्ती',
      waterSupply: 'प्रशस्त',
      networkStatus: 'ntc_4g',
      accommodation: 'भोताङ होमस्टे / काठमाडौं फिर्ता',
      caution: 'भोताङबाट काठमाडौंका लागि बिहान र दिउँसो छुट्ने नियमित जिप/बसको समय तालिका अग्रिम बुझ्नुहोस्।',
      highlights: ['ड्रागन गुफा अवलोकन', 'किवी फल टिप्ने अनुभव', 'स्थानीय कृषि कोसेली खरिद'],
      lat: 27.9790,
      lng: 85.6580,
      wardNo: 3,
    }
  ]
};

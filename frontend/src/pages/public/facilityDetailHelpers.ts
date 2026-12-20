export const formatNepaliBudget = (amount: number): string => {
  if (!amount || amount <= 0) return '—';
  if (amount >= 10000000) {
    const crore = (amount / 10000000).toFixed(2).replace(/\.00$/, '');
    return `रु. ${crore} करोड`;
  }
  if (amount >= 100000) {
    const lakh = (amount / 100000).toFixed(2).replace(/\.00$/, '');
    return `रु. ${lakh} लाख`;
  }
  return `रु. ${Math.round(amount).toLocaleString('en-IN')}`;
};

export const toNp = (val: string | number | undefined | null): string => {
  if (val === undefined || val === null || val === '') return '—';
  return String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)]);
};

export const getBaselineProfile = (
  rawId: string,
  forcedType?: string,
  tenantInfo?: { isPanchpokhari: boolean; palikaName: string; email?: string; phone?: string; lat?: number; lng?: number }
): any => {
  const facilityId = rawId || '37';
  const isKatari = facilityId === '37' || facilityId.toLowerCase() === 'sch014' || facilityId.toLowerCase() === 'sch-37';
  const facilityType = forcedType || (
    isKatari || facilityId.startsWith('s_') ? 'school' :
    facilityId.startsWith('h_') ? 'health_post' :
    facilityId.startsWith('w_') ? 'ward_office' :
    facilityId.startsWith('t_') ? 'viewpoint' : 'school'
  );

  const isPanchpokhari = tenantInfo?.isPanchpokhari ?? true;
  const palikaName = isKatari
    ? 'कटारी नगरपालिका, उदयपुर'
    : (tenantInfo?.palikaName || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका, सिन्धुपाल्चोक' : 'स्थानीय तह'));

  // 1. KATARI REFERENCE SCHOOL 37
  if (isKatari) {
    return {
      id: '37',
      name: 'मदरल्याण्ड तालिमुल कुरान कटारी',
      nameEn: 'Motherland Talimul Quran Katari',
      code: 'SCH014',
      type: 'school',
      categoryNepali: 'सामुदायिक विद्यालय (१-१०)',
      wardNo: 3,
      municipality: 'कटारी नगरपालिका, उदयपुर',
      establishedDate: '२०६२ साल',
      lat: 26.963459,
      lng: 86.368172,
      contact: '035-450123',
      email: 'info.motherland@katarimun.gov.np',
      website: 'https://katarimun.deeyosoft.com/schools/37',
      slogan: 'ज्ञान, अनुशासन, चरित्र निर्माण र प्रविधिमैत्री शिक्षा हाम्रो प्रतिबद्धता',
      aboutSchool: {
        schoolOverview: 'मदरल्याण्ड तालिमुल कुरान कटारी, कटारी नगरपालिका–३, उदयपुरमा अवस्थित एक उत्कृष्ट सामुदायिक विद्यालय हो। यस विद्यालयमा कक्षा बालविकास (ECED) देखि कक्षा १० सम्म आधुनिक, समावेशी तथा प्रविधिमैत्री वातावरणमा पठनपाठन हुँदै आएको छ।',
        vision: 'विद्यालयको भिजन (Vision): गुणस्तरीय, समावेशी, प्रविधिमैत्री तथा जीवनोपयोगी शिक्षा प्रदान गरी अनुशासित, दक्ष, राष्ट्रप्रेमी र प्रतिस्पर्धी नागरिक उत्पादन गर्ने।',
        mission: 'विद्यालयको मिसन (Mission): विद्यार्थी केन्द्रित, गुणस्तरीय तथा समावेशी शिक्षण–सिकाइ सुनिश्चित गर्ने, शिक्षकहरूको पेसागत क्षमता विकास गर्ने र समुदायसँगको सहकार्यलाई मजबुत बनाउने।',
        objectives: [
          '१. विद्यार्थीहरूको सिकाइ उपलब्धि कम्तीमा ८५% पुर्याउने।',
          '२. आधुनिक सूचना तथा सञ्चार प्रविधि (ICT) को माध्यमबाट कक्षाकोठा शिक्षण प्रभावकारी बनाउने।',
          '३. लैंगिक समानता, बालमैत्री वातावरण तथा समावेशी शिक्षा पद्धति प्रवर्धन गर्ने।',
          '४. अतिरिक्त क्रियाकलाप, खेलकुद तथा नैतिक शिक्षामा विद्यार्थीहरूलाई अग्रसर गराउने।',
          '५. शतप्रतिशत विद्यार्थीहरूको वार्षिक निरन्तरता तथा शून्य ड्रपआउट दर कायम गर्ने।'
        ],
        principalName: 'मोहम्मद नुरुल हुदा',
        principalMessage: 'हाम्रो विद्यालयले बालबालिकाको सर्वाङ्गीण विकासका लागि सैद्धान्तिक ज्ञानसँगै व्यावहारिक सीप र प्रविधिमैत्री शिक्षामा विशेष जोड दिँदै आएको छ।',
        smcPresident: 'हाजी अब्दुल रज्जाक',
        schoolAddress: 'कटारी नगरपालिका–३, उदयपुर, कोशी प्रदेश, नेपाल'
      },
      kpis: {
        totalStudents: 385,
        maleStudents: 184,
        femaleStudents: 201,
        totalTeachers: 18,
        totalClassrooms: 16,
        totalBuildings: 3,
        overallScore: 84.5,
        gradeClassification: 'उत्कृष्ट (६५ देखि ९० भन्दा कम अंक)',
        gradeColor: '#2563eb'
      },
      infrastructure: {
        hasIctLab: true,
        ictComputersCount: 24,
        hasLibrary: true,
        libraryBooksCount: 1450,
        hasScienceLab: true,
        hasDrinkingWater: true,
        hasElectricity: true,
        hasSolarBackup: true,
        hasPlayground: true,
        hasCompoundWall: true,
        totalToilets: 8,
        girlsSeparateToilet: true
      },
      academics: {
        academicYear: '२०८१',
        classes: [
          { grade: 'बालविकास (ECED)', boys: 18, girls: 22, total: 40 },
          { grade: 'कक्षा १', boys: 16, girls: 19, total: 35 },
          { grade: 'कक्षा २', boys: 17, girls: 18, total: 35 },
          { grade: 'कक्षा ३', boys: 19, girls: 20, total: 39 },
          { grade: 'कक्षा ४', boys: 18, girls: 21, total: 39 },
          { grade: 'कक्षा ५', boys: 20, girls: 18, total: 38 },
          { grade: 'कक्षा ६', boys: 19, girls: 21, total: 40 },
          { grade: 'कक्षा ७', boys: 18, girls: 22, total: 40 },
          { grade: 'कक्षा ८', boys: 20, girls: 20, total: 40 },
          { grade: 'कक्षा ९', boys: 15, girls: 22, total: 37 },
          { grade: 'कक्षा १० (SEE)', boys: 16, girls: 20, total: 36 }
        ],
        passRatePercentage: 94.2,
        scholarshipStudentsCount: 68
      },
      teachers: [
        { name: 'मोहम्मद नुरुल हुदा', role: 'प्रधानाध्यापक', qualification: 'एम.एड. (शिक्षा प्रशासन)', type: 'स्थायी' },
        { name: 'रमेश कुमार श्रेष्ठ', role: 'मा.वि. शिक्षक (गणित)', qualification: 'एम.एससी. (गणित)', type: 'स्थायी' },
        { name: 'सुनिता अधिकारी', role: 'मा.वि. शिक्षिका (अंग्रेजी)', qualification: 'एम.ए. (अंग्रेजी)', type: 'राहत' },
        { name: 'दिनेश कुमार चौधरी', role: 'मा.वि. शिक्षक (विज्ञान)', qualification: 'बी.एससी. बी.एड.', type: 'स्थायी' },
        { name: 'अञ्जना तामाङ', role: 'प्रा.वि. शिक्षिका', qualification: 'बी.एड.', type: 'पालिका अनुदान' },
        { name: 'फातिमा खातुन', role: 'बालविकास सहजकर्ता (ECED)', qualification: '+२ (शिक्षा)', type: 'स्थानीय स्रोत' }
      ],
      assessment: {
        academicYear: '२०८१',
        currentScore: 84.5,
        targetScore: 90.0,
        progressPercentage: 84.5,
        classification: 'उत्कृष्ट',
        scale: [
          { level: 'सर्वोकृष्ट', range: '९० वा सो भन्दा बढी अंक', color: '#10b981' },
          { level: 'उत्कृष्ट', range: '६५ देखि ९० भन्दा कम अंक', color: '#3b82f6', current: true },
          { level: 'मध्यम', range: '५० देखि ६५ भन्दा कम अंक', color: '#f59e0b' },
          { level: 'कमजोर', range: '३५ देखि ५० भन्दा कम अंक', color: '#f97316' },
          { level: 'अति कमजोर', range: '३५ भन्दा कम अंक', color: '#ef4444' }
        ],
        indicators: [
          { sn: 1, title: 'संस्थागत व्यवस्थापन तथा सुशासन', fullMarks: 20, obtainedMarks: 17.5, percentage: 87.5, classification: 'उत्कृष्ट' },
          { sn: 2, title: 'भौतिक पूर्वाधार तथा शैक्षिक वातावरण', fullMarks: 20, obtainedMarks: 16.0, percentage: 80.0, classification: 'उत्कृष्ट' },
          { sn: 3, title: 'शिक्षण सिकाइ, पाठ्यक्रम तथा प्रविधि', fullMarks: 25, obtainedMarks: 21.0, percentage: 84.0, classification: 'उत्कृष्ट' },
          { sn: 4, title: 'विद्यार्थी सिकाइ उपलब्धि तथा परीक्षा नतिजा', fullMarks: 25, obtainedMarks: 21.5, percentage: 86.0, classification: 'उत्कृष्ट' },
          { sn: 5, title: 'समावेशिता, सहभागिता तथा समुदाय सम्बन्ध', fullMarks: 10, obtainedMarks: 8.5, percentage: 85.0, classification: 'उत्कृष्ट' }
        ]
      }
    };
  }

  // 2. HEALTH POST / HOSPITAL
  if (facilityType === 'health_post') {
    if (!isPanchpokhari) {
      return {
        id: facilityId,
        name: 'आधारभूत स्वास्थ्य सेवा केन्द्र',
        code: facilityId.toUpperCase(),
        type: 'health_post',
        categoryNepali: 'स्वास्थ्य संस्था',
        wardNo: 1,
        municipality: palikaName,
        lat: tenantInfo?.lat || 27.7172,
        lng: tenantInfo?.lng || 85.324,
        contact: '—',
        email: tenantInfo?.email || '',
        slogan: 'सुलभ, गुणस्तरीय र भरपर्दो आधारभूत स्वास्थ्य सेवा',
        aboutHealth: {
          overview: `${palikaName} अन्तर्गतको स्वास्थ्य सेवा केन्द्र।`,
          address: palikaName,
        },
        kpis: { totalBeds: 0, dailyOpdAvg: 0, totalStaff: 0, hasAmbulance: false },
        services: [],
        infrastructure: {},
        staffList: [],
        medicineStock: { availableCount: 0, criticalStockList: [] },
      };
    }
    return {
      id: facilityId,
      name: facilityId === 'h_01' ? 'पाँचपोखरी आधारभूत अस्पताल (१५ शय्या)' : 'थाङपालधाप स्वास्थ्य चौकी',
      code: 'HP-06-001',
      type: 'health_post',
      categoryNepali: 'आधारभूत अस्पताल (१५ शय्या)',
      wardNo: 6,
      municipality: palikaName,
      establishedDate: '२०४६ साल',
      lat: 27.9423,
      lng: 85.5941,
      contact: tenantInfo?.phone || '९७४९३२६६०६',
      email: 'health@panchpokharimun.gov.np',
      slogan: 'सुलभ, गुणस्तरीय र चौबीसै घण्टा भरपर्दो आधारभूत स्वास्थ्य सेवा',
      aboutHealth: {
        overview: 'पाँचपोखरी आधारभूत अस्पताल सिन्धुपाल्चोकको पाँचपोखरी थाङपाल गाउँपालिकामा अवस्थित मुख्य १५ शय्याको अस्पताल हो। यहाँ दैनिक बाह्य बिरामी सेवा (OPD), २४ सै घण्टा आकस्मिक तथा सुरक्षित प्रसूति सेवा (Birthing Center), निःशुल्क औषधि वितरण तथा नियमित खोप सेवा प्रदान गरिन्छ।',
        vision: 'स्वस्थ, सचेत र दीर्घायु नागरिक—समुदायमै सर्वसुलभ आधारभूत स्वास्थ्य सेवाको ग्यारेन्टी।',
        mission: 'गुणस्तरीय प्राथमिक स्वास्थ्य सेवा, सुरक्षित मातृत्व, बाल स्वास्थ्य तथा सर्ने/नसर्ने रोगहरूको रोकथाम र नियन्त्रणलाई प्रभावकारी बनाउने।',
        hfomcPresident: 'वडा अध्यक्ष (वडा नं. ६)',
        inchargeName: 'डा. सन्तोष शर्मा (मेडिकल अधिकृत)',
        address: 'वडा नं. ६, पाँचपोखरी थाङपाल गाउँपालिका, सिन्धुपाल्चोक'
      },
      kpis: {
        totalBeds: 15,
        dailyOpdAvg: 75,
        totalStaff: 14,
        hasAmbulance: true,
        ambulanceContact: '९८५११००११२ (२४/७ सेवा)',
        institutionalDeliveryRate: 94.5,
        fullImmunizationRate: 98.8
      },
      services: [
        { name: 'दैनिक ओपीडी (OPD) सेवा', description: 'सामान्य चिकित्सा, परामर्श तथा उपचार (बिहान १० देखि ५ बजेसम्म)' },
        { name: '२४ घण्टे सुरक्षित प्रसूति सेवा (Birthing Center)', description: 'दक्ष प्रसूतिकर्मी (SBA) द्वारा निःशुल्क डेलिभरी तथा न्यानो झोला वितरण' },
        { name: 'आकस्मिक प्राथमिक उपचार (Emergency)', description: 'दुर्घटना, घाउचोट, प्राथमिक शल्यक्रिया तथा अक्सिजन सेवा' },
        { name: 'निःशुल्क अत्यावश्यक औषधि वितरण', description: 'नेपाल सरकारले तोकेका ९८ प्रकारका औषधिहरूको निःशुल्क वितरण' },
        { name: 'नियमित खोप तथा पोषण क्लिनिक', description: 'बालबालिका तथा गर्भवती महिलाहरूका लागि मासिक खोप तथा वृद्धि अनुगमन' },
        { name: 'ल्याब परीक्षण सेवा', description: 'रक्त समूह, सुगर, हेमोग्लोबिन, पिसाब, एचआईभी, मलेरिया तथा गर्भ जाँच' }
      ],
      infrastructure: {
        hasIndoorWard: true,
        totalBeds: 15,
        hasBirthingCenter: true,
        hasColdChain: true,
        coldChainType: 'Solar ILR (आइस-लाइन्ड रेफ्रिजरेटर)',
        hasDrinkingWater: true,
        hasAutoclave: true,
        hasGeneratorBackup: true
      },
      staffList: [
        { name: 'डा. सन्तोष शर्मा', designation: 'मेडिकल अधिकृत', qualification: 'एम.बी.बी.एस.' },
        { name: 'एच.ए. प्रकाश तामाङ', designation: 'सिनियर एच.ए.', qualification: 'बी.पी.एच. / एच.ए.' },
        { name: 'सुनिता लामा', designation: 'सिनियर अनमी (SBA)', qualification: 'अनमी (प्रसूतिकर्मी)' },
        { name: 'रमेश पौडेल', designation: 'अहेव (AHW)', qualification: 'सी.एम.ए.' },
        { name: 'संगीता दङ्गाल', designation: 'ल्याब असिस्टेन्ट', qualification: 'ल्याब प्राविधिक' },
        { name: 'महिला स्वास्थ्य स्वयंसेविका सञ्जाल', designation: '९ जना FCHV', qualification: 'समुदाय परिचालन' }
      ],
      medicineStock: {
        availableCount: 98,
        criticalStockList: ['Paracetamol', 'Amoxicillin', 'Metronidazole', 'Cetirizine', 'ORS / Zinc', 'Iron Folic Acid', 'Antacid', 'Oxytocin']
      }
    };
  }

  // 3. WARD OFFICE
  if (facilityType === 'ward_office') {
    const numMatch = facilityId.match(/(\d+)/);
    const wardNum = numMatch ? (Number(numMatch[1]) || 1) : 1;
    if (!isPanchpokhari) {
      return {
        id: facilityId,
        name: `वडा नं. ${wardNum} कार्यालय`,
        code: `WARD-${wardNum}`,
        type: 'ward_office',
        categoryNepali: 'वडा कार्यालय',
        wardNo: wardNum,
        municipality: palikaName,
        lat: tenantInfo?.lat || 27.7172,
        lng: tenantInfo?.lng || 85.324,
        contact: '—',
        email: tenantInfo?.email || '',
        slogan: 'सुशासन, पारदर्शिता र नागरिक सेवा',
        aboutWard: {
          overview: `वडा नं. ${wardNum} कार्यालय (${palikaName})।`,
          boundaries: {},
          mainSettlements: [],
          chairpersonName: 'वडा अध्यक्ष',
          secretaryName: 'वडा सचिव',
          address: `वडा नं. ${wardNum}, ${palikaName}`,
        },
        kpis: {},
        representatives: [],
        citizenCharter: [],
        developmentProjects: [],
        demographics: { literacyRate: 0, ethnicDistribution: [] },
      };
    }
    return {
      id: facilityId,
      name: `वडा नं. ${wardNum} कार्यालय`,
      code: `WARD-${String(wardNum).padStart(2, '0')}`,
      type: 'ward_office',
      categoryNepali: 'वडा कार्यालय',
      wardNo: wardNum,
      municipality: palikaName,
      establishedDate: '२०७३ साल',
      lat: tenantInfo?.lat || 27.9736,
      lng: tenantInfo?.lng || 85.6425,
      contact: '',
      email: tenantInfo?.email || (isPanchpokhari ? `ward${wardNum}@panchpokharimun.gov.np` : ''),
      slogan: 'सुशासन, पारदर्शिता, जनसहभागिता र समृद्ध वडा निर्माण',
      aboutWard: {
        overview: `वडा नं. ${wardNum} कार्यालय ${palikaName}को स्थानीय प्रशासनिक इकाई हो।`,
        boundaries: {},
        mainSettlements: [],
        areaSqKm: 0,
        chairpersonName: '',
        secretaryName: '',
        address: `वडा नं. ${wardNum} कार्यालय, ${palikaName}`
      },
      kpis: {
        totalPopulation: 0,
        totalHouseholds: 0,
        annualBudget: 'रु. १ करोड २५ लाख',
        activeProjectsCount: 18,
        completedProjectsPercentage: 82.5
      },
      representatives: [
        { name: 'श्रीमान् वडा अध्यक्ष', designation: 'वडा अध्यक्ष', contact: '९८५११००००४' },
        { name: 'सुश्री महिला वडा सदस्य', designation: 'महिला वडा सदस्य', contact: '९८४१०००००१' },
        { name: 'सुश्री दलित महिला सदस्य', designation: 'दलित महिला सदस्य', contact: '९८४१०००००२' },
        { name: 'श्री खुला वडा सदस्य (१)', designation: 'खुला वडा सदस्य', contact: '९८४१०००००३' },
        { name: 'श्री खुला वडा सदस्य (२)', designation: 'खुला वडा सदस्य', contact: '९८४१०००००४' },
        { name: 'श्री वडा सचिव', designation: 'वडा सचिव (प्रशासनिक प्रमुख)', contact: '९८४१५५००११' }
      ],
      citizenCharter: [
        { service: 'जन्म, मृत्यु, विवाह, बसाइँसराइ दर्ता', timeline: 'तत्काल / सोही दिन', fee: 'निःशुल्क (३५ दिनभित्र)', docs: 'अस्पताल प्रमाण, नागरिकता' },
        { service: 'घरबाटो, बिजुली, खानेपानी सिफारिस', timeline: '१ दिन', fee: 'तोकिएबमोजिम', docs: 'लालपुर्जा, तिरो तिरेको रसिद' },
        { service: 'सामाजिक सुरक्षा भत्ता दर्ता तथा नवीकरण', timeline: 'तत्काल', fee: 'निःशुल्क', docs: 'नागरिकता, परिचयपत्र' },
        { service: 'नागरिकता प्रमाणपत्रको सिफारिस', timeline: '१ दिन', fee: 'रु. १००', docs: 'बाबु/आमाको नागरिकता, जन्मदर्ता' }
      ],
      developmentProjects: [
        { name: 'वडास्तरीय सडक स्तरोन्नति तथा ढलान', budget: 'रु. ३५ लाख', progress: '८५% सम्पन्न' },
        { name: 'एक घर एक धारा खानेपानी आयोजना', budget: 'रु. २५ लाख', progress: '९०% सम्पन्न' },
        { name: 'सामुदायिक भवन तथा विपद् आश्रयस्थल', budget: 'रु. २० लाख', progress: '७०% सम्पन्न' },
        { name: 'कृषि तथा पशुपालन अनुदान कार्यक्रम', budget: 'रु. १५ लाख', progress: '१००% सम्पन्न' }
      ],
      demographics: {
        literacyRate: 76.4,
        ethnicDistribution: [
          { group: 'तामाङ / ह्योल्मो', percentage: 62 },
          { group: 'क्षेत्री / ब्राह्मण', percentage: 22 },
          { group: 'दलित', percentage: 11 },
          { group: 'अन्य', percentage: 5 }
        ]
      }
    };
  }

  // 4. TOURISM LANDMARK
  if (!isPanchpokhari) {
    return {
      id: facilityId,
      name: 'स्थानीय पर्यटकीय तथा सम्पदा स्थल',
      code: facilityId.toUpperCase(),
      type: 'viewpoint',
      categoryNepali: 'पर्यटकीय तथा सांस्कृतिक स्थल',
      wardNo: 1,
      municipality: palikaName,
      lat: tenantInfo?.lat || 27.7172,
      lng: tenantInfo?.lng || 85.324,
      contact: '—',
      slogan: 'प्रकृति, संस्कृति र स्थानीय पर्यटन प्रवर्द्धन',
      aboutTourism: {
        overview: `${palikaName} अन्तर्गतको पर्यटकीय तथा सांस्कृतिक गन्तव्य।`,
        highlights: [],
        address: palikaName,
      },
      kpis: {},
      itinerary: [],
      homestays: [],
      safetyTips: [],
    };
  }
  return {
    id: facilityId,
    name: 'पाँचपोखरी तीर्थस्थल तथा ताल समूह (४,१०० मि.)',
    code: 'TOUR-01',
    type: 'viewpoint',
    categoryNepali: 'धार्मिक तथा पर्यटकीय स्थल',
    wardNo: 3,
    municipality: palikaName,
    altitudeMeters: 4100,
    bestSeason: 'भाद्र (जनैपूर्णिमा) / असोज - कार्तिक / चैत्र - बैशाख',
    trekDurationDays: 4,
    lat: 28.0250,
    lng: 85.6980,
    contact: '९८५१०००००३',
    slogan: 'अलौकिक पाँचपोखरी—प्रकृति, संस्कृति र हिमाली सौन्दर्यको संगम',
    aboutTourism: {
      overview: 'पाँचपोखरी विश्वकै नवौं उच्च स्थानमा रहेको पवित्र सिमसार तथा अन्तर्राष्ट्रिय स्तरमा ख्यातिप्राप्त पर्यटकीय गन्तव्य हो। यहाँ पाँचवटा पवित्र कुण्डहरू (भैरव, सरस्वती, गणेश, सूर्य र नाग कुण्ड) रहेका छन् जहाँ जनैपूर्णिमाका दिन विशाल धार्मिक मेला लाग्दछ।',
      culturalSignificance: 'धार्मिक मान्यता अनुसार यी कुण्डहरूमा स्नान गरी शिवजीको पूजा गर्दा मनोकाङ्क्षा पूरा हुने, पाप नाश हुने र मोक्ष प्राप्त हुने विश्वास गरिन्छ।',
      highlights: [
        'विश्वकै नवौं उच्च स्थानमा रहेको पवित्र सिमसार (४,१०० मिटर)',
        'लाङटाङ, जुगल र दोर्जे लाक्पा हिमशृङ्खलाको ३६० डिग्री मनमोहक दृश्य',
        'ह्योल्मो तथा तामाङ संस्कृतिको मौलिक पहिचान र परम्परा',
        'लालीगुराँस, दुर्लभ जडीबुटी, डाँफे, कस्तुरी र याक चरिचरन'
      ],
      address: 'वडा नं. ३, पाँचपोखरी थाङपाल गाउँपालिका, सिन्धुपाल्चोक'
    },
    kpis: {
      altitudeMeters: 4100,
      bestSeason: 'असोज - कार्तिक / बैशाख',
      trekDurationDays: 4,
      annualTourists: '१५,०००+ आन्तरिक तथा बाह्य पर्यटक'
    },
    itinerary: [
      { day: 'दिन १', route: 'काठमाडौं देखि मेलम्ची हुँदै थाङपालधाप / भोताङ (गाडी यात्रा)', altitude: '१,८०० मि.', hours: '५-६ घण्टा' },
      { day: 'दिन २', route: 'भोताङ देखि देउराली हुँदै नोचे / टुप्पे डाँडा (पैदल यात्रा)', altitude: '३,१०० मि.', hours: '५-६ घण्टा' },
      { day: 'दिन ३', route: 'नोचे देखि पाँचपोखरी तीर्थस्थल (४,१०० मि.) दर्शन तथा कुण्ड परिक्रमा', altitude: '४,१०० मि.', hours: '४-५ घण्टा' },
      { day: 'दिन ४', route: 'पाँचपोखरीबाट सूर्योदय दर्शन गरी छिम्ति हुँदै काठमाडौं फिर्ती', altitude: '१,३०० मि.', hours: '६ घण्टा' }
    ],
    homestays: [
      { name: 'भोताङ सामुदायिक होमस्टे सञ्जाल', capacity: '५० जना', contact: '९८५१००००३३', rateAvg: 'रु. १,२०० (खाना र बास)' },
      { name: 'छिम्ति इको लज तथा क्याम्पिङ', capacity: '३० जना', contact: '९८४१६५३५५५', rateAvg: 'रु. १,५००' },
      { name: 'पाँचपोखरी धर्मशाला तथा तीर्थ लज', capacity: '१०० जना (सिजनल)', contact: '९८४१००००५५', rateAvg: 'रु. १,०००' }
    ],
    safetyTips: [
      'लेक लाग्ने (Altitude Sickness / AMS) बाट बच्न प्रशस्त पानी पिउने र विस्तारै हिँड्ने।',
      'लसुनको झोल, प्राथमिक उपचार किट, र चिसोबाट बच्ने डाउन ज्याकेट/वाटरप्रुफ कपडा साथमा राख्ने।',
      'स्थानीय प्रमाणित गाइड लिएर मात्र यात्रा गर्ने।',
      'आपत्कालीन उद्धार सम्पर्क: पाँचपोखरी पर्यटन सूचना केन्द्र ९८५१०००००४।'
    ]
  };
};


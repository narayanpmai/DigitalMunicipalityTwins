import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FacilityDetailPage.css';
import { projectsApi } from '../../api/projects';
import { municipalityApi } from '../../api/municipality';
import { tourismApi } from '../../api/tourism';
import { representativesApi } from '../../api/representatives';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';

interface FacilityDetailPageProps {
  forcedType?: 'school' | 'health_post' | 'ward_office' | 'viewpoint';
}

// Synchronous helper providing baseline profiles with 0ms delay
const getBaselineProfile = (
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

export const FacilityDetailPage: React.FC<FacilityDetailPageProps> = ({ forcedType }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const tenantInfo = {
    isPanchpokhari,
    palikaName: settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका, सिन्धुपाल्चोक' : 'स्थानीय तह'),
    email: settings?.email,
    phone: settings?.phone,
  };

  // Extract ID reliably from URL params or location pathname
  const pathParts = location.pathname.split('/').filter(Boolean);
  const rawId = id || (pathParts.length > 1 ? pathParts[pathParts.length - 1] : '37');

  // Synchronous initialization ensures immediate render without loading delay
  const [data, setData] = useState<any>(() => getBaselineProfile(rawId, forcedType, tenantInfo));
  const [allWards, setAllWards] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedMapLayer, setSelectedMapLayer] = useState<'streets' | 'satellite' | 'terrain'>('satellite');
  const [charterSearch, setCharterSearch] = useState<string>('');
  const [charterCategory, setCharterCategory] = useState<string>('all');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const mapOverlayGroupRef = useRef<L.LayerGroup | null>(null);

  const formatNepaliBudget = (amount: number): string => {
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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Re-fetch or refresh from API in background
  useEffect(() => {
    const facilityId = rawId || '37';
    let baseData = getBaselineProfile(facilityId, forcedType, tenantInfo);
    setData(baseData);
    setCharterSearch('');
    setCharterCategory('all');

    const fetchData = async () => {
      try {
        const facilityType = baseData.type;
        
        if (facilityType === 'ward_office') {
          const wardNum = baseData.wardNo;

          // Fetch all wards for the top quick-switcher bar
          try {
            const wards = await municipalityApi.getWards();
            if (Array.isArray(wards) && wards.length > 0) {
              setAllWards(wards);
            }
          } catch (e) {
            console.error('Failed to fetch wards list', e);
          }

          // Fetch unified 360° Ward Profile (Ward + Branch + Representatives + HRMS Employees + Badapatra + Projects + Demographics + Notices + Facilities + GeoJSON)
          let unifiedLoaded = false;
          try {
            const fullProfile: any = await municipalityApi.getWardFullProfile(wardNum);
            if (fullProfile && fullProfile.ward) {
              unifiedLoaded = true;
              const wardDetails = fullProfile.ward;
              const branchInfo = fullProfile.branch || null;
              const projSummary = fullProfile.projectSummary || null;
              const liveProjects = Array.isArray(fullProfile.projects) ? fullProfile.projects : [];
              const liveReps = Array.isArray(fullProfile.representatives) ? fullProfile.representatives : [];
              const liveEmployees = Array.isArray(fullProfile.employees) ? fullProfile.employees : [];
              const liveCharter = Array.isArray(fullProfile.citizenCharter) ? fullProfile.citizenCharter : [];
              const liveDemo = fullProfile.demographics || null;
              const liveNotices = Array.isArray(fullProfile.notices) ? fullProfile.notices : [];
              const liveSchools = Array.isArray(fullProfile.schools) ? fullProfile.schools : [];
              const liveHealth = Array.isArray(fullProfile.healthFacilities) ? fullProfile.healthFacilities : [];
              const liveTourism = Array.isArray(fullProfile.tourismSites) ? fullProfile.tourismSites : [];

              const chairName = wardDetails.wardChairName || wardDetails.chairperson || baseData.aboutWard?.chairpersonName || '';
              const secName = wardDetails.secretary || baseData.aboutWard?.secretaryName || '';
              const wardPop = Number(wardDetails.totalPopulation || wardDetails.population || 0);
              const wardHh = Number(wardDetails.households || 0);
              const wardFemale = Number(wardDetails.femalePopulation || 0);
              const wardMale = Number(wardDetails.malePopulation || 0);

              const mergedReps = liveReps.length > 0
                ? liveReps
                : [
                    ...(chairName ? [{ name: chairName, designation: 'वडा अध्यक्ष', contact: wardDetails.phone || '' }] : []),
                  ];

              baseData = {
                ...baseData,
                name: wardDetails.name || branchInfo?.name || baseData.name,
                code: branchInfo?.code || baseData.code,
                contact: wardDetails.phone || branchInfo?.contactPhone || baseData.contact,
                email: wardDetails.email || branchInfo?.email || baseData.email,
                lat: wardDetails.centerLat ?? baseData.lat,
                lng: wardDetails.centerLng ?? baseData.lng,
                panoramaUrl: wardDetails.panoramaUrl || baseData.panoramaUrl,
                branchInfo,
                aboutWard: {
                  ...baseData.aboutWard,
                  overview: wardDetails.description || branchInfo?.description || baseData.aboutWard?.overview,
                  areaSqKm: wardDetails.areaSqKm ?? baseData.aboutWard?.areaSqKm,
                  boundaries: wardDetails.boundaries || baseData.aboutWard?.boundaries || null,
                  femalePopulation: wardFemale || baseData.aboutWard?.femalePopulation,
                  malePopulation: wardMale || baseData.aboutWard?.malePopulation,
                  schoolsCount: liveSchools.length || wardDetails.schools || baseData.aboutWard?.schoolsCount || 0,
                  healthPostsCount: liveHealth.length || wardDetails.healthPosts || baseData.aboutWard?.healthPostsCount || 0,
                  chairpersonName: chairName,
                  secretaryName: secName,
                  address: wardDetails.officeLocation || baseData.aboutWard?.address,
                  mainSettlements: wardDetails.mainSettlement
                    ? String(wardDetails.mainSettlement).split(',').map((s: string) => s.trim()).filter(Boolean)
                    : baseData.aboutWard?.mainSettlements || [],
                },
                kpis: {
                  ...baseData.kpis,
                  totalPopulation: wardPop || baseData.kpis?.totalPopulation,
                  totalHouseholds: wardHh || baseData.kpis?.totalHouseholds,
                  annualBudget: projSummary && projSummary.totalBudget > 0
                    ? formatNepaliBudget(projSummary.totalBudget)
                    : (projSummary ? 'रु. ०' : baseData.kpis?.annualBudget),
                  activeProjectsCount: projSummary ? projSummary.totalCount : baseData.kpis?.activeProjectsCount,
                  completedProjectsCount: projSummary ? projSummary.completedCount : 0,
                  completedProjectsPercentage: projSummary ? projSummary.avgProgress : baseData.kpis?.completedProjectsPercentage,
                },
                representatives: mergedReps,
                employees: liveEmployees,
                citizenCharter: liveCharter.length > 0 ? liveCharter : baseData.citizenCharter,
                citizenCharterIsLive: liveCharter.length > 0,
                developmentProjects: liveProjects.map((p: any) => ({
                  id: p.id,
                  projectCode: p.projectCode,
                  name: p.name,
                  sector: p.sector,
                  fiscalYear: p.fiscalYear,
                  status: p.status,
                  budgetRaw: p.budget,
                  budget: p.budget ? `रु. ${Number(p.budget).toLocaleString('en-IN')}` : '—',
                  progressPercentage: p.progressPercentage || 0,
                  financialProgress: p.financialProgress || 0,
                  progress: `${p.progressPercentage || 0}% सम्पन्न`,
                  location: p.location,
                  marfat: p.marfat,
                })),
                projectSummary: projSummary,
                demographics: {
                  literacyRate: liveDemo?.literacyRate || baseData.demographics?.literacyRate || 0,
                  ethnicDistribution: (liveDemo?.ethnicDistribution?.length > 0)
                    ? liveDemo.ethnicDistribution
                    : baseData.demographics?.ethnicDistribution || [],
                  ageDistribution: liveDemo?.ageDistribution || [],
                  motherTongues: liveDemo?.motherTongues || [],
                },
                notices: liveNotices,
                wardSchools: liveSchools,
                wardHealthFacilities: liveHealth,
                wardTourismSites: liveTourism,
                wardGeoJson: fullProfile.wardGeoJson || null,
              };
            }
          } catch (e) {
            console.error('Failed to fetch unified ward profile, falling back to individual endpoints', e);
          }

          // Fallback if unified endpoint failed
          if (!unifiedLoaded) {
            try {
              const projRes: any = await projectsApi.getAll({ ward: wardNum });
              const projList: any[] = Array.isArray(projRes) ? projRes : (projRes?.data || []);
              if (projList.length > 0) {
                baseData = {
                  ...baseData,
                  developmentProjects: projList.map((p: any) => ({
                    name: p.name,
                    budget: `रु. ${p.budget?.toLocaleString() || 0}`,
                    progress: `${p.progressPercentage || 0}% सम्पन्न`
                  }))
                };
              }
            } catch (e) {
              console.error('Failed to fetch projects', e);
            }

            try {
              const reps = await representativesApi.getAll();
              const wardReps = (Array.isArray(reps) ? reps : []).filter(
                (r: any) => Number(r.wardNo ?? r.ward_no) === wardNum
              );
              if (wardReps.length > 0) {
                baseData = {
                  ...baseData,
                  representatives: wardReps.map((r: any) => ({
                    name: r.name,
                    designation: r.designation || r.position || 'वडा प्रतिनिधि',
                    contact: r.phone || r.contact || '',
                  })),
                };
              }
            } catch (e) {
              console.error('Failed to fetch ward representatives', e);
            }

            try {
              const dests = await tourismApi.getDestinations();
              const wardDests = (Array.isArray(dests) ? dests : []).filter(
                (d: any) => Number(d.wardNo) === wardNum
              );
              baseData = { ...baseData, wardTourismSites: wardDests };
            } catch (e) {
              console.error('Failed to fetch ward destinations', e);
            }
          }

          setData({ ...baseData });
          return;
        }

        const res = await fetch(`/api/v1/gis/facilities/${facilityId}`);
        if (res.ok) {
          const json = await res.json();
          if (json && json.name) {
            setData((prev: any) => ({ ...prev, ...json }));
          }
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchData();
  }, [rawId, forcedType, tenantId, settings?.palika_name]);

  // Leaflet map setup
  useEffect(() => {
    if (!data || !mapContainerRef.current) return;

    const lat = Number(data.lat) || 27.9405;
    const lng = Number(data.lng) || 85.5935;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 14,
        maxZoom: 22,
        zoomControl: true,
      });

      mapInstanceRef.current = map;

      // Base tile
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri & NASA',
        maxNativeZoom: 19,
        maxZoom: 22,
      }).addTo(map);

      mapOverlayGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = mapInstanceRef.current;
    const overlayGroup = mapOverlayGroupRef.current || L.layerGroup().addTo(map);
    mapOverlayGroupRef.current = overlayGroup;
    overlayGroup.clearLayers();

    const pinColor = data.type === 'health_post' ? '#e11d48' : data.type === 'ward_office' ? '#059669' : data.type === 'viewpoint' ? '#d97706' : '#1d4ed8';
    const pinEmoji = data.type === 'health_post' ? '🏥' : data.type === 'ward_office' ? '🏛️' : data.type === 'viewpoint' ? '🏔️' : '🏫';

    // Render real Ward Boundary Polygon if available
    let fittedBounds = false;
    if (data.type === 'ward_office' && data.wardGeoJson && data.wardGeoJson.geometry) {
      try {
        const polyLayer = L.geoJSON(data.wardGeoJson, {
          style: {
            color: '#dc143c',
            weight: 3,
            fillColor: '#003893',
            fillOpacity: 0.16,
            dashArray: '6, 4',
          },
        }).addTo(overlayGroup);
        polyLayer.bindPopup(`<b>${data.name}</b><br>वडा सिमाना क्षेत्र`);
        const bounds = polyLayer.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
          fittedBounds = true;
        }
      } catch (e) {
        console.warn('Failed to render ward GeoJSON polygon', e);
      }
    }

    const customIcon = L.divIcon({
      className: 'facility-detail-pin',
      html: `
        <div style="
          background: ${pinColor};
          color: white;
          padding: 6px 12px;
          border-radius: 9999px;
          font-size: 13px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.35);
          border: 2px solid white;
          white-space: nowrap;
        ">
          <span>${pinEmoji}</span>
          <span>${data.name}</span>
        </div>
      `,
      iconSize: [120, 36],
      iconAnchor: [60, 18],
    });

    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(overlayGroup);
    marker.bindPopup(`<b>${data.name}</b><br>GPS: ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`);

    if (!fittedBounds) {
      L.circle([lat, lng], {
        radius: 500,
        color: pinColor,
        fillColor: pinColor,
        fillOpacity: 0.15,
        weight: 2,
        dashArray: '5, 5',
      }).addTo(overlayGroup).bindPopup('Shapely Geodesic Buffer (५०० मिटर प्रभाव क्षेत्र)');
      map.setView([lat, lng], 15);
    }

    // Add ward schools, health facilities, and tourism markers on Ward Profile map
    if (data.type === 'ward_office') {
      const addFacilityPin = (fLat: number, fLng: number, emoji: string, bg: string, title: string, subtitle: string) => {
        if (!fLat || !fLng) return;
        const icon = L.divIcon({
          className: 'ward-sub-pin',
          html: `<div style="background:${bg};color:#fff;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${emoji}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([fLat, fLng], { icon })
          .addTo(overlayGroup)
          .bindPopup(`<b>${emoji} ${title}</b><br><span style="font-size:12px;color:#475569">${subtitle}</span>`);
      };

      (data.wardSchools || []).forEach((s: any) =>
        addFacilityPin(Number(s.lat), Number(s.lng), '🏫', '#1d4ed8', s.name, `विद्यालय • विद्यार्थी: ${s.totalStudents || 0}`)
      );
      (data.wardHealthFacilities || []).forEach((h: any) =>
        addFacilityPin(Number(h.lat), Number(h.lng), '🏥', '#e11d48', h.name, h.category || 'स्वास्थ्य संस्था')
      );
      (data.wardTourismSites || []).forEach((t: any) =>
        addFacilityPin(Number(t.lat), Number(t.lng), '🏔️', '#d97706', t.name, t.category || 'पर्यटकीय स्थल')
      );
    }

    setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 250);
  }, [data, activeTab]);

  const changeTileLayer = (layer: 'streets' | 'satellite' | 'terrain') => {
    setSelectedMapLayer(layer);
    if (!mapInstanceRef.current) return;

    mapInstanceRef.current.eachLayer((l) => {
      if (l instanceof L.TileLayer) {
        mapInstanceRef.current?.removeLayer(l);
      }
    });

    let newUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    let maxNative = 19;

    if (layer === 'streets') {
      newUrl = 'https://{s}.tile.openstreetmap.org/{z}/{y}/{x}.png';
      maxNative = 19;
    } else if (layer === 'terrain') {
      newUrl = 'https://{s}.tile.opentopomap.org/{z}/{y}/{x}.png';
      maxNative = 17;
    }

    L.tileLayer(newUrl, {
      maxNativeZoom: maxNative,
      maxZoom: 22,
    }).addTo(mapInstanceRef.current);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast('लिङ्क सफलतापुर्वक प्रतिलिपि (Copy) गरियो!');
  };

  const printProfile = () => {
    window.print();
  };

  const facilityType = data.type || forcedType || 'school';
  const typeTheme = facilityType === 'health_post' ? 'health' : facilityType === 'ward_office' ? 'ward' : facilityType === 'viewpoint' ? 'tourism' : 'school';

  const toNp = (val: string | number | undefined | null): string => {
    if (val === undefined || val === null || val === '') return '—';
    return String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)]);
  };

  return (
    <div className="facility-detail-container">
        {/* Top Navbar */}
      <nav className="facility-nav-bar">
        <a href={
          typeTheme === 'health' ? '/health' :
          typeTheme === 'school' ? '/education' :
          typeTheme === 'tourism' ? '/tourism' :
          '/'
        } className="facility-back-btn">
          <span>←</span>
          <span>
            {typeTheme === 'health' ? 'स्वास्थ्य सेवा पोर्टलमा फर्कनुहोस्' :
             typeTheme === 'school' ? 'MunSMS मा फर्कनुहोस्' :
             typeTheme === 'tourism' ? 'पर्यटन पोर्टलमा फर्कनुहोस्' :
             'गृहपृष्ठमा फर्कनुहोस्'}
          </span>
        </a>

        {facilityType === 'ward_office' && allWards.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {allWards.map((w: any) => {
              const wno = Number(w.wardNo ?? w.wardNumber);
              const isCurrent = wno === Number(data.wardNo);
              return (
                <button
                  key={wno}
                  type="button"
                  onClick={() => {
                    setActiveTab(0);
                    navigate(`/facilities/ward_office/w_${wno}`);
                  }}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: isCurrent ? '1px solid #003893' : '1px solid #cbd5e1',
                    background: isCurrent ? '#003893' : '#ffffff',
                    color: isCurrent ? '#ffffff' : '#1e293b',
                    borderBottom: isCurrent ? '2px solid #dc143c' : undefined,
                  }}
                >
                  वडा {String(wno).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)])}
                </button>
              );
            })}
          </div>
        )}

        <div className="facility-actions-top">
          <button onClick={copyShareLink} className="btn-action-pill">
            <span>🔗</span>
            <span>सेयर</span>
          </button>
          <button onClick={printProfile} className="btn-action-pill primary">
            <span>🖨️</span>
            <span>विवरण प्रिन्ट</span>
          </button>
        </div>
      </nav>

      {/* Hero Header Banner */}
      <header className={`facility-hero-banner ${typeTheme}`}>
        <div className="facility-hero-inner">
          <div className="facility-badge-row">
            <span className={`badge-tag type-${typeTheme}`}>
              {facilityType === 'health_post' ? '🏥 स्वास्थ्य संस्था' :
               facilityType === 'ward_office' ? '🏛️ वडा कार्यालय' :
               facilityType === 'viewpoint' ? '🏔️ पर्यटकीय सम्पदा' : '🏫 शिक्षा प्रणाली'}
            </span>
            <span className="badge-tag light">वडा नं. {toNp(data.wardNo)}</span>
            <span className="badge-tag light">कोड: {data.code || data.id}</span>
            {data.establishedDate && <span className="badge-tag light">स्थापना: {toNp(data.establishedDate)}</span>}
          </div>

          <div className="facility-title-block">
            <div className="facility-logo-emblem">
              {facilityType === 'health_post' ? '🏥' :
               facilityType === 'ward_office' ? '🏛️' :
               facilityType === 'viewpoint' ? '🏔️' : '🏫'}
            </div>
            <div>
              <h1 className="facility-main-heading">{data.name}</h1>
              {data.slogan && <p className="facility-slogan">"{data.slogan}"</p>}
              <div className="facility-location-line">
                <span>📍</span>
                <span>{data.municipality || tenantInfo.palikaName} • GPS: {data.lat?.toFixed(4)}° N, {data.lng?.toFixed(4)}° E</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* KPI Highlight Cards Grid */}
      <section className="facility-kpi-grid">
        {facilityType === 'school' && (
          <>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">👥</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">कुल विद्यार्थी</span>
                <span className="facility-kpi-value">{data.kpis?.totalStudents || 385} जना</span>
                <span className="facility-kpi-sub">छात्रा: {data.kpis?.femaleStudents || 201} | छात्र: {data.kpis?.maleStudents || 184}</span>
              </div>
            </div>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">👨‍🏫</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">शिक्षक तथा कर्मचारी</span>
                <span className="facility-kpi-value">{data.kpis?.totalTeachers || 18} जना</span>
                <span className="facility-kpi-sub">स्वीकृत दरबन्दी तथा राहत</span>
              </div>
            </div>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">🏛️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">भौतिक संरचना</span>
                <span className="facility-kpi-value">{data.kpis?.totalBuildings || 3} भवन / {data.kpis?.totalClassrooms || 16} कोठा</span>
                <span className="facility-kpi-sub">पक्की कक्षाकोठा</span>
              </div>
            </div>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">⭐</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">समग्र मूल्याङ्कन (SMEPMS)</span>
                <span className="facility-kpi-value">{data.kpis?.overallScore || 84.5}%</span>
                <span className="facility-kpi-sub" style={{ color: '#2563eb', fontWeight: 700 }}>उत्कृष्ट (६५-९०%)</span>
              </div>
            </div>
          </>
        )}

        {facilityType === 'health_post' && (
          <>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">🛏️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">कुल शय्या (Beds)</span>
                <span className="facility-kpi-value">{data.kpis?.totalBeds || 15} शय्या</span>
                <span className="facility-kpi-sub">इन्डोर तथा प्रसूति वार्ड</span>
              </div>
            </div>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">🩺</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">दैनिक औसत ओपीडी</span>
                <span className="facility-kpi-value">{data.kpis?.dailyOpdAvg || 65}+ जना</span>
                <span className="facility-kpi-sub">सामान्य चिकित्सा तथा परामर्श</span>
              </div>
            </div>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">👩‍⚕️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">स्वास्थ्यकर्मी तथा जनशक्ति</span>
                <span className="facility-kpi-value">{data.kpis?.totalStaff || 14} जना</span>
                <span className="facility-kpi-sub">डाक्टर, एच.ए., अनमी, अहेव</span>
              </div>
            </div>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">🚑</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">एम्बुलेन्स सेवा</span>
                <span className="facility-kpi-value" style={{ color: '#16a34a' }}>२४/७ सक्रिय</span>
                <span className="facility-kpi-sub">{data.kpis?.ambulanceContact || '९८५११००११२'}</span>
              </div>
            </div>
          </>
        )}

        {facilityType === 'ward_office' && (
          <>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">👥</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">वडाको कुल जनसंख्या</span>
                <span className="facility-kpi-value">{data.kpis?.totalPopulation ? `${toNp(Number(data.kpis.totalPopulation).toLocaleString('en-IN'))} जना` : '—'}</span>
                <span className="facility-kpi-sub">जनगणना २०७८ तथ्याङ्क</span>
              </div>
            </div>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">🏡</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">कुल घरधुरी संख्या</span>
                <span className="facility-kpi-value">{data.kpis?.totalHouseholds ? `${toNp(Number(data.kpis.totalHouseholds).toLocaleString('en-IN'))} घरधुरी` : '—'}</span>
                <span className="facility-kpi-sub">
                  औसत परिवार संख्या {data.kpis?.totalPopulation && data.kpis?.totalHouseholds ? toNp((Number(data.kpis.totalPopulation) / Number(data.kpis.totalHouseholds)).toFixed(2)) : '—'}
                </span>
              </div>
            </div>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">💰</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">वार्षिक विकास बजेट</span>
                <span className="facility-kpi-value">{toNp(data.kpis?.annualBudget || '—')}</span>
                <span className="facility-kpi-sub">वडास्तरीय पूर्वाधार तथा विकास</span>
              </div>
            </div>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">📋</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">चालु योजना तथा आयोजना</span>
                <span className="facility-kpi-value">{toNp(data.kpis?.activeProjectsCount ?? 0)} वटा</span>
                <span className="facility-kpi-sub">औसत प्रगति: {toNp(data.kpis?.completedProjectsPercentage ?? 0)}%</span>
              </div>
            </div>
          </>
        )}

        {facilityType === 'viewpoint' && (
          <>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">🏔️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">उचाइ (Altitude)</span>
                <span className="facility-kpi-value">{data.kpis?.altitudeMeters || 4100} मिटर</span>
                <span className="facility-kpi-sub">समुद्री सतहबाट</span>
              </div>
            </div>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">🍂</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">उपयुक्त मौसम</span>
                <span className="facility-kpi-value">{data.kpis?.bestSeason || 'असोज - कार्तिक'}</span>
                <span className="facility-kpi-sub">तथा जनैपूर्णिमा महामेला</span>
              </div>
            </div>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">🥾</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">पदयात्रा अवधि</span>
                <span className="facility-kpi-value">{data.kpis?.trekDurationDays || 4} दिन</span>
                <span className="facility-kpi-sub">{isPanchpokhari ? 'काठमाडौं - पाँचपोखरी राउन्ड' : 'स्थानीय पदमार्ग राउन्ड'}</span>
              </div>
            </div>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">🚩</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">वार्षिक पर्यटक</span>
                <span className="facility-kpi-value">{data.kpis?.annualTourists || '१५,०००+'}</span>
                <span className="facility-kpi-sub">आन्तरिक तथा बाह्य भक्तजन</span>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Main Content Area with Sector-Specific Tabs */}
      <main className="facility-content-wrapper">
        {/* TAB BUTTONS */}
        <div className="facility-tab-nav">
          {facilityType === 'school' && (
            <>
              <button className={`facility-tab-btn ${activeTab === 0 ? 'active' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏫 विद्यालय परिचय</span>
              </button>
              <button className={`facility-tab-btn ${activeTab === 1 ? 'active' : ''}`} onClick={() => setActiveTab(1)}>
                <span>🏗️ भौतिक पूर्वाधार तथा सुविधा</span>
              </button>
              <button className={`facility-tab-btn ${activeTab === 2 ? 'active' : ''}`} onClick={() => setActiveTab(2)}>
                <span>📊 शैक्षिक तथ्याङ्क तथा भर्ना</span>
              </button>
              <button className={`facility-tab-btn ${activeTab === 3 ? 'active' : ''}`} onClick={() => setActiveTab(3)}>
                <span>👨‍🏫 शिक्षक तथा कर्मचारी विवरण</span>
              </button>
              <button className={`facility-tab-btn ${activeTab === 4 ? 'active' : ''}`} onClick={() => setActiveTab(4)}>
                <span>📈 समग्र मूल्याङ्कन स्थिति (SMEPMS)</span>
              </button>
              <button className={`facility-tab-btn ${activeTab === 5 ? 'active' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ स्थान तथा इन्टिग्रेटेड नक्सा</span>
              </button>
            </>
          )}

          {facilityType === 'health_post' && (
            <>
              <button className={`facility-tab-btn health ${activeTab === 0 ? 'active health' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏥 संस्था परिचय</span>
              </button>
              <button className={`facility-tab-btn health ${activeTab === 1 ? 'active health' : ''}`} onClick={() => setActiveTab(1)}>
                <span>🩺 उपलब्ध स्वास्थ्य सेवाहरू</span>
              </button>
              <button className={`facility-tab-btn health ${activeTab === 2 ? 'active health' : ''}`} onClick={() => setActiveTab(2)}>
                <span>🏢 शय्या तथा भौतिक पूर्वाधार</span>
              </button>
              <button className={`facility-tab-btn health ${activeTab === 3 ? 'active health' : ''}`} onClick={() => setActiveTab(3)}>
                <span>👩‍⚕️ स्वास्थ्यकर्मी तथा जनशक्ति</span>
              </button>
              <button className={`facility-tab-btn health ${activeTab === 4 ? 'active health' : ''}`} onClick={() => setActiveTab(4)}>
                <span>💊 औषधि मौज्दात तथा स्वास्थ्य सूचक</span>
              </button>
              <button className={`facility-tab-btn health ${activeTab === 5 ? 'active health' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ आपत्कालीन एम्बुलेन्स तथा नक्सा</span>
              </button>
            </>
          )}

          {facilityType === 'ward_office' && (
            <>
              <button className={`facility-tab-btn ward ${activeTab === 0 ? 'active ward' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏛️ वडा परिचय तथा भूगोल</span>
              </button>
              <button className={`facility-tab-btn ward ${activeTab === 1 ? 'active ward' : ''}`} onClick={() => setActiveTab(1)}>
                <span>👥 जनप्रतिनिधि तथा कर्मचारी</span>
              </button>
              <button className={`facility-tab-btn ward ${activeTab === 2 ? 'active ward' : ''}`} onClick={() => setActiveTab(2)}>
                <span>📜 नागरिक सेवा तथा बडापत्र</span>
              </button>
              <button className={`facility-tab-btn ward ${activeTab === 3 ? 'active ward' : ''}`} onClick={() => setActiveTab(3)}>
                <span>🏗️ विकास बजेट तथा योजनाहरू</span>
              </button>
              <button className={`facility-tab-btn ward ${activeTab === 4 ? 'active ward' : ''}`} onClick={() => setActiveTab(4)}>
                <span>📊 जनसाङ्ख्यिक तथा बस्ती विवरण</span>
              </button>
              <button className={`facility-tab-btn ward ${activeTab === 5 ? 'active ward' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ वडा सिमाना तथा नक्सा</span>
              </button>
            </>
          )}

          {facilityType === 'viewpoint' && (
            <>
              <button className={`facility-tab-btn tourism ${activeTab === 0 ? 'active tourism' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏔️ गन्तव्य परिचय र महत्त्व</span>
              </button>
              <button className={`facility-tab-btn tourism ${activeTab === 1 ? 'active tourism' : ''}`} onClick={() => setActiveTab(1)}>
                <span>🌟 मुख्य आकर्षणहरू</span>
              </button>
              <button className={`facility-tab-btn tourism ${activeTab === 2 ? 'active tourism' : ''}`} onClick={() => setActiveTab(2)}>
                <span>🥾 पदमार्ग तथा यात्रा तालिका</span>
              </button>
              <button className={`facility-tab-btn tourism ${activeTab === 3 ? 'active tourism' : ''}`} onClick={() => setActiveTab(3)}>
                <span>🏡 होटल तथा होमस्टे सुविधा</span>
              </button>
              <button className={`facility-tab-btn tourism ${activeTab === 4 ? 'active tourism' : ''}`} onClick={() => setActiveTab(4)}>
                <span>⚠️ मौसम तथा लेक लाग्ने सुरक्षा</span>
              </button>
              <button className={`facility-tab-btn tourism ${activeTab === 5 ? 'active tourism' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ ३D भू-धरातल तथा नक्सा</span>
              </button>
            </>
          )}
        </div>

        {/* TAB 0: परिचय (About / Overview) */}
        {activeTab === 0 && (
          <div className="facility-tab-content">
            <div className="facility-card-box">
              <div className="facility-card-header">
                <span style={{ fontSize: '22px' }}>📖</span>
                <h3 className="facility-card-title">
                  {facilityType === 'ward_office' ? 'वडाको विस्तृत परिचय तथा ऐतिहासिक पृष्ठभूमि' : 'संस्थाको विस्तृत पृष्ठभूमि तथा परिचय'}
                </h3>
              </div>
              <p className="facility-paragraph" style={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}>
                {data.aboutSchool?.schoolOverview || data.aboutHealth?.overview || data.aboutWard?.overview || data.aboutTourism?.overview ||
                 `${data.name}, ${data.municipality}को एक प्रमुख सार्वजनिक पूर्वाधार हो।`}
              </p>
            </div>

            {facilityType === 'ward_office' && (
              <>
                {/* भौगोलिक विवरण तथा चारकिल्ला सिमाना */}
                <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                  <div className="facility-card-header">
                    <span style={{ fontSize: '20px' }}>🧭</span>
                    <h3 className="facility-card-title">भौगोलिक विवरण, जनसाङ्ख्यिक सार तथा चारकिल्ला सिमाना</h3>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>कुल क्षेत्रफल</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#003893', marginTop: '2px' }}>
                        {data.aboutWard?.areaSqKm ? `${toNp(data.aboutWard.areaSqKm)} वर्ग कि.मि.` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>महिला जनसंख्या (२०७८)</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#DC143C', marginTop: '2px' }}>
                        {data.aboutWard?.femalePopulation ? `${toNp(Number(data.aboutWard.femalePopulation).toLocaleString('en-IN'))} जना` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>पुरुष जनसंख्या (२०७८)</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>
                        {data.aboutWard?.malePopulation ? `${toNp(Number(data.aboutWard.malePopulation).toLocaleString('en-IN'))} जना` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>वडा कार्यालय स्थान</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#92400E', marginTop: '4px' }}>
                        {data.aboutWard?.address || data.name}
                      </div>
                    </div>
                  </div>

                  {data.aboutWard?.boundaries && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                      {[
                        { dir: 'पूर्व (East)', val: data.aboutWard.boundaries.east },
                        { dir: 'पश्चिम (West)', val: data.aboutWard.boundaries.west },
                        { dir: 'उत्तर (North)', val: data.aboutWard.boundaries.north },
                        { dir: 'दक्षिण (South)', val: data.aboutWard.boundaries.south },
                      ].map((b) => (
                        <div key={b.dir} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderLeft: '3px solid #DC143C', borderRadius: '8px', padding: '10px 12px' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#003893' }}>{b.dir}</div>
                          <div style={{ fontSize: '0.86rem', color: '#334155', marginTop: '3px' }}>{b.val || '—'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* मुख्य बस्ती तथा टोलहरू */}
                {Array.isArray(data.aboutWard?.mainSettlements) && data.aboutWard.mainSettlements.length > 0 && (
                  <div className="facility-card-box">
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>🏘️</span>
                      <h3 className="facility-card-title">वडाका मुख्य बस्ती तथा टोलहरू</h3>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {data.aboutWard.mainSettlements.map((s: string, idx: number) => (
                        <span
                          key={idx}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '999px',
                            background: '#EFF6FF',
                            border: '1px solid #BFDBFE',
                            color: '#1E40AF',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                          }}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* यस वडाका प्रमुख धार्मिक तथा पर्यटकीय गन्तव्यहरू */}
                {Array.isArray(data.wardTourismSites) && data.wardTourismSites.length > 0 && (
                  <div className="facility-card-box" style={{ borderTop: '3px solid #DC143C' }}>
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>🏔️</span>
                      <h3 className="facility-card-title">यस वडाका प्रमुख धार्मिक तथा पर्यटकीय स्थलहरू ({toNp(data.wardTourismSites.length)})</h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                      {data.wardTourismSites.map((site: any) => (
                        <div
                          key={site.id}
                          style={{
                            border: '1px solid #E2E8F0',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            background: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          {site.imageUrl && (
                            <img
                              src={site.imageUrl}
                              alt={site.name}
                              loading="lazy"
                              style={{ width: '100%', height: '130px', objectFit: 'cover', display: 'block' }}
                            />
                          )}
                          <div style={{ padding: '10px 12px', flex: 1 }}>
                            <div style={{ fontWeight: 700, color: '#003893', fontSize: '0.9rem' }}>{site.name}</div>
                            {site.altitudeMeters ? (
                              <div style={{ fontSize: '0.74rem', color: '#DC143C', fontWeight: 600, marginTop: '2px' }}>
                                उचाइ: {toNp(site.altitudeMeters)} मिटर
                              </div>
                            ) : null}
                            <p style={{ fontSize: '0.78rem', color: '#475569', margin: '6px 0 0', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {site.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* वडा कार्यालयको काम, कर्तव्य र अधिकार (Branch SSOT) */}
                {Array.isArray(data.branchInfo?.rolesAndResponsibilities) && data.branchInfo.rolesAndResponsibilities.length > 0 && (
                  <div className="facility-card-box">
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>⚖️</span>
                      <h3 className="facility-card-title">वडा कार्यालयको प्रमुख काम, कर्तव्य र सेवा क्षेत्र</h3>
                    </div>
                    <ul className="objective-list">
                      {data.branchInfo.rolesAndResponsibilities.map((role: string, idx: number) => (
                        <li key={idx} className="objective-item" style={{ borderLeftColor: '#003893' }}>
                          <span style={{ color: '#003893', fontWeight: 800 }}>✓</span>
                          <span>{role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* यस वडाका सामुदायिक विद्यालय तथा स्वास्थ्य संस्थाहरू */}
                {((Array.isArray(data.wardSchools) && data.wardSchools.length > 0) || (Array.isArray(data.wardHealthFacilities) && data.wardHealthFacilities.length > 0)) && (
                  <div className="facility-card-box">
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>🏫</span>
                      <h3 className="facility-card-title">
                        वडाभित्रका सार्वजनिक संस्थाहरू (विद्यालय: {toNp(data.wardSchools?.length || 0)}, स्वास्थ्य संस्था: {toNp(data.wardHealthFacilities?.length || 0)})
                      </h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                      {(data.wardSchools || []).map((s: any) => (
                        <div key={`sch-${s.id}`} style={{ border: '1px solid #DBEAFE', borderLeft: '3px solid #1D4ED8', borderRadius: '10px', padding: '12px', background: '#F8FAFC' }}>
                          <div style={{ fontWeight: 700, color: '#1E3A8A', fontSize: '0.9rem' }}>🏫 {s.name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px' }}>
                            {s.level ? `तह: ${s.level} • ` : ''}विद्यार्थी: {toNp(s.totalStudents || 0)} • शिक्षक: {toNp(s.totalTeachers || 0)}
                          </div>
                          {s.principalName && (
                            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>प्र.अ.: {s.principalName}{s.contactPhone ? ` (${s.contactPhone})` : ''}</div>
                          )}
                        </div>
                      ))}
                      {(data.wardHealthFacilities || []).map((h: any) => (
                        <div key={`hp-${h.id}`} style={{ border: '1px solid #FECDD3', borderLeft: '3px solid #E11D48', borderRadius: '10px', padding: '12px', background: '#FFF1F2' }}>
                          <div style={{ fontWeight: 700, color: '#9F1239', fontSize: '0.9rem' }}>🏥 {h.name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px' }}>
                            {h.category || 'स्वास्थ्य संस्था'}{h.totalBeds ? ` • शय्या: ${toNp(h.totalBeds)}` : ''}{h.hasAmbulance ? ' • 🚑 एम्बुलेन्स' : ''}
                          </div>
                          {h.phone && (
                            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>सम्पर्क: {h.phone}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* वडाका ताजा सूचना तथा गतिविधिहरू */}
                {Array.isArray(data.notices) && data.notices.length > 0 && (
                  <div className="facility-card-box" style={{ borderTop: '3px solid #059669' }}>
                    <div className="facility-card-header" style={{ justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>📢</span>
                        <h3 className="facility-card-title">वडा तथा पालिकासँग सम्बन्धित सूचना र गतिविधिहरू</h3>
                      </div>
                      <a href="/notices" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#003893', textDecoration: 'none' }}>
                        सबै सूचना हेर्नुहोस् →
                      </a>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {data.notices.slice(0, 6).map((n: any) => (
                        <div key={n.id} style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px 14px', background: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: '220px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '3px' }}>
                              <span style={{
                                fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px',
                                background: n.scope === 'ward' ? '#DCFCE7' : '#EFF6FF',
                                color: n.scope === 'ward' ? '#166534' : '#1E40AF',
                              }}>
                                {n.scope === 'ward' ? `वडा नं. ${toNp(data.wardNo)}` : 'पालिकास्तरीय'}
                              </span>
                              {n.publishedDateBs && <span style={{ fontSize: '0.74rem', color: '#64748B' }}>📅 {n.publishedDateBs}</span>}
                              {n.referenceNo && <span style={{ fontSize: '0.74rem', color: '#64748B' }}>च.नं.: {n.referenceNo}</span>}
                            </div>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>{n.title}</div>
                            {n.summary && <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>{n.summary}</div>}
                          </div>
                          {n.attachmentUrl && (
                            <a href={n.attachmentUrl} target="_blank" rel="noopener noreferrer" className="btn-action-pill" style={{ fontSize: '0.76rem', padding: '5px 10px' }}>
                              📎 फाइल हेर्नुहोस्
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* वडासँग सम्बन्धित अन्य डिजिटल सेवा तथा विवरण */}
                <div className="facility-card-box" style={{ background: '#F8FAFC', border: '1px solid #CBD5E1' }}>
                  <div className="facility-card-header">
                    <span style={{ fontSize: '20px' }}>🔗</span>
                    <h3 className="facility-card-title">यस वडासँग सम्बन्धित अन्य डिजिटल सेवा तथा विवरण</h3>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    <a
                      href={`/gis-map?ward=${data.wardNo}`}
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#003893', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      🗺️ GIS डिजिटल ट्विन नक्सा (वडा {toNp(data.wardNo)})
                    </a>
                    <a
                      href="/citizen-portal"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#DC143C', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      📄 अनलाइन ई-सिफारिस आवेदन
                    </a>
                    <a
                      href="/badapatra"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#FFFFFF', color: '#003893', border: '1px solid #003893', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      📜 नागरिक बडापत्र
                    </a>
                    <a
                      href="/grievance"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#FFFFFF', color: '#B45309', border: '1px solid #F59E0B', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      📣 गुनासो तथा सुझाव दर्ता
                    </a>
                    <a
                      href="/tourism"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#FFFFFF', color: '#334155', border: '1px solid #CBD5E1', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      🏔️ पर्यटन तथा सम्पदा पोर्टल
                    </a>
                  </div>
                </div>
              </>
            )}

            {(data.aboutSchool?.vision || data.aboutHealth?.vision) && (
              <div className="facility-card-box" style={{ borderLeft: '4px solid #3b82f6' }}>
                <div className="facility-card-header">
                  <span style={{ fontSize: '20px' }}>🎯</span>
                  <h3 className="facility-card-title">दृष्टि (Vision) तथा ध्येय (Mission)</h3>
                </div>
                <p className="facility-paragraph" style={{ fontWeight: 600 }}>
                  {data.aboutSchool?.vision || data.aboutHealth?.vision}
                </p>
                <p className="facility-paragraph" style={{ color: '#475569' }}>
                  {data.aboutSchool?.mission || data.aboutHealth?.mission}
                </p>
              </div>
            )}

            {data.aboutSchool?.objectives && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '20px' }}>🎯</span>
                  <h3 className="facility-card-title">मुख्य उद्देश्यहरू</h3>
                </div>
                <ul className="objective-list">
                  {data.aboutSchool.objectives.map((obj: string, i: number) => (
                    <li key={i} className="objective-item">
                      <span>✓</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.aboutTourism?.culturalSignificance && (
              <div className="facility-card-box" style={{ borderLeft: '4px solid #d97706' }}>
                <div className="facility-card-header">
                  <span style={{ fontSize: '20px' }}>🕉️</span>
                  <h3 className="facility-card-title">धार्मिक तथा ऐतिहासिक मान्यता</h3>
                </div>
                <p className="facility-paragraph">
                  {data.aboutTourism.culturalSignificance}
                </p>
              </div>
            )}
          </div>
        )}
        
        {/* TAB 1: पूर्वाधार / सेवाहरू (Ward Office 360 View) */}
        {activeTab === 0 && facilityType === 'ward_office' && data.panoramaUrl && (
          <div className="facility-tab-content">
            <div className="facility-card-box">
              <div className="facility-card-header">
                <span style={{ fontSize: '22px' }}>🌐</span>
                <h3 className="facility-card-title">वडा कार्यालय (360° View)</h3>
              </div>
              <div style={{ width: '100%', height: '400px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
                <iframe 
                  width="100%" 
                  height="100%" 
                  frameBorder="0" 
                  allow="xr-spatial-tracking; gyroscope; accelerometer" 
                  allowFullScreen 
                  scrolling="no" 
                  src={data.panoramaUrl}
                  title="360 Degree View"
                ></iframe>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: पूर्वाधार / सेवाहरू */}
        {activeTab === 1 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🏗️</span>
                  <h3 className="facility-card-title">भौतिक पूर्वाधार तथा शैक्षिक सुविधाहरू</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginTop: 12 }}>
                  <div className="objective-item" style={{ borderLeftColor: '#10b981' }}>
                    <span>💻</span>
                    <div>
                      <strong>कम्प्युटर तथा आईसीटी ल्याब:</strong> {data.infrastructure?.hasIctLab ? `उपलब्ध (${data.infrastructure?.ictComputersCount || 24} थान कम्प्युटर)` : 'प्रक्रियामा'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#3b82f6' }}>
                    <span>📚</span>
                    <div>
                      <strong>पुस्तकालय तथा ई-लाइब्रेरी:</strong> {data.infrastructure?.hasLibrary ? `सञ्चालित (${data.infrastructure?.libraryBooksCount || 1450} पुस्तकहरू)` : 'स्थापना हुँदै'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#8b5cf6' }}>
                    <span>🔬</span>
                    <div>
                      <strong>विज्ञान प्रयोगशाला:</strong> {data.infrastructure?.hasScienceLab ? 'पूर्ण सुसज्जित प्रयोगशाला उपलब्ध' : 'आधारभूत उपकरण मात्र'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#06b6d4' }}>
                    <span>🚰</span>
                    <div>
                      <strong>स्वच्छ खानेपानी:</strong> {data.infrastructure?.hasDrinkingWater ? 'युरोगार्ड / फिल्टर सहित नियमित आपूर्ति' : 'धारा उपलब्ध'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#f59e0b' }}>
                    <span>⚡</span>
                    <div>
                      <strong>विद्युत तथा सोलार ब्याकअप:</strong> {data.infrastructure?.hasSolarBackup ? '२४ सै घण्टा निर्वाध विद्युत आपूर्ति' : 'राष्ट्रिय प्रसारण लाइन'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#ec4899' }}>
                    <span>🚻</span>
                    <div>
                      <strong>बालमैत्री शौचालय:</strong> {data.infrastructure?.girlsSeparateToilet ? `छात्र र छात्राका लागि छुट्टाछुट्टै (${data.infrastructure?.totalToilets || 8} वटा)` : 'उपलब्ध'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {facilityType === 'health_post' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🩺</span>
                  <h3 className="facility-card-title">उपलब्ध स्वास्थ्य तथा उपचार सेवाहरू</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
                  {data.services?.map((srv: any, idx: number) => (
                    <div key={idx} className="objective-item" style={{ borderLeftColor: '#e11d48' }}>
                      <span style={{ fontSize: '20px' }}>⚕️</span>
                      <div>
                        <strong>{srv.name}</strong>
                        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>{srv.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (
              <>
                {/* खण्ड १: निर्वाचित जनप्रतिनिधिहरू */}
                <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                  <div className="facility-card-header" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '22px' }}>🏛️</span>
                      <h3 className="facility-card-title">निर्वाचित जनप्रतिनिधि नामावली ({toNp(data.representatives?.length || 0)})</h3>
                    </div>
                  </div>
                  {data.representatives && data.representatives.length > 0 ? (
                    <div className="facility-table-wrapper">
                      <table className="facility-table">
                        <thead>
                          <tr>
                            <th>क्र.सं.</th>
                            <th>नाम थर</th>
                            <th>पद</th>
                            <th>सम्पर्क फोन</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.representatives.map((rep: any, idx: number) => (
                            <tr key={rep.id || idx}>
                              <td>{toNp(idx + 1)}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {rep.photoUrl ? (
                                    <img src={rep.photoUrl} alt={rep.name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                                  ) : (
                                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#EFF6FF', color: '#003893', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }}>
                                      {(rep.name || '?').charAt(0)}
                                    </div>
                                  )}
                                  <strong>{rep.name}</strong>
                                </div>
                              </td>
                              <td><span className="badge-tag light" style={{ color: '#0f172a' }}>{rep.designation}</span></td>
                              <td>
                                {rep.contact ? (
                                  <a href={`tel:${rep.contact}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>📞 {rep.contact}</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>यस वडाको जनप्रतिनिधि विवरण अद्यावधिक हुन बाँकी छ।</p>
                  )}
                </div>

                {/* खण्ड २: वडा कार्यालयमा कार्यरत कर्मचारीहरू (HRMS बाट स्वतः जोडिएको) */}
                <div className="facility-card-box" style={{ borderTop: '3px solid #059669' }}>
                  <div className="facility-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '22px' }}>👥</span>
                      <h3 className="facility-card-title">
                        वडा कार्यालयमा कार्यरत कर्मचारीहरू ({toNp(data.employees?.length || 0)})
                      </h3>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                      ✓ कर्मचारी अभिलेख (HRMS) सँग स्वतः जोडिएको
                    </span>
                  </div>

                  {Array.isArray(data.employees) && data.employees.length > 0 ? (
                    <div className="facility-table-wrapper">
                      <table className="facility-table">
                        <thead>
                          <tr>
                            <th>क्र.सं.</th>
                            <th>कर्मचारीको नाम</th>
                            <th>पद तथा तह</th>
                            <th>सेवा प्रकार</th>
                            <th>सम्पर्क फोन</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.employees.map((emp: any, idx: number) => (
                            <tr key={emp.id || idx}>
                              <td>{toNp(idx + 1)}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {emp.photoUrl ? (
                                    <img src={emp.photoUrl} alt={emp.fullName} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                                  ) : (
                                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#ECFDF5', color: '#047857', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.88rem' }}>
                                      {(emp.fullName || '?').charAt(0)}
                                    </div>
                                  )}
                                  <div>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{emp.fullName}</div>
                                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                                      {emp.isDepartmentHead && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: '#DBEAFE', color: '#1E40AF' }}>शाखा प्रमुख</span>
                                      )}
                                      {emp.isInformationOfficer && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: '#FEF3C7', color: '#92400E' }}>सूचना अधिकारी</span>
                                      )}
                                      {emp.isGrievanceOfficer && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: '#FCE7F3', color: '#9D174D' }}>गुनासो अधिकारी</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: '#0f172a' }}>{emp.designation || '—'}</div>
                                {emp.levelGrade && <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{emp.levelGrade}</div>}
                              </td>
                              <td>
                                <span className="badge-tag light" style={{ color: '#0f172a', fontSize: '0.75rem' }}>
                                  {emp.employmentType || 'कार्यरत'}
                                </span>
                              </td>
                              <td>
                                {emp.contactPhone ? (
                                  <a href={`tel:${emp.contactPhone}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>📞 {emp.contactPhone}</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div style={{ padding: '16px', background: '#F8FAFC', borderRadius: '8px', border: '1px dashed #CBD5E1', color: '#475569', fontSize: '0.88rem' }}>
                      {data.aboutWard?.secretaryName ? (
                        <div>
                          <strong>वडा सचिव:</strong> {data.aboutWard.secretaryName}
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>
                            HRMS मा यस वडा शाखामा अन्य कार्यरत कर्मचारी थपिएपछि यहाँ स्वतः देखिनेछन्।
                          </div>
                        </div>
                      ) : (
                        'HRMS मा यस वडा शाखामा कार्यरत कर्मचारी प्रविष्ट भएपछि यहाँ स्वतः देखिनेछन्।'
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🌟</span>
                  <h3 className="facility-card-title">गन्तव्यका मुख्य आकर्षणहरू</h3>
                </div>
                <ul className="objective-list">
                  {data.aboutTourism?.highlights?.map((h: string, idx: number) => (
                    <li key={idx} className="objective-item" style={{ borderLeftColor: '#d97706' }}>
                      <span>✨</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: तथ्याङ्क / बडापत्र / पदमार्ग */}
        {activeTab === 2 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>📊</span>
                  <h3 className="facility-card-title">कक्षागत विद्यार्थी भर्ना तथा उपस्थिति विवरण</h3>
                </div>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>तह / कक्षा</th>
                        <th>छात्र (Boys)</th>
                        <th>छात्रा (Girls)</th>
                        <th>जम्मा (Total)</th>
                        <th>प्रतिशत</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.academics?.classes?.map((cls: any, i: number) => (
                        <tr key={i}>
                          <td><strong>{cls.grade}</strong></td>
                          <td>{cls.boys} जना</td>
                          <td>{cls.girls} जना</td>
                          <td><strong>{cls.total} जना</strong></td>
                          <td><span style={{ color: '#059669', fontWeight: 700 }}>१००%</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {facilityType === 'health_post' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🏢</span>
                  <h3 className="facility-card-title">शय्या तथा मेडिकल पूर्वाधार</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  <div className="objective-item" style={{ borderLeftColor: '#e11d48' }}>
                    <span>🛏️</span>
                    <div><strong>इन्डोर शय्या क्षमता:</strong> {data.infrastructure?.totalBeds || 15} शय्या</div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#0284c7' }}>
                    <span>❄️</span>
                    <div><strong>खोप कोल्डचेन:</strong> {data.infrastructure?.coldChainType || 'Solar ILR रेफ्रिजरेटर'}</div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#10b981' }}>
                    <span>👶</span>
                    <div><strong>सुरक्षित प्रसूति कक्ष:</strong> SBA उपकरण सहित २४ घण्टा सञ्चालित</div>
                  </div>
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (() => {
              const allServices: any[] = Array.isArray(data.citizenCharter) ? data.citizenCharter : [];
              const categories = Array.from(new Set(allServices.map((s) => s.category).filter(Boolean)));
              const filteredServices = allServices.filter((srv) => {
                const matchCat = charterCategory === 'all' || srv.category === charterCategory;
                const q = charterSearch.trim().toLowerCase();
                if (!q) return matchCat;
                return matchCat && (
                  String(srv.service || '').toLowerCase().includes(q) ||
                  String(srv.category || '').toLowerCase().includes(q) ||
                  String(srv.docs || '').toLowerCase().includes(q) ||
                  String(srv.official || '').toLowerCase().includes(q)
                );
              });
              return (
                <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                  <div className="facility-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '22px' }}>📜</span>
                      <h3 className="facility-card-title">
                        वडास्तरीय नागरिक बडापत्र ({toNp(filteredServices.length)} / {toNp(allServices.length)} सेवा)
                      </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <a href="/citizen-portal" className="btn-action-pill primary" style={{ fontSize: '0.78rem', padding: '5px 12px', textDecoration: 'none' }}>
                        📄 अनलाइन सिफारिस आवेदन
                      </a>
                      <a href="/badapatra" className="btn-action-pill" style={{ fontSize: '0.78rem', padding: '5px 12px', textDecoration: 'none' }}>
                        पूर्ण बडापत्र पोर्टल →
                      </a>
                    </div>
                  </div>

                  {/* Search & Category Filter */}
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={charterSearch}
                      onChange={(e) => setCharterSearch(e.target.value)}
                      placeholder="सेवा, कागजात वा जिम्मेवार अधिकारी खोज्नुहोस्..."
                      style={{
                        flex: '1 1 240px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.86rem',
                        outline: 'none',
                      }}
                    />
                    {categories.length > 1 && (
                      <select
                        value={charterCategory}
                        onChange={(e) => setCharterCategory(e.target.value)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          background: '#fff',
                        }}
                      >
                        <option value="all">सबै सेवा वर्ग ({toNp(allServices.length)})</option>
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="facility-table-wrapper">
                    <table className="facility-table">
                      <thead>
                        <tr>
                          <th>क्र.सं.</th>
                          <th>सेवाको नाम</th>
                          <th>लाग्ने समय</th>
                          <th>दस्तुर / शुल्क</th>
                          <th>जिम्मेवार अधिकारी / कक्ष</th>
                          <th>आवश्यक कागजात</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredServices.length > 0 ? filteredServices.map((srv: any, i: number) => (
                          <tr key={srv.id || i}>
                            <td>{toNp(i + 1)}</td>
                            <td>
                              <strong>{srv.service}</strong>
                              {srv.category && (
                                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>{srv.category}</div>
                              )}
                            </td>
                            <td><span style={{ color: '#059669', fontWeight: 600 }}>{srv.timeline}</span></td>
                            <td>{srv.fee}</td>
                            <td style={{ fontSize: '12.5px' }}>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>{srv.official || 'वडा सचिव / वडा अध्यक्ष'}</div>
                              {srv.room && <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{srv.room}</div>}
                            </td>
                            <td style={{ fontSize: '12.5px', color: '#475569', maxWidth: '300px' }}>
                              {Array.isArray(srv.requiredDocuments) && srv.requiredDocuments.length > 1 ? (
                                <ul style={{ margin: 0, paddingLeft: '16px', lineHeight: 1.5 }}>
                                  {srv.requiredDocuments.slice(0, 5).map((doc: string, di: number) => (
                                    <li key={di}>{doc}</li>
                                  ))}
                                </ul>
                              ) : (
                                srv.docs
                              )}
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
                              खोजिएको सेवा फेला परेन।
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🥾</span>
                  <h3 className="facility-card-title">पदमार्ग तथा दैनिक यात्रा तालिका (Trek Itinerary)</h3>
                </div>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>दिन</th>
                        <th>पदमार्ग खण्ड</th>
                        <th>उचाइ</th>
                        <th>हिँड्ने समय</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.itinerary?.map((it: any, i: number) => (
                        <tr key={i}>
                          <td><strong>{it.day}</strong></td>
                          <td>{it.route}</td>
                          <td><span style={{ color: '#d97706', fontWeight: 700 }}>{it.altitude}</span></td>
                          <td>{it.hours}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: शिक्षक / बजेट / होमस्टे */}
        {activeTab === 3 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>👨‍🏫</span>
                  <h3 className="facility-card-title">शिक्षक तथा कर्मचारी दरबन्दी विवरण</h3>
                </div>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>क्र.सं.</th>
                        <th>शिक्षकको नाम</th>
                        <th>पद / विषय</th>
                        <th>शैक्षिक योग्यता</th>
                        <th>दरबन्दी प्रकार</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.teachers?.map((t: any, i: number) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td><strong>{t.name}</strong></td>
                          <td>{t.role}</td>
                          <td>{t.qualification}</td>
                          <td><span className="badge-tag light" style={{ color: '#0f172a' }}>{t.type}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (
              <div className="facility-card-box" style={{ borderTop: '3px solid #D97706' }}>
                <div className="facility-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '22px' }}>🏗️</span>
                    <h3 className="facility-card-title">चालु विकास बजेट तथा योजनाहरू ({toNp(data.developmentProjects?.length || 0)})</h3>
                  </div>
                  {data.projectSummary && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700 }}>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E' }}>
                        कुल बजेट: {toNp(formatNepaliBudget(data.projectSummary.totalBudget))}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#DCFCE7', color: '#166534' }}>
                        सम्पन्न: {toNp(data.projectSummary.completedCount)}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#DBEAFE', color: '#1E40AF' }}>
                        औसत प्रगति: {toNp(data.projectSummary.avgProgress)}%
                      </span>
                    </div>
                  )}
                </div>
                {Array.isArray(data.developmentProjects) && data.developmentProjects.length > 0 ? (
                  <div className="facility-table-wrapper">
                    <table className="facility-table">
                      <thead>
                        <tr>
                          <th>क्र.सं.</th>
                          <th>योजनाको नाम</th>
                          <th>क्षेत्र / आ.व.</th>
                          <th>विनियोजित बजेट</th>
                          <th>भौतिक प्रगति</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.developmentProjects.map((p: any, i: number) => {
                          const pct = Math.min(100, Math.max(0, Number(p.progressPercentage ?? 0)));
                          return (
                            <tr key={p.id || i}>
                              <td>{toNp(i + 1)}</td>
                              <td>
                                <strong>{p.name}</strong>
                                {(p.location || p.marfat) && (
                                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                                    {[p.location, p.marfat].filter(Boolean).join(' • ')}
                                  </div>
                                )}
                              </td>
                              <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                                <div>{p.sector || 'पूर्वाधार'}</div>
                                {p.fiscalYear && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>आ.व. {toNp(p.fiscalYear)}</div>}
                              </td>
                              <td><span style={{ color: '#059669', fontWeight: 700 }}>{toNp(p.budget)}</span></td>
                              <td style={{ minWidth: '140px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#10b981' : '#2563eb', borderRadius: '999px' }} />
                                  </div>
                                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: pct >= 100 ? '#059669' : '#1d4ed8' }}>
                                    {toNp(p.progress || `${pct}%`)}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>यस वडामा हाल सार्वजनिक योजना प्रविष्ट गरिएको छैन।</p>
                )}
              </div>
            )}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🏡</span>
                  <h3 className="facility-card-title">होटल, होमस्टे तथा स्थानीय सेवा</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  {data.homestays?.map((h: any, i: number) => (
                    <div key={i} className="objective-item" style={{ borderLeftColor: '#059669' }}>
                      <span>🏨</span>
                      <div>
                        <strong>{h.name}</strong>
                        <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: 4 }}>
                          क्षमता: {h.capacity} | दर: {h.rateAvg} | 📞 {h.contact}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: मूल्याङ्कन स्थिति (SMEPMS / Health Indicators / Demographics / Safety) */}
        {activeTab === 4 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>📈</span>
                  <h3 className="facility-card-title">समग्र विद्यालय मूल्याङ्कन स्थिति (SMEPMS Score)</h3>
                </div>

                <div style={{ background: '#eff6ff', padding: '16px 20px', borderRadius: '10px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '13px', color: '#1e40af', fontWeight: 700 }}>वर्तमान स्कोर (Current Score)</span>
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#1d4ed8' }}>{data.assessment?.currentScore || 84.5}%</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>लक्ष्य स्कोर: {data.assessment?.targetScore || 90}%</span>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: '#059669' }}>वर्गीकरण: {data.assessment?.classification || 'उत्कृष्ट'}</div>
                  </div>
                </div>

                {/* 5-tier classification scale bar */}
                <div className="assessment-scale-bar">
                  {data.assessment?.scale?.map((tier: any, i: number) => (
                    <div key={i} className={`scale-tier ${tier.current ? 'active' : ''}`} style={tier.current ? { background: tier.color, borderColor: tier.color } : {}}>
                      <div style={{ fontWeight: 800 }}>{tier.level}</div>
                      <div style={{ fontSize: '10.5px', opacity: 0.9 }}>{tier.range}</div>
                    </div>
                  ))}
                </div>

                {/* Indicator-wise Marks Breakdown Table */}
                <h4 style={{ margin: '20px 0 10px', fontSize: '16px' }}>सूचकहरूको प्राप्तांक तथा वर्गीकरण</h4>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>क्र.सं.</th>
                        <th>मूल्याङ्कन सूचक</th>
                        <th>पूर्णांक</th>
                        <th>प्राप्तांक</th>
                        <th>प्रतिशत</th>
                        <th>वर्गीकरण</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.assessment?.indicators?.map((ind: any, i: number) => (
                        <tr key={i}>
                          <td>{ind.sn}</td>
                          <td><strong>{ind.title}</strong></td>
                          <td>{ind.fullMarks}</td>
                          <td><strong>{ind.obtainedMarks}</strong></td>
                          <td><span style={{ color: '#059669', fontWeight: 700 }}>{ind.percentage}%</span></td>
                          <td><span className="badge-tag light" style={{ color: '#1d4ed8' }}>{ind.classification}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {facilityType === 'health_post' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>💊</span>
                  <h3 className="facility-card-title">अत्यावश्यक औषधि तथा स्वास्थ्य सूचक स्थिति</h3>
                </div>
                <p className="facility-paragraph">
                  नेपाल सरकारले निःशुल्क वितरणका लागि तोकेका ९८ प्रकारका अत्यावश्यक औषधिहरूको मौज्दात १००% पूर्ण रहेको छ।
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  {data.medicineStock?.criticalStockList?.map((med: string, i: number) => (
                    <div key={i} className="objective-item" style={{ borderLeftColor: '#10b981', fontSize: '13px' }}>
                      <span>💊</span>
                      <span><strong>{med}</strong> (पर्याप्त)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (
              <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>📊</span>
                  <h3 className="facility-card-title">वडाको जनसाङ्ख्यिक तथा बस्ती विवरण</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                  <div style={{ background: '#EFF6FF', borderRadius: '10px', padding: '12px', border: '1px solid #BFDBFE' }}>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>कुल जनसंख्या</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#003893' }}>{toNp(Number(data.kpis?.totalPopulation || 0).toLocaleString('en-IN'))}</div>
                  </div>
                  <div style={{ background: '#ECFDF5', borderRadius: '10px', padding: '12px', border: '1px solid #A7F3D0' }}>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>कुल साक्षरता दर</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#059669' }}>{toNp(data.demographics?.literacyRate || 0)}%</div>
                  </div>
                  <div style={{ background: '#FEF2F2', borderRadius: '10px', padding: '12px', border: '1px solid #FECACA' }}>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>कुल घरधुरी</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#DC143C' }}>{toNp(Number(data.kpis?.totalHouseholds || 0).toLocaleString('en-IN'))}</div>
                  </div>
                </div>

                {Array.isArray(data.demographics?.ethnicDistribution) && data.demographics.ethnicDistribution.length > 0 && (
                  <div style={{ marginBottom: '18px' }}>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a' }}>जातजातिगत वितरण</h4>
                    <div className="facility-table-wrapper">
                      <table className="facility-table">
                        <thead>
                          <tr>
                            <th>जातजाति समूह</th>
                            <th>जनसंख्या हिस्सा (%)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.demographics.ethnicDistribution.map((eth: any, i: number) => (
                            <tr key={i}>
                              <td><strong>{eth.group}</strong></td>
                              <td style={{ minWidth: '160px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ width: `${Math.min(100, Number(eth.percentage || 0))}%`, height: '100%', background: '#003893', borderRadius: '999px' }} />
                                  </div>
                                  <strong>{toNp(eth.percentage)}%</strong>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {Array.isArray(data.demographics?.motherTongues) && data.demographics.motherTongues.length > 0 && (
                  <div style={{ marginBottom: '18px' }}>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a' }}>मातृभाषागत विवरण</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {data.demographics.motherTongues.map((mt: any, i: number) => (
                        <span key={i} style={{ padding: '6px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #CBD5E1', fontSize: '0.83rem', fontWeight: 600 }}>
                          {mt.group}: <strong style={{ color: '#003893' }}>{toNp(mt.percentage)}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(data.demographics?.ageDistribution) && data.demographics.ageDistribution.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a' }}>उमेर समूहगत विवरण</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {data.demographics.ageDistribution.map((ag: any, i: number) => (
                        <span key={i} style={{ padding: '6px 12px', borderRadius: '8px', background: '#EFF6FF', border: '1px solid #BFDBFE', fontSize: '0.83rem', fontWeight: 600 }}>
                          {ag.group}: <strong style={{ color: '#1E40AF' }}>{toNp(ag.percentage)}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>⚠️</span>
                  <h3 className="facility-card-title">मौसम, लेक लाग्ने (AMS) सुरक्षा तथा पूर्वतयारी</h3>
                </div>
                <ul className="objective-list">
                  {data.safetyTips?.map((tip: string, i: number) => (
                    <li key={i} className="objective-item" style={{ borderLeftColor: '#ef4444' }}>
                      <span>⚠️</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: स्थान तथा इन्टिग्रेटेड नक्सा */}
        {activeTab === 5 && (
          <div className="facility-tab-content">
            <div className="facility-card-box">
              <div className="facility-card-header" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '22px' }}>🗺️</span>
                  <h3 className="facility-card-title">भौगोलिक अवस्थिति तथा Shapely बफर विश्लेषण</h3>
                </div>

                {/* Map Layer Switcher */}
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    onClick={() => changeTileLayer('satellite')}
                    className={`btn-action-pill ${selectedMapLayer === 'satellite' ? 'primary' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    🛰️ स्याटेलाइट
                  </button>
                  <button
                    onClick={() => changeTileLayer('streets')}
                    className={`btn-action-pill ${selectedMapLayer === 'streets' ? 'primary' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    🗺️ सडक
                  </button>
                  <button
                    onClick={() => changeTileLayer('terrain')}
                    className={`btn-action-pill ${selectedMapLayer === 'terrain' ? 'primary' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    ⛰️ टोपो
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 12px', fontSize: '13px', color: '#475569' }}>
                <span>
                  📍 GPS अक्षांश: <strong>{data.lat?.toFixed(5)}° N</strong> | देशान्तर: <strong>{data.lng?.toFixed(5)}° E</strong>
                </span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-action-pill"
                  style={{ color: '#0284c7', borderColor: '#0284c7' }}
                >
                  🗺️ Google Map मा नेभिगेट गर्नुहोस्
                </a>
              </div>

              {/* Leaflet Map Canvas */}
              <div ref={mapContainerRef} className="facility-map-box" />

              {facilityType === 'ward_office' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '10px', fontSize: '0.8rem', color: '#475569' }}>
                  <span>🏛️ वडा कार्यालय</span>
                  <span>🏫 विद्यालय ({toNp(data.wardSchools?.length || 0)})</span>
                  <span>🏥 स्वास्थ्य संस्था ({toNp(data.wardHealthFacilities?.length || 0)})</span>
                  <span>🏔️ पर्यटकीय स्थल ({toNp(data.wardTourismSites?.length || 0)})</span>
                  {data.wardGeoJson && <span style={{ color: '#DC143C', fontWeight: 700 }}>▭ वास्तविक वडा सिमाना (GeoJSON)</span>}
                </div>
              )}

              {/* Contact Info Box below map */}
              <div style={{ marginTop: 20, padding: 16, background: '#f8fafc', borderRadius: 8, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>📞 आधिकारिक सम्पर्क</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{data.contact || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>✉️ इमेल ठेगाना</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{data.email || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>📍 प्रशासनिक ठेगाना</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{data.municipality || '-'}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="facility-toast">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

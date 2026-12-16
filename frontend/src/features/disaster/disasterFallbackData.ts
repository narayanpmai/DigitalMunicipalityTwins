import type {
  DisasterFundDistribution,
  ReliefInventoryItem,
  VulnerableSettlement,
} from '../../api/disaster';

export interface BroadcastRecord {
  id: string;
  title: string;
  message: string;
  hazardType: string;
  severity: string;
  targetWard: number | 'all';
  channels: string[];
  recipientsCount: number;
  status: string;
  timestampBs: string;
}

export interface BroadcastStats {
  totalAlertsDispatched: number;
  totalSmsDelivered: number;
  deliverySuccessRate: number;
}

export const INITIAL_RELIEF_INVENTORY: ReliefInventoryItem[] = [
  { id: 'rel-1', itemName: 'हेभी-ड्युटी वाटरप्रुफ त्रिपाल (Tarpaulins)', category: 'shelter', quantity: 450, unit: 'थान', warehouseLocation: 'थाङपालधाप पालिका मुख्य गोदाम', wardNumber: 4, condition: 'good', lastUpdatedBs: '२०८१-०५-१०', contactPerson: 'सुरेश श्रेष्ठ (जिन्सी शाखा)' },
  { id: 'rel-2', itemName: 'पारिवारिक टेन्ट सेट (६-८ जना क्षमता)', category: 'shelter', quantity: 80, unit: 'सेट', warehouseLocation: 'भोताङ आपतकालीन संकलन डिपो', wardNumber: 3, condition: 'good', lastUpdatedBs: '२०८१-०५-०५', contactPerson: 'पेम्बा तामाङ' },
  { id: 'rel-3', itemName: 'न्यानो कम्बल तथा म्याट्रेस सेट', category: 'clothing', quantity: 620, unit: 'थान', warehouseLocation: 'मानेखर्क विपद् उप-केन्द्र', wardNumber: 5, condition: 'good', lastUpdatedBs: '२०८१-०४-२८', contactPerson: 'मिङ्मार शेर्पा' },
  { id: 'rel-4', itemName: 'खोज तथा उद्धार डोरी र लाइफ ज्याकेट सेट', category: 'search_rescue', quantity: 45, unit: 'सेट', warehouseLocation: 'मेलम्ची रिभर बेस क्याम्प', wardNumber: 2, condition: 'good', lastUpdatedBs: '२०८१-०५-१२', contactPerson: 'प्रहरी चौकी तिम्बु' },
  { id: 'rel-5', itemName: 'स्ट्रेचर तथा आकस्मिक औषधि किट (First Aid Box)', category: 'medical', quantity: 35, unit: 'सेट', warehouseLocation: 'थाङपालकोट स्वास्थ्य चौकी', wardNumber: 6, condition: 'good', lastUpdatedBs: '२०८१-०५-१५', contactPerson: 'डा. अनिता थापा' },
  { id: 'rel-6', itemName: 'पेट्रोल जेनेरेटर (३.५ KVA) र बत्ती सेट', category: 'search_rescue', quantity: 6, unit: 'थान', warehouseLocation: 'पालिका कार्यसञ्चालन केन्द्र (EOC)', wardNumber: 4, condition: 'needs_restock', lastUpdatedBs: '२०८१-०४-१५', contactPerson: 'सुरेश श्रेष्ठ' },
  { id: 'rel-7', itemName: 'सुक्खा खाद्यान्न तथा प्रोटिन पोषण प्याक', category: 'food', quantity: 300, unit: 'प्याक', warehouseLocation: 'थाङपालधाप पालिका मुख्य गोदाम', wardNumber: 4, condition: 'good', lastUpdatedBs: '२०८१-०५-०२', contactPerson: 'सुरेश श्रेष्ठ' },
];

export const INITIAL_RELIEF_FUNDS: DisasterFundDistribution[] = [
  { id: 'df-1', disasterTitle: 'मानेखर्क भिरालो पहिरो विस्थापित', wardNumber: 5, beneficiaryName: 'राम बहादुर तामाङ', citizenshipNo: '२७-०१-७२-०३४२१', familyCount: 5, reliefType: 'नगद राहत (DBT)', amountNPR: 25000, distributionDateBs: '२०८१-०५-०४', disbursedByOfficer: 'नवराज पौडेल (विपद् अधिकृत)', voucherNo: 'VOUCH-DIS-२०८१-००१', status: 'वितरण सम्पन्न' },
  { id: 'df-2', disasterTitle: 'तिम्बु खोला बाढी कटान राहत', wardNumber: 2, beneficiaryName: 'फुर्बा शेर्पा', citizenshipNo: '२७-०१-६८-०९१२३', familyCount: 4, reliefType: 'त्रिपाल/टेन्ट', amountNPR: 12000, distributionDateBs: '२०८१-०५-०८', disbursedByOfficer: 'सुरेश श्रेष्ठ (जिन्सी शाखा)', voucherNo: 'VOUCH-DIS-२०८१-००२', status: 'वितरण सम्पन्न' },
  { id: 'df-3', disasterTitle: 'भोताङ भारी वर्षा जमिन कटान', wardNumber: 3, beneficiaryName: 'माया तामाङ', citizenshipNo: '२७-०१-७५-११४५६', familyCount: 6, reliefType: 'खाद्यान्न सामग्री', amountNPR: 15000, distributionDateBs: '२०८१-०५-११', disbursedByOfficer: 'नवराज पौडेल (विपद् अधिकृत)', voucherNo: 'VOUCH-DIS-२०८१-००३', status: 'वितरण सम्पन्न' },
  { id: 'df-4', disasterTitle: 'बाँसखर्क हावाहुरी तथा छाना उडाएको', wardNumber: 1, beneficiaryName: 'दिल बहादुर घले', citizenshipNo: '२७-०१-७०-०५६७८', familyCount: 4, reliefType: 'पुनर्स्थापना सहयोग', amountNPR: 20000, distributionDateBs: '२०८१-०५-१६', disbursedByOfficer: 'नवराज पौडेल (विपद् अधिकृत)', voucherNo: 'VOUCH-DIS-२०८१-००४', status: 'वितरण सम्पन्न' },
];

export const INITIAL_VULNERABLE_SETTLEMENTS: VulnerableSettlement[] = [
  { id: 'vs-1', settlementName: 'मानेखर्क भिरालो बस्ती (माथिल्लो टोल)', wardNumber: 5, hazardType: 'पहिरो (Landslide)', riskLevel: 'अति उच्च', atRiskHouseholds: 42, atRiskPopulation: 195, resettlementPriority: 'तत्काल सुरक्षित स्थानान्तरण', safeShelterName: 'मानेखर्क सामुदायिक भवन तथा मा.वि.', focalPerson: 'मिङ्मार शेर्पा', focalPersonPhone: '९८४१२२३३४४' },
  { id: 'vs-2', settlementName: 'तिम्बु खोला तटीय बजार तथा बस्ती', wardNumber: 2, hazardType: 'बाढी/कटान (Flood)', riskLevel: 'उच्च', atRiskHouseholds: 28, atRiskPopulation: 130, resettlementPriority: 'तटबन्धन/रोकथाम निर्माण', safeShelterName: 'तिम्बु स्वास्थ्य चौकी भवन', focalPerson: 'पेम्बा दोर्जे', focalPersonPhone: '९८४१५५६६७७' },
  { id: 'vs-3', settlementName: 'भोताङ लेकाली भिर बस्ती', wardNumber: 3, hazardType: 'पहिरो (Landslide)', riskLevel: 'अति उच्च', atRiskHouseholds: 25, atRiskPopulation: 115, resettlementPriority: 'तत्काल सुरक्षित स्थानान्तरण', safeShelterName: 'भोताङ कभर्ड हल', focalPerson: 'दावा लामा', focalPersonPhone: '९८५१२३४५६७' },
  { id: 'vs-4', settlementName: 'सेर्माथाङ डाँडा बस्ती', wardNumber: 3, hazardType: 'हिमपात/हिमपहिरो (Snow)', riskLevel: 'मध्यम', atRiskHouseholds: 18, atRiskPopulation: 76, resettlementPriority: 'पूर्वतयारी तथा सतर्कता', safeShelterName: 'सेर्माथाङ गुम्बा परिसर', focalPerson: 'तेन्जिङ नोर्बु', focalPersonPhone: '९८४१६६७७८८' },
  { id: 'vs-5', settlementName: 'बरुवा खोला गल्छी बस्ती', wardNumber: 8, hazardType: 'बाढी/कटान (Flood)', riskLevel: 'उच्च', atRiskHouseholds: 22, atRiskPopulation: 104, resettlementPriority: 'तटबन्धन/रोकथाम निर्माण', safeShelterName: 'बरुवा आधारभूत विद्यालय', focalPerson: 'सूर्य बहादुर तामाङ', focalPersonPhone: '९८०८१२३४५६' },
];

export const RAMECHHAP_RELIEF_INVENTORY: ReliefInventoryItem[] = [
  { id: 'rm-rel-1', itemName: 'हेभी-ड्युटी वाटरप्रुफ त्रिपाल (Tarpaulins)', category: 'shelter', quantity: 520, unit: 'थान', warehouseLocation: 'रामेछाप नगरपालिका मुख्य गोदाम (वडा ८)', wardNumber: 8, condition: 'good', lastUpdatedBs: '२०८१-०७-१५', contactPerson: 'राजन के.सी. (जिन्सी शाखा)' },
  { id: 'rm-rel-2', itemName: 'पारिवारिक टेन्ट सेट (६-८ जना क्षमता)', category: 'shelter', quantity: 95, unit: 'सेट', warehouseLocation: 'साँघुटार आपतकालीन डिपो (वडा ३)', wardNumber: 3, condition: 'good', lastUpdatedBs: '२०८१-०७-१२', contactPerson: 'पदम मगर' },
  { id: 'rm-rel-3', itemName: 'न्यानो कम्बल तथा म्याट्रेस सेट', category: 'clothing', quantity: 710, unit: 'थान', warehouseLocation: 'रामपुर विपद् उप-केन्द्र (वडा ५)', wardNumber: 5, condition: 'good', lastUpdatedBs: '२०८१-०७-१०', contactPerson: 'लक्ष्मी श्रेष्ठ' },
  { id: 'rm-rel-4', itemName: 'तामाकोशी जल उद्धार लाइफ ज्याकेट र रबर बोट सेट', category: 'search_rescue', quantity: 32, unit: 'सेट', warehouseLocation: 'सुकाजोर रिभर बेस क्याम्प (वडा ७)', wardNumber: 7, condition: 'good', lastUpdatedBs: '२०८१-०७-१४', contactPerson: 'जिल्ला विपद् समन्वय टोली' },
  { id: 'rm-rel-5', itemName: 'आकस्मिक औषधि तथा प्राथमिक उपचार किट', category: 'medical', quantity: 48, unit: 'सेट', warehouseLocation: 'रामेछाप बजार स्वास्थ्य कक्ष', wardNumber: 8, condition: 'good', lastUpdatedBs: '२०८१-०७-१८', contactPerson: 'डा. सुवास श्रेष्ठ' },
];

export const RAMECHHAP_RELIEF_FUNDS: DisasterFundDistribution[] = [
  { id: 'rm-df-1', disasterTitle: 'सुकाजोर–तामाकोशी तटीय बाढी कटान राहत', wardNumber: 7, beneficiaryName: 'हर्क बहादुर माझी', citizenshipNo: '२१-०१-७१-०१४५६', familyCount: 5, reliefType: 'नगद राहत (DBT)', amountNPR: 30000, distributionDateBs: '२०८१-०६-१८', disbursedByOfficer: 'रमेश अधिकारी (विपद् फोकल पर्सन)', voucherNo: 'RM-VCH-DIS-०८१-००१', status: 'वितरण सम्पन्न' },
  { id: 'rm-df-2', disasterTitle: 'गोठगाउँ भिरालो पहिरो विस्थापित परिवार', wardNumber: 1, beneficiaryName: 'श्याम कुमार कार्की', citizenshipNo: '२१-०१-६९-०४२१०', familyCount: 4, reliefType: 'पुनर्स्थापना सहयोग', amountNPR: 25000, distributionDateBs: '२०८१-०६-२४', disbursedByOfficer: 'रमेश अधिकारी (विपद् फोकल पर्सन)', voucherNo: 'RM-VCH-DIS-०८१-००२', status: 'वितरण सम्पन्न' },
  { id: 'rm-df-3', disasterTitle: 'साँघुटार हावाहुरी तथा असिनापानी क्षति राहत', wardNumber: 3, beneficiaryName: 'सीता कुमारी तामाङ', citizenshipNo: '२१-०१-७४-०८९१२', familyCount: 6, reliefType: 'त्रिपाल/टेन्ट', amountNPR: 15000, distributionDateBs: '२०८१-०७-०३', disbursedByOfficer: 'राजन के.सी. (जिन्सी शाखा)', voucherNo: 'RM-VCH-DIS-०८१-००३', status: 'वितरण सम्पन्न' },
];

export const RAMECHHAP_VULNERABLE_SETTLEMENTS: VulnerableSettlement[] = [
  { id: 'rm-vs-1', settlementName: 'सुकाजोर–तामाकोशी तटीय बस्ती', wardNumber: 7, hazardType: 'बाढी/कटान (Flood)', riskLevel: 'अति उच्च', atRiskHouseholds: 54, atRiskPopulation: 238, resettlementPriority: 'तटबन्धन/रोकथाम निर्माण', safeShelterName: 'सुकाजोर मा.वि. प्राङ्गण', focalPerson: 'बिष्णु कुमार माझी', focalPersonPhone: '९८४४११०२९३' },
  { id: 'rm-vs-2', settlementName: 'गोठगाउँ उपल्लो भिर बस्ती', wardNumber: 1, hazardType: 'पहिरो (Landslide)', riskLevel: 'अति उच्च', atRiskHouseholds: 36, atRiskPopulation: 162, resettlementPriority: 'तत्काल सुरक्षित स्थानान्तरण', safeShelterName: 'गोठगाउँ सामुदायिक भवन', focalPerson: 'प्रेम कार्की', focalPersonPhone: '९८४४०९८८११' },
  { id: 'rm-vs-3', settlementName: 'साँघुटार लिखु बगर क्षेत्र', wardNumber: 3, hazardType: 'बाढी/कटान (Flood)', riskLevel: 'उच्च', atRiskHouseholds: 31, atRiskPopulation: 140, resettlementPriority: 'तटबन्धन/रोकथाम निर्माण', safeShelterName: 'साँघुटार बहुउद्देश्यीय कभर्ड हल', focalPerson: 'नारायण मगर', focalPersonPhone: '९८४४१५२२३०' },
  { id: 'rm-vs-4', settlementName: 'ल्याङ्ल्याङ सुख्खा तथा डढेलो संवेदनशील बस्ती', wardNumber: 9, hazardType: 'डढेलो (Wildfire)', riskLevel: 'उच्च', atRiskHouseholds: 29, atRiskPopulation: 128, resettlementPriority: 'पूर्वतयारी तथा सतर्कता', safeShelterName: 'ल्याङ्ल्याङ आधारभूत विद्यालय', focalPerson: 'दावा तामाङ', focalPersonPhone: '९८६०५५४४३३' },
];

import { PANCHPOKHARI_TRAIL_HOTELS, PANCHPOKHARI_WAYPOINTS } from '../../data/panchpokhariTrailData';
import type { Hotel, Destination } from '../../api/tourism';
import type { Shelter } from '../../api/disaster';
import type { Complaint } from '../../types/complaint';

export interface BufferResult {
  center: { lat: number; lng: number };
  buffer_radius_meters: number;
  geojson: any;
}

export interface RiskResult {
  ward_no: number;
  hazard_type: string;
  hazard_score: number;
  risk_level: string;
  facilities_at_risk_count: number;
  high_risk_facilities: string[];
  recommended_action: string;
  evacuation_center?: string;
}

export interface BuildFacilitiesParams {
  facilities: any[];
  businesses: any[];
  assets: any[];
  hotels: Hotel[];
  destinations: Destination[];
  shelters: Shelter[];
  complaints: Complaint[];
  citizenServices: any[];
  ambulances: any[];
  projects: any[];
  buildingPermits: any[];
  coops: any[];
  schools: any[];
  naturalResources: any[];
  envRisks: any[];
  locationOverrides: Record<string, { lat: number; lng: number }>;
  isPanchpokhari: boolean;
  isRamechhap: boolean;
  totalWards: number;
  palikaDefaultCenter: [number, number];
  settings: any;
}

export function buildAllFacilities({
  facilities,
  businesses,
  assets,
  hotels,
  destinations,
  shelters,
  complaints,
  citizenServices,
  ambulances,
  projects,
  buildingPermits,
  coops,
  schools,
  naturalResources,
  envRisks,
  locationOverrides,
  isPanchpokhari,
  isRamechhap,
  totalWards,
  palikaDefaultCenter,
  settings,
}: BuildFacilitiesParams): any[] {
    const list = [...facilities];

    const WARD_OFFSETS: Record<number, { lat: number; lng: number }> = isRamechhap
      ? {
          1: { lat: 27.383904, lng: 86.202879 },
          2: { lat: 27.366058, lng: 86.175799 },
          3: { lat: 27.355959, lng: 86.207401 },
          4: { lat: 27.310231, lng: 86.205605 },
          5: { lat: 27.272306, lng: 86.169852 },
          6: { lat: 27.314877, lng: 86.150211 },
          7: { lat: 27.302287, lng: 86.107789 },
          8: { lat: 27.320147, lng: 86.081933 },
          9: { lat: 27.326699, lng: 86.057146 },
        }
      : {
          1: { lat: 28.025, lng: 85.690 },
          2: { lat: 27.995, lng: 85.670 },
          3: { lat: 27.980, lng: 85.655 },
          4: { lat: 27.965, lng: 85.645 },
          5: { lat: 27.950, lng: 85.630 },
          6: { lat: 27.9736, lng: 85.6425 },
          7: { lat: 27.935, lng: 85.615 },
          8: { lat: 27.920, lng: 85.600 },
        };

    businesses.forEach((b: any, idx: number) => {
      const coord = WARD_OFFSETS[b.wardNumber] || WARD_OFFSETS[6];
      list.push({
        id: `biz-${b.id || idx}`,
        name: b.businessName,
        type: 'business',
        wardNo: b.wardNumber || 6,
        lat: coord.lat + (idx * 0.001 - 0.002),
        lng: coord.lng + (idx * 0.0015 - 0.002),
        categoryNepali: b.category || 'व्यापार तथा पसल',
        contact: b.proprietorPhone || b.proprietorName,
        elevation: 1950,
      } as any);
    });

    assets.forEach((a: any, idx: number) => {
      const coord = WARD_OFFSETS[a.wardNumber] || WARD_OFFSETS[6];
      list.push({
        id: `asset-${a.id || idx}`,
        name: a.assetName,
        type: 'asset',
        wardNo: a.wardNumber || 6,
        lat: coord.lat + (idx * 0.0012 - 0.001),
        lng: coord.lng - (idx * 0.001 - 0.001),
        categoryNepali: `मलेप जिन्सी: ${a.category || 'सम्पत्ति'}`,
        contact: a.assetCode,
        elevation: 1960,
      } as any);
    });

    // Real Tourist Destinations from Database
    destinations.forEach((d: Destination, idx: number) => {
      const coord = WARD_OFFSETS[d.wardNo || 3] || WARD_OFFSETS[3];
      list.push({
        id: `dest-${d.id || idx}`,
        name: d.name,
        type: 'viewpoint',
        wardNo: d.wardNo || 3,
        lat: d.lat || (coord.lat + (idx * 0.002 - 0.003)),
        lng: d.lng || (coord.lng + (idx * 0.0025 - 0.002)),
        categoryNepali: `पर्यटन: ${d.category === 'lake' ? 'पवित्र कुण्ड/ताल' : d.category === 'peak' ? 'हिमशिखर' : 'सम्पदा'}`,
        contact: d.trekDuration ? `अवधि: ${d.trekDuration}` : undefined,
        elevation: d.altitudeMeters || 2400,
        description: d.description,
        imageUrl: d.imageUrl,
      } as any);
    });

    // Real Hotels & Homestays from Database
    hotels.forEach((h: Hotel, idx: number) => {
      const coord = WARD_OFFSETS[h.wardNo || 3] || WARD_OFFSETS[3];
      list.push({
        id: `hotel-${h.id || idx}`,
        name: h.name,
        type: 'hotel',
        wardNo: h.wardNo || 3,
        lat: (coord.lat + (idx * 0.0018 - 0.002)),
        lng: (coord.lng + (idx * 0.0015 - 0.002)),
        categoryNepali: h.type === 'homestay' ? 'ग्रामीण होमस्टे' : 'पर्यटन होटल',
        contact: h.contactNumber || h.phone || h.ownerName,
        elevation: 1800,
        capacity: h.capacity,
        price: h.pricePerNight,
        imageUrl: h.imageUrl,
      } as any);
    });

    // Authentic Panchpokhari Trekking Route Hotels & Lodges (Panchpokhari only)
    if (isPanchpokhari) {
      PANCHPOKHARI_TRAIL_HOTELS.forEach((th) => {
        list.push({
          id: `trail-${th.id}`,
          name: th.name,
          type: 'hotel',
          wardNo: 3,
          lat: th.lat,
          lng: th.lng,
          categoryNepali: `पदमार्ग ${th.typeNepali}`,
          contact: `${th.ownerName} (${th.phone})`,
          elevation: th.altitudeMeters,
          capacity: th.bedCapacity,
          price: th.priceRange,
          imageUrl: th.imageUrl,
          description: th.description,
        } as any);
      });

      // Panchpokhari Trekking Route Waypoints
      PANCHPOKHARI_WAYPOINTS.forEach((wp) => {
        list.push({
          id: `waypoint-${wp.id}`,
          name: wp.name,
          type: 'viewpoint',
          wardNo: 3,
          lat: wp.lat,
          lng: wp.lng,
          categoryNepali: `पदमार्ग स्थान (${wp.nameEn})`,
          contact: `उचाइ: ${wp.altitudeMeters} मिटर`,
          elevation: wp.altitudeMeters,
          description: wp.description,
        } as any);
      });
    }

    // Real Safe Evacuation Shelters from Disaster Database
    shelters.forEach((sh: Shelter, idx: number) => {
      const coord = WARD_OFFSETS[sh.wardNumber] || WARD_OFFSETS[4];
      list.push({
        id: `shelter-${sh.id || idx}`,
        name: sh.name,
        type: 'shelter',
        wardNo: sh.wardNumber || 4,
        lat: sh.lat || (coord.lat + (idx * 0.0012 - 0.001)),
        lng: sh.lng || (coord.lng + (idx * 0.0012 - 0.001)),
        categoryNepali: `सुरक्षित आश्रयस्थल (क्षमता: ${sh.capacity} जना)`,
        contact: sh.contactPhone ? `${sh.contactPerson ? sh.contactPerson + ': ' : ''}${sh.contactPhone}` : 'सम्पर्क उपलब्ध छैन',
        elevation: 2050,
        address: sh.location,
        capacity: sh.capacity,
        hasWater: sh.hasWater,
        hasPowerBackup: sh.hasPowerBackup,
      } as any);
    });

    // Agricultural Collection Centers, Cold Storage & Vet Hubs (Tenant-isolated)
    const agriFacilities = isPanchpokhari ? [
      {
        id: 'agri-bhotang-hub',
        name: 'भोताङ कृषि उपज संकलन केन्द्र',
        type: 'agriculture',
        wardNo: 3,
        lat: 27.9352,
        lng: 85.5861,
        categoryNepali: 'कृषि उपज संकलन केन्द्र (आलु, सिमी, किबी)',
        contact: 'दावा साङ्गे शेर्पा: ९८४१२३८९१०',
        elevation: 2150,
        address: 'भोताङ, गाम्चेत बजार',
        capacity: 120,
      },
      {
        id: 'agri-thangpalkot-kiwi',
        name: 'थाङपालकोट किबी तथा फलफूल संकलन केन्द्र',
        type: 'agriculture',
        wardNo: 2,
        lat: 27.9150,
        lng: 85.5684,
        categoryNepali: 'फलफूल संकलन केन्द्र (किबी तथा सिमी)',
        contact: 'पेम्बा दोर्जे तामाङ: ९८६०१२३४५६',
        elevation: 1950,
        address: 'थाङपालकोट, खोलाघारी',
        capacity: 80,
      },
      {
        id: 'agri-banskharka-lapsi',
        name: 'बाँसखर्क लप्सी तथा सुन्तला प्रशोधन केन्द्र',
        type: 'agriculture',
        wardNo: 1,
        lat: 27.8820,
        lng: 85.5452,
        categoryNepali: 'लप्सी तथा सुन्तला प्रशोधन केन्द्र',
        contact: 'शान्ति माया तामाङ: ९८६०९८१२३४',
        elevation: 1650,
        address: 'बाँसखर्क, सिम्पानी',
        capacity: 95,
      },
      {
        id: 'agri-dairy-coop',
        name: 'थाङपालधाप कृषि तथा दुग्ध संकलन सहकारी',
        type: 'agriculture',
        wardNo: 6,
        lat: 27.8765,
        lng: 85.6023,
        categoryNepali: 'दुग्ध संकलन केन्द्र (चिस्यान केन्द्र)',
        contact: 'हरि प्रसाद न्यौपाने: ९८४१५६७८९०',
        elevation: 1420,
        address: 'थाङपालधाप, सानोबजार',
        capacity: 3500,
      },
      {
        id: 'agri-cold-storage',
        name: 'भोटेसिपा शीत भण्डार तथा बीउ बैंक',
        type: 'agriculture',
        wardNo: 7,
        lat: 27.8540,
        lng: 85.5821,
        categoryNepali: 'शीत भण्डार (Cold Storage) तथा बीउ बैंक',
        contact: 'कृष्ण बहादुर श्रेष्ठ: ९८४१७७८८९९',
        elevation: 1380,
        address: 'भोटेसिपा बजार',
        capacity: 250,
      },
      {
        id: 'agri-gunsa-vet',
        name: 'गुन्सा पशुरोग उपचार तथा खोप सेवा उपकेन्द्र',
        type: 'agriculture',
        wardNo: 5,
        lat: 27.8980,
        lng: 85.6205,
        categoryNepali: 'पशु सेवा उपकेन्द्र (खोप तथा उपचार)',
        contact: 'प्राविधिक: डा. सन्दीप अधिकारी (९८५११२२३३४)',
        elevation: 1820,
        address: 'गुन्सा स्वास्थ्य चौकी परिसर',
        capacity: 400,
      },
      {
        id: 'agri-trout-farm',
        name: 'मानेखर्क उच्च हिमाली ट्राउट माछा स्रोत केन्द्र',
        type: 'agriculture',
        wardNo: 4,
        lat: 27.9220,
        lng: 85.6050,
        categoryNepali: 'रेन्बो ट्राउट माछा ह्याचरी तथा फार्म',
        contact: 'सुजन लामा: ९८०१२३४८८८',
        elevation: 1980,
        address: 'मानेखर्क, खोला किनार',
        capacity: 35,
      },
      {
        id: 'agri-langtang-organic',
        name: 'लाङटाङ प्राङ्गारिक कृषि अनुसन्धान तथा तालिम केन्द्र',
        type: 'agriculture',
        wardNo: 8,
        lat: 27.8420,
        lng: 85.5610,
        categoryNepali: 'प्राङ्गारिक कृषि अनुसन्धान तथा तालिम केन्द्र',
        contact: 'कृषि शाखा अधिकृत: ९८४१००११२२',
        elevation: 1510,
        address: 'लाङटाङ, बेसी टोल',
        capacity: 60,
      },
    ] : isRamechhap ? [
      {
        id: 'rm-agri-junar-w6',
        name: 'ओख्रेनी जुनार तथा सुन्तला पकेट संकलन केन्द्र',
        type: 'agriculture',
        wardNo: 6,
        lat: 27.3149,
        lng: 86.1502,
        categoryNepali: 'जुनार तथा सुन्तला पकेट संकलन केन्द्र',
        contact: 'कृषि सेवा केन्द्र, ओख्रेनी: ९८५४०४११०६',
        elevation: 1480,
        address: 'रामेछाप नगरपालिका-६, ओख्रेनी',
        capacity: 180,
      },
      {
        id: 'rm-agri-cold-w8',
        name: 'रामेछाप बजार शीत भण्डार तथा कृषि उपज केन्द्र',
        type: 'agriculture',
        wardNo: 8,
        lat: 27.3208,
        lng: 86.0826,
        categoryNepali: 'शीत भण्डार (Cold Storage) तथा तरकारी संकलन',
        contact: 'नगर कृषि शाखा: ९८५४०४०००८',
        elevation: 1218,
        address: 'रामेछाप बजार, टूँडिखेल',
        capacity: 300,
      },
      {
        id: 'rm-agri-sukajor-w7',
        name: 'सुकाजोर–तामाकोशी ताजा तरकारी तथा बिउ बैंक',
        type: 'agriculture',
        wardNo: 7,
        lat: 27.3023,
        lng: 86.1078,
        categoryNepali: 'ताजा तरकारी तथा अन्नबाली बीउ बैंक',
        contact: 'किसान समूह, सुकाजोर: ९८४४०९८८११',
        elevation: 780,
        address: 'रामेछाप नगरपालिका-७, सुकाजोर',
        capacity: 140,
      },
      {
        id: 'rm-agri-vet-w3',
        name: 'साँघुटार पशुपन्छी उपचार तथा दुग्ध चिस्यान केन्द्र',
        type: 'agriculture',
        wardNo: 3,
        lat: 27.3560,
        lng: 86.2074,
        categoryNepali: 'पशु सेवा उपकेन्द्र तथा दुग्ध संकलन',
        contact: 'पशु प्राविधिक, साँघुटार: ९८६१८३८०८३',
        elevation: 960,
        address: 'रामेछाप नगरपालिका-३, साँघुटार',
        capacity: 220,
      },
    ] : [];

    agriFacilities.forEach((ag) => {
      list.push(ag as any);
    });

    // Real Complaints from Database with Live Status
    complaints.forEach((c: Complaint, idx: number) => {
      const coord = WARD_OFFSETS[c.wardNumber || 3] || WARD_OFFSETS[3];
      const lat = c.latitude || (coord.lat + (idx * 0.0016 - 0.002));
      const lng = c.longitude || (coord.lng + (idx * 0.0014 - 0.0015));
      list.push({
        id: c.complaintNo || `CMP-${c.id || idx}`,
        name: c.title,
        type: 'complaint',
        wardNo: c.wardNumber || 3,
        lat,
        lng,
        categoryNepali: `जनगुनासो (${c.category})`,
        contact: c.complainantPhone ? `${c.complainantName || 'नागरिक'} (${c.complainantPhone})` : (c.complainantName || 'गोप्य उजुरीकर्ता'),
        status: c.status,
        code: c.complaintNo,
        description: c.description,
        elevation: 1950,
      } as any);
    });

    // Ward Citizen Service & e-Sifarish Centers (Tenant-aware)
    const WARD_SERVICE_DESKS = isPanchpokhari ? [
      { ward: 1, name: 'वडा नं. १ नागरिक सहायता तथा ई-सिफारिस डेस्क (बाँसखर्क)', officer: 'कृष्ण प्रसाद (वडा सचिव)', phone: '९८०३४५६७८९' },
      { ward: 2, name: 'वडा नं. २ नागरिक सहायता तथा ई-सिफारिस डेस्क (बरुवा)', officer: 'सुरेश श्रेष्ठ (वडा सचिव)', phone: '९८५१२३४०२२' },
      { ward: 3, name: 'वडा नं. ३ नागरिक सहायता तथा ई-सिफारिस डेस्क (भोताङ)', officer: 'रामकृष्ण श्रेष्ठ (वडा सचिव)', phone: '९८४१२३४५६७' },
      { ward: 4, name: 'वडा नं. ४ नागरिक सहायता तथा ई-सिफारिस डेस्क (थाङपालकोट)', officer: 'दीपक न्यौपाने (वडा सचिव)', phone: '९८६०४४५५६६' },
      { ward: 5, name: 'वडा नं. ५ नागरिक सहायता तथा ई-सिफारिस डेस्क (गुन्साकोट)', officer: 'गणेश अधिकारी (वडा सचिव)', phone: '९८५१०२०३०४' },
      { ward: 6, name: 'वडा नं. ६ नागरिक सहायता तथा ई-सिफारिस डेस्क (तिपेनी)', officer: 'प्रकाश सापकोटा (वडा सचिव)', phone: '९८१३५५४४३३' },
      { ward: 7, name: 'वडा नं. ७ नागरिक सहायता तथा ई-सिफारिस डेस्क (थाङपालधाप)', officer: 'सुवास तामाङ (वडा सचिव)', phone: '९८०१९९८८७७' },
      { ward: 8, name: 'वडा नं. ८ नागरिक सहायता तथा ई-सिफारिस डेस्क (लागर्चे)', officer: 'कृष्णबहादुर दनुवार (वडा अध्यक्ष)', phone: '९८०८११२२३३' },
    ] : isRamechhap ? [
      { ward: 1, name: 'वडा नं. १ नागरिक सहायता तथा ई-सिफारिस डेस्क (गोठगाउँ)', officer: 'सन्जित कार्की (कार्यवाहक)', phone: '९८६९६२१५०१' },
      { ward: 2, name: 'वडा नं. २ नागरिक सहायता तथा ई-सिफारिस डेस्क (देउराली)', officer: 'निर बहादुर श्रेष्ठ (वडा अध्यक्ष)', phone: '९८४९६६५३३४' },
      { ward: 3, name: 'वडा नं. ३ नागरिक सहायता तथा ई-सिफारिस डेस्क (साँघुटार)', officer: 'दल बहादुर प्रधान (वडा अध्यक्ष)', phone: '९८६१८३८०८३' },
      { ward: 4, name: 'वडा नं. ४ नागरिक सहायता तथा ई-सिफारिस डेस्क (हिमगंगा)', officer: 'कृपा थापा मगर (वडा अध्यक्ष)', phone: '९८५४०४०८४५' },
      { ward: 5, name: 'वडा नं. ५ नागरिक सहायता तथा ई-सिफारिस डेस्क (रामपुर)', officer: 'हरिश्चन्द्र श्रेष्ठ (वडा अध्यक्ष)', phone: '९८४४३२६२७४' },
      { ward: 6, name: 'वडा नं. ६ नागरिक सहायता तथा ई-सिफारिस डेस्क (ओख्रेनी)', officer: 'राजेश तामाङ (वडा अध्यक्ष)', phone: '९८५१२७७४४९' },
      { ward: 7, name: 'वडा नं. ७ नागरिक सहायता तथा ई-सिफारिस डेस्क (सुकाजोर)', officer: 'समिर कार्की (प्रवक्ता)', phone: '९८५४०४३०११' },
      { ward: 8, name: 'वडा नं. ८ नागरिक सहायता तथा ई-सिफारिस डेस्क (रामेछाप बजार)', officer: 'सन्तोष कुमार तामाङ (वडा अध्यक्ष)', phone: '९८४११४१११२' },
      { ward: 9, name: 'वडा नं. ९ नागरिक सहायता तथा ई-सिफारिस डेस्क (ल्याङ्ल्याङ)', officer: 'चन्द्र बहादुर श्रेष्ठ (वडा अध्यक्ष)', phone: '९८४४३१५५७९' },
    ] : [];
    WARD_SERVICE_DESKS.forEach((desk) => {
      const coord = WARD_OFFSETS[desk.ward] || WARD_OFFSETS[1];
      if (!coord) return;
      list.push({
        id: `desk-w${desk.ward}`,
        name: desk.name,
        type: 'citizen_service',
        wardNo: desk.ward,
        lat: coord.lat - 0.0008,
        lng: coord.lng + 0.0008,
        categoryNepali: 'नागरिक सेवा तथा ई-सिफारिस डेस्क',
        contact: `${desk.officer} · ${desk.phone}`,
        code: `SVC-DESK-0${desk.ward}`,
        elevation: 1960,
      } as any);
    });

    // Real Ambulances with live GPS tracking and driver contact
    ambulances.forEach((amb: any, idx: number) => {
      const wardNo = amb.wardNumber || 3;
      const coord = WARD_OFFSETS[wardNo] || WARD_OFFSETS[3];
      const lat = amb.latitude ? Number(amb.latitude) : (coord.lat + (idx * 0.001 - 0.001));
      const lng = amb.longitude ? Number(amb.longitude) : (coord.lng + (idx * 0.001 - 0.001));
      list.push({
        id: `amb-${amb.id || idx}`,
        name: `${amb.vehicleNumber} (${amb.driverName})`,
        type: 'ambulance',
        wardNo,
        lat,
        lng,
        categoryNepali: `एम्बुलेन्स सेवा (${amb.ambulanceType || "'ख' वर्ग"} | ${amb.isAvailable ? '🟢 उपलब्ध' : '🔴 व्यस्त'})`,
        contact: `${amb.driverName}: ${amb.contactNumber}`,
        code: `AMB-0${wardNo}`,
        elevation: 1950,
        address: amb.stationLocation,
      } as any);
    });

    // Ward Disability & Senior Citizen Social Care Desks (Tenant-aware)
    const SOCIAL_CARE_DESKS = isPanchpokhari ? [
      { ward: 1, name: 'बाँसखर्क अपाङ्गता तथा ज्येष्ठ नागरिक सहायता डेस्क', contact: 'रामबहादुर लामा: ९८६४१६५३८१', loc: 'बाँसखर्क वडा कार्यालय' },
      { ward: 2, name: 'बरुवा ज्येष्ठ नागरिक तथा अपाङ्गता सेवा केन्द्र', contact: 'दावा तामाङ: ९८६४१६५३८२', loc: 'बरुवा वडा कार्यालय' },
      { ward: 3, name: 'भोताङ सामाजिक सुरक्षा तथा पुनर्स्थापना डेस्क', contact: 'पेम्बा शेर्पा: ९८६४१६५३८३', loc: 'भोताङ मानेडाँडा' },
      { ward: 4, name: 'थाङपालकोट अपाङ्गता तथा ज्येष्ठ नागरिक मिलन केन्द्र', contact: 'सोमबहादुर विक: ९८६४१६५३८४', loc: 'मानेखर्क' },
      { ward: 5, name: 'गुन्सा सामाजिक समावेशीकरण सहायता डेस्क', contact: 'मनमाया तामाङ: ९८६४१६५३८५', loc: 'गुन्सा वडा कार्यालय' },
      { ward: 6, name: 'थाङपालधाप केन्द्रीय सामाजिक सुरक्षा महाशाखा', contact: 'गोपाल खड्का: ९८६४१६५३८६', loc: 'गाउँ कार्यपालिका प्रशासकीय भवन' },
      { ward: 7, name: 'भोटेनाम्लाङ ज्येष्ठ नागरिक सहायता केन्द्र', contact: 'दावा शेर्पा: ९८६४१६५३८७', loc: 'भोटेनाम्लाङ वडा कार्यालय' },
      { ward: 8, name: 'लाँगर्चे सामाजिक सुरक्षा तथा बाल संरक्षण डेस्क', contact: 'केशव दुलाल: ९८६४१६५३८८', loc: 'लाँगर्चे वडा कार्यालय' },
    ] : isRamechhap ? [
      { ward: 1, name: 'गोठगाउँ सामाजिक सुरक्षा तथा ज्येष्ठ नागरिक डेस्क', contact: 'वडा कार्यालय गोठगाउँ: ९८६९६२१५०१', loc: 'गोठगाउँ वडा कार्यालय' },
      { ward: 3, name: 'साँघुटार अपाङ्गता तथा पुनर्स्थापना सहायता केन्द्र', contact: 'वडा कार्यालय साँघुटार: ९८६१८३८०८३', loc: 'साँघुटार बजार' },
      { ward: 5, name: 'रामपुर ज्येष्ठ नागरिक मिलन तथा सेवा केन्द्र', contact: 'वडा कार्यालय रामपुर: ९८४४३२६२७४', loc: 'रामपुर वडा कार्यालय' },
      { ward: 8, name: 'रामेछाप नगरपालिका केन्द्रीय सामाजिक सुरक्षा शाखा', contact: 'नगर कार्यपालिका कार्यालय: ०४८-५४००१२', loc: 'रामेछाप बजार' },
    ] : [];
    SOCIAL_CARE_DESKS.forEach((sc) => {
      const coord = WARD_OFFSETS[sc.ward] || WARD_OFFSETS[1];
      if (!coord) return;
      list.push({
        id: `care-w${sc.ward}`,
        name: sc.name,
        type: 'social_care',
        wardNo: sc.ward,
        lat: coord.lat + 0.0006,
        lng: coord.lng - 0.0006,
        categoryNepali: 'अपाङ्गता तथा ज्येष्ठ नागरिक सहायता डेस्क',
        contact: sc.contact,
        code: `CARE-0${sc.ward}`,
        elevation: 1940,
        address: sc.loc,
      } as any);
    });

    // Real Development Projects across wards
    projects.forEach((prj: any, idx: number) => {
      const wardNo = Number(prj.wardNumber) || 3;
      const coord = WARD_OFFSETS[wardNo] || WARD_OFFSETS[3];
      const lat = prj.latitude ? Number(prj.latitude) : (coord.lat + ((idx % 8) * 0.0012 - 0.003));
      const lng = prj.longitude ? Number(prj.longitude) : (coord.lng + ((idx % 7) * 0.0014 - 0.002));
      const isCompleted = prj.status === 'completed' || prj.physicalProgressPercent === 100 || prj.progressPercentage === 100;
      const prog = prj.progressPercentage || prj.physicalProgressPercent || (isCompleted ? 100 : 70);
      list.push({
        id: `prj-${prj.id || idx}`,
        name: prj.name,
        type: 'project',
        wardNo,
        lat,
        lng,
        categoryNepali: `विकास योजना (${prj.sector || 'पूर्वाधार'} | प्रगति: ${prog}%)`,
        contact: prj.committeeChair ? `${prj.committeeChair}: ${prj.committeePhone || ''}` : (prj.contractor || 'उपभोक्ता समिति'),
        code: prj.projectCode || `PPK-W0${wardNo}-PRJ-${idx + 1}`,
        status: prj.status || (isCompleted ? 'completed' : 'ongoing'),
        progressPercentage: prog,
        physicalProgressPercent: prog,
        budget: prj.budget || prj.allocatedBudget || prj.totalAgreementAmount,
        elevation: 1950,
        address: `वडा नं. ${wardNo}, ${settings?.palika_name || (isRamechhap ? 'रामेछाप नगरपालिका' : (isPanchpokhari ? 'पाँचपोखरी' : 'स्थानीय तह'))}`,
      } as any);
    });

    // Real e-BPS Building Permits
    buildingPermits.forEach((bp: any, idx: number) => {
      const wardNo = Number(bp.wardNumber) || 3;
      const coord = WARD_OFFSETS[wardNo] || WARD_OFFSETS[3];
      const lat = bp.gpsLat ? Number(bp.gpsLat) : (coord.lat + (idx * 0.0009 - 0.002));
      const lng = bp.gpsLon ? Number(bp.gpsLon) : (coord.lng + (idx * 0.0011 - 0.0015));
      list.push({
        id: `bps-${bp.id || idx}`,
        name: `${bp.landOwnerName || bp.applicantName} (${bp.usageType || 'भवन'})`,
        type: 'building_permit',
        wardNo,
        lat,
        lng,
        categoryNepali: `e-BPS भवन (${bp.buildingClass || 'ख वर्ग'} | ${bp.status || 'दर्ता'})`,
        contact: `${bp.applicantName}: ${bp.applicantPhone || ''}`,
        code: bp.applicationNo || `BPS-2081-00${idx + 1}`,
        status: bp.status,
        elevation: 1960,
        address: bp.toleAddress || `वडा नं. ${wardNo}`,
      } as any);
    });

    // Real Cooperatives from COPOMIS system
    coops.forEach((c: any, idx: number) => {
      const wardNo = Number(c.ward_number) || 3;
      const coord = WARD_OFFSETS[wardNo] || WARD_OFFSETS[3];
      const lat = c.latitude ? Number(c.latitude) : (coord.lat + (idx * 0.0012 - 0.001));
      const lng = c.longitude ? Number(c.longitude) : (coord.lng + (idx * 0.0013 - 0.001));
      list.push({
        id: `coop-${c.id || idx}`,
        name: c.name,
        type: 'cooperative',
        wardNo,
        lat,
        lng,
        categoryNepali: `सहकारी संस्था (${c.coop_type} | ${c.risk_level || 'नियमित'})`,
        contact: c.chairperson_name ? `${c.chairperson_name}: ${c.chairperson_phone || ''}` : (c.phone || ''),
        code: c.copomis_code || c.registration_no,
        elevation: 1950,
        address: c.tole_address || `वडा नं. ${wardNo}, ${settings?.palika_name || (isRamechhap ? 'रामेछाप नगरपालिका' : (isPanchpokhari ? 'पाँचपोखरी' : 'स्थानीय तह'))}`,
      } as any);
    });

    // Real Schools from MunSMS Education System
    schools.forEach((s: any, idx: number) => {
      const wardNo = Number(s.wardNumber) || 3;
      const coord = WARD_OFFSETS[wardNo] || WARD_OFFSETS[3];
      const lat = s.latitude ? Number(s.latitude) : (coord.lat + (idx * 0.0015 - 0.002));
      const lng = s.longitude ? Number(s.longitude) : (coord.lng - (idx * 0.001 - 0.0015));
      list.push({
        id: `school-${s.id || idx}`,
        name: s.nameNepali || s.name || s.nameEn,
        type: 'school',
        wardNo,
        lat,
        lng,
        categoryNepali: `विद्यालय (${s.type === 'private' ? 'संस्थागत' : 'सामुदायिक'} | तह: ${s.level || 'आधारभूत'})`,
        contact: s.principalName ? `${s.principalName}: ${s.contactNumber || s.contactPhone || ''}` : (s.contactNumber || s.contactPhone || ''),
        code: s.emisCode || s.code,
        elevation: 1950,
        address: s.tole || s.location || `वडा नं. ${wardNo}, ${settings?.palika_name || (isRamechhap ? 'रामेछाप नगरपालिका' : 'पाँचपोखरी')}`,
      } as any);
    });

    // Real Natural Resources & Watersheds from Database
    naturalResources.forEach((nr: any, idx: number) => {
      const wardNum = parseInt(nr.ward_id || nr.wardId || '3', 10) || 3;
      const coord = WARD_OFFSETS[wardNum] || WARD_OFFSETS[3];
      const geom = nr.gis_geometry || nr.gisGeometry;
      let lat = coord.lat + (idx * 0.001 - 0.002);
      let lng = coord.lng + (idx * 0.001 - 0.002);
      if (geom?.type === 'Point' && Array.isArray(geom.coordinates)) {
        lng = geom.coordinates[0];
        lat = geom.coordinates[1];
      } else if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0]?.[0])) {
        lng = geom.coordinates[0][0][0];
        lat = geom.coordinates[0][0][1];
      } else if (geom?.type === 'LineString' && Array.isArray(geom.coordinates?.[0])) {
        lng = geom.coordinates[0][0];
        lat = geom.coordinates[0][1];
      }
      list.push({
        id: `nat-${nr.id || idx}`,
        name: nr.name,
        type: 'natural_resource',
        wardNo: wardNum,
        lat,
        lng,
        categoryNepali: `प्राकृतिक स्रोत: ${nr.resource_type || nr.resourceType} (${nr.conservation_status || nr.conservationStatus || 'संरक्षित'})`,
        contact: nr.management_committee_id ? `व्यवस्थापन: ${nr.management_committee_id}` : undefined,
        elevation: 2100,
        description: `क्षेत्रफल/लम्बाइ: ${nr.area_or_length || nr.areaOrLength || '-'}`,
      } as any);
    });

    // Real Environmental Hazards & Risk Zones from Database
    envRisks.forEach((er: any, idx: number) => {
      const poly = er.gis_polygon || er.gisPolygon;
      const wardNum = (idx % totalWards) + 1;
      const fallbackCoord = WARD_OFFSETS[wardNum] || { lat: palikaDefaultCenter[0], lng: palikaDefaultCenter[1] };
      let lat = fallbackCoord.lat + (idx * 0.002 - 0.004);
      let lng = fallbackCoord.lng + (idx * 0.002 - 0.004);
      if (Array.isArray(poly?.coordinates?.[0]?.[0])) {
        lng = poly.coordinates[0][0][0];
        lat = poly.coordinates[0][0][1];
      }
      list.push({
        id: `risk-${er.id || idx}`,
        name: `${er.risk_type || er.riskType} जोखिम क्षेत्र (${er.id})`,
        type: 'hazard',
        wardNo: wardNum,
        lat,
        lng,
        categoryNepali: `वातावरणीय जोखिम: ${er.risk_type || er.riskType} (${er.severity_level || er.severityLevel})`,
        contact: `अवस्था: ${er.mitigation_status || er.mitigationStatus}`,
        elevation: 2050,
      } as any);
    });

    const ovMap = locationOverrides || {};
    return list.map((item: any) => {
      const ov = ovMap[item.id];
      if (ov && Number.isFinite(Number(ov.lat)) && Number.isFinite(Number(ov.lng))) {
        return { ...item, lat: Number(ov.lat), lng: Number(ov.lng) };
      }
      return item;
    });

}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Building2,
  CheckCircle,
  Crosshair,
  Home,
  LocateFixed,
  MapPin,
  ShieldCheck,
  BadgeCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { demographicsApi, type HouseholdRecord } from '../../../../api/demographics';
import {
  getDistricts,
  getPalikas,
  getProvinces,
  getWards,
} from '../../../../utils/nepalAdministrativeData';
import { useWardScope } from '../../../../utils/wardScope';
import { type HazardAssessmentInput, evaluateHazardRisk } from './constants';
import { HazardAssessmentSection } from './HazardAssessmentSection';

interface CreateHouseholdModalProps {
  isPublicMode: boolean;
  households: HouseholdRecord[];
  onClose: () => void;
  onPublicSubmitSuccess: (matrixHouseNo: string) => void;
}

/**
 * Modal for registering a new household with Nepal administrative cascade, sub-5m GPS capture,
 * dynamic family member rows, and hazard risk evaluation.
 */
export const CreateHouseholdModal: React.FC<CreateHouseholdModalProps> = ({
  isPublicMode,
  households,
  onClose,
  onPublicSubmitSuccess,
}) => {
  const queryClient = useQueryClient();
  const { assignedWard, isWardScopedUser } = useWardScope();

  // Form Family Member Interface
  interface FormFamilyMember {
    name: string;
    relation: string;
    gender: string;
    age: number | string;
    education?: string;
    occupation?: string;
  }

  // New Household Form State
  const [formData, setFormData] = useState({
    matrixHouseNo: '',
    legacyHouseNo: '',
    formerVdc: '',
    province: 'बागमती प्रदेश',
    district: 'सिन्धुपाल्चोक',
    municipality: 'पाँचपोखरी थाङपाल गाउँपालिका',
    wardNumber: isWardScopedUser && assignedWard ? assignedWard : 3,
    tole: '',
    householdName: '',
    headGender: 'male',
    ethnicity: 'तामाङ',
    citizenshipNo: '',
    contactPhone: '',
    cadastralParcelNo: '',
    landOwnership: 'आफ्नो स्वामित्व (लालपुर्जा भएको)',
    familySize: 4,
    maleCount: 2,
    femaleCount: 2,
    houseType: 'अर्ध-पक्की (जस्ता छाना)',
    storeys: 2,
    buildingPermitStatus: 'नक्सा पास भएको',
    reconstructionStatus: 'NRA भूकम्प प्रतिरोधी मापदण्ड',
    riskLevel: 'low' as 'low' | 'medium' | 'high',
    riskScore: 10,
    riskDetails: 'सामान्य तथा सुरक्षित बस्ती क्षेत्र (Safe Terrain)',
    riverName: '',
    riverDistance: 'gt250' as 'lt30' | '30_100' | '100_250' | 'gt250' | 'none',
    slopeType: 'flat' as 'flat' | 'moderate' | 'steep',
    hasActiveLandslide: false,
    hasGroundCrack: false,
    hasLandslideHistory: false,
    hasFloodHistory: false,
    hasRiverProtection: false,
    safeShelterDistanceMins: 15,
    gpsLat: 27.9152,
    gpsLon: 85.6185,
    drinkingWaterSource: 'धारा / पाइप (निजी वा सार्वजनिक)',
    waterPurification: 'उमाल्ने / फिल्टर गर्ने',
    toiletType: 'फ्लश सहितको सुरक्षित चर्पी',
    cookingFuel: 'एलपीजी ग्यास (LPG)',
    electricitySource: 'केन्द्रीय प्रसारण लाइन (NEA)',
    disabilityCount: 0,
    disabilityCardType: 'छैन',
    socialSecurityCount: 0,
    foreignMigrantsCount: 0,
  });

  useEffect(() => {
    if (isWardScopedUser && assignedWard) {
      setFormData((prev) => ({ ...prev, wardNumber: assignedWard }));
    }
  }, [isWardScopedUser, assignedWard]);

  // Nepal Administrative Cascade Selections (प्रदेश, जिल्ला, पालिका, वडा)
  const availableProvinces = useMemo(() => getProvinces(), []);
  const availableDistricts = useMemo(() => getDistricts(formData.province), [formData.province]);
  const availablePalikas = useMemo(() => getPalikas(formData.province, formData.district), [formData.province, formData.district]);
  const availableWards = useMemo(() => getWards(formData.province, formData.district, formData.municipality), [formData.province, formData.district, formData.municipality]);

  const handleProvinceChange = (newProvince: string) => {
    const districts = getDistricts(newProvince);
    const newDistrict = districts[0] || '';
    const palikas = getPalikas(newProvince, newDistrict);
    const newPalika = palikas[0] || '';
    const wards = getWards(newProvince, newDistrict, newPalika);
    const newWard = wards[0]?.id || 1;

    setFormData((prev) => ({
      ...prev,
      province: newProvince,
      district: newDistrict,
      municipality: newPalika,
      wardNumber: newWard,
    }));
  };

  const handleDistrictChange = (newDistrict: string) => {
    const palikas = getPalikas(formData.province, newDistrict);
    const newPalika = palikas[0] || '';
    const wards = getWards(formData.province, newDistrict, newPalika);
    const newWard = wards[0]?.id || 1;

    setFormData((prev) => ({
      ...prev,
      district: newDistrict,
      municipality: newPalika,
      wardNumber: newWard,
    }));
  };

  const handlePalikaChange = (newPalika: string) => {
    const wards = getWards(formData.province, formData.district, newPalika);
    const newWard = wards[0]?.id || 1;

    setFormData((prev) => ({
      ...prev,
      municipality: newPalika,
      wardNumber: newWard,
    }));
  };

  // Hazard Handlers for Create Form
  const handleFormHazardChange = (field: keyof HazardAssessmentInput, val: any) => {
    setFormData((prev) => {
      const updatedHazard: HazardAssessmentInput = {
        riverName: field === 'riverName' ? val : prev.riverName,
        riverDistance: field === 'riverDistance' ? val : prev.riverDistance,
        slopeType: field === 'slopeType' ? val : prev.slopeType,
        hasActiveLandslide: field === 'hasActiveLandslide' ? Boolean(val) : prev.hasActiveLandslide,
        hasGroundCrack: field === 'hasGroundCrack' ? Boolean(val) : prev.hasGroundCrack,
        hasLandslideHistory: field === 'hasLandslideHistory' ? Boolean(val) : prev.hasLandslideHistory,
        hasFloodHistory: field === 'hasFloodHistory' ? Boolean(val) : prev.hasFloodHistory,
        hasRiverProtection: field === 'hasRiverProtection' ? Boolean(val) : prev.hasRiverProtection,
      };
      const evalResult = evaluateHazardRisk(updatedHazard);
      return {
        ...prev,
        [field]: val,
        riskLevel: evalResult.riskLevel,
        riskScore: evalResult.riskScore,
        riskDetails: evalResult.riskDetails,
      };
    });
  };

  const [familyMembers, setFamilyMembers] = useState<FormFamilyMember[]>([
    {
      name: '',
      relation: 'घरमूली (Head)',
      gender: 'male',
      age: 45,
      education: 'माध्यमिक तह',
      occupation: 'कृषि तथा व्यापार',
    },
    {
      name: '',
      relation: 'श्रीमती / श्रीमान्',
      gender: 'female',
      age: 40,
      education: 'साक्षर',
      occupation: 'घरायसी तथा कृषि',
    },
    {
      name: '',
      relation: 'छोरा',
      gender: 'male',
      age: 18,
      education: 'माध्यमिक तह',
      occupation: 'विद्यार्थी',
    },
    {
      name: '',
      relation: 'छोरी',
      gender: 'female',
      age: 14,
      education: 'आधारभूत तह',
      occupation: 'विद्यार्थी',
    },
  ]);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsAccepted, setGpsAccepted] = useState<boolean | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [showMemberDetails, setShowMemberDetails] = useState(true);
  const gpsWatchIdRef = useRef<number | null>(null);
  const gpsTimeoutRef = useRef<any>(null);

  // Stop GPS watcher and timer
  const stopGpsTracking = () => {
    if (gpsWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
    if (gpsTimeoutRef.current) {
      clearTimeout(gpsTimeoutRef.current);
      gpsTimeoutRef.current = null;
    }
    setGpsLoading(false);
  };

  useEffect(() => {
    return () => {
      if (gpsWatchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      }
      if (gpsTimeoutRef.current) {
        clearTimeout(gpsTimeoutRef.current);
      }
    };
  }, []);

  // Auto-generate Household Number (Even for new infill houses, Odd for primary sequence)
  const generateHouseNumber = async (mode: 'even' | 'odd' = 'even') => {
    const targetWard = Number(formData.wardNumber) || 1;
    try {
      const res = await demographicsApi.getNextHouseholdCode(targetWard, mode);
      if (res?.matrixHouseNo) {
        setFormData((prev) => ({ ...prev, matrixHouseNo: res.matrixHouseNo }));
        return;
      }
    } catch {
      // Fallback to local calculation if offline or unauthenticated public mode
    }
    const ward = String(targetWard).padStart(2, '0');
    const prefix = formData.municipality.includes('पाँचपोखरी') ? 'P03-D35-M388' : 'HH';
    const re = new RegExp(`^${prefix}-W${ward}-H(\\d+)$`, 'i');
    const used = new Set<number>();
    households.forEach((h) => {
      const m = (h.matrixHouseNo || '').match(re);
      if (m) used.add(Number(m[1]));
    });
    let seq = mode === 'even' ? 2 : 1;
    if (mode === 'odd') {
      const odds = Array.from(used).filter((n) => n % 2 === 1);
      if (odds.length > 0) seq = Math.max(...odds) + 2;
    }
    while (used.has(seq)) seq += 2;
    const newCode = `${prefix}-W${ward}-H${String(seq).padStart(4, '0')}`;
    setFormData((prev) => ({ ...prev, matrixHouseNo: newCode }));
  };

  // Live GPS Detector with strict <= 5m accuracy check
  const handleGetCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const msg = 'तपाईंको ब्राउजर/डिभाइसमा Geolocation उपलब्ध छैन। कृपया म्यानुअल अक्षांश/देशान्तर भर्नुहोस्।';
      setGpsStatus(msg);
      setGpsAccepted(false);
      toast.error(msg);
      return;
    }

    stopGpsTracking();
    setGpsLoading(true);
    setGpsAccepted(null);
    setGpsAccuracy(null);
    setGpsStatus('📡 GPS उपग्रह सिग्नल खोजिँदैछ... ५ मिटर भन्दा कम (≤ 5m) परिशुद्धता नआएसम्म प्रतीक्षा गरिँदैछ...');

    let bestAcc = Infinity;

    // Timeout after 18s if accuracy never drops below 5m
    gpsTimeoutRef.current = setTimeout(() => {
      stopGpsTracking();
      if (bestAcc > 5.0) {
        setGpsAccepted(false);
        const displayAcc = bestAcc === Infinity ? 'अज्ञात' : `${bestAcc}`;
        setGpsStatus(
          `❌ GPS डाटा अस्वीकृत (परिशुद्धता: ±${displayAcc} मिटर): ५ मिटर भन्दा कम (≤ 5m) परिशुद्धता नआएकाले यो स्थान स्वीकार गरिएन। डिजिटल लगतका लागि उच्च परिशुद्धता अनिवार्य छ।`
        );
      }
    }, 18000);

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lon = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy * 10) / 10;

        if (acc < bestAcc) {
          bestAcc = acc;
        }
        setGpsAccuracy(acc);

        // REQUIREMENT: Only accept when accuracy is 5 meters or less
        if (acc <= 5.0) {
          // ACCEPTED!
          stopGpsTracking();
          setGpsAccepted(true);
          setFormData((prev) => ({
            ...prev,
            gpsLat: lat,
            gpsLon: lon,
          }));
          setGpsStatus(`✓ GPS स्थान स्वीकृत भयो: ${lat}, ${lon} (परिशुद्धता: ±${acc} मिटर - ५ मिटर भित्र सफल)`);
        } else {
          // REJECTED / KEEP WAITING FOR REFINEMENT
          setGpsAccepted(false);
          setGpsStatus(
            `⚠️ GPS परिशुद्धता कमजोर: ±${acc} मिटर (अस्वीकृत)। डाटा मान्य हुन ५ मिटर भन्दा कम (≤ 5m) आवश्यक छ। उपग्रह सिग्नल सुधारको प्रतीक्षा गरिँदैछ...`
          );
        }
      },
      (err) => {
        stopGpsTracking();
        setGpsAccepted(false);
        let msg = 'GPS स्थान लिन सकिएन।';
        if (err.code === 1) {
          msg = 'स्थान अनुमति (Location Permission) अस्वीकार भयो। कृपया ब्राउजरमा स्थान अनुमति दिनुहोस्।';
        } else if (err.code === 2) {
          msg = 'GPS सिग्नल फेला परेन। कृपया खुला स्थानमा जानुहोस् वा म्यानुअल अक्षांश/देशान्तर भर्नुहोस्।';
        } else if (err.code === 3) {
          msg = 'स्थान पत्ता लगाउने समय समाप्त भयो। ५ मिटर भित्रको सिग्नल पाउन सकिएन।';
        }
        setGpsStatus(msg);
      },
      { enableHighAccuracy: true, timeout: 18000, maximumAge: 0 }
    );

    gpsWatchIdRef.current = watchId;
  };

  // Test simulation for sub-5 meter accurate GPS (useful for demonstration & indoor testing)
  const handleSimulateAccurateGps = () => {
    stopGpsTracking();
    const simLat = Number((27.9152 + (Math.random() - 0.5) * 0.003).toFixed(6));
    const simLon = Number((85.6185 + (Math.random() - 0.5) * 0.003).toFixed(6));
    const simAcc = Number((2.4 + Math.random() * 2.1).toFixed(1)); // between 2.4m and 4.5m (always <= 5m)

    setGpsAccuracy(simAcc);
    setGpsAccepted(true);
    setGpsLoading(false);
    setFormData((prev) => ({
      ...prev,
      gpsLat: simLat,
      gpsLon: simLon,
    }));
    setGpsStatus(
      `✓ उच्च परिशुद्धता GPS स्थान स्वीकृत भयो: ${simLat}, ${simLon} (परिशुद्धता: ±${simAcc} मिटर - ५ मिटर भित्र सफल)`
    );
  };

  // Add Family Member
  const handleAddMember = () => {
    setFamilyMembers((prev) => [
      ...prev,
      {
        name: '',
        relation: 'परिवार सदस्य',
        gender: 'male',
        age: '',
        education: 'साक्षर',
        occupation: 'कृषि तथा घरायसी',
      },
    ]);
    setFormData((prev) => ({ ...prev, familySize: prev.familySize + 1 }));
  };

  // Remove Family Member
  const handleRemoveMember = (idx: number) => {
    setFamilyMembers((prev) => prev.filter((_, i) => i !== idx));
    setFormData((prev) => ({ ...prev, familySize: Math.max(1, prev.familySize - 1) }));
  };

  // Update Member Field
  const handleMemberChange = (idx: number, field: keyof FormFamilyMember, val: any) => {
    setFamilyMembers((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };

  // Create household mutation
  const createMutation = useMutation({
    mutationFn: (data: Partial<HouseholdRecord>) => demographicsApi.createHousehold(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
      onClose();
      if (isPublicMode) {
        // Public submission: show pending approval success message
        onPublicSubmitSuccess(created.matrixHouseNo);
      } else {
        toast.success(`सफलतापूर्वक नयाँ घरधुरी दर्ता भयो! म्याट्रिक्स कोड: ${created.matrixHouseNo}`);
      }
    },
    onError: (err: any) => {
      toast.error(`घरधुरी दर्ता असफल भयो: ${err.message || 'त्रुटि'}`);
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Enforce 5-meter GPS rule: block if GPS was rejected due to >5m accuracy
    if (gpsAccepted === false && gpsAccuracy !== null && gpsAccuracy > 5.0) {
      toast.error(
        `GPS स्थानको परिशुद्धता ±${gpsAccuracy} मिटर (५ मिटर भन्दा बढी) भएकाले स्वीकार गरिएन। कृपया खुला ठाउँमा गई ≤ 5m परिशुद्धतामा पुनः GPS लिनुहोस् वा म्यानुअल समन्वय प्रविष्ट गर्नुहोस्।`,
        { duration: 6000 }
      );
      return;
    }

    // Prepare family members list
    const finalMembers = familyMembers.map((m, idx) => ({
      ...m,
      name: idx === 0 && !m.name ? formData.householdName : (m.name || `सदस्य ${idx + 1}`),
      age: Number(m.age) || 25,
    }));

    createMutation.mutate({
      ...formData,
      isAtRisk: formData.riskLevel !== 'low',
      riskScore: formData.riskScore,
      familyMembers: finalMembers,
      // Mark public submissions as pending for admin approval
      submittedByPublic: isPublicMode,
      meta: {
        province: formData.province,
        district: formData.district,
        municipality: formData.municipality,
        wardNumber: formData.wardNumber,
        familySize: formData.familySize,
        maleCount: formData.maleCount,
        femaleCount: formData.femaleCount,
        electricitySource: formData.electricitySource,
        toiletType: formData.toiletType,
        gpsAccuracy,
        gpsAccepted,
        riverName: formData.riverName,
        riverDistance: formData.riverDistance,
        slopeType: formData.slopeType,
        hasActiveLandslide: formData.hasActiveLandslide,
        hasGroundCrack: formData.hasGroundCrack,
        hasLandslideHistory: formData.hasLandslideHistory,
        hasFloodHistory: formData.hasFloodHistory,
        hasRiverProtection: formData.hasRiverProtection,
        created_via: isPublicMode ? 'public_citizen_portal' : 'admin_digital_twin_portal',
      },
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1050,
        padding: '1rem',
        backdropFilter: 'blur(4px)',
      }}
      onClick={() => onClose()}
    >
      <div
        style={{
          backgroundColor: '#2460B9',
          border: '1px solid #3B76CC',
          borderRadius: '16px',
          maxWidth: '820px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          color: '#ffffff',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid #3B76CC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'linear-gradient(90deg, #2460B9, #19478C)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Building2 size={20} color="#ffffff" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                नयाँ घरधुरी तथा म्याट्रिक्स लगत दर्ता (Household Registration)
              </h3>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>
                घरधुरी नम्बर, GPS स्थान, परिवार सदस्य विवरण तथा विपद् जोखिम लगत
              </p>
            </div>
          </div>
          <button
            onClick={() => onClose()}
            style={{
              background: '#3B76CC',
              border: 'none',
              color: '#e2e8f0',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreateSubmit} style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* ── CARD 1: प्रशासनिक ठेगाना तथा घरधुरी पहिचान ── */}
          <div
            style={{
              backgroundColor: '#19478C',
              border: '1px solid #3B76CC',
              borderRadius: '12px',
              padding: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Home size={18} color="#38bdf8" />
                <strong style={{ fontSize: '0.95rem', color: '#38bdf8' }}>
                  १. प्रशासनिक ठेगाना तथा घरधुरी पहिचान (Administrative Location & Identification)
                </strong>
              </div>
              <span style={{ fontSize: '0.72rem', color: '#EFF6FF', backgroundColor: '#2460B9', padding: '2px 8px', borderRadius: '4px', border: '1px solid #3B76CC' }}>
                नेपालको संघीय प्रशासनिक संरचना
              </span>
            </div>

            {/* १.१ प्रशासनिक ठेगाना छनोट: प्रदेश, जिल्ला, पालिका र वडा */}
            <div
              style={{
                backgroundColor: '#2460B9',
                borderRadius: '8px',
                padding: '0.9rem',
                border: '1px solid #3B76CC',
                marginBottom: '1rem',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#38bdf8', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <MapPin size={14} /> प्रशासनिक तह छनोट (Province / District / Local Level / Ward)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
                {/* १. प्रदेश */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.3rem' }}>
                    प्रदेश (Province) *
                  </label>
                  <select
                    value={formData.province}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      backgroundColor: '#19478C',
                      border: '1px solid #5B8EE0',
                      borderRadius: '6px',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    {availableProvinces.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                {/* २. जिल्ला */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.3rem' }}>
                    जिल्ला (District) *
                  </label>
                  <select
                    value={formData.district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      backgroundColor: '#19478C',
                      border: '1px solid #5B8EE0',
                      borderRadius: '6px',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    {availableDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ३. पालिका */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.3rem' }}>
                    स्थानीय तह / पालिका (Palika) *
                  </label>
                  <select
                    value={formData.municipality}
                    onChange={(e) => handlePalikaChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      backgroundColor: '#19478C',
                      border: '1px solid #5B8EE0',
                      borderRadius: '6px',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    {availablePalikas.map((palika) => (
                      <option key={palika} value={palika}>
                        {palika}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ४. वडा नम्बर */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600, marginBottom: '0.3rem' }}>
                    वडा नम्बर (Ward No.) *
                  </label>
                  <select
                    value={isWardScopedUser && assignedWard ? assignedWard : formData.wardNumber}
                    disabled={isWardScopedUser}
                    onChange={(e) => {
                      const newWard = Number(e.target.value);
                      setFormData({ ...formData, wardNumber: newWard });
                    }}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      backgroundColor: '#19478C',
                      border: '1px solid #5B8EE0',
                      borderRadius: '6px',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: isWardScopedUser ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {availableWards.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* १.२ टोल, म्याट्रिक्स कोड तथा साविक घर नं. */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
              {/* घरधुरी नम्बर */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#EFF6FF', fontWeight: 600 }}>
                    घरधुरी नम्बर (Matrix House No) *
                  </label>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      onClick={() => generateHouseNumber('even')}
                      title="थपिएको नयाँ घरका लागि अर्को खाली जोडी नम्बर (H0002, H0004...)"
                      style={{
                        fontSize: '0.72rem',
                        color: '#A7F3D0',
                        background: 'rgba(16, 185, 129, 0.2)',
                        border: '1px solid #10b981',
                        borderRadius: '4px',
                        padding: '2px 8px',
                        cursor: 'pointer',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      <BadgeCheck size={12} /> जोडी (Even)
                    </button>
                    <button
                      type="button"
                      onClick={() => generateHouseNumber('odd')}
                      title="नयाँ क्रमका लागि अर्को खाली विजोडी नम्बर"
                      style={{
                        fontSize: '0.72rem',
                        color: '#BAE6FD',
                        background: 'rgba(56, 189, 248, 0.18)',
                        border: '1px solid #38bdf8',
                        borderRadius: '4px',
                        padding: '2px 8px',
                        cursor: 'pointer',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      विजोडी (Odd)
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="उदा. P03-D35-M388-W01-H0002"
                  value={formData.matrixHouseNo}
                  onChange={(e) => setFormData({ ...formData, matrixHouseNo: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                  }}
                />
                <small style={{ fontSize: '0.72rem', color: '#DBEAFE' }}>
                  नयाँ घरलाई खाली जोडी नम्बर (H0002, H0004...) दिनुहोस्; खाली छाडेमा प्रणालीले स्वतः जोडी कोड सिर्जना गर्नेछ
                </small>
              </div>

              {/* साविकको घरधुरी नम्बर */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#fbbf24', fontWeight: 600, marginBottom: '0.3rem' }}>
                  🏛️ साविकको घरधुरी नम्बर (Legacy House No.)
                </label>
                <input
                  type="text"
                  placeholder="उदा. H-042 वा ०४२/क"
                  value={formData.legacyHouseNo}
                  onChange={(e) => setFormData({ ...formData, legacyHouseNo: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #d97706',
                    borderRadius: '6px',
                    color: '#fef08a',
                    fontWeight: 600,
                  }}
                />
                <small style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                  साविक गा.वि.स./वडाको लगत नम्बर (ऐच्छिक)
                </small>
              </div>

              {/* साविक गा.वि.स. तथा वडा */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  साविक गा.वि.स. तथा वडा नं.
                </label>
                <input
                  type="text"
                  placeholder="उदा. भोताङ गा.वि.स.-४"
                  value={formData.formerVdc}
                  onChange={(e) => setFormData({ ...formData, formerVdc: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* टोल / बस्ती */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  टोल / बस्तीको नाम *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा. भोताङ, याङ्ग्री, चिम्ती"
                  value={formData.tole}
                  onChange={(e) => setFormData({ ...formData, tole: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>
            </div>

            {/* १.३ घरमूली विवरण, नागरिकता तथा सामाजिक पहिचान */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', marginTop: '1rem' }}>
              {/* घरमूलीको नाम */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  घरमूलीको नाम *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा. दोर्जे तामाङ"
                  value={formData.householdName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, householdName: val });
                    setFamilyMembers((prev) => {
                      const updated = [...prev];
                      if (updated[0]) updated[0].name = val;
                      return updated;
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* घरमूलीको लिङ्ग */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  घरमूलीको लिङ्ग *
                </label>
                <select
                  value={formData.headGender}
                  onChange={(e) => {
                    const g = e.target.value;
                    setFormData({ ...formData, headGender: g });
                    setFamilyMembers((prev) => {
                      const updated = [...prev];
                      if (updated[0]) updated[0].gender = g;
                      return updated;
                    });
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="male">पुरुष (Male)</option>
                  <option value="female">महिला (Female)</option>
                  <option value="other">अन्य (Other)</option>
                </select>
              </div>

              {/* सम्पर्क फोन नं. */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  सम्पर्क फोन नं.
                </label>
                <input
                  type="text"
                  placeholder="उदा. ९८४१२३४५६७"
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* नागरिकता / NID नम्बर */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  नागरिकता / NID नम्बर
                </label>
                <input
                  type="text"
                  placeholder="उदा. २७-०१-७५-०२३४५"
                  value={formData.citizenshipNo}
                  onChange={(e) => setFormData({ ...formData, citizenshipNo: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* जाति / समुदाय */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  जाति / समुदाय (Ethnicity)
                </label>
                <select
                  value={formData.ethnicity}
                  onChange={(e) => setFormData({ ...formData, ethnicity: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="तामाङ">तामाङ (आदिवासी जनजाति)</option>
                  <option value="शेर्पा / ह्योल्मो">शेर्पा / ह्योल्मो</option>
                  <option value="क्षेत्री / ब्राह्मण">क्षेत्री / ब्राह्मण</option>
                  <option value="नेवार">नेवार</option>
                  <option value="दलित (विश्वकर्मा/परियार/मिजार)">दलित (विश्वकर्मा/परियार/मिजार)</option>
                  <option value="गुरुङ / मगर / राई">गुरुङ / मगर / राई</option>
                  <option value="अन्य">अन्य</option>
                </select>
              </div>

              {/* जग्गाको कित्ता नम्बर */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  जग्गाको कित्ता नम्बर (Cadastral Parcel No)
                </label>
                <input
                  type="text"
                  placeholder="उदा. कित्ता नं. २३४"
                  value={formData.cadastralParcelNo}
                  onChange={(e) => setFormData({ ...formData, cadastralParcelNo: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* जग्गाको स्वामित्व */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  जग्गाको स्वामित्व (Land Ownership)
                </label>
                <select
                  value={formData.landOwnership}
                  onChange={(e) => setFormData({ ...formData, landOwnership: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="आफ्नो स्वामित्व (लालपुर्जा भएको)">आफ्नो स्वामित्व (लालपुर्जा भएको)</option>
                  <option value="ऐलानी / पर्ति जग्गा">ऐलानी / पर्ति जग्गा</option>
                  <option value="गुठी जग्गा">गुठी जग्गा</option>
                  <option value="भाडा / लिजमा लिएको">भाडा / लिजमा लिएको</option>
                  <option value="अन्य">अन्य</option>
                </select>
              </div>
            </div>
          </div>

          {/* ── CARD 2: GPS CURRENT LOCATION (भौगोलिक अवस्थिति) ── */}
          <div
            style={{
              backgroundColor: '#19478C',
              border: '1.5px solid #0284c7',
              borderRadius: '12px',
              padding: '1.25rem',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '3px',
                background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
              }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.85rem',
                flexWrap: 'wrap',
                gap: '0.6rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <Crosshair size={18} color="#38bdf8" />
                <strong style={{ fontSize: '0.95rem', color: '#38bdf8' }}>
                  २. GPS Current Location (भौगोलिक अवस्थिति)
                </strong>
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '9999px',
                    fontWeight: 600,
                    backgroundColor:
                      gpsAccepted === true
                        ? 'rgba(16, 185, 129, 0.2)'
                        : gpsAccepted === false
                        ? 'rgba(239, 68, 68, 0.2)'
                        : 'rgba(56, 189, 248, 0.15)',
                    color:
                      gpsAccepted === true
                        ? '#6ee7b7'
                        : gpsAccepted === false
                        ? '#fca5a5'
                        : '#7dd3fc',
                    border: `1px solid ${
                      gpsAccepted === true
                        ? '#10b981'
                        : gpsAccepted === false
                        ? '#ef4444'
                        : 'rgba(56, 189, 248, 0.3)'
                    }`,
                  }}
                >
                  {gpsAccepted === true
                    ? `✅ स्वीकृत (±${gpsAccuracy}m ≤ ५ मिटर)`
                    : gpsAccepted === false
                    ? `❌ अस्वीकृत (±${gpsAccuracy}m > ५ मिटर)`
                    : '🎯 ५ मिटर भन्दा कम (≤ 5m) परिशुद्धता अनिवार्य'}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                {gpsLoading && (
                  <button
                    type="button"
                    onClick={stopGpsTracking}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '8px',
                      border: 'none',
                      fontWeight: 600,
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={14} />
                    <span>रोक्नुहोस्</span>
                  </button>
                )}

                {/* Big GPS Location Button */}
                <button
                  type="button"
                  onClick={handleGetCurrentGps}
                  disabled={gpsLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    backgroundColor: gpsLoading ? '#475569' : '#0284c7',
                    color: '#ffffff',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: gpsLoading ? 'wait' : 'pointer',
                    boxShadow: '0 4px 12px rgba(2, 132, 199, 0.35)',
                    transition: 'all 0.2s',
                  }}
                >
                  <LocateFixed size={16} style={{ animation: gpsLoading ? 'spin 1s linear infinite' : 'none' }} />
                  <span>{gpsLoading ? 'उपग्रह सिग्नल खोजिँदैछ...' : '📍 GPS Current Location लिनुहोस्'}</span>
                </button>

                {/* Dev-only simulation button for sub-5m indoor GPS testing */}
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    onClick={handleSimulateAccurateGps}
                    title="खुला ठाउँको ३-४ मिटर उच्च परिशुद्धता GPS परीक्षण गर्नुहोस् (DEV ONLY)"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      backgroundColor: 'rgba(56, 189, 248, 0.12)',
                      color: '#38bdf8',
                      padding: '0.45rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                      fontWeight: 600,
                      fontSize: '0.74rem',
                      cursor: 'pointer',
                    }}
                  >
                    <BadgeCheck size={13} />
                    <span>परीक्षण: ≤ 5m GPS सिमुलेट</span>
                  </button>
                )}
              </div>
            </div>

            {/* GPS Status message */}
            {gpsStatus && (
              <div
                style={{
                  marginBottom: '0.85rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  backgroundColor:
                    gpsAccepted === true
                      ? 'rgba(16, 185, 129, 0.15)'
                      : gpsAccepted === false
                      ? 'rgba(239, 68, 68, 0.15)'
                      : 'rgba(2, 132, 199, 0.15)',
                  border: `1px solid ${
                    gpsAccepted === true
                      ? '#10b981'
                      : gpsAccepted === false
                      ? '#ef4444'
                      : '#0284c7'
                  }`,
                  color:
                    gpsAccepted === true
                      ? '#6ee7b7'
                      : gpsAccepted === false
                      ? '#fca5a5'
                      : '#7dd3fc',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                  lineHeight: '1.45',
                }}
              >
                {gpsAccepted === true ? (
                  <CheckCircle size={18} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                ) : gpsAccepted === false ? (
                  <AlertTriangle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
                ) : (
                  <LocateFixed size={18} color="#38bdf8" style={{ flexShrink: 0, marginTop: '2px', animation: 'spin 1s linear infinite' }} />
                )}
                <div>
                  <div style={{ fontWeight: 600 }}>{gpsStatus}</div>
                  {gpsAccepted === false && (
                    <div style={{ fontSize: '0.73rem', color: '#f87171', marginTop: '0.25rem' }}>
                      ⛔ <strong>अस्वीकृत:</strong> ५ मिटर भन्दा बढी (±{gpsAccuracy}m) परिशुद्धता भएको डाटा स्थान फिल्डमा भरिएको छैन। ५ मिटर वा सोभन्दा कम परिशुद्धता भएपछि मात्र डाटा स्वीकार गरिन्छ।
                    </div>
                  )}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    GPS Latitude (अक्षांश) *
                  </label>
                  {gpsAccepted === true && (
                    <span style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>
                      ✓ GPS स्वीकृत (≤ ५ मिटर)
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={formData.gpsLat}
                  onChange={(e) => {
                    setFormData({ ...formData, gpsLat: parseFloat(e.target.value) || 27.9152 });
                    setGpsAccepted(null);
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: gpsAccepted === true ? '1px solid #10b981' : '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontFamily: 'monospace',
                    fontWeight: 600,
                  }}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    GPS Longitude (देशान्तर) *
                  </label>
                  {gpsAccepted === true && (
                    <span style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>
                      ✓ GPS स्वीकृत (≤ ५ मिटर)
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={formData.gpsLon}
                  onChange={(e) => {
                    setFormData({ ...formData, gpsLon: parseFloat(e.target.value) || 85.6185 });
                    setGpsAccepted(null);
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: gpsAccepted === true ? '1px solid #10b981' : '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontFamily: 'monospace',
                    fontWeight: 600,
                  }}
                />
              </div>
            </div>
            <small style={{ display: 'block', marginTop: '0.45rem', fontSize: '0.73rem', color: '#94a3b8' }}>
              💡 <strong>मापदण्ड:</strong> उच्च गुणस्तर डिजिटल ट्विन म्यापिङका लागि GPS परिशुद्धता ५ मिटर भन्दा कम (≤ 5m) आएपछि मात्र डाटा स्वतः स्वीकार (Accept) गरिन्छ।
            </small>
          </div>

          {/* ── CARD 3: परिवारको संख्या तथा सदस्य विवरण ── */}
          <div
            style={{
              backgroundColor: '#19478C',
              border: '1px solid #3B76CC',
              borderRadius: '12px',
              padding: '1.25rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={18} color="#10b981" />
                <strong style={{ fontSize: '0.95rem', color: '#10b981' }}>
                  ३. परिवारको संख्या तथा सदस्य विवरण (Family Members)
                </strong>
              </div>

              <button
                type="button"
                onClick={() => setShowMemberDetails(!showMemberDetails)}
                style={{
                  fontSize: '0.75rem',
                  color: '#6ee7b7',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid #10b981',
                  borderRadius: '6px',
                  padding: '3px 10px',
                  cursor: 'pointer',
                }}
              >
                {showMemberDetails ? 'सदस्य सूची लुकाउनुहोस् ▲' : 'सदस्य सूची हेर्नुहोस्/थप्नुहोस् ▼'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
              {/* कुल परिवार संख्या */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  कुल परिवार संख्या (Total Size) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  required
                  value={formData.familySize}
                  onChange={(e) => {
                    const count = Math.max(1, parseInt(e.target.value) || 1);
                    setFormData({ ...formData, familySize: count });
                  }}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '1rem',
                  }}
                />
              </div>

              {/* पुरुष संख्या */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  पुरुष संख्या (Male)
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={formData.maleCount}
                  onChange={(e) => setFormData({ ...formData, maleCount: parseInt(e.target.value) || 0 })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* महिला संख्या */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  महिला संख्या (Female)
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={formData.femaleCount}
                  onChange={(e) => setFormData({ ...formData, femaleCount: parseInt(e.target.value) || 0 })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* अपाङ्गता भएका सदस्य संख्या */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  अपाङ्गता सदस्य संख्या
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={formData.disabilityCount ?? 0}
                  onChange={(e) => setFormData({ ...formData, disabilityCount: parseInt(e.target.value) || 0 })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* अपाङ्गता परिचयपत्र वर्ग */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  अपाङ्गता परिचयपत्र वर्ग
                </label>
                <select
                  value={formData.disabilityCardType || 'छैन'}
                  onChange={(e) => setFormData({ ...formData, disabilityCardType: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="छैन">छैन</option>
                  <option value="'क' वर्ग (रातो कार्ड - पूर्ण अशक्त)">'क' वर्ग (रातो कार्ड - पूर्ण अशक्त)</option>
                  <option value="'ख' वर्ग (नीलो कार्ड - अति अशक्त)">'ख' वर्ग (नीलो कार्ड - अति अशक्त)</option>
                  <option value="'ग' वर्ग (पहेंलो कार्ड - मध्यम)">'ग' वर्ग (पहेंलो कार्ड - मध्यम)</option>
                  <option value="'घ' वर्ग (सेतो कार्ड - सामान्य)">'घ' वर्ग (सेतो कार्ड - सामान्य)</option>
                </select>
              </div>

              {/* सामाजिक सुरक्षा भत्ता प्राप्तकर्ता */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  सामाजिक सुरक्षा भत्ता पाउने संख्या
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={formData.socialSecurityCount ?? 0}
                  onChange={(e) => setFormData({ ...formData, socialSecurityCount: parseInt(e.target.value) || 0 })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* वैदेशिक रोजगारीमा रहेका सदस्य */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.3rem' }}>
                  वैदेशिक रोजगारीमा रहेका सदस्य
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={formData.foreignMigrantsCount ?? 0}
                  onChange={(e) => setFormData({ ...formData, foreignMigrantsCount: parseInt(e.target.value) || 0 })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>
            </div>

            {/* Dynamic Family Members Table */}
            {showMemberDetails && (
              <div
                style={{
                  borderTop: '1px dashed #3B76CC',
                  paddingTop: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>
                    परिवार सदस्यहरूको विवरण ({familyMembers.length} सदस्य प्रविष्ट)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddMember}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      backgroundColor: '#059669',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.3rem 0.75rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <UserPlus size={14} />
                    <span>+ सदस्य थप्नुहोस्</span>
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', fontSize: '0.78rem', borderCollapse: 'collapse', color: '#cbd5e1' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #3B76CC', textAlign: 'left', color: '#94a3b8' }}>
                        <th style={{ padding: '0.4rem' }}>#</th>
                        <th style={{ padding: '0.4rem' }}>सदस्यको नाम</th>
                        <th style={{ padding: '0.4rem' }}>नाता (Relation)</th>
                        <th style={{ padding: '0.4rem' }}>लिङ्ग</th>
                        <th style={{ padding: '0.4rem' }}>उमेर</th>
                        <th style={{ padding: '0.4rem' }}>पेशा</th>
                        <th style={{ padding: '0.4rem', textAlign: 'center' }}>हटाउने</th>
                      </tr>
                    </thead>
                    <tbody>
                      {familyMembers.map((member, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                          <td style={{ padding: '0.4rem', color: '#64748b' }}>{idx + 1}</td>
                          <td style={{ padding: '0.4rem' }}>
                            <input
                              type="text"
                              placeholder={idx === 0 ? formData.householdName || 'घरमूलीको नाम' : `सदस्य ${idx + 1}`}
                              value={member.name}
                              onChange={(e) => handleMemberChange(idx, 'name', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '0.35rem 0.5rem',
                                backgroundColor: '#2460B9',
                                border: '1px solid #5B8EE0',
                                borderRadius: '4px',
                                color: '#ffffff',
                                fontSize: '0.78rem',
                              }}
                            />
                          </td>
                          <td style={{ padding: '0.4rem' }}>
                            <select
                              value={member.relation}
                              onChange={(e) => handleMemberChange(idx, 'relation', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '0.35rem 0.5rem',
                                backgroundColor: '#2460B9',
                                border: '1px solid #5B8EE0',
                                borderRadius: '4px',
                                color: '#ffffff',
                                fontSize: '0.78rem',
                              }}
                            >
                              <option value="घरमूली (Head)">घरमूली (Head)</option>
                              <option value="श्रीमती">श्रीमती (Wife)</option>
                              <option value="श्रीमान्">श्रीमान् (Husband)</option>
                              <option value="छोरा">छोरा (Son)</option>
                              <option value="छोरी">छोरी (Daughter)</option>
                              <option value="बुबा">बुबा (Father)</option>
                              <option value="आमा">आमा (Mother)</option>
                              <option value="बुहारी">बुहारी (Daughter-in-law)</option>
                              <option value="नाति/नातिना">नाति/नातिना (Grandchild)</option>
                              <option value="अन्य">अन्य (Other)</option>
                            </select>
                          </td>
                          <td style={{ padding: '0.4rem' }}>
                            <select
                              value={member.gender}
                              onChange={(e) => handleMemberChange(idx, 'gender', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '0.35rem 0.5rem',
                                backgroundColor: '#2460B9',
                                border: '1px solid #5B8EE0',
                                borderRadius: '4px',
                                color: '#ffffff',
                                fontSize: '0.78rem',
                              }}
                            >
                              <option value="male">पुरुष</option>
                              <option value="female">महिला</option>
                              <option value="other">अन्य</option>
                            </select>
                          </td>
                          <td style={{ padding: '0.4rem' }}>
                            <input
                              type="number"
                              placeholder="उमेर"
                              value={member.age}
                              onChange={(e) => handleMemberChange(idx, 'age', e.target.value)}
                              style={{
                                width: '70px',
                                padding: '0.35rem 0.5rem',
                                backgroundColor: '#2460B9',
                                border: '1px solid #5B8EE0',
                                borderRadius: '4px',
                                color: '#ffffff',
                                fontSize: '0.78rem',
                              }}
                            />
                          </td>
                          <td style={{ padding: '0.4rem' }}>
                            <input
                              type="text"
                              placeholder="कृषि, विद्यार्थी..."
                              value={member.occupation || ''}
                              onChange={(e) => handleMemberChange(idx, 'occupation', e.target.value)}
                              style={{
                                width: '100%',
                                padding: '0.35rem 0.5rem',
                                backgroundColor: '#2460B9',
                                border: '1px solid #5B8EE0',
                                borderRadius: '4px',
                                color: '#ffffff',
                                fontSize: '0.78rem',
                              }}
                            />
                          </td>
                          <td style={{ padding: '0.4rem', textAlign: 'center' }}>
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(idx)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: '#ef4444',
                                  cursor: 'pointer',
                                  padding: '2px',
                                }}
                                title="हटाउनुहोस्"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
</div>
                </div>
              </div>
            )}
          </div>

          {/* ── CARD 4: आवास संरचना, पूर्वाधार तथा विपद् जोखिम ── */}
          <div
            style={{
              backgroundColor: '#19478C',
              border: '1px solid #3B76CC',
              borderRadius: '12px',
              padding: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <ShieldCheck size={18} color="#f59e0b" />
              <strong style={{ fontSize: '0.95rem', color: '#f59e0b' }}>
                ४. आवास संरचना, पूर्वाधार तथा विपद् जोखिम (Housing & Hazard Risk)
              </strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
              {/* घरको संरचना प्रकार */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  घरको संरचना प्रकार
                </label>
                <select
                  value={formData.houseType}
                  onChange={(e) => setFormData({ ...formData, houseType: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="अर्ध-पक्की (जस्ता छाना)">अर्ध-पक्की (जस्ता छाना)</option>
                  <option value="पक्की भवन (आरसीसी ढलान)">पक्की भवन (आरसीसी ढलान)</option>
                  <option value="अस्थायी / ढुङ्गा माटो">अस्थायी / ढुङ्गा माटो</option>
                  <option value="काठ तथा टिनको टहरा">काठ तथा टिनको टहरा</option>
                </select>
              </div>

              {/* तल्ला संख्या */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  तल्ला संख्या (Storeys)
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={formData.storeys ?? 1}
                  onChange={(e) => setFormData({ ...formData, storeys: parseInt(e.target.value) || 1 })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                />
              </div>

              {/* भवन निर्माण अनुमति / नक्सा पास */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  भवन निर्माण अनुमति / नक्सा पास
                </label>
                <select
                  value={formData.buildingPermitStatus || 'पालिकाबाट नक्सा पास भएको'}
                  onChange={(e) => setFormData({ ...formData, buildingPermitStatus: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="पालिकाबाट नक्सा पास भएको">पालिकाबाट नक्सा पास भएको</option>
                  <option value="निर्माण सम्पन्नता प्रमाणपत्र लिएको">निर्माण सम्पन्नता प्रमाणपत्र लिएको</option>
                  <option value="नक्सा पास नभएको">नक्सा पास नभएको</option>
                  <option value="परम्परागत / ऐतिहासिक बस्ती">परम्परागत / ऐतिहासिक बस्ती</option>
                </select>
              </div>

              {/* भूकम्प प्रतिरोधी पुनर्निर्माण स्थिति */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  भूकम्प प्रतिरोधी पुनर्निर्माण स्थिति
                </label>
                <select
                  value={formData.reconstructionStatus || 'NRA भूकम्प प्रतिरोधी मापदण्ड'}
                  onChange={(e) => setFormData({ ...formData, reconstructionStatus: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="NRA भूकम्प प्रतिरोधी मापदण्ड">NRA भूकम्प प्रतिरोधी मापदण्ड</option>
                  <option value="भूकम्प पूर्वको पुरानो संरचना">भूकम्प पूर्वको पुरानो संरचना</option>
                  <option value="रेट्रोफिटिङ / प्रबलीकरण गरिएको">रेट्रोफिटिङ / प्रबलीकरण गरिएको</option>
                  <option value="सामान्य मर्मत मात्र भएको">सामान्य मर्मत मात्र भएको</option>
                </select>
              </div>

              {/* खानेपानीको मुख्य स्रोत */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  खानेपानीको मुख्य स्रोत
                </label>
                <select
                  value={formData.drinkingWaterSource}
                  onChange={(e) => setFormData({ ...formData, drinkingWaterSource: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="धारा / पाइप (निजी वा सार्वजनिक)">धारा / पाइप (निजी वा सार्वजनिक)</option>
                  <option value="मूल तथा कुवाको पानी">मूल तथा कुवाको पानी</option>
                  <option value="ट्युबवेल / हाते पम्प">ट्युबवेल / हाते पम्प</option>
                  <option value="खोला / नदीको पानी">खोला / नदीको पानी</option>
                </select>
              </div>

              {/* पानी शुद्धीकरण विधि */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  पानी शुद्धीकरण विधि
                </label>
                <select
                  value={formData.waterPurification || 'उमाल्ने / फिल्टर गर्ने'}
                  onChange={(e) => setFormData({ ...formData, waterPurification: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="उमाल्ने / फिल्टर गर्ने">उमाल्ने / फिल्टर गर्ने</option>
                  <option value="क्लोरिन / पियूष प्रयोग गर्ने">क्लोरिन / पियूष प्रयोग गर्ने</option>
                  <option value="सोडिस / घाममा राख्ने">सोडिस / घाममा राख्ने</option>
                  <option value="सिधै पिउने (कुनै शुद्धीकरण नगर्ने)">सिधै पिउने (कुनै शुद्धीकरण नगर्ने)</option>
                </select>
              </div>

              {/* शौचालय सुविधा */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  शौचालय सुविधा
                </label>
                <select
                  value={formData.toiletType}
                  onChange={(e) => setFormData({ ...formData, toiletType: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="फ्लश सहितको सुरक्षित चर्पी">फ्लश सहितको सुरक्षित चर्पी</option>
                  <option value="सामान्य खाल्डे चर्पी">सामान्य खाल्डे चर्पी</option>
                  <option value="सार्वजनिक / साझा चर्पी">सार्वजनिक / साझा चर्पी</option>
                  <option value="शौचालय नभएको">शौचालय नभएको</option>
                </select>
              </div>

              {/* खाना पकाउने इन्धन */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  खाना पकाउने इन्धन
                </label>
                <select
                  value={formData.cookingFuel || 'एलपीजी ग्यास (LPG)'}
                  onChange={(e) => setFormData({ ...formData, cookingFuel: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="एलपीजी ग्यास (LPG)">एलपीजी ग्यास (LPG)</option>
                  <option value="दाउरा / काठ">दाउरा / काठ</option>
                  <option value="बिजुली (इन्डक्सन / हीटर)">बिजुली (इन्डक्सन / हीटर)</option>
                  <option value="बायोग्यास">बायोग्यास</option>
                  <option value="अन्य">अन्य</option>
                </select>
              </div>

              {/* उर्जा / बिजुलीको स्रोत */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.3rem' }}>
                  बिजुली / उर्जाको मुख्य स्रोत
                </label>
                <select
                  value={formData.electricitySource}
                  onChange={(e) => setFormData({ ...formData, electricitySource: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                  }}
                >
                  <option value="केन्द्रीय प्रसारण लाइन (NEA)">केन्द्रीय प्रसारण लाइन (NEA)</option>
                  <option value="स्थानीय लघु जलविद्युत">स्थानीय लघु जलविद्युत</option>
                  <option value="सौर्य ऊर्जा (Solar Home System)">सौर्य ऊर्जा (Solar Home System)</option>
                  <option value="बिजुली नपुगेको">बिजुली नपुगेको</option>
                </select>
              </div>
            </div>

            {/* ── विपद् जोखिम तथा नदी/पहिरो सामीप्यता प्रश्नावली ── */}
            <HazardAssessmentSection
              riverName={formData.riverName}
              riverDistance={formData.riverDistance}
              slopeType={formData.slopeType}
              hasActiveLandslide={formData.hasActiveLandslide}
              hasGroundCrack={formData.hasGroundCrack}
              hasLandslideHistory={formData.hasLandslideHistory}
              hasFloodHistory={formData.hasFloodHistory}
              hasRiverProtection={formData.hasRiverProtection}
              riskLevel={formData.riskLevel}
              riskScore={formData.riskScore}
              riskDetails={formData.riskDetails}
              onChange={handleFormHazardChange}
              onRiskLevelChange={(level) => setFormData((prev) => ({ ...prev, riskLevel: level }))}
              onRiskDetailsChange={(details) => setFormData((prev) => ({ ...prev, riskDetails: details }))}
            />

            <div style={{ marginTop: '0.85rem', borderTop: '1px dashed #3B76CC', paddingTop: '0.75rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#fbbf24', marginBottom: '0.25rem' }}>
                  🏃 सुरक्षित आश्रयस्थल (Evacuation Shelter) सम्म पुग्ने समय (मिनेट)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={formData.safeShelterDistanceMins || 15}
                  onChange={(e) => setFormData({ ...formData, safeShelterDistanceMins: Number(e.target.value) || 15 })}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    backgroundColor: '#2460B9',
                    border: '1px solid #5B8EE0',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                  }}
                />
              </div>
            </div>
          </div>

          {/* ── FOOTER ACTIONS ── */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.85rem',
              paddingTop: '1rem',
              borderTop: '1px solid #3B76CC',
            }}
          >
            <button
              type="button"
              onClick={() => onClose()}
              style={{
                padding: '0.6rem 1.25rem',
                backgroundColor: '#3B76CC',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              रद्द गर्नुहोस्
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              style={{
                padding: '0.6rem 1.75rem',
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: createMutation.isPending ? 'wait' : 'pointer',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <CheckCircle size={17} />
              <span>{createMutation.isPending ? 'सुरक्षित गरिँदैछ...' : 'घरधुरी दर्ता सुरक्षित गर्नुहोस्'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Banknote,
  Building2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Droplet,
  Edit3,
  Home,
  Leaf,
  Move,
  RefreshCw,
  Save,
  ShieldCheck,
  Sprout,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { demographicsApi, type HouseholdRecord } from '../../../../api/demographics';
import { agricultureApi } from '../../../../api/agriculture';
import { useWardScope } from '../../../../utils/wardScope';
import { type HazardAssessmentInput, evaluateHazardRisk } from './constants';
import { HazardAssessmentSection } from './HazardAssessmentSection';
import { useHouseholdAgriProfile } from './useHouseholdAgriProfile';

export type EditHouseholdTab = 'basic' | 'family' | 'agriculture' | 'waste';

interface EditHouseholdModalProps {
  house: HouseholdRecord;
  initialTab?: EditHouseholdTab;
  dynamicWards: { id: string; name: string }[];
  isPublicMode: boolean;
  onClose: () => void;
  onRelocateGps: (houseId: string) => void;
}

const normalizeEditableHouse = (house: HouseholdRecord): HouseholdRecord => {
  const meta = { ...(house.meta || {}) };
  if (!meta.riverDistance) {
    meta.riverDistance = house.riskLevel === 'medium' ? '30_100' : 'gt250';
  }
  if (!meta.slopeType) {
    meta.slopeType = house.riskLevel === 'high' ? 'steep' : 'flat';
  }
  if (!meta.wasteSegregation) {
    meta.wasteSegregation = 'स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)';
  }
  if (!meta.wasteTypes) {
    meta.wasteTypes = ['कुहिने (अर्गानिक/कम्पोस्ट)', 'प्लास्टिक र पेट बोतल', 'सिसा तथा काँच'];
  }
  if (!meta.wasteCollectionFreq) {
    meta.wasteCollectionFreq = 'हप्तामा २ पटक';
  }
  if (!meta.wasteCollectionMethod) {
    meta.wasteCollectionMethod = 'पालिकाको संकलन गाडी रुट (Door-to-door)';
  }
  if (!meta.hasCompostBin) {
    meta.hasCompostBin = 'छ (घरायसी कम्पोस्टिङ)';
  }
  if (!meta.organicWasteTreatment) {
    meta.organicWasteTreatment = 'घरायसी कम्पोस्ट मल बनाउने';
  }
  if (meta.walletBalance === undefined) {
    meta.walletBalance = 1250;
  }
  if (meta.recycledKg === undefined) {
    meta.recycledKg = 45;
  }
  if (meta.greenPoints === undefined) {
    meta.greenPoints = 125;
  }
  return {
    ...house,
    familyMembers: house.familyMembers || [],
    meta,
  };
};

/**
 * Multi-tab household editor (administrative/GPS/WASH/hazard, family/social security,
 * agriculture profile, and solid waste management).
 */
export const EditHouseholdModal: React.FC<EditHouseholdModalProps> = ({
  house: initialHouse,
  initialTab = 'basic',
  dynamicWards,
  isPublicMode,
  onClose,
  onRelocateGps,
}) => {
  const queryClient = useQueryClient();
  const { isWardScopedUser } = useWardScope();
  const [editingHouse, setEditingHouse] = useState<HouseholdRecord>(() => normalizeEditableHouse(initialHouse));
  const [editModalTab, setEditModalTab] = useState<EditHouseholdTab>(initialTab);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    setEditingHouse(normalizeEditableHouse(initialHouse));
    setEditModalTab(initialTab);
  }, [initialHouse, initialTab]);

  const handleEditHazardChange = (field: keyof HazardAssessmentInput, val: any) => {
    if (!editingHouse) return;
    const currentMeta = editingHouse.meta || {};
    const updatedHazard: HazardAssessmentInput = {
      riverName: field === 'riverName' ? val : currentMeta.riverName || '',
      riverDistance:
        field === 'riverDistance'
          ? val
          : currentMeta.riverDistance || (editingHouse.riskLevel === 'medium' ? '30_100' : 'gt250'),
      slopeType:
        field === 'slopeType'
          ? val
          : currentMeta.slopeType || (editingHouse.riskLevel === 'high' ? 'steep' : 'flat'),
      hasActiveLandslide:
        field === 'hasActiveLandslide' ? Boolean(val) : Boolean(currentMeta.hasActiveLandslide),
      hasGroundCrack: field === 'hasGroundCrack' ? Boolean(val) : Boolean(currentMeta.hasGroundCrack),
      hasLandslideHistory:
        field === 'hasLandslideHistory' ? Boolean(val) : Boolean(currentMeta.hasLandslideHistory),
      hasFloodHistory: field === 'hasFloodHistory' ? Boolean(val) : Boolean(currentMeta.hasFloodHistory),
      hasRiverProtection:
        field === 'hasRiverProtection' ? Boolean(val) : Boolean(currentMeta.hasRiverProtection),
    };
    const evalResult = evaluateHazardRisk(updatedHazard);
    setEditingHouse({
      ...editingHouse,
      riskLevel: evalResult.riskLevel,
      riskScore: evalResult.riskScore,
      riskDetails: evalResult.riskDetails,
      meta: {
        ...currentMeta,
        ...updatedHazard,
        [field]: val,
      },
    });
  };

  const handleEditAddMember = () => {
    if (!editingHouse) return;
    const currentMembers = editingHouse.familyMembers || [];
    setEditingHouse({
      ...editingHouse,
      familyMembers: [...currentMembers, { name: '', relation: 'अन्य', gender: 'other' as const, age: undefined }]
    });
  };

  const handleEditMemberChange = (idx: number, field: string, value: any) => {
    if (!editingHouse) return;
    const updated = [...(editingHouse.familyMembers || [])];
    updated[idx] = { ...updated[idx], [field]: value };
    setEditingHouse({ ...editingHouse, familyMembers: updated });
  };

  const handleEditRemoveMember = (idx: number) => {
    if (!editingHouse) return;
    const updated = [...(editingHouse.familyMembers || [])];
    updated.splice(idx, 1);
    setEditingHouse({ ...editingHouse, familyMembers: updated });
  };

  const {
    activeAgriSubTab,
    setActiveAgriSubTab,
    customCropInput,
    setCustomCropInput,
    agriProfileData,
    setAgriProfileData,
    agriProfile,
    isAgriProfileLoading,
    newSubsidy,
    setNewSubsidy,
    showSubsidyModal,
    setShowSubsidyModal,
    saveAgriProfileMutation,
    addSubsidyMutation,
    handleLandRopaniChange,
    handleLandHectaresChange,
    handleToggleCrop,
    handleAddCustomCrop,
    handleUpdateLivestock,
    handleSetLivestock,
    totalLivestockInAgriProfile,
    handleToggleAgriDetailArray,
  } = useHouseholdAgriProfile(editingHouse.id, editModalTab === 'agriculture');

  const handleSaveEditHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublicMode) {
      toast.error('🔒 सार्वजनिक मोडबाट घरधुरी विवरण सम्पादन गर्न अनुमति छैन।');
      return;
    }
    if (!editingHouse) return;
    setIsSavingEdit(true);
    try {
      await demographicsApi.updateHousehold(editingHouse.id, {
        matrixHouseNo: editingHouse.matrixHouseNo,
        legacyHouseNo: editingHouse.legacyHouseNo,
        formerVdc: editingHouse.formerVdc,
        wardNumber: Number(editingHouse.wardNumber) || 1,
        tole: editingHouse.tole,
        householdName: editingHouse.householdName,
        headGender: editingHouse.headGender,
        ethnicity: editingHouse.ethnicity,
        contactPhone: editingHouse.contactPhone,
        citizenshipNo: editingHouse.citizenshipNo,
        familySize: Number(editingHouse.familySize) || 4,
        familyMembers: editingHouse.familyMembers || [],
        maleCount: Number(editingHouse.maleCount) || 2,
        femaleCount: Number(editingHouse.femaleCount) || 2,
        houseType: editingHouse.houseType,
        storeys: Number(editingHouse.storeys) || 2,
        riskLevel: editingHouse.riskLevel,
        riskScore:
          editingHouse.riskScore ||
          (editingHouse.riskLevel === 'high' ? 85 : editingHouse.riskLevel === 'medium' ? 55 : 10),
        isAtRisk: editingHouse.riskLevel !== 'low',
        riskDetails: editingHouse.riskDetails,
        meta: {
          ...(editingHouse.meta || {}),
        },
        gpsLat: parseFloat(String(editingHouse.gpsLat)) || 27.9152,
        gpsLon: parseFloat(String(editingHouse.gpsLon)) || 85.6185,
        drinkingWaterSource: editingHouse.drinkingWaterSource,
        waterPurification: editingHouse.waterPurification,
        toiletType: editingHouse.toiletType,
        cookingFuel: editingHouse.cookingFuel,
        electricitySource: editingHouse.electricitySource,
        cadastralParcelNo: editingHouse.cadastralParcelNo,
        landOwnership: editingHouse.landOwnership,
        buildingPermitStatus: editingHouse.buildingPermitStatus,
        reconstructionStatus: editingHouse.reconstructionStatus,
        safeShelterDistanceMins: Number(editingHouse.safeShelterDistanceMins) || 15,
        disabilityCount: Number(editingHouse.disabilityCount) || 0,
        disabilityCardType: editingHouse.disabilityCardType,
        socialSecurityCount: Number(editingHouse.socialSecurityCount) || 0,
        foreignMigrantsCount: Number(editingHouse.foreignMigrantsCount) || 0,
      });
      // Also persist agri profile if edited
      if (editingHouse.id && agriProfileData) {
        try {
          await agricultureApi.saveFarmerProfile(editingHouse.id, agriProfileData);
          queryClient.invalidateQueries({ queryKey: ['agriculture-profile', editingHouse.id] });
        } catch (agriErr) {
          console.warn('Auto-save agri profile note:', agriErr);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
      toast.success(`सफलतापूर्वक घरधुरी (${editingHouse.matrixHouseNo}) तथा प्रोफाइल विवरण अद्यावधिक भयो!`);
      onClose();
    } catch (err: any) {
      toast.error(`विवरण अद्यावधिक असफल भयो: ${err.message || 'त्रुटि'}`);
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1050,
        padding: '1rem',
        backdropFilter: 'blur(6px)',
      }}
      onClick={() => onClose()}
    >
      <div
        style={{
          backgroundColor: '#2460B9',
          border: '1px solid #3B76CC',
          borderRadius: '16px',
          maxWidth: '880px',
          width: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#ffffff',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.65)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.1rem 1.5rem',
            borderBottom: '1px solid #3B76CC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'linear-gradient(90deg, #2460B9, #19478C)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Edit3 size={20} color="#10b981" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
                घरधुरी तथा GPS विवरण सम्पादन (Edit Household & GPS)
              </h3>
              <p style={{ margin: 0, fontSize: '0.76rem', color: '#94a3b8' }}>
                म्याट्रिक्स कोड: <strong style={{ color: '#38bdf8', fontFamily: 'monospace' }}>{editingHouse.matrixHouseNo}</strong> | घरमूली: <strong style={{ color: '#ffffff' }}>{editingHouse.householdName || '—'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            style={{
              background: '#3B76CC',
              border: 'none',
              color: '#e2e8f0',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* TAB NAVIGATION BAR */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #3B76CC',
            backgroundColor: '#19478C',
            overflowX: 'auto',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => setEditModalTab('basic')}
            style={{
              flex: 1,
              minWidth: '150px',
              padding: '0.75rem 0.85rem',
              background: editModalTab === 'basic' ? '#2460B9' : 'transparent',
              color: editModalTab === 'basic' ? '#38bdf8' : '#94a3b8',
              border: 'none',
              borderBottom: editModalTab === 'basic' ? '3px solid #38bdf8' : '3px solid transparent',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <Home size={16} />
            <span>१. घरधुरी, आवास र WASH</span>
          </button>

          <button
            type="button"
            onClick={() => setEditModalTab('family')}
            style={{
              flex: 1,
              minWidth: '150px',
              padding: '0.75rem 0.85rem',
              background: editModalTab === 'family' ? '#2460B9' : 'transparent',
              color: editModalTab === 'family' ? '#fbbf24' : '#94a3b8',
              border: 'none',
              borderBottom: editModalTab === 'family' ? '3px solid #fbbf24' : '3px solid transparent',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <Users size={16} />
            <span>२. परिवार तथा जनसांख्यिकी</span>
          </button>

          <button
            type="button"
            onClick={() => setEditModalTab('agriculture')}
            style={{
              flex: 1,
              minWidth: '180px',
              padding: '0.75rem 0.85rem',
              background: editModalTab === 'agriculture' ? '#2460B9' : 'transparent',
              color: editModalTab === 'agriculture' ? '#4ade80' : '#94a3b8',
              border: 'none',
              borderBottom: editModalTab === 'agriculture' ? '3px solid #4ade80' : '3px solid transparent',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <Sprout size={16} />
            <span>३. कृषि, पशुधन र जीविकोपार्जन</span>
          </button>

          <button
            type="button"
            onClick={() => setEditModalTab('waste')}
            style={{
              flex: 1,
              minWidth: '160px',
              padding: '0.75rem 0.85rem',
              background: editModalTab === 'waste' ? '#2460B9' : 'transparent',
              color: editModalTab === 'waste' ? '#22c55e' : '#94a3b8',
              border: 'none',
              borderBottom: editModalTab === 'waste' ? '3px solid #22c55e' : '3px solid transparent',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <Leaf size={16} />
            <span>४. फोहोरमैला व्यवस्थापन</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveEditHousehold} style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* ══════════════════════════════════════════════════════════ */}
          {/* TAB 1: प्रशासनिक, आवास, GPS र WASH                     */}
          {/* ══════════════════════════════════════════════════════════ */}
          {editModalTab === 'basic' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
              {/* SECTION 1: प्रशासनिक तथा घरमूली विवरण */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Home size={16} /> १. प्रशासनिक तथा घरमूली पहिचान
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      घरधुरी नम्बर (Matrix House No) *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingHouse.matrixHouseNo || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, matrixHouseNo: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#fbbf24', marginBottom: '0.25rem', fontWeight: 700 }}>
                      साविकको घरधुरी नम्बर (Legacy House No.)
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. साविक-०४, HS-१२"
                      value={editingHouse.legacyHouseNo || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, legacyHouseNo: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1.5px solid #d97706',
                        borderRadius: '6px',
                        color: '#fbbf24',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      साविक गा.वि.स. तथा वडा नं.
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. थाङपालधाप-४, भोताङ-२"
                      value={editingHouse.formerVdc || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, formerVdc: e.target.value })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      वडा नम्बर (हाल) *
                    </label>
                    <select
                      value={editingHouse.wardNumber || 1}
                      disabled={isWardScopedUser}
                      onChange={(e) => setEditingHouse({ ...editingHouse, wardNumber: Number(e.target.value) })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        cursor: isWardScopedUser ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {dynamicWards.filter((w) => w.id !== 'all').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      टोल / बस्तीको नाम *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingHouse.tole || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, tole: e.target.value })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      घरमूलीको नाम *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingHouse.householdName || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, householdName: e.target.value })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      घरमूलीको लिङ्ग *
                    </label>
                    <select
                      value={editingHouse.headGender || 'male'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, headGender: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="male">पुरुष (Male)</option>
                      <option value="female">महिला (Female)</option>
                      <option value="other">अन्य (Other)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      सम्पर्क फोन नं. *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingHouse.contactPhone || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, contactPhone: e.target.value })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      नागरिकता / NID नम्बर
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. २७-०१-७५-०२३४५"
                      value={editingHouse.citizenshipNo || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, citizenshipNo: e.target.value })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      जाति / समुदाय (Ethnicity)
                    </label>
                    <select
                      value={editingHouse.ethnicity || 'तामाङ (आदिवासी जनजाति)'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, ethnicity: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="तामाङ (आदिवासी जनजाति)">तामाङ (आदिवासी जनजाति)</option>
                      <option value="ह्योल्मो (आदिवासी जनजाति)">ह्योल्मो (आदिवासी जनजाति)</option>
                      <option value="शेर्पा">शेर्पा</option>
                      <option value="क्षेत्री">क्षेत्री</option>
                      <option value="ब्राह्मण">ब्राह्मण</option>
                      <option value="नेवार">नेवार</option>
                      <option value="दलित (विश्वकर्मा/परियार/मिजार)">दलित (विश्वकर्मा/परियार/मिजार)</option>
                      <option value="गुरुङ/मगर">गुरुङ/मगर</option>
                      <option value="अन्य">अन्य</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      जग्गाको कित्ता नम्बर (Cadastral Parcel No)
                    </label>
                    <input
                      type="text"
                      placeholder="उदा. कित्ता नं. २३४"
                      value={editingHouse.cadastralParcelNo || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, cadastralParcelNo: e.target.value })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      जग्गाको स्वामित्व (Land Ownership)
                    </label>
                    <select
                      value={editingHouse.landOwnership || 'आफ्नो स्वामित्व (लालपुर्जा भएको)'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, landOwnership: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="आफ्नो स्वामित्व (लालपुर्जा भएको)">आफ्नो स्वामित्व (लालपुर्जा भएको)</option>
                      <option value="ऐलानी / पर्ती जग्गा">ऐलानी / पर्ती जग्गा</option>
                      <option value="गुठी जग्गा">गुठी जग्गा</option>
                      <option value="भाडा / लिजमा लिएको">भाडा / लिजमा लिएको</option>
                      <option value="अन्य">अन्य</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: भौगोलिक अवस्थिति (GPS Coordinates) */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #0284c7', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Crosshair size={16} /> २. भौगोलिक अवस्थिति (GPS Latitude & Longitude)
                  </div>
                  <button
                    type="button"
                    onClick={() => onRelocateGps(editingHouse.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      padding: '0.4rem 0.8rem',
                      borderRadius: '6px',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Move size={13} />
                    <span>🗺️ नक्सामा तानेर सार्नुहोस् (Drag on Map)</span>
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      GPS Latitude (अक्षांश) *
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={editingHouse.gpsLat || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, gpsLat: parseFloat(e.target.value) || 0 })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      GPS Longitude (देशान्तर) *
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      required
                      value={editingHouse.gpsLon || ''}
                      onChange={(e) => setEditingHouse({ ...editingHouse, gpsLon: parseFloat(e.target.value) || 0 })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                      }}
                    />
                  </div>
                </div>
                <small style={{ display: 'block', marginTop: '0.45rem', fontSize: '0.73rem', color: '#94a3b8' }}>
                  💡 अक्षांश र देशान्तर म्यानुअल टाइप गर्न सक्नुहुन्छ वा माथिको <strong>"🗺️ नक्सामा तानेर सार्नुहोस्"</strong> बटन थिचेर नक्सामा मार्करलाई सिधै घिसारेर राख्न सक्नुहुन्छ।
                </small>
              </div>

              {/* SECTION 3: आवास संरचना, नक्सा पास र NBC भवन सुरक्षा */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Building2 size={16} /> ३. आवास संरचना, नक्सा पास र NBC भवन सुरक्षा
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      घरको संरचना प्रकार *
                    </label>
                    <select
                      value={editingHouse.houseType || 'अर्ध-पक्की (जस्ता छाना)'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, houseType: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="पक्की (ढलान/RCC)">पक्की (ढलान/RCC)</option>
                      <option value="अर्ध-पक्की (जस्ता छाना)">अर्ध-पक्की (जस्ता छाना)</option>
                      <option value="परम्परागत ढुङ्गा-माटो (काठ/स्लेट)">परम्परागत ढुङ्गा-माटो (काठ/स्लेट)</option>
                      <option value="काठ तथा बाँसको संरचना">काठ तथा बाँसको संरचना</option>
                      <option value="कच्ची / अस्थायी टहरा">कच्ची / अस्थायी टहरा</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      तल्ला संख्या (Storeys)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={editingHouse.storeys || 1}
                      onChange={(e) => setEditingHouse({ ...editingHouse, storeys: Number(e.target.value) || 1 })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      भवन निर्माण अनुमति / नक्सा पास
                    </label>
                    <select
                      value={editingHouse.buildingPermitStatus || 'पालिकाबाट नक्सा पास भएको'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, buildingPermitStatus: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="पालिकाबाट नक्सा पास भएको">पालिकाबाट नक्सा पास भएको</option>
                      <option value="नक्सा पास नभएको / अभिलेखीकरण बाँकी">नक्सा पास नभएको / अभिलेखीकरण बाँकी</option>
                      <option value="मापदण्ड विपरीत बनेको">मापदण्ड विपरीत बनेको</option>
                      <option value="साविक गा.वि.स. कालको पुरानो भवन">साविक गा.वि.स. कालको पुरानो भवन</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      भूकम्प प्रतिरोधी पुनर्निर्माण स्थिति
                    </label>
                    <select
                      value={editingHouse.reconstructionStatus || 'NRA भूकम्प प्रतिरोधी मापदण्ड'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, reconstructionStatus: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="NRA भूकम्प प्रतिरोधी मापदण्ड">NRA भूकम्प प्रतिरोधी मापदण्ड</option>
                      <option value="भूकम्प पूर्वको पुरानो संरचना">भूकम्प पूर्वको पुरानो संरचना</option>
                      <option value="रेट्रोफिटिङ / प्रबलीकरण गरिएको">रेट्रोफिटिङ / प्रबलीकरण गरिएको</option>
                      <option value="सामान्य मर्मत मात्र भएको">सामान्य मर्मत मात्र भएको</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 4: खानेपानी, सरसफाइ र स्वच्छ ऊर्जा (WASH & Clean Energy) */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Droplet size={16} /> ४. खानेपानी, सरसफाइ र स्वच्छ ऊर्जा (WASH & Clean Energy)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      खानेपानीको मुख्य स्रोत
                    </label>
                    <select
                      value={editingHouse.drinkingWaterSource || 'धारा / पाइप प्रणाली (घर कम्पाउण्ड)'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, drinkingWaterSource: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="धारा / पाइप प्रणाली (घर कम्पाउण्ड)">धारा / पाइप प्रणाली (घर कम्पाउण्ड)</option>
                      <option value="सार्वजनिक धारा / पँधेरो">सार्वजनिक धारा / पँधेरो</option>
                      <option value="मूल / इनार / कुवा">मूल / इनार / कुवा</option>
                      <option value="नदी / खोला">नदी / खोला</option>
                      <option value="जार / बोतलको पानी">जार / बोतलको पानी</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      पानी शुद्धीकरण विधि
                    </label>
                    <select
                      value={editingHouse.waterPurification || 'उमाल्ने / फिल्टर गर्ने'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, waterPurification: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="उमाल्ने / फिल्टर गर्ने">उमाल्ने / फिल्टर गर्ने</option>
                      <option value="क्लोरिन / पियूष प्रयोग गर्ने">क्लोरिन / पियूष प्रयोग गर्ने</option>
                      <option value="सोडिस / घाममा राख्ने">सोडिस / घाममा राख्ने</option>
                      <option value="सिधै पिउने (कुनै शुद्धीकरण नगर्ने)">सिधै पिउने (कुनै शुद्धीकरण नगर्ने)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      शौचालय सुविधा
                    </label>
                    <select
                      value={editingHouse.toiletType || 'फ्लश सहितको सुरक्षित चर्पी'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, toiletType: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="फ्लश सहितको सुरक्षित चर्पी">फ्लश सहितको सुरक्षित चर्पी</option>
                      <option value="सामान्य खाल्डे चर्पी">सामान्य खाल्डे चर्पी</option>
                      <option value="सार्वजनिक / साझा चर्पी">सार्वजनिक / साझा चर्पी</option>
                      <option value="शौचालय नभएको">शौचालय नभएको</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      खाना पकाउने इन्धन
                    </label>
                    <select
                      value={editingHouse.cookingFuel || 'एलपीजी ग्यास (LPG)'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, cookingFuel: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="एलपीजी ग्यास (LPG)">एलपीजी ग्यास (LPG)</option>
                      <option value="दाउरा / काठ">दाउरा / काठ</option>
                      <option value="बिजुली (इन्डक्सन / हीटर)">बिजुली (इन्डक्सन / हीटर)</option>
                      <option value="बायोग्यास">बायोग्यास</option>
                      <option value="अन्य">अन्य</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      उर्जा / बिजुलीको मुख्य स्रोत
                    </label>
                    <select
                      value={editingHouse.electricitySource || 'केन्द्रीय प्रसारण लाइन (NEA)'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, electricitySource: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="केन्द्रीय प्रसारण लाइन (NEA)">केन्द्रीय प्रसारण लाइन (NEA)</option>
                      <option value="स्थानीय लघु जलविद्युत">स्थानीय लघु जलविद्युत</option>
                      <option value="सौर्य ऊर्जा (Solar Home System)">सौर्य ऊर्जा (Solar Home System)</option>
                      <option value="बिजुली नपुगेको">बिजुली नपुगेको</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 5: विपद् संवेदनशीलता तथा जोखिम मूल्यांकन */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fbbf24', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldCheck size={16} /> ५. विपद् संवेदनशीलता तथा जोखिम मूल्यांकन
                </div>
                <HazardAssessmentSection
                  riverName={editingHouse.meta?.riverName || ''}
                  riverDistance={editingHouse.meta?.riverDistance || (editingHouse.riskLevel === 'medium' ? '30_100' : 'gt250')}
                  slopeType={editingHouse.meta?.slopeType || (editingHouse.riskLevel === 'high' ? 'steep' : 'flat')}
                  hasActiveLandslide={Boolean(editingHouse.meta?.hasActiveLandslide)}
                  hasGroundCrack={Boolean(editingHouse.meta?.hasGroundCrack)}
                  hasLandslideHistory={Boolean(editingHouse.meta?.hasLandslideHistory)}
                  hasFloodHistory={Boolean(editingHouse.meta?.hasFloodHistory)}
                  hasRiverProtection={Boolean(editingHouse.meta?.hasRiverProtection)}
                  riskLevel={editingHouse.riskLevel || 'low'}
                  riskScore={editingHouse.riskScore || (editingHouse.riskLevel === 'high' ? 85 : editingHouse.riskLevel === 'medium' ? 55 : 10)}
                  riskDetails={editingHouse.riskDetails || 'सामान्य तथा सुरक्षित बस्ती क्षेत्र (Safe Terrain)'}
                  onChange={handleEditHazardChange}
                  onRiskLevelChange={(level) => setEditingHouse({ ...editingHouse, riskLevel: level })}
                  onRiskDetailsChange={(details) => setEditingHouse({ ...editingHouse, riskDetails: details })}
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
                      value={editingHouse.safeShelterDistanceMins || 15}
                      onChange={(e) => setEditingHouse({ ...editingHouse, safeShelterDistanceMins: Number(e.target.value) || 15 })}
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
                    <small style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                      बाढी वा पहिरो आउँदा नजिकको सुरक्षित सामुदायिक भवन वा खुला चौरसम्म पुग्न लाग्ने पैदल समय
                    </small>
                  </div>
                </div>
              </div>

              {/* Tab 1 Navigation Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEditModalTab('family')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 10px rgba(2, 132, 199, 0.3)',
                  }}
                >
                  <span>अर्को ट्याब (२. परिवार विवरण)</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════ */}
          {/* TAB 2: सामाजिक सुरक्षा, लक्षित वर्ग र परिवार विवरण     */}
          {/* ══════════════════════════════════════════════════════════ */}
          {editModalTab === 'family' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#a78bfa', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Users size={16} /> सामाजिक सुरक्षा तथा लक्षित वर्ग सूचकहरू
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      कुल परिवार संख्या *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editingHouse.familySize || 4}
                      onChange={(e) => setEditingHouse({ ...editingHouse, familySize: Number(e.target.value) || 1 })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      अपाङ्गता भएका सदस्य संख्या
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={editingHouse.disabilityCount ?? 0}
                      onChange={(e) => setEditingHouse({ ...editingHouse, disabilityCount: Number(e.target.value) || 0 })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      अपाङ्गता परिचयपत्र वर्ग
                    </label>
                    <select
                      value={editingHouse.disabilityCardType || 'छैन'}
                      onChange={(e) => setEditingHouse({ ...editingHouse, disabilityCardType: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="छैन">छैन</option>
                      <option value="'क' वर्ग (रातो कार्ड - पूर्ण अशक्त)">'क' वर्ग (रातो कार्ड - पूर्ण अशक्त)</option>
                      <option value="'ख' वर्ग (नीलो कार्ड - अति अशक्त)">'ख' वर्ग (नीलो कार्ड - अति अशक्त)</option>
                      <option value="'ग' वर्ग (पहेंलो कार्ड - मध्यम)">'ग' वर्ग (पहेंलो कार्ड - मध्यम)</option>
                      <option value="'घ' वर्ग (सेतो कार्ड - सामान्य)">'घ' वर्ग (सेतो कार्ड - सामान्य)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      सामाजिक सुरक्षा भत्ता प्राप्तकर्ता
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={editingHouse.socialSecurityCount ?? 0}
                      onChange={(e) => setEditingHouse({ ...editingHouse, socialSecurityCount: Number(e.target.value) || 0 })}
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
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.25rem' }}>
                      वैदेशिक रोजगारीमा रहेका सदस्य
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={editingHouse.foreignMigrantsCount ?? 0}
                      onChange={(e) => setEditingHouse({ ...editingHouse, foreignMigrantsCount: Number(e.target.value) || 0 })}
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

                {/* Edit Form Dynamic Family Members Table */}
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
                    <span style={{ fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 700 }}>
                      परिवार सदस्यहरूको नामावली ({(editingHouse.familyMembers || []).length} सदस्य प्रविष्ट)
                    </span>
                    <button
                      type="button"
                      onClick={handleEditAddMember}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.35rem 0.85rem',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <UserPlus size={14} />
                      <span>+ नयाँ सदस्य थप्नुहोस्</span>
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
                          {(editingHouse.familyMembers || []).map((member: any, idx: number) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #1e293b' }}>
                              <td style={{ padding: '0.4rem', color: '#64748b' }}>{idx + 1}</td>
                              <td style={{ padding: '0.4rem' }}>
                                <input
                                  type="text"
                                  placeholder={idx === 0 ? editingHouse.householdName || 'घरमूलीको नाम' : `सदस्य ${idx + 1}`}
                                  value={member.name}
                                  onChange={(e) => handleEditMemberChange(idx, 'name', e.target.value)}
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
                                  onChange={(e) => handleEditMemberChange(idx, 'relation', e.target.value)}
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
                                  onChange={(e) => handleEditMemberChange(idx, 'gender', e.target.value)}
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
                                  value={member.age || ''}
                                  onChange={(e) => handleEditMemberChange(idx, 'age', e.target.value)}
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
                                  onChange={(e) => handleEditMemberChange(idx, 'occupation', e.target.value)}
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
                                    onClick={() => handleEditRemoveMember(idx)}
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
              </div>

              {/* Tab 2 Navigation Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEditModalTab('basic')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#3B76CC',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <ChevronLeft size={16} />
                  <span>अघिल्लो (१. घरधुरी तथा आवास)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditModalTab('agriculture')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 10px rgba(5, 150, 105, 0.3)',
                  }}
                >
                  <span>अर्को ट्याब (३. कृषि, पशुधन र जीविकोपार्जन)</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════ */}
          {/* TAB 3: कृषि, पशुधन र जीविकोपार्जन (Agri Profile)        */}
          {/* ══════════════════════════════════════════════════════════ */}
          {editModalTab === 'agriculture' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
              {/* Top Header Card */}
              <div
                style={{
                  backgroundColor: '#19478C',
                  padding: '1.25rem',
                  borderRadius: '12px',
                  border: '1px solid #3B76CC',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
                    <div style={{ padding: '0.45rem', backgroundColor: 'rgba(74, 222, 128, 0.15)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Sprout size={22} color="#4ade80" />
                    </div>
                    <h4 style={{ margin: 0, fontSize: '1.08rem', color: '#f8fafc', fontWeight: 800 }}>
                      कृषि तथा किसान प्रोफाइल विवरण (Agri & Livelihood Profile)
                    </h4>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    घरधुरी: <strong style={{ color: '#e2e8f0' }}>{editingHouse?.householdName || ''}</strong> | म्याट्रिक्स कोड: <code style={{ color: '#38bdf8' }}>{editingHouse?.matrixHouseNo}</code>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '0.35rem 0.8rem',
                      borderRadius: '20px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      backgroundColor: (agriProfileData.landAreaHectares || 0) >= 2 ? 'rgba(234, 179, 8, 0.15)' : (agriProfileData.landAreaHectares || 0) >= 0.5 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(74, 222, 128, 0.15)',
                      color: (agriProfileData.landAreaHectares || 0) >= 2 ? '#facc15' : (agriProfileData.landAreaHectares || 0) >= 0.5 ? '#38bdf8' : '#4ade80',
                      border: `1px solid ${(agriProfileData.landAreaHectares || 0) >= 2 ? '#ca8a04' : (agriProfileData.landAreaHectares || 0) >= 0.5 ? '#0284c7' : '#16a34a'}`,
                    }}
                  >
                    {(agriProfileData.landAreaHectares || 0) >= 2
                      ? '🚜 व्यावसायिक किसान (>२ हेक्टर)'
                      : (agriProfileData.landAreaHectares || 0) >= 0.5
                      ? '🌾 मध्यम किसान (०.५-२ हेक्टर)'
                      : '🌱 साना / निर्वाहमुखी (<०.५ हेक्टर)'}
                  </span>

                  <button
                    type="button"
                    onClick={() => saveAgriProfileMutation.mutate(agriProfileData)}
                    disabled={saveAgriProfileMutation.isPending}
                    style={{
                      background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                      color: '#ffffff',
                      padding: '0.55rem 1.15rem',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: saveAgriProfileMutation.isPending ? 'not-allowed' : 'pointer',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                    }}
                  >
                    <Save size={15} />
                    {saveAgriProfileMutation.isPending ? 'सुरक्षित हुँदैछ...' : '💾 कृषि विवरण सुरक्षित'}
                  </button>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div
                style={{
                  display: 'flex',
                  gap: '0.5rem',
                  backgroundColor: '#2460B9',
                  padding: '0.4rem',
                  borderRadius: '10px',
                  border: '1px solid #3B76CC',
                  overflowX: 'auto',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('land')}
                  style={{
                    flex: 1,
                    minWidth: '130px',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'land' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'land' ? '#4ade80' : '#94a3b8',
                    borderBottom: activeAgriSubTab === 'land' ? '2px solid #4ade80' : 'none',
                  }}
                >
                  🗺️ १. जग्गा र सिँचाइ
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('crops')}
                  style={{
                    flex: 1,
                    minWidth: '130px',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'crops' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'crops' ? '#38bdf8' : '#94a3b8',
                    borderBottom: activeAgriSubTab === 'crops' ? '2px solid #38bdf8' : 'none',
                  }}
                >
                  🌾 २. मुख्य बालीहरू ({(agriProfileData.mainCrops || []).length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('livestock')}
                  style={{
                    flex: 1,
                    minWidth: '130px',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'livestock' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'livestock' ? '#fbbf24' : '#94a3b8',
                    borderBottom: activeAgriSubTab === 'livestock' ? '2px solid #fbbf24' : 'none',
                  }}
                >
                  🐄 ३. चौपाया/पशुपन्छी ({totalLivestockInAgriProfile})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('subsidies')}
                  style={{
                    flex: 1,
                    minWidth: '140px',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'subsidies' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'subsidies' ? '#a78bfa' : '#94a3b8',
                    borderBottom: activeAgriSubTab === 'subsidies' ? '2px solid #a78bfa' : 'none',
                  }}
                >
                  💰 ४. अनुदान, बिमा र बजार
                </button>
              </div>

              {/* SUB-TAB 1: LAND & IRRIGATION */}
              {activeAgriSubTab === 'land' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#4ade80', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span>📐 कुल कृषि जग्गाको क्षेत्रफल (Land Measurement)</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                      <div style={{ backgroundColor: '#2460B9', padding: '1rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.6rem' }}>
                          नेपाली परम्परागत एकाइ (रोपनी - आना - पैसा - दाम):
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.5rem' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '0.2rem' }}>रोपनी</label>
                            <input
                              type="number"
                              min="0"
                              value={agriProfileData.additionalDetails?.ropani ?? 0}
                              onChange={(e) => handleLandRopaniChange(
                                parseInt(e.target.value) || 0,
                                agriProfileData.additionalDetails?.aana || 0,
                                agriProfileData.additionalDetails?.paisa || 0,
                                agriProfileData.additionalDetails?.daam || 0
                              )}
                              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #5B8EE0', backgroundColor: '#19478C', color: '#fff', textAlign: 'center', fontWeight: 700 }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '0.2rem' }}>आना (०-१५)</label>
                            <input
                              type="number"
                              min="0"
                              max="15"
                              value={agriProfileData.additionalDetails?.aana ?? 0}
                              onChange={(e) => handleLandRopaniChange(
                                agriProfileData.additionalDetails?.ropani || 0,
                                parseInt(e.target.value) || 0,
                                agriProfileData.additionalDetails?.paisa || 0,
                                agriProfileData.additionalDetails?.daam || 0
                              )}
                              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #5B8EE0', backgroundColor: '#19478C', color: '#fff', textAlign: 'center', fontWeight: 700 }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '0.2rem' }}>पैसा (०-३)</label>
                            <input
                              type="number"
                              min="0"
                              max="3"
                              value={agriProfileData.additionalDetails?.paisa ?? 0}
                              onChange={(e) => handleLandRopaniChange(
                                agriProfileData.additionalDetails?.ropani || 0,
                                agriProfileData.additionalDetails?.aana || 0,
                                parseInt(e.target.value) || 0,
                                agriProfileData.additionalDetails?.daam || 0
                              )}
                              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #5B8EE0', backgroundColor: '#19478C', color: '#fff', textAlign: 'center', fontWeight: 700 }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '0.2rem' }}>दाम (०-३)</label>
                            <input
                              type="number"
                              min="0"
                              max="3"
                              value={agriProfileData.additionalDetails?.daam ?? 0}
                              onChange={(e) => handleLandRopaniChange(
                                agriProfileData.additionalDetails?.ropani || 0,
                                agriProfileData.additionalDetails?.aana || 0,
                                agriProfileData.additionalDetails?.paisa || 0,
                                parseInt(e.target.value) || 0
                              )}
                              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #5B8EE0', backgroundColor: '#19478C', color: '#fff', textAlign: 'center', fontWeight: 700 }}
                            />
                          </div>
                        </div>
                      </div>

                      <div style={{ backgroundColor: '#2460B9', padding: '1rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.6rem' }}>
                          मेट्रिक एकाइ (हेक्टर / Hectares):
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <input
                            type="number"
                            step="0.0001"
                            min="0"
                            value={agriProfileData.landAreaHectares || 0}
                            onChange={(e) => handleLandHectaresChange(parseFloat(e.target.value) || 0)}
                            style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid #5B8EE0', backgroundColor: '#19478C', color: '#38bdf8', fontSize: '1rem', fontWeight: 700 }}
                          />
                          <span style={{ fontSize: '0.84rem', color: '#94a3b8' }}>हेक्टर</span>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem' }}>
                          ≈ {((agriProfileData.landAreaHectares || 0) * 19.656).toFixed(2)} रोपनी (१ हेक्टर ≈ १९.६५ रोपनी)
                        </div>
                      </div>
                    </div>

                    {/* Land Ownership */}
                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed #3B76CC' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.5rem' }}>
                        जग्गाको भोगचलन / स्वामित्व प्रकार:
                      </label>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {['आफ्नै (Own)', 'भाडा / लिजमा', 'बटैया / अधिया', 'मोहियानी', 'ऐलानी / सार्वजनिक भोगचलन'].map(opt => {
                          const selected = agriProfileData.additionalDetails?.landOwnership === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAgriProfileData(p => ({
                                ...p,
                                additionalDetails: { ...(p.additionalDetails || {}), landOwnership: opt }
                              }))}
                              style={{
                                padding: '0.4rem 0.8rem',
                                borderRadius: '6px',
                                border: selected ? '1px solid #10b981' : '1px solid #3B76CC',
                                backgroundColor: selected ? 'rgba(16, 185, 129, 0.15)' : '#2460B9',
                                color: selected ? '#34d399' : '#cbd5e1',
                                cursor: 'pointer',
                                fontSize: '0.78rem',
                                fontWeight: selected ? 700 : 500,
                              }}
                            >
                              {selected ? '✓ ' : ''}{opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Land Types & Irrigation */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed #3B76CC' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.4rem' }}>
                          जग्गाको किसिम (बहु-चयन):
                        </label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {['खेत / सिञ्चित जग्गा', 'बारी / पाखो', 'कान्ला / भिर जमिन', 'टनेल / हरितगृह'].map(t => {
                            const selected = (agriProfileData.additionalDetails?.landTypes || []).includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => handleToggleAgriDetailArray('landTypes', t)}
                                style={{
                                  padding: '0.3rem 0.6rem',
                                  borderRadius: '6px',
                                  border: selected ? '1px solid #38bdf8' : '1px solid #3B76CC',
                                  backgroundColor: selected ? 'rgba(56, 189, 248, 0.15)' : '#2460B9',
                                  color: selected ? '#38bdf8' : '#cbd5e1',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: selected ? 700 : 500,
                                }}
                              >
                                {selected ? '✓ ' : '+ '}{t}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.4rem' }}>
                          सिँचाइको सुविधा:
                        </label>
                        <select
                          value={agriProfileData.additionalDetails?.irrigationType || 'मौसमी (आकासे पानी)'}
                          onChange={(e) => setAgriProfileData(p => ({
                            ...p,
                            additionalDetails: { ...(p.additionalDetails || {}), irrigationType: e.target.value }
                          }))}
                          style={{ width: '100%', padding: '0.5rem', backgroundColor: '#2460B9', border: '1px solid #5B8EE0', borderRadius: '6px', color: '#fff', fontSize: '0.82rem' }}
                        >
                          {['१२ महिना कुलो / नहर', 'मौसमी (आकासे पानी)', 'लिफ्ट सिँचाइ', 'बोरिङ / भूमिगत पानी', 'थोपा / स्प्रिंकलर'].map(irr => (
                            <option key={irr} value={irr}>{irr}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: MAIN CROPS */}
              {activeAgriSubTab === 'crops' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#38bdf8' }}>
                    🌾 यस घरधुरीमा उब्जाउ हुने मुख्य कृषि बालीहरू छनोट गर्नुहोस्
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {[
                      'धान (Paddy)', 'मकै (Maize)', 'कोदो (Millet)', 'आलु (Potato)', 'गहुँ (Wheat)',
                      'फापर (Buckwheat)', 'भटमास (Soybean)', 'किवी फल (Kiwi)', 'अलैँची (Cardamom)',
                      'रेन्बो ट्राउट (Trout)', 'मौसमी तरकारी (Vegetables)', 'सुन्तला / फलफूल (Fruits)',
                      'चिया / कफी (Tea/Coffee)', 'च्याउ (Mushroom)', 'जडिबुटी (Herbs)'
                    ].map(crop => {
                      const isSelected = (agriProfileData.mainCrops || []).includes(crop);
                      return (
                        <button
                          key={crop}
                          type="button"
                          onClick={() => handleToggleCrop(crop)}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '8px',
                            border: isSelected ? '1px solid #38bdf8' : '1px solid #3B76CC',
                            backgroundColor: isSelected ? 'rgba(56, 189, 248, 0.2)' : '#2460B9',
                            color: isSelected ? '#38bdf8' : '#cbd5e1',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: isSelected ? 700 : 500,
                          }}
                        >
                          {isSelected ? '✓ ' : '+ '}{crop}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Crop Input */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <input
                      type="text"
                      placeholder="अन्य बाली भए यहाँ टाइप गरी थप्नुहोस्..."
                      value={customCropInput}
                      onChange={(e) => setCustomCropInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomCrop(); } }}
                      style={{ flex: 1, padding: '0.45rem 0.75rem', backgroundColor: '#2460B9', border: '1px solid #5B8EE0', borderRadius: '6px', color: '#fff', fontSize: '0.82rem' }}
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCrop}
                      style={{ backgroundColor: '#0284c7', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.45rem 1rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      + बाली थप्नुहोस्
                    </button>
                  </div>

                  <div style={{ borderTop: '1px dashed #3B76CC', paddingTop: '0.75rem', fontSize: '0.8rem', color: '#94a3b8' }}>
                    छनोट गरिएका बालीहरू ({(agriProfileData.mainCrops || []).length}): <strong style={{ color: '#38bdf8' }}>{(agriProfileData.mainCrops || []).join(', ') || 'कुनै चयन गरिएको छैन'}</strong>
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: LIVESTOCK */}
              {activeAgriSubTab === 'livestock' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#fbbf24' }}>
                      🐄 चौपाया तथा पशुपन्छी लगत (Livestock & Poultry Count)
                    </div>
                    <span style={{ backgroundColor: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid #ca8a04', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.78rem', fontWeight: 700 }}>
                      कुल पशुपन्छी: {totalLivestockInAgriProfile}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                    {[
                      { key: 'cows', label: 'गाई / गोरु (Cattle)', icon: '🐄' },
                      { key: 'buffalo', label: 'भैँसी / राँगा (Buffalo)', icon: '🐃' },
                      { key: 'chauri', label: 'चौंरी / याक (Yak/Chauri)', icon: '🏔️' },
                      { key: 'goats', label: 'बाख्रा / खसी (Goats)', icon: '🐐' },
                      { key: 'sheep', label: 'भेडा / च्याङ्ग्रा (Sheep)', icon: '🐑' },
                      { key: 'poultry', label: 'कुखुरा / हाँस (Poultry)', icon: '🐔' },
                      { key: 'pigs', label: 'बङ्गुर / सुँगुर (Swine)', icon: '🐖' },
                      { key: 'bees', label: 'मौरी (घार संख्या)', icon: '🐝' },
                    ].map(item => {
                      const count = Number(agriProfileData.livestockDetails?.[item.key] || 0);
                      return (
                        <div key={item.key} style={{ backgroundColor: '#2460B9', border: '1px solid #3B76CC', borderRadius: '8px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1' }}>
                            {item.icon} {item.label}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <button
                              type="button"
                              onClick={() => handleUpdateLivestock(item.key, -1)}
                              style={{ width: '28px', height: '28px', borderRadius: '4px', backgroundColor: '#3B76CC', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700 }}
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="0"
                              value={count}
                              onChange={(e) => handleSetLivestock(item.key, parseInt(e.target.value) || 0)}
                              style={{ flex: 1, padding: '0.3rem', textAlign: 'center', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '4px', color: '#fff', fontWeight: 700, fontSize: '0.88rem' }}
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateLivestock(item.key, 1)}
                              style={{ width: '28px', height: '28px', borderRadius: '4px', backgroundColor: '#059669', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700 }}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SUB-TAB 4: SUBSIDIES, INSURANCE & MARKETS */}
              {activeAgriSubTab === 'subsidies' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#a78bfa' }}>
                    💰 अनुदान, बिमा, कर्जा र बजार व्यवस्थापन
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div style={{ backgroundColor: '#2460B9', padding: '0.85rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                        कृषि तथा पशु बिमा स्थिति
                      </label>
                      <select
                        value={agriProfileData.additionalDetails?.hasInsurance ? 'yes' : 'no'}
                        onChange={(e) => setAgriProfileData(p => ({
                          ...p,
                          additionalDetails: { ...(p.additionalDetails || {}), hasInsurance: e.target.value === 'yes' }
                        }))}
                        style={{ width: '100%', padding: '0.45rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '6px', color: '#fff', fontSize: '0.82rem' }}
                      >
                        <option value="yes">✓ बिमा गरिएको छ</option>
                        <option value="no">✗ बिमा गरिएको छैन</option>
                      </select>
                    </div>

                    <div style={{ backgroundColor: '#2460B9', padding: '0.85rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                        कृषि सहुलियत कर्जा / ऋण
                      </label>
                      <select
                        value={agriProfileData.additionalDetails?.hasLoan ? 'yes' : 'no'}
                        onChange={(e) => setAgriProfileData(p => ({
                          ...p,
                          additionalDetails: { ...(p.additionalDetails || {}), hasLoan: e.target.value === 'yes' }
                        }))}
                        style={{ width: '100%', padding: '0.45rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '6px', color: '#fff', fontSize: '0.82rem' }}
                      >
                        <option value="yes">✓ सहुलियत कर्जा लिएको</option>
                        <option value="no">✗ कर्जा नलिएको</option>
                      </select>
                    </div>
                  </div>

                  {/* Subsidies List */}
                  <div style={{ borderTop: '1px dashed #3B76CC', paddingTop: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#cbd5e1' }}>
                        प्राप्त पालिका अनुदान तथा राहत रेकर्ड
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSubsidyModal(true)}
                        style={{ backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', padding: '0.3rem 0.75rem', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        + नयाँ अनुदान थप्नुहोस्
                      </button>
                    </div>

                    {showSubsidyModal && (
                      <div style={{ backgroundColor: '#2460B9', border: '1px solid #10b981', borderRadius: '8px', padding: '0.85rem', marginBottom: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#34d399' }}>नयाँ अनुदान विवरण प्रविष्टि</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.5rem' }}>
                          <input
                            type="text"
                            placeholder="मिति (उदा. २०८०/११/१२)"
                            value={newSubsidy.date}
                            onChange={(e) => setNewSubsidy({ ...newSubsidy, date: e.target.value })}
                            style={{ padding: '0.4rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '4px', color: '#fff', fontSize: '0.78rem' }}
                          />
                          <input
                            type="text"
                            placeholder="आ.व. (उदा. २०८०/८१)"
                            value={newSubsidy.fiscalYear}
                            onChange={(e) => setNewSubsidy({ ...newSubsidy, fiscalYear: e.target.value })}
                            style={{ padding: '0.4rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '4px', color: '#fff', fontSize: '0.78rem' }}
                          />
                          <input
                            type="text"
                            placeholder="प्रयोजन (उदा. मिनिटिलर अनुदान)"
                            value={newSubsidy.purpose}
                            onChange={(e) => setNewSubsidy({ ...newSubsidy, purpose: e.target.value })}
                            style={{ padding: '0.4rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '4px', color: '#fff', fontSize: '0.78rem' }}
                          />
                          <input
                            type="number"
                            placeholder="रकम (रु.)"
                            value={newSubsidy.amount || ''}
                            onChange={(e) => setNewSubsidy({ ...newSubsidy, amount: Number(e.target.value) || 0 })}
                            style={{ padding: '0.4rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '4px', color: '#fff', fontSize: '0.78rem' }}
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.3rem' }}>
                          <button
                            type="button"
                            onClick={() => setShowSubsidyModal(false)}
                            style={{ background: '#5B8EE0', color: '#fff', padding: '0.35rem 0.75rem', borderRadius: '4px', border: 'none', cursor: 'pointer', fontSize: '0.75rem' }}
                          >
                            रद्द
                          </button>
                          <button
                            type="button"
                            onClick={() => addSubsidyMutation.mutate(newSubsidy)}
                            disabled={!newSubsidy.date || !newSubsidy.purpose || !newSubsidy.amount || addSubsidyMutation.isPending}
                            style={{ background: '#10b981', color: '#fff', padding: '0.35rem 1rem', borderRadius: '4px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.75rem' }}
                          >
                            {addSubsidyMutation.isPending ? 'थपिँदैछ...' : 'रेकर्ड सुरक्षित गर्नुहोस्'}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="dt-responsive-table-wrapper">
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', color: '#e2e8f0' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#2460B9', borderBottom: '1px solid #3B76CC', color: '#94a3b8', textAlign: 'left' }}>
                            <th style={{ padding: '0.45rem' }}>मिति</th>
                            <th style={{ padding: '0.45rem' }}>आ.व.</th>
                            <th style={{ padding: '0.45rem' }}>प्रयोजन / कार्यक्रम</th>
                            <th style={{ padding: '0.45rem', textAlign: 'right' }}>रकम (रू.)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {agriProfile?.subsidiesReceived && agriProfile.subsidiesReceived.length > 0 ? (
                            agriProfile.subsidiesReceived.map((s, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid #3B76CC' }}>
                                <td style={{ padding: '0.45rem' }}>{s.date}</td>
                                <td style={{ padding: '0.45rem' }}>{s.fiscalYear}</td>
                                <td style={{ padding: '0.45rem', fontWeight: 600 }}>{s.purpose}</td>
                                <td style={{ padding: '0.45rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>
                                  रू. {Number(s.amount).toLocaleString()}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} style={{ padding: '0.8rem', textAlign: 'center', color: '#94a3b8' }}>
                                हालसम्म कुनै अनुदान रेकर्ड भेटिएन।
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3 Navigation Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEditModalTab('family')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#3B76CC',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <ChevronLeft size={16} />
                  <span>अघिल्लो (२. परिवार विवरण)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditModalTab('waste')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#16a34a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 10px rgba(22, 163, 74, 0.3)',
                  }}
                >
                  <span>अर्को ट्याब (४. फोहोरमैला व्यवस्थापन)</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════ */}
          {/* TAB 4: फोहोरमैला व्यवस्थापन (Solid Waste Management)   */}
          {/* ══════════════════════════════════════════════════════════ */}
          {editModalTab === 'waste' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.2s ease' }}>
              {/* Clean for Cash Green Wallet KPI Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '12px', border: '1px solid #16a34a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', color: '#4ade80', fontWeight: 600, marginBottom: '0.35rem' }}>Clean for Cash वालेट ब्यालेन्स</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ fontSize: '1.3rem', fontWeight: 900, color: '#22c55e' }}>रु.</span>
                      <input
                        type="number"
                        min="0"
                        value={editingHouse.meta?.walletBalance ?? 1250}
                        onChange={(e) => setEditingHouse({
                          ...editingHouse,
                          meta: { ...(editingHouse.meta || {}), walletBalance: Number(e.target.value) || 0 }
                        })}
                        style={{
                          width: '100px',
                          padding: '0.35rem 0.5rem',
                          backgroundColor: '#2460B9',
                          border: '1px solid #16a34a',
                          borderRadius: '6px',
                          color: '#22c55e',
                          fontSize: '1.3rem',
                          fontWeight: 900,
                        }}
                      />
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.35rem' }}>कर समायोजनमा प्रयोग गर्न सकिने</div>
                  </div>
                  <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', padding: '0.85rem', borderRadius: '50%' }}>
                    <Banknote size={28} color="#4ade80" />
                  </div>
                </div>

                <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '12px', border: '1px solid #3B76CC', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', color: '#38bdf8', fontWeight: 600, marginBottom: '0.35rem' }}>रिसाइकल फोहोर (यो वर्ष)</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <input
                        type="number"
                        min="0"
                        value={editingHouse.meta?.recycledKg ?? 45}
                        onChange={(e) => setEditingHouse({
                          ...editingHouse,
                          meta: { ...(editingHouse.meta || {}), recycledKg: Number(e.target.value) || 0 }
                        })}
                        style={{
                          width: '80px',
                          padding: '0.35rem 0.5rem',
                          backgroundColor: '#2460B9',
                          border: '1px solid #0284c7',
                          borderRadius: '6px',
                          color: '#38bdf8',
                          fontSize: '1.3rem',
                          fontWeight: 900,
                        }}
                      />
                      <span style={{ fontSize: '1rem', fontWeight: 700, color: '#cbd5e1' }}>केजी</span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.35rem' }}>प्लास्टिक, सिसा, फलाम र कागज</div>
                  </div>
                  <div style={{ backgroundColor: 'rgba(56, 189, 248, 0.1)', padding: '0.85rem', borderRadius: '50%' }}>
                    <Leaf size={28} color="#38bdf8" />
                  </div>
                </div>
              </div>

              {/* 1. स्रोतमा फोहोर वर्गीकरण (Source Segregation) */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#4ade80', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Leaf size={16} /> १. स्रोतमा फोहोर वर्गीकरण (Source Waste Segregation)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                      वर्गीकरण स्थिति (कुहिने र नकुहिने अलग गरिएको)
                    </label>
                    <select
                      value={editingHouse.meta?.wasteSegregation || 'स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)'}
                      onChange={(e) => setEditingHouse({
                        ...editingHouse,
                        meta: { ...(editingHouse.meta || {}), wasteSegregation: e.target.value }
                      })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)">स्रोतमा वर्गीकरण गरिएको (कुहिने र नकुहिने अलग)</option>
                      <option value="आंशिक वर्गीकरण (प्लास्टिक मात्र अलग)">आंशिक वर्गीकरण (प्लास्टिक मात्र अलग)</option>
                      <option value="वर्गीकरण नगरिएको (मिश्रित फोहोर)">वर्गीकरण नगरिएको (मिश्रित फोहोर)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                      घरधुरीमा छुट्याइने फोहोरका प्रकारहरू:
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {[
                        'कुहिने (अर्गानिक/कम्पोस्ट)',
                        'प्लास्टिक र पेट बोतल',
                        'सिसा तथा काँच',
                        'फलाम तथा धातु',
                        'कागज तथा गत्ता',
                        'ई-कचरा (इलेक्ट्रोनिक्स/ब्याट्री)',
                      ].map(type => {
                        const currentTypes: string[] = editingHouse.meta?.wasteTypes || ['कुहिने (अर्गानिक/कम्पोस्ट)', 'प्लास्टिक र पेट बोतल', 'सिसा तथा काँच'];
                        const isChecked = currentTypes.includes(type);
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              const updated = isChecked ? currentTypes.filter(t => t !== type) : [...currentTypes, type];
                              setEditingHouse({
                                ...editingHouse,
                                meta: { ...(editingHouse.meta || {}), wasteTypes: updated }
                              });
                            }}
                            style={{
                              padding: '0.3rem 0.6rem',
                              borderRadius: '6px',
                              border: isChecked ? '1px solid #22c55e' : '1px solid #3B76CC',
                              backgroundColor: isChecked ? 'rgba(34, 197, 94, 0.15)' : '#2460B9',
                              color: isChecked ? '#4ade80' : '#cbd5e1',
                              cursor: 'pointer',
                              fontSize: '0.74rem',
                              fontWeight: isChecked ? 700 : 500,
                            }}
                          >
                            {isChecked ? '✓ ' : '+ '}{type}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. फोहोर संकलन सेवा र रुट */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#38bdf8', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <RefreshCw size={16} /> २. फोहोर संकलन सेवा, रुट र जैविक मल व्यवस्थापन
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                      फोहोर संकलन प्रणाली
                    </label>
                    <select
                      value={editingHouse.meta?.wasteCollectionMethod || 'पालिकाको संकलन गाडी रुट (Door-to-door)'}
                      onChange={(e) => setEditingHouse({
                        ...editingHouse,
                        meta: { ...(editingHouse.meta || {}), wasteCollectionMethod: e.target.value }
                      })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="पालिकाको संकलन गाडी रुट (Door-to-door)">पालिकाको संकलन गाडी रुट (Door-to-door)</option>
                      <option value="सामुदायिक फोहोर संकलन केन्द्र">सामुदायिक फोहोर संकलन केन्द्र</option>
                      <option value="घरायसी कम्पोस्टिङ र खाल्डो">घरायसी कम्पोस्टिङ र खाल्डो</option>
                      <option value="कुनै सेवा उपलब्ध छैन">कुनै सेवा उपलब्ध छैन</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                      संकलन तालिका / फ्रिक्वेन्सी
                    </label>
                    <select
                      value={editingHouse.meta?.wasteCollectionFreq || 'हप्तामा २ पटक'}
                      onChange={(e) => setEditingHouse({
                        ...editingHouse,
                        meta: { ...(editingHouse.meta || {}), wasteCollectionFreq: e.target.value }
                      })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="दैनिक">दैनिक</option>
                      <option value="हप्तामा २ पटक">हप्तामा २ पटक</option>
                      <option value="हप्तामा १ पटक">हप्तामा १ पटक</option>
                      <option value="पाक्षिक (१५ दिनमा)">पाक्षिक (१५ दिनमा)</option>
                      <option value="अनियमित / सेवा नभएको">अनियमित / सेवा नभएको</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                      कम्पोस्ट बिनको उपलब्धता
                    </label>
                    <select
                      value={editingHouse.meta?.hasCompostBin || 'छ (घरायसी कम्पोस्टिङ)'}
                      onChange={(e) => setEditingHouse({
                        ...editingHouse,
                        meta: { ...(editingHouse.meta || {}), hasCompostBin: e.target.value }
                      })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="छ (घरायसी कम्पोस्टिङ)">छ (घरायसी कम्पोस्टिङ)</option>
                      <option value="छ (पालिका अनुदान प्राप्त)">छ (पालिका अनुदान प्राप्त)</option>
                      <option value="छैन">छैन</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                      जैविक फोहोर व्यवस्थापन विधि
                    </label>
                    <select
                      value={editingHouse.meta?.organicWasteTreatment || 'घरायसी कम्पोस्ट मल बनाउने'}
                      onChange={(e) => setEditingHouse({
                        ...editingHouse,
                        meta: { ...(editingHouse.meta || {}), organicWasteTreatment: e.target.value }
                      })}
                      style={{
                        width: '100%',
                        padding: '0.5rem',
                        backgroundColor: '#2460B9',
                        border: '1px solid #5B8EE0',
                        borderRadius: '6px',
                        color: '#ffffff',
                        fontSize: '0.85rem',
                      }}
                    >
                      <option value="घरायसी कम्पोस्ट मल बनाउने">घरायसी कम्पोस्ट मल बनाउने</option>
                      <option value="गड्यौले मल (Vermicomposting)">गड्यौले मल (Vermicomposting)</option>
                      <option value="बायोग्यास प्लान्टमा प्रयोग">बायोग्यास प्लान्टमा प्रयोग</option>
                      <option value="पशु चौपायालाई खुवाउने">पशु चौपायालाई खुवाउने</option>
                      <option value="गाडीमा दिने / खाल्डोमा हाल्ने">गाडीमा दिने / खाल्डोमा हाल्ने</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Recent Pickups History Table */}
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#e2e8f0', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Clean for Cash पछिल्ला संकलन तथा ट्रान्जेक्सन विवरण</span>
                  <span style={{ fontSize: '0.75rem', color: '#4ade80' }}>स्मार्ट डिजिटल संकलन प्रणाली</span>
                </div>
                <div className="dt-responsive-table-wrapper">
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#2460B9', borderBottom: '1px solid #3B76CC', color: '#94a3b8', textAlign: 'left' }}>
                        <th style={{ padding: '0.5rem 0.75rem' }}>मिति</th>
                        <th style={{ padding: '0.5rem 0.75rem' }}>संकलक गाडी नं.</th>
                        <th style={{ padding: '0.5rem 0.75rem' }}>फोहोर प्रकार / तौल</th>
                        <th style={{ padding: '0.5rem 0.75rem', textAlign: 'right' }}>प्राप्त रकम (रू.)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #3B76CC' }}>
                        <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>२०८१/०६/०१</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>बा १ ग २५४३ (रुट ३)</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>प्लास्टिक (५ केजी)</td>
                        <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>+ रु. ७५</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid #3B76CC' }}>
                        <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>२०८१/०५/१५</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>बा १ ग २५४३ (रुट ३)</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: '#cbd5e1' }}>फलाम तथा धातु (२ केजी)</td>
                        <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>+ रु. ५०</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tab 4 Navigation Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setEditModalTab('agriculture')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    backgroundColor: '#3B76CC',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '0.55rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <ChevronLeft size={16} />
                  <span>अघिल्लो (३. कृषि, पशुधन र जीविकोपार्जन)</span>
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════ */}
          {/* GLOBAL MODAL FOOTER ACTION BUTTONS                      */}
          {/* ══════════════════════════════════════════════════════════ */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #3B76CC',
              paddingTop: '1rem',
              marginTop: '0.5rem',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShieldCheck size={16} color="#10b981" />
              <span>प्रमाणित डिजिटल प्रोफाइलिङ लगत सम्पादन</span>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => onClose()}
                style={{
                  padding: '0.6rem 1.25rem',
                  backgroundColor: '#3B76CC',
                  color: '#e2e8f0',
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
                disabled={isSavingEdit}
                style={{
                  padding: '0.6rem 1.5rem',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: isSavingEdit ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
                }}
              >
                <Save size={16} />
                <span>{isSavingEdit ? 'सुरक्षित गरिँदैछ...' : '💾 सम्पूर्ण सम्पादन सुरक्षित गर्नुहोस्'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Edit3,
  Home,
  Leaf,
  Save,
  ShieldCheck,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { demographicsApi, type HouseholdRecord } from '../../../../api/demographics';
import { agricultureApi } from '../../../../api/agriculture';
import { useWardScope } from '../../../../utils/wardScope';
import { type HazardAssessmentInput, evaluateHazardRisk } from './constants';
import { useHouseholdAgriProfile } from './useHouseholdAgriProfile';
import { EditBasicTab } from './EditBasicTab';
import { EditFamilyTab } from './EditFamilyTab';
import { EditAgricultureTab } from './EditAgricultureTab';
import { EditWasteTab } from './EditWasteTab';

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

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
      familyMembers: [...currentMembers, { name: '', relation: 'अन्य', gender: 'other' as const, age: undefined }],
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

  const agri = useHouseholdAgriProfile(editingHouse.id, editModalTab === 'agriculture');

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

      if (editingHouse.id && agri.agriProfileData) {
        try {
          await agricultureApi.saveFarmerProfile(editingHouse.id, agri.agriProfileData);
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

  const tabItems: Array<{
    id: EditHouseholdTab;
    label: string;
    activeColor: string;
    minWidth: string;
    icon: React.ReactNode;
  }> = [
    { id: 'basic', label: '१. घरधुरी, आवास र WASH', activeColor: '#38bdf8', minWidth: '150px', icon: <Home size={16} /> },
    { id: 'family', label: '२. परिवार तथा जनसांख्यिकी', activeColor: '#fbbf24', minWidth: '150px', icon: <Users size={16} /> },
    { id: 'agriculture', label: '३. कृषि, पशुधन र जीविकोपार्जन', activeColor: '#4ade80', minWidth: '180px', icon: <Sprout size={16} /> },
    { id: 'waste', label: '४. फोहोरमैला व्यवस्थापन', activeColor: '#22c55e', minWidth: '160px', icon: <Leaf size={16} /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="घरधुरी तथा GPS विवरण सम्पादन"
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
              <p style={{ margin: 0, fontSize: '0.76rem', color: '#cbd5e1' }}>
                म्याट्रिक्स कोड: <strong style={{ color: '#38bdf8', fontFamily: 'monospace' }}>{editingHouse.matrixHouseNo}</strong> | घरमूली: <strong style={{ color: '#ffffff' }}>{editingHouse.householdName || '—'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="बन्द गर्नुहोस्"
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
          role="tablist"
          aria-label="घरधुरी सम्पादन खण्डहरू"
          style={{
            display: 'flex',
            borderBottom: '1px solid #3B76CC',
            backgroundColor: '#19478C',
            overflowX: 'auto',
            flexShrink: 0,
          }}
        >
          {tabItems.map((tab) => {
            const active = editModalTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setEditModalTab(tab.id)}
                style={{
                  flex: 1,
                  minWidth: tab.minWidth,
                  padding: '0.75rem 0.85rem',
                  background: active ? '#2460B9' : 'transparent',
                  color: active ? tab.activeColor : '#cbd5e1',
                  border: 'none',
                  borderBottom: active ? `3px solid ${tab.activeColor}` : '3px solid transparent',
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
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSaveEditHousehold}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {editModalTab === 'basic' && (
            <EditBasicTab
              editingHouse={editingHouse}
              setEditingHouse={setEditingHouse}
              dynamicWards={dynamicWards}
              isWardScopedUser={isWardScopedUser}
              onRelocateGps={onRelocateGps}
              onHazardChange={handleEditHazardChange}
              onNextTab={() => setEditModalTab('family')}
            />
          )}

          {editModalTab === 'family' && (
            <EditFamilyTab
              editingHouse={editingHouse}
              setEditingHouse={setEditingHouse}
              onAddMember={handleEditAddMember}
              onMemberChange={handleEditMemberChange}
              onRemoveMember={handleEditRemoveMember}
              onPrevTab={() => setEditModalTab('basic')}
              onNextTab={() => setEditModalTab('agriculture')}
            />
          )}

          {editModalTab === 'agriculture' && (
            <EditAgricultureTab
              editingHouse={editingHouse}
              agri={agri}
              onPrevTab={() => setEditModalTab('family')}
              onNextTab={() => setEditModalTab('waste')}
            />
          )}

          {editModalTab === 'waste' && (
            <EditWasteTab
              editingHouse={editingHouse}
              setEditingHouse={setEditingHouse}
              onPrevTab={() => setEditModalTab('agriculture')}
            />
          )}

          {/* GLOBAL MODAL FOOTER ACTION BUTTONS */}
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
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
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

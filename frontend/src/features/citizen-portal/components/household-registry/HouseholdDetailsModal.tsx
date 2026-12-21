import React, { useState } from 'react';
import {
  Banknote,
  Edit3,
  Leaf,
  Move,
  Plus,
  Save,
  ShieldCheck,
  Sprout,
  X,
} from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';
import {
  LOCAL_CROPS_PRESETS,
  LOCAL_LIVESTOCK_PRESETS,
  LOCAL_MACHINERY_OPTIONS,
} from './constants';
import { useHouseholdAgriProfile } from './useHouseholdAgriProfile';

interface HouseholdDetailsModalProps {
  house: HouseholdRecord;
  isPublicMode: boolean;
  onClose: () => void;
  onRelocateGps: (house: HouseholdRecord) => void;
  onOpenEdit: (house: HouseholdRecord, initialTab: 'basic' | 'agriculture' | 'waste') => void;
}

/**
 * Tabbed profile viewer for an individual household (basic/family, agriculture profile, waste wallet).
 */
export const HouseholdDetailsModal: React.FC<HouseholdDetailsModalProps> = ({
  house,
  isPublicMode,
  onClose,
  onRelocateGps,
  onOpenEdit,
}) => {
  const [activeModalTab, setActiveModalTab] = useState<'basic' | 'family' | 'agriculture' | 'waste'>('basic');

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
  } = useHouseholdAgriProfile(house.id, activeModalTab === 'agriculture');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1050,
        padding: '1rem',
      }}
      onClick={() => onClose()}
    >
      <div
        style={{
          backgroundColor: '#2460B9',
          border: '1px solid #3B76CC',
          borderRadius: '12px',
          maxWidth: '800px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          color: '#ffffff',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #3B76CC', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#ffffff' }}>
              घरधुरी पाश्र्वचित्र: {house.householdName || 'निजी घरधुरी'}
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              म्याट्रिक्स घर नं: {house.matrixHouseNo} | वडा नं. {house.wardNumber}, {house.tole}
            </span>
          </div>
          <button
            onClick={() => onClose()}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body with Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #3B76CC' }}>
          <button
            onClick={() => setActiveModalTab('basic')}
            style={{ flex: 1, padding: '0.75rem', background: activeModalTab === 'basic' ? '#3B76CC' : 'transparent', color: activeModalTab === 'basic' ? '#ffffff' : '#94a3b8', border: 'none', cursor: 'pointer', fontWeight: 600 }}
          >
            घरधुरी तथा परिवार विवरण
          </button>
          <button
            onClick={() => setActiveModalTab('agriculture')}
            style={{ flex: 1, padding: '0.75rem', background: activeModalTab === 'agriculture' ? '#3B76CC' : 'transparent', color: activeModalTab === 'agriculture' ? '#4ade80' : '#94a3b8', border: 'none', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <Sprout size={16} />
            कृषि तथा किसान प्रोफाइल
          </button>
          <button
            onClick={() => setActiveModalTab('waste')}
            style={{ flex: 1, padding: '0.75rem', background: activeModalTab === 'waste' ? '#3B76CC' : 'transparent', color: activeModalTab === 'waste' ? '#22c55e' : '#94a3b8', border: 'none', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <Leaf size={16} />
            फोहोर र वालेट
          </button>
        </div>

        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', maxHeight: '60vh', overflowY: 'auto' }}>
          {activeModalTab === 'basic' && (
            <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ backgroundColor: '#19478C', padding: '1rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: '#38bdf8' }}>🏛️ १. प्रशासनिक, साविक ठेगाना र जग्गा कित्ता</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem' }}>
                <div><span style={{ color: '#94a3b8' }}>घरमूलीको नाम:</span> <strong>{house.householdName || 'निजी घरधुरी'}</strong> ({house.headGender === 'female' ? 'महिला' : 'पुरुष'})</div>
                {house.ethnicity && <div><span style={{ color: '#94a3b8' }}>जाति / समुदाय:</span> {house.ethnicity}</div>}
                {house.citizenshipNo && <div><span style={{ color: '#94a3b8' }}>नागरिकता / NID नं:</span> <span style={{ fontFamily: 'monospace', color: '#cbd5e1' }}>{house.citizenshipNo}</span></div>}
                <div><span style={{ color: '#94a3b8' }}>सम्पर्क फोन:</span> {house.contactPhone || '—'}</div>
                <div><span style={{ color: '#94a3b8' }}>वडा तथा टोल:</span> वडा नं. {house.wardNumber}, {house.tole || '—'}</div>
                <div><span style={{ color: '#94a3b8' }}>म्याट्रिक्स घर नं:</span> <span style={{ fontFamily: 'monospace', color: '#38bdf8', fontWeight: 700 }}>{house.matrixHouseNo}</span></div>
                {house.legacyHouseNo && (
                  <div style={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', padding: '0.3rem 0.6rem', borderRadius: '4px', borderLeft: '3px solid #fbbf24', marginTop: '0.2rem' }}>
                    <span style={{ color: '#fbbf24', fontWeight: 600 }}>साविक घर नं:</span> <strong style={{ color: '#fef08a' }}>{house.legacyHouseNo}</strong>
                    {house.formerVdc && <span style={{ color: '#94a3b8', fontSize: '0.78rem', marginLeft: '0.5rem' }}>({house.formerVdc})</span>}
                  </div>
                )}
                {house.cadastralParcelNo && (
                  <div>
                    <span style={{ color: '#94a3b8' }}>जग्गाको कित्ता नं:</span> <strong style={{ color: '#38bdf8' }}>{house.cadastralParcelNo}</strong>
                    {house.landOwnership && <span style={{ color: '#cbd5e1', fontSize: '0.8rem', marginLeft: '0.5rem' }}>({house.landOwnership})</span>}
                  </div>
                )}
                <div><span style={{ color: '#94a3b8' }}>QR टोकन:</span> <span style={{ fontFamily: 'monospace', color: '#94a3b8' }}>{house.qrToken || 'QR-P5-' + house.matrixHouseNo}</span></div>
              </div>

              <div style={{ borderTop: '1px dashed #3B76CC', marginTop: '0.75rem', paddingTop: '0.65rem' }}>
                <h5 style={{ margin: '0 0 0.4rem 0', fontSize: '0.82rem', color: '#a78bfa' }}>👥 सामाजिक सुरक्षा र लक्षित समूह</h5>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', fontSize: '0.8rem' }}>
                  <div><span style={{ color: '#94a3b8' }}>कुल सदस्य:</span> {house.familySize || house.familyMembers?.length || 1} जना</div>
                  <div><span style={{ color: '#94a3b8' }}>अपाङ्गता:</span> {house.disabilityCount ? `${house.disabilityCount} जना (${house.disabilityCardType || 'कार्ड प्राप्त'})` : 'छैन'}</div>
                  <div><span style={{ color: '#94a3b8' }}>भत्ता लिने:</span> {house.socialSecurityCount || 0} जना</div>
                  <div><span style={{ color: '#94a3b8' }}>वैदेशिक रोजगार:</span> {house.foreignMigrantsCount || 0} जना</div>
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#19478C', padding: '1rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: '#4ade80' }}>🏠 आवास, WASH र विपद् संवेदनशीलता</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem' }}>
                <div>
                  <span style={{ color: '#94a3b8' }}>संरचना प्रकार:</span> {house.houseType || house.buildingType || 'अर्ध-पक्की (जस्ता छाना)'}
                  {house.storeys ? <span style={{ color: '#94a3b8', marginLeft: '0.4rem' }}>({house.storeys} तल्ला)</span> : null}
                </div>
                {house.buildingPermitStatus && (
                  <div><span style={{ color: '#94a3b8' }}>नक्सा पास / इजाजत:</span> <strong style={{ color: '#38bdf8' }}>{house.buildingPermitStatus}</strong></div>
                )}
                {house.reconstructionStatus && (
                  <div><span style={{ color: '#94a3b8' }}>पुनर्निर्माण स्थिति:</span> <span style={{ color: '#cbd5e1' }}>{house.reconstructionStatus}</span></div>
                )}
                <div>
                  <span style={{ color: '#94a3b8' }}>विपद् जोखिम:</span>{' '}
                  <strong style={{ color: house.riskLevel === 'high' ? '#f87171' : house.riskLevel === 'medium' ? '#fbbf24' : '#4ade80' }}>
                    {house.riskLevel === 'high' ? 'पहिरो उच्च जोखिम (High Risk)' : house.riskLevel === 'medium' ? 'नदी तटीय कटान (Medium Risk)' : 'न्यून जोखिम (Safe)'}
                  </strong>
                </div>
                {house.meta?.riverName && (
                  <div>
                    <span style={{ color: '#94a3b8' }}>नदी/खोला सामीप्यता:</span>{' '}
                    <strong style={{ color: '#38bdf8' }}>{house.meta.riverName}</strong>{' '}
                    <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                      ({house.meta.riverDistance === 'lt30' ? '< ३० मिटर (अति उच्च जोखिम)' : house.meta.riverDistance === '30_100' ? '३०-१०० मिटर (तटीय कटान)' : house.meta.riverDistance === '100_250' ? '१०१-२५० मिटर (सतर्कता बफर)' : '> २५० मिटर'})
                    </span>
                  </div>
                )}
                {house.meta?.slopeType && (
                  <div>
                    <span style={{ color: '#94a3b8' }}>जमिनको भिरालोपना:</span>{' '}
                    <span style={{ color: house.meta.slopeType === 'steep' ? '#f87171' : '#e2e8f0' }}>
                      {house.meta.slopeType === 'steep' ? 'अत्यधिक भिरालो (>३०° ढलान)' : house.meta.slopeType === 'moderate' ? 'मध्यम भिरालो (१५-३०°)' : 'समतल (<१५° ढलान)'}
                    </span>
                  </div>
                )}
                <div>
                  <span style={{ color: '#94a3b8' }}>सुरक्षित आश्रयस्थल दूरी:</span>{' '}
                  <strong style={{ color: '#fbbf24' }}>{house.safeShelterDistanceMins || 15} मिनेट</strong> (पैदल समय)
                </div>
                <div>
                  <span style={{ color: '#94a3b8' }}>GPS निर्देशांक:</span>{' '}
                  <a
                    href={`https://maps.google.com/?q=${house.gpsLat || house.latitude},${house.gpsLon || house.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#38bdf8', fontFamily: 'monospace' }}
                  >
                    {house.gpsLat || house.latitude}, {house.gpsLon || house.longitude}
                  </a>
                </div>
                <div style={{ borderTop: '1px dashed #3B76CC', marginTop: '0.4rem', paddingTop: '0.4rem' }}>
                  <div><span style={{ color: '#94a3b8' }}>खानेपानी:</span> {house.drinkingWaterSource || 'धारा / पाइप प्रणाली'} {house.waterPurification ? `(${house.waterPurification})` : ''}</div>
                  {house.toiletType && <div><span style={{ color: '#94a3b8' }}>शौचालय:</span> {house.toiletType}</div>}
                  {house.cookingFuel && <div><span style={{ color: '#94a3b8' }}>इन्धन:</span> {house.cookingFuel}</div>}
                </div>
              </div>
            </div>
          </div>

          {/* Family Members */}
          <div style={{ border: '1px solid #3B76CC', borderRadius: '8px', overflow: 'hidden' }}>
            <div style={{ padding: '0.6rem 1rem', backgroundColor: '#19478C', borderBottom: '1px solid #3B76CC', fontWeight: 700, fontSize: '0.85rem', color: '#fbbf24' }}>
              परिवारका सदस्यहरूको नामावली ({Array.isArray(house.familyMembers) && house.familyMembers.length > 0 ? house.familyMembers.length : (house.familySize || 1)} जना)
            </div>
            <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', color: '#e2e8f0' }}>
              <thead>
                <tr style={{ backgroundColor: '#2460B9', borderBottom: '1px solid #3B76CC', color: '#94a3b8', textAlign: 'left' }}>
                  <th style={{ padding: '0.5rem 0.75rem', width: '40px' }}>क्र.सं.</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>नाम थर</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>नाता</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>लिङ्ग</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>उमेर</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>शिक्षा</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>पेशा</th>
                  <th style={{ padding: '0.5rem 0.75rem' }}>NID / नागरिकता</th>
                </tr>
              </thead>
              <tbody>
                {house.familyMembers && house.familyMembers.length > 0 ? (
                  house.familyMembers.map((m: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #3B76CC' }}>
                      <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>{idx + 1}</td>
                      <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>{m.name}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>{m.relation}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>{m.gender === 'male' ? 'पुरुष' : m.gender === 'female' ? 'महिला' : m.gender}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>{m.age != null ? `${m.age} वर्ष` : '—'}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>{m.education || '—'}</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}>{m.occupation || '—'}</td>
                      <td style={{ padding: '0.5rem 0.75rem', fontFamily: 'monospace', color: '#94a3b8' }}>{m.citizenshipNo || m.nid || m.nidOrCitizenship || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8' }}>
                      कुनै परिवार सदस्य लगत उपलब्ध छैन।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
</div>
          </div>
            </>
          )}

          {activeModalTab === 'agriculture' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'fadeIn 0.25s ease' }}>
              
              {/* Top Header Card */}
              <div style={{
                backgroundColor: '#19478C',
                padding: '1.25rem 1.5rem',
                borderRadius: '12px',
                border: '1px solid #3B76CC',
                boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
                    <div style={{ padding: '0.45rem', backgroundColor: 'rgba(74, 222, 128, 0.15)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Sprout size={22} color="#4ade80" />
                    </div>
                    <h4 style={{ margin: 0, fontSize: '1.15rem', color: '#f8fafc', fontWeight: 800 }}>
                      कृषि तथा किसान प्रोफाइल विवरण (Agri & Farmer Registry)
                    </h4>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                    घरधुरी: <strong style={{ color: '#e2e8f0' }}>{house?.householdName || ''}</strong> | म्याट्रिक्स घर नं: <code style={{ color: '#38bdf8' }}>{house?.matrixHouseNo}</code> | वडा नं. {house?.wardNumber || '१'}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {/* Farmer Category Auto Badge */}
                  <span style={{
                    padding: '0.35rem 0.8rem',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    backgroundColor: (agriProfileData.landAreaHectares || 0) >= 2 ? 'rgba(234, 179, 8, 0.15)' : (agriProfileData.landAreaHectares || 0) >= 0.5 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(74, 222, 128, 0.15)',
                    color: (agriProfileData.landAreaHectares || 0) >= 2 ? '#facc15' : (agriProfileData.landAreaHectares || 0) >= 0.5 ? '#38bdf8' : '#4ade80',
                    border: `1px solid ${(agriProfileData.landAreaHectares || 0) >= 2 ? '#ca8a04' : (agriProfileData.landAreaHectares || 0) >= 0.5 ? '#0284c7' : '#16a34a'}`
                  }}>
                    {(agriProfileData.landAreaHectares || 0) >= 2
                      ? '🚜 व्यावसायिक किसान (>२ हेक्टर)'
                      : (agriProfileData.landAreaHectares || 0) >= 0.5
                      ? '🌾 मध्यम किसान (०.५-२ हेक्टर)'
                      : '🌱 साना / निर्वाहमुखी (<०.५ हेक्टर)'}
                  </span>

                  {/* Primary Save Button */}
                  <button
                    onClick={() => saveAgriProfileMutation.mutate(agriProfileData)}
                    disabled={saveAgriProfileMutation.isPending}
                    style={{
                      background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                      color: '#ffffff',
                      padding: '0.6rem 1.4rem',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: saveAgriProfileMutation.isPending ? 'not-allowed' : 'pointer',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <Save size={17} />
                    {saveAgriProfileMutation.isPending ? 'सुरक्षित हुँदैछ...' : '💾 विवरण सेभ गर्नुहोस्'}
                  </button>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div style={{
                display: 'flex',
                gap: '0.5rem',
                backgroundColor: '#2460B9',
                padding: '0.4rem',
                borderRadius: '10px',
                border: '1px solid #3B76CC',
                overflowX: 'auto'
              }}>
                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('land')}
                  style={{
                    flex: 1,
                    minWidth: '140px',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'land' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'land' ? '#4ade80' : '#94a3b8',
                    boxShadow: activeAgriSubTab === 'land' ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
                    borderBottom: activeAgriSubTab === 'land' ? '2px solid #4ade80' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  🗺️ १. जग्गा र सिँचाइ
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('crops')}
                  style={{
                    flex: 1,
                    minWidth: '140px',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'crops' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'crops' ? '#38bdf8' : '#94a3b8',
                    boxShadow: activeAgriSubTab === 'crops' ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
                    borderBottom: activeAgriSubTab === 'crops' ? '2px solid #38bdf8' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  🌾 २. मुख्य बालीहरू ({(agriProfileData.mainCrops || []).length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('livestock')}
                  style={{
                    flex: 1,
                    minWidth: '140px',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'livestock' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'livestock' ? '#fbbf24' : '#94a3b8',
                    boxShadow: activeAgriSubTab === 'livestock' ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
                    borderBottom: activeAgriSubTab === 'livestock' ? '2px solid #fbbf24' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  🐄 ३. चौपाया/पशुपन्छी ({totalLivestockInAgriProfile})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveAgriSubTab('subsidies')}
                  style={{
                    flex: 1,
                    minWidth: '150px',
                    padding: '0.6rem 0.8rem',
                    borderRadius: '7px',
                    border: 'none',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: activeAgriSubTab === 'subsidies' ? '#19478C' : 'transparent',
                    color: activeAgriSubTab === 'subsidies' ? '#a78bfa' : '#94a3b8',
                    boxShadow: activeAgriSubTab === 'subsidies' ? '0 2px 8px rgba(0,0,0,0.3)' : 'none',
                    borderBottom: activeAgriSubTab === 'subsidies' ? '2px solid #a78bfa' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  💰 ४. अनुदान, बिमा र बजार
                </button>
              </div>

              {/* ========================================================================= */}
              {/* SUB-TAB 1: LAND & IRRIGATION */}
              {/* ========================================================================= */}
              {activeAgriSubTab === 'land' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  
                  {/* Land area box */}
                  <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#4ade80', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span>📐 कुल कृषि जग्गाको क्षेत्रफल (Land Measurement)</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                      
                      {/* Traditional Nepali Units */}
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
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.4rem' }}>
                          * १६ आना = १ रोपनी, ४ पैसा = १ आना
                        </div>
                      </div>

                      {/* Standard Metric Units */}
                      <div style={{ backgroundColor: '#2460B9', padding: '1rem', borderRadius: '8px', border: '1px solid #3B76CC' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.6rem' }}>
                          मानक मेट्रिक क्षेत्रफल (हेक्टर):
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <input
                            type="number"
                            step="0.001"
                            min="0"
                            value={agriProfileData.landAreaHectares || 0}
                            onChange={(e) => handleLandHectaresChange(parseFloat(e.target.value) || 0)}
                            style={{ flex: 1, padding: '0.55rem', borderRadius: '6px', border: '1px solid #0284c7', backgroundColor: '#19478C', color: '#38bdf8', fontWeight: 800, fontSize: '1rem' }}
                          />
                          <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600 }}>हेक्टर (Hectares)</span>
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#38bdf8', marginTop: '0.5rem' }}>
                          ≈ {((agriProfileData.landAreaHectares || 0) * 19.656).toFixed(2)} रोपनी (१ हेक्टर ≈ १९.६५ रोपनी)
                        </div>
                      </div>
                    </div>

                    {/* Land Ownership & Type Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                      
                      {/* Ownership */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600 }}>
                          जग्गाको स्वामित्व (Land Ownership):
                        </label>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {['आफ्नै (Own)', 'भाडा/बटैया (Leased)', 'दुवै (Both)'].map(opt => {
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
                                  padding: '0.45rem 0.8rem',
                                  borderRadius: '6px',
                                  border: `1px solid ${selected ? '#10b981' : '#3B76CC'}`,
                                  backgroundColor: selected ? 'rgba(16, 185, 129, 0.2)' : '#2460B9',
                                  color: selected ? '#4ade80' : '#cbd5e1',
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  fontWeight: selected ? 700 : 500
                                }}
                              >
                                {selected ? '✓ ' : ''}{opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Land Types */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600 }}>
                          जमिनको प्रकार (Land Types - बहुछनोट):
                        </label>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {['खेत (सिञ्चित)', 'बारी / पाखो', 'बाँझो जमिन', 'चरन / खर्क'].map(t => {
                            const selected = (agriProfileData.additionalDetails?.landTypes || []).includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => handleToggleAgriDetailArray('landTypes', t)}
                                style={{
                                  padding: '0.45rem 0.8rem',
                                  borderRadius: '6px',
                                  border: `1px solid ${selected ? '#38bdf8' : '#3B76CC'}`,
                                  backgroundColor: selected ? 'rgba(56, 189, 248, 0.2)' : '#2460B9',
                                  color: selected ? '#38bdf8' : '#cbd5e1',
                                  fontSize: '0.8rem',
                                  cursor: 'pointer',
                                  fontWeight: selected ? 700 : 500
                                }}
                              >
                                {selected ? '✓ ' : '+ '}{t}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Irrigation & Farming approach */}
                  <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                      
                      {/* Irrigation Source */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600 }}>
                          💧 सिँचाइ सुविधा (Irrigation Facility):
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          {[
                            'बाह्रै महिना कुलो / नहर',
                            'मौसमी (आकासे पानीमा निर्भर)',
                            'आधुनिक थोपा / लिफ्ट / पोखरी',
                            'सिँचाइ सुविधा नभएको'
                          ].map(irr => {
                            const selected = agriProfileData.additionalDetails?.irrigationType === irr;
                            return (
                              <label
                                key={irr}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  padding: '0.45rem 0.75rem',
                                  borderRadius: '6px',
                                  backgroundColor: selected ? 'rgba(56, 189, 248, 0.15)' : '#2460B9',
                                  border: `1px solid ${selected ? '#0284c7' : '#3B76CC'}`,
                                  cursor: 'pointer',
                                  fontSize: '0.82rem',
                                  color: selected ? '#38bdf8' : '#cbd5e1'
                                }}
                              >
                                <input
                                  type="radio"
                                  name="irrigationOption"
                                  checked={selected}
                                  onChange={() => setAgriProfileData(p => ({
                                    ...p,
                                    additionalDetails: { ...(p.additionalDetails || {}), irrigationType: irr }
                                  }))}
                                />
                                {irr}
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Farming Practice */}
                      <div>
                        <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600 }}>
                          🌿 खेती प्रणाली (Farming Approach):
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          {[
                            'परम्परागत (Traditional)',
                            'पूर्ण प्राङ्गारिक (Organic Certified)',
                            'रासायनिक मल तथा विषादी प्रयोग',
                            'मिश्रित तथा आधुनिक प्रविधि'
                          ].map(pr => {
                            const selected = agriProfileData.additionalDetails?.farmingPractice === pr;
                            return (
                              <label
                                key={pr}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  padding: '0.45rem 0.75rem',
                                  borderRadius: '6px',
                                  backgroundColor: selected ? 'rgba(74, 222, 128, 0.15)' : '#2460B9',
                                  border: `1px solid ${selected ? '#16a34a' : '#3B76CC'}`,
                                  cursor: 'pointer',
                                  fontSize: '0.82rem',
                                  color: selected ? '#4ade80' : '#cbd5e1'
                                }}
                              >
                                <input
                                  type="radio"
                                  name="farmingApproach"
                                  checked={selected}
                                  onChange={() => setAgriProfileData(p => ({
                                    ...p,
                                    additionalDetails: { ...(p.additionalDetails || {}), farmingPractice: pr }
                                  }))}
                                />
                                {pr}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SUB-TAB 2: CROPS & HORTICULTURE */}
              {/* ========================================================================= */}
              {activeAgriSubTab === 'crops' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#38bdf8', marginBottom: '0.5rem' }}>
                      पाँचपोखरी थाङपालका स्थानीय तथा प्रमुख बालीहरू (क्लिक गरी छनोट गर्नुहोस्):
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '1rem' }}>
                      हरियो भएका बालीहरू यस घरधुरीको प्रोफाइलमा दर्ता छन्। थप वा हटाउन ट्यागमा क्लिक गर्नुहोस्:
                    </div>

                    {/* Presets Grid */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
                      {LOCAL_CROPS_PRESETS.map(crop => {
                        const isSelected = (agriProfileData.mainCrops || []).includes(crop);
                        return (
                          <button
                            key={crop}
                            type="button"
                            onClick={() => handleToggleCrop(crop)}
                            style={{
                              padding: '0.5rem 0.9rem',
                              borderRadius: '20px',
                              border: `1px solid ${isSelected ? '#22c55e' : '#3B76CC'}`,
                              backgroundColor: isSelected ? 'rgba(34, 197, 94, 0.2)' : '#2460B9',
                              color: isSelected ? '#4ade80' : '#cbd5e1',
                              fontSize: '0.84rem',
                              fontWeight: isSelected ? 700 : 500,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {crop}
                          </button>
                        );
                      })}
                    </div>

                    {/* Add Custom Crop Input */}
                    <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '480px', marginBottom: '1rem' }}>
                      <input
                        type="text"
                        placeholder="अन्य बालीको नाम लेख्नुहोस् (उदा. कफी, सिमी)..."
                        value={customCropInput}
                        onChange={(e) => setCustomCropInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomCrop())}
                        style={{ flex: 1, padding: '0.6rem 0.8rem', borderRadius: '6px', border: '1px solid #3B76CC', backgroundColor: '#2460B9', color: '#fff', fontSize: '0.85rem' }}
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomCrop}
                        style={{ padding: '0.6rem 1rem', borderRadius: '6px', border: 'none', backgroundColor: '#3b82f6', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}
                      >
                        + बाली थप्नुहोस्
                      </button>
                    </div>

                    {/* Currently Selected Crops List */}
                    <div style={{ borderTop: '1px solid #3B76CC', paddingTop: '1rem' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#94a3b8', marginBottom: '0.6rem' }}>
                        हाल छनोट गरिएका मुख्य बालीहरू ({(agriProfileData.mainCrops || []).length}):
                      </div>
                      {(agriProfileData.mainCrops || []).length === 0 ? (
                        <div style={{ fontSize: '0.82rem', color: '#64748b', fontStyle: 'italic' }}>कुनै बाली छनोट गरिएको छैन। माथिका ट्यागहरूमा क्लिक गर्नुहोस्।</div>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {(agriProfileData.mainCrops || []).map(c => (
                            <span
                              key={c}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.3rem 0.65rem',
                                backgroundColor: 'rgba(56, 189, 248, 0.15)',
                                color: '#38bdf8',
                                border: '1px solid #0284c7',
                                borderRadius: '16px',
                                fontSize: '0.82rem',
                                fontWeight: 600
                              }}
                            >
                              🌱 {c}
                              <span
                                onClick={() => handleToggleCrop(c)}
                                title="हटाउनुहोस्"
                                style={{ cursor: 'pointer', marginLeft: '2px', fontWeight: 900, color: '#ef4444' }}
                              >
                                ×
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SUB-TAB 3: LIVESTOCK COUNTERS */}
              {/* ========================================================================= */}
              {activeAgriSubTab === 'livestock' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#fbbf24' }}>
                          पशुपन्छी, चौपाया तथा मत्स्य लगत विवरण
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                          संख्या परिवर्तन गर्न + / - थिच्नुहोस् वा प्रत्यक्ष संख्या लेख्नुहोस्:
                        </div>
                      </div>
                      <span style={{
                        padding: '0.35rem 0.8rem',
                        borderRadius: '20px',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        backgroundColor: 'rgba(251, 191, 36, 0.15)',
                        color: '#fbbf24',
                        border: '1px solid #d97706'
                      }}>
                        जम्मा पशुधन: {totalLivestockInAgriProfile} वटा
                      </span>
                    </div>

                    {/* Preset Livestock Counters Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
                      {LOCAL_LIVESTOCK_PRESETS.map(item => {
                        const count = Number(agriProfileData.livestockDetails?.[item.key] || 0);
                        const isActive = count > 0;
                        return (
                          <div
                            key={item.key}
                            style={{
                              backgroundColor: isActive ? 'rgba(16, 185, 129, 0.08)' : '#2460B9',
                              border: `1.5px solid ${isActive ? '#10b981' : '#3B76CC'}`,
                              borderRadius: '10px',
                              padding: '0.85rem',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              gap: '0.75rem',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <span style={{ fontSize: '1.6rem' }}>{item.icon}</span>
                              <div>
                                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: isActive ? '#4ade80' : '#f8fafc' }}>
                                  {item.label}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{item.unit}</div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <button
                                type="button"
                                onClick={() => handleUpdateLivestock(item.key, -1)}
                                disabled={count <= 0}
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '6px',
                                  border: '1px solid #5B8EE0',
                                  backgroundColor: '#19478C',
                                  color: '#fff',
                                  fontWeight: 800,
                                  fontSize: '1rem',
                                  cursor: count > 0 ? 'pointer' : 'not-allowed',
                                  opacity: count > 0 ? 1 : 0.3
                                }}
                              >
                                -
                              </button>

                              <input
                                type="number"
                                min="0"
                                value={count || ''}
                                placeholder="0"
                                onChange={(e) => handleSetLivestock(item.key, parseInt(e.target.value) || 0)}
                                style={{
                                  width: '65px',
                                  textAlign: 'center',
                                  padding: '0.35rem',
                                  borderRadius: '6px',
                                  border: '1px solid #5B8EE0',
                                  backgroundColor: '#19478C',
                                  color: isActive ? '#4ade80' : '#cbd5e1',
                                  fontWeight: 800,
                                  fontSize: '0.95rem'
                                }}
                              />

                              <button
                                type="button"
                                onClick={() => handleUpdateLivestock(item.key, 1)}
                                style={{
                                  width: '32px',
                                  height: '32px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  backgroundColor: '#10b981',
                                  color: '#fff',
                                  fontWeight: 800,
                                  fontSize: '1rem',
                                  cursor: 'pointer'
                                }}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SUB-TAB 4: SUBSIDIES, INSURANCE & MARKET */}
              {/* ========================================================================= */}
              {activeAgriSubTab === 'subsidies' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  
                  {/* Financial, Insurance & Machinery Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                    
                    {/* Insurance & Loan Card */}
                    <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#a78bfa', marginBottom: '0.85rem' }}>
                        🛡️ बिमा तथा वित्तीय पहुँच:
                      </div>

                      <div style={{ marginBottom: '1rem' }}>
                        <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '0.4rem' }}>कृषि / पशु बिमा (Crop/Livestock Insurance):</div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {[true, false].map(val => {
                            const isSelected = (agriProfileData.additionalDetails?.hasInsurance === val);
                            return (
                              <button
                                key={String(val)}
                                type="button"
                                onClick={() => setAgriProfileData(p => ({
                                  ...p,
                                  additionalDetails: { ...(p.additionalDetails || {}), hasInsurance: val }
                                }))}
                                style={{
                                  flex: 1,
                                  padding: '0.45rem',
                                  borderRadius: '6px',
                                  border: `1px solid ${isSelected ? (val ? '#10b981' : '#f43f5e') : '#3B76CC'}`,
                                  backgroundColor: isSelected ? (val ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)') : '#2460B9',
                                  color: isSelected ? (val ? '#4ade80' : '#fb7185') : '#94a3b8',
                                  fontWeight: 700,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer'
                                }}
                              >
                                {val ? '✓ बिमा गरिएको छ' : '✗ गरिएको छैन'}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '0.4rem' }}>सहुलियतपूर्ण कृषि कर्जा (Agri Credit/Loan):</div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {[true, false].map(val => {
                            const isSelected = (agriProfileData.additionalDetails?.hasLoan === val);
                            return (
                              <button
                                key={String(val)}
                                type="button"
                                onClick={() => setAgriProfileData(p => ({
                                  ...p,
                                  additionalDetails: { ...(p.additionalDetails || {}), hasLoan: val }
                                }))}
                                style={{
                                  flex: 1,
                                  padding: '0.45rem',
                                  borderRadius: '6px',
                                  border: `1px solid ${isSelected ? (val ? '#38bdf8' : '#64748b') : '#3B76CC'}`,
                                  backgroundColor: isSelected ? (val ? 'rgba(56, 189, 248, 0.2)' : 'rgba(100, 116, 139, 0.2)') : '#2460B9',
                                  color: isSelected ? (val ? '#38bdf8' : '#cbd5e1') : '#94a3b8',
                                  fontWeight: 700,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer'
                                }}
                              >
                                {val ? '✓ कर्जा लिएको छ' : '✗ लिएको छैन'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Machinery Card */}
                    <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#fbbf24', marginBottom: '0.85rem' }}>
                        🚜 प्रयोग गरिएका कृषि औजार / यन्त्रहरू:
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                        {LOCAL_MACHINERY_OPTIONS.map(mach => {
                          const isSelected = (agriProfileData.additionalDetails?.mechanization || []).includes(mach);
                          return (
                            <button
                              key={mach}
                              type="button"
                              onClick={() => handleToggleAgriDetailArray('mechanization', mach)}
                              style={{
                                padding: '0.45rem 0.75rem',
                                borderRadius: '6px',
                                border: `1px solid ${isSelected ? '#fbbf24' : '#3B76CC'}`,
                                backgroundColor: isSelected ? 'rgba(251, 191, 36, 0.2)' : '#2460B9',
                                color: isSelected ? '#fbbf24' : '#cbd5e1',
                                fontSize: '0.78rem',
                                fontWeight: isSelected ? 700 : 500,
                                cursor: 'pointer'
                              }}
                            >
                              {isSelected ? '✓ ' : '+ '}{mach}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Subsidies Ledger & Addition Form */}
                  <div style={{ backgroundColor: '#19478C', padding: '1.25rem', borderRadius: '10px', border: '1px solid #3B76CC' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Banknote size={20} color="#fbbf24" />
                        <h4 style={{ margin: 0, fontSize: '1rem', color: '#fbbf24', fontWeight: 800 }}>
                          अनुदान तथा सुविधा लगत (Subsidy Records)
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSubsidyModal(!showSubsidyModal)}
                        style={{ background: '#10b981', color: '#fff', padding: '0.45rem 0.9rem', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <Plus size={15} /> नयाँ अनुदान लगत थप्नुहोस्
                      </button>
                    </div>

                    {showSubsidyModal && (
                      <div style={{ padding: '1.2rem', backgroundColor: '#2460B9', borderRadius: '8px', marginBottom: '1.2rem', border: '1px solid #059669' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#4ade80', marginBottom: '0.75rem' }}>
                          + नयाँ अनुदान लगत फारम:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.8rem', marginBottom: '0.8rem' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem' }}>प्राप्त मिति (वि.सं.)</label>
                            <input type="text" placeholder="२०८१/०२/१५" value={newSubsidy.date} onChange={e => setNewSubsidy({...newSubsidy, date: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#19478C', color: '#fff', border: '1px solid #3B76CC', fontSize: '0.85rem' }} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem' }}>आर्थिक वर्ष</label>
                            <input type="text" value={newSubsidy.fiscalYear} onChange={e => setNewSubsidy({...newSubsidy, fiscalYear: e.target.value})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#19478C', color: '#fff', border: '1px solid #3B76CC', fontSize: '0.85rem' }} />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem' }}>अनुदान रकम (रू.)</label>
                            <input type="number" value={newSubsidy.amount || ''} placeholder="उदा. २५०००" onChange={e => setNewSubsidy({...newSubsidy, amount: Number(e.target.value)})} style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#19478C', color: '#fff', border: '1px solid #3B76CC', fontSize: '0.85rem' }} />
                          </div>
                        </div>
                        <div style={{ marginBottom: '0.8rem' }}>
                          <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.3rem' }}>प्रयोजन / कार्यक्रमको शीर्षक</label>
                          <input type="text" value={newSubsidy.purpose} onChange={e => setNewSubsidy({...newSubsidy, purpose: e.target.value})} placeholder="उदा. हाते ट्याक्टर ५०% पालिका साझेदारी अनुदान" style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', backgroundColor: '#19478C', color: '#fff', border: '1px solid #3B76CC', fontSize: '0.85rem' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => setShowSubsidyModal(false)}
                            style={{ background: '#5B8EE0', color: '#fff', padding: '0.5rem 1rem', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '0.82rem' }}
                          >
                            रद्द गर्नुहोस्
                          </button>
                          <button
                            type="button"
                            onClick={() => addSubsidyMutation.mutate(newSubsidy)}
                            disabled={!newSubsidy.date || !newSubsidy.purpose || !newSubsidy.amount || addSubsidyMutation.isPending}
                            style={{ background: '#10b981', color: '#fff', padding: '0.5rem 1.25rem', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem', opacity: (!newSubsidy.date || !newSubsidy.purpose || !newSubsidy.amount) ? 0.5 : 1 }}
                          >
                            {addSubsidyMutation.isPending ? 'थपिँदैछ...' : 'रेकर्ड सुरक्षित गर्नुहोस्'}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="dt-responsive-table-wrapper">
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', color: '#e2e8f0' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#2460B9', borderBottom: '1px solid #3B76CC', color: '#94a3b8', textAlign: 'left' }}>
                            <th style={{ padding: '0.6rem' }}>मिति</th>
                            <th style={{ padding: '0.6rem' }}>आर्थिक वर्ष</th>
                            <th style={{ padding: '0.6rem' }}>प्रयोजन / कार्यक्रम</th>
                            <th style={{ padding: '0.6rem', textAlign: 'right' }}>रकम (रू.)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {agriProfile?.subsidiesReceived && agriProfile.subsidiesReceived.length > 0 ? (
                            agriProfile.subsidiesReceived.map((s, idx) => (
                              <tr key={idx} style={{ borderBottom: '1px solid #3B76CC' }}>
                                <td style={{ padding: '0.6rem' }}>{s.date}</td>
                                <td style={{ padding: '0.6rem' }}>{s.fiscalYear}</td>
                                <td style={{ padding: '0.6rem', fontWeight: 600 }}>{s.purpose}</td>
                                <td style={{ padding: '0.6rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>
                                  रू. {Number(s.amount).toLocaleString()}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} style={{ padding: '1.2rem', textAlign: 'center', color: '#94a3b8' }}>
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

              {/* Bottom Global Save Footer inside Agri Tab */}
              <div style={{
                backgroundColor: '#19478C',
                padding: '1rem 1.5rem',
                borderRadius: '10px',
                border: '1px solid #3B76CC',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem'
              }}>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                  {agriProfile?.updatedAt ? (
                    <>अन्तिम पटक अद्यावधिक: <span style={{ color: '#cbd5e1' }}>{new Date(agriProfile.updatedAt).toLocaleString()}</span></>
                  ) : (
                    <>स्थिति: <span style={{ color: '#fbbf24' }}>नयाँ प्रोफाइल इन्ट्री मोड</span></>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => saveAgriProfileMutation.mutate(agriProfileData)}
                  disabled={saveAgriProfileMutation.isPending}
                  style={{
                    background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
                    color: '#ffffff',
                    padding: '0.65rem 1.6rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: saveAgriProfileMutation.isPending ? 'not-allowed' : 'pointer',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)'
                  }}
                >
                  <Save size={18} />
                  {saveAgriProfileMutation.isPending ? 'डेटाबेसमा सुरक्षित हुँदैछ...' : '💾 सम्पूर्ण कृषि विवरण सेभ गर्नुहोस् (Save Profile)'}
                </button>
              </div>

            </div>
          )}

          {activeModalTab === 'waste' && (
            <div style={{ animation: 'fadeIn 0.3s ease' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ backgroundColor: '#19478C', padding: '1.5rem', borderRadius: '12px', border: '1px solid #16a34a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', color: '#4ade80', fontWeight: 600, marginBottom: '0.25rem' }}>Clean for Cash वालेट ब्यालेन्स</div>
                    <div style={{ fontSize: '2rem', fontWeight: 900, color: '#22c55e' }}>रु. १,२५०</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>कुल ४५ केजी फोहोर वर्गीकरण (यो वर्ष)</div>
                  </div>
                  <div style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', padding: '1rem', borderRadius: '50%' }}>
                    <Banknote size={32} color="#4ade80" />
                  </div>
                </div>

                <div style={{ backgroundColor: '#19478C', padding: '1.5rem', borderRadius: '12px', border: '1px solid #3B76CC' }}>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.75rem' }}>फोहोर वर्गीकरण रेकर्ड (Top Categories)</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>प्लास्टिक र पेट बोतल</span>
                      <span style={{ fontWeight: 700, color: '#38bdf8' }}>२५ केजी</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>फलाम तथा धातु</span>
                      <span style={{ fontWeight: 700, color: '#f59e0b' }}>१२ केजी</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>अर्गानिक (कम्पोस्ट)</span>
                      <span style={{ fontWeight: 700, color: '#10b981' }}>८ केजी</span>
                    </div>
                  </div>
                </div>
              </div>

              <h4 style={{ margin: '0 0 1rem 0', color: '#e2e8f0' }}>पछिल्ला ट्रान्जेक्सनहरू (Recent Pickups)</h4>
              <div style={{ backgroundColor: '#19478C', border: '1px solid #3B76CC', borderRadius: '8px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#2460B9', borderBottom: '1px solid #3B76CC' }}>
                      <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#94a3b8', fontWeight: 600 }}>मिति</th>
                      <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#94a3b8', fontWeight: 600 }}>संकलक गाडी नं.</th>
                      <th style={{ padding: '0.75rem 1rem', textAlign: 'left', color: '#94a3b8', fontWeight: 600 }}>फोहोर प्रकार / तौल</th>
                      <th style={{ padding: '0.75rem 1rem', textAlign: 'right', color: '#94a3b8', fontWeight: 600 }}>प्राप्त रकम</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid #3B76CC' }}>
                      <td style={{ padding: '0.75rem 1rem', color: '#cbd5e1' }}>२०८१/०६/०१</td>
                      <td style={{ padding: '0.75rem 1rem', color: '#cbd5e1' }}>बा १ ग २५४३ (रुट ३)</td>
                      <td style={{ padding: '0.75rem 1rem', color: '#cbd5e1' }}>प्लास्टिक (५ केजी)</td>
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>+ रु. ७५</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem 1rem', color: '#cbd5e1' }}>२०८१/०५/१५</td>
                      <td style={{ padding: '0.75rem 1rem', color: '#cbd5e1' }}>बा १ ग २५४३ (रुट ३)</td>
                      <td style={{ padding: '0.75rem 1rem', color: '#cbd5e1' }}>फलाम (२ केजी)</td>
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'right', color: '#4ade80', fontWeight: 700 }}>+ रु. ५०</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              
              <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button style={{ backgroundColor: '#16a34a', color: '#fff', border: 'none', padding: '0.6rem 1.25rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Banknote size={16} /> वालेटबाट कर भुक्तानी (e-Tax) मा पठाउनुहोस्
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #3B76CC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          {!isPublicMode ? (
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => onRelocateGps(house)}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 4px 10px rgba(2, 132, 199, 0.3)',
                }}
              >
                <Move size={14} />
                <span>📍 नक्सामा GPS बिन्दु सार्नुहोस्</span>
              </button>
              <button
                type="button"
                onClick={() => {
                      const initialTab =
                        activeModalTab === 'waste'
                          ? 'waste'
                          : activeModalTab === 'agriculture'
                          ? 'agriculture'
                          : 'basic';
                      onOpenEdit(house, initialTab);
                    }}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 4px 10px rgba(16, 185, 129, 0.3)',
                }}
              >
                <Edit3 size={14} />
                <span>✏️ विवरण सम्पादन गर्नुहोस्</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#94a3b8', fontSize: '0.8rem' }}>
              <ShieldCheck size={18} color="#10b981" />
              <span>प्रमाणित आधिकारिक लगत (सार्वजनिक अवलोकन मोड)</span>
            </div>
          )}

          <button
            onClick={() => onClose()}
            style={{
              padding: '0.5rem 1.1rem',
              backgroundColor: '#3B76CC',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            बन्द गर्नुहोस्
          </button>
        </div>
      </div>
    </div>
  );
};

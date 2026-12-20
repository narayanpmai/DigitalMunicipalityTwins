import React from 'react';
import { ChevronLeft, ChevronRight, Save, Sprout } from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';
import { type useHouseholdAgriProfile } from './useHouseholdAgriProfile';

type AgriHookReturn = ReturnType<typeof useHouseholdAgriProfile>;

interface EditAgricultureTabProps {
  editingHouse: HouseholdRecord;
  agri: AgriHookReturn;
  onPrevTab: () => void;
  onNextTab: () => void;
}

export const EditAgricultureTab: React.FC<EditAgricultureTabProps> = ({
  editingHouse,
  agri,
  onPrevTab,
  onNextTab,
}) => {
  const {
    activeAgriSubTab,
    setActiveAgriSubTab,
    customCropInput,
    setCustomCropInput,
    agriProfileData,
    setAgriProfileData,
    agriProfile,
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
  } = agri;

  return (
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
                  {[
                    { key: 'ropani', label: 'रोपनी', max: undefined },
                    { key: 'aana', label: 'आना (०-१५)', max: 15 },
                    { key: 'paisa', label: 'पैसा (०-३)', max: 3 },
                    { key: 'daam', label: 'दाम (०-३)', max: 3 },
                  ].map((unit) => (
                    <div key={unit.key}>
                      <label style={{ display: 'block', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '0.2rem' }}>{unit.label}</label>
                      <input
                        type="number"
                        min="0"
                        max={unit.max}
                        value={agriProfileData.additionalDetails?.[unit.key] ?? 0}
                        onChange={(e) => {
                          const v = parseInt(e.target.value) || 0;
                          handleLandRopaniChange(
                            unit.key === 'ropani' ? v : agriProfileData.additionalDetails?.ropani || 0,
                            unit.key === 'aana' ? v : agriProfileData.additionalDetails?.aana || 0,
                            unit.key === 'paisa' ? v : agriProfileData.additionalDetails?.paisa || 0,
                            unit.key === 'daam' ? v : agriProfileData.additionalDetails?.daam || 0,
                          );
                        }}
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #5B8EE0', backgroundColor: '#19478C', color: '#fff', textAlign: 'center', fontWeight: 700 }}
                      />
                    </div>
                  ))}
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

            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed #3B76CC' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.5rem' }}>
                जग्गाको भोगचलन / स्वामित्व प्रकार:
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['आफ्नै (Own)', 'भाडा / लिजमा', 'बटैया / अधिया', 'मोहियानी', 'ऐलानी / सार्वजनिक भोगचलन'].map((opt) => {
                  const selected = agriProfileData.additionalDetails?.landOwnership === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAgriProfileData((p) => ({
                          ...p,
                          additionalDetails: { ...(p.additionalDetails || {}), landOwnership: opt },
                        }))
                      }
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px dashed #3B76CC' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.4rem' }}>
                  जग्गाको किसिम (बहु-चयन):
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {['खेत / सिञ्चित जग्गा', 'बारी / पाखो', 'कान्ला / भिर जमिन', 'टनेल / हरितगृह'].map((t) => {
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
                  onChange={(e) =>
                    setAgriProfileData((p) => ({
                      ...p,
                      additionalDetails: { ...(p.additionalDetails || {}), irrigationType: e.target.value },
                    }))
                  }
                  style={{ width: '100%', padding: '0.5rem', backgroundColor: '#2460B9', border: '1px solid #5B8EE0', borderRadius: '6px', color: '#fff', fontSize: '0.82rem' }}
                >
                  {['१२ महिना कुलो / नहर', 'मौसमी (आकासे पानी)', 'लिफ्ट सिँचाइ', 'बोरिङ / भूमिगत पानी', 'थोपा / स्प्रिंकलर'].map((irr) => (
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
              'चिया / कफी (Tea/Coffee)', 'च्याउ (Mushroom)', 'जडिबुटी (Herbs)',
            ].map((crop) => {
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

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <input
              type="text"
              placeholder="अन्य बाली भए यहाँ टाइप गरी थप्नुहोस्..."
              value={customCropInput}
              onChange={(e) => setCustomCropInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomCrop();
                }
              }}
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
            ].map((item) => {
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
                onChange={(e) =>
                  setAgriProfileData((p) => ({
                    ...p,
                    additionalDetails: { ...(p.additionalDetails || {}), hasInsurance: e.target.value === 'yes' },
                  }))
                }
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
                onChange={(e) =>
                  setAgriProfileData((p) => ({
                    ...p,
                    additionalDetails: { ...(p.additionalDetails || {}), hasLoan: e.target.value === 'yes' },
                  }))
                }
                style={{ width: '100%', padding: '0.45rem', backgroundColor: '#19478C', border: '1px solid #5B8EE0', borderRadius: '6px', color: '#fff', fontSize: '0.82rem' }}
              >
                <option value="yes">✓ सहुलियत कर्जा लिएको</option>
                <option value="no">✗ कर्जा नलिएको</option>
              </select>
            </div>
          </div>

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
          onClick={onPrevTab}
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
          onClick={onNextTab}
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
  );
};

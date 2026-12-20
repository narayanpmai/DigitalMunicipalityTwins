import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { Building2, CheckCircle, Coins, FileCheck, LocateFixed, RefreshCw, X } from 'lucide-react';
import {
  BUILDING_CLASSES,
  STRUCTURE_TYPES,
  USAGE_TYPES,
  type BuildingPermitApplyFormState,
} from '../buildingPermitTypes';

export interface BuildingPermitApplyModalProps {
  showApplyModal: boolean;
  setShowApplyModal: React.Dispatch<React.SetStateAction<boolean>>;
  currentStep: number;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  formData: BuildingPermitApplyFormState;
  setFormData: React.Dispatch<React.SetStateAction<BuildingPermitApplyFormState>>;
  liveCalculatedFee: { built: number; rate: number; svc: number; total: number };
  gpsDetecting: boolean;
  gpsAccuracy: string | null;
  handleDetectGPS: () => void;
  createMutation: { mutate: (data: any) => void; isPending: boolean };
}

export const BuildingPermitApplyModal: React.FC<BuildingPermitApplyModalProps> = ({
  showApplyModal,
  setShowApplyModal,
  currentStep,
  setCurrentStep,
  formData,
  setFormData,
  liveCalculatedFee,
  gpsDetecting,
  gpsAccuracy,
  handleDetectGPS,
  createMutation,
}) => {
  if (!showApplyModal) return null;
  return (
    <>
      {/* ── MODAL: ५-चरण नयाँ घर-नक्सा दरखास्त दर्ता Stepper Wizard ─ */}
      {showApplyModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.25rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '780px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.75rem',
                borderBottom: '1.5px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#1e1b4b' }}>
                  नयाँ घर-नक्सा दरखास्त दर्ता (e-BPS Online Form)
                </h3>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0.2rem 0 0' }}>
                  नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) र स्थानीय सरकार सञ्चालन ऐन २०७४ बमोजिम
                </p>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Stepper Header Bar */}
            <div
              style={{
                padding: '0.75rem 1.75rem',
                background: '#eff6ff',
                borderBottom: '1px solid #bfdbfe',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              {[
                { step: 1, title: '१. व्यक्तिगत' },
                { step: 2, title: '२. जग्गा नापी' },
                { step: 3, title: '३. भवन इन्जिनियरिङ' },
                { step: 4, title: '४. कन्सल्टेन्सी' },
                { step: 5, title: '५. दस्तुर तथा पेश' },
              ].map((s) => (
                <div
                  key={s.step}
                  onClick={() => setCurrentStep(s.step)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    cursor: 'pointer',
                    color: currentStep === s.step ? '#1d4ed8' : currentStep > s.step ? '#059669' : '#94a3b8',
                    fontWeight: currentStep === s.step ? 800 : 600,
                    fontSize: '0.8rem',
                  }}
                >
                  <span
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: currentStep === s.step ? '#1d4ed8' : currentStep > s.step ? '#059669' : '#cbd5e1',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.7rem',
                    }}
                  >
                    {currentStep > s.step ? '✓' : s.step}
                  </span>
                  <span>{s.title}</span>
                </div>
              ))}
            </div>

            {/* Modal Body with Stepper Content */}
            <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1 }}>
              {/* Step 1: Personal / Owner Info */}
              {currentStep === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        जग्गाधनीको पूरा नाम (लालपुर्जा बमोजिम)*
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.landOwnerName}
                        onChange={(e) => setFormData({ ...formData, landOwnerName: e.target.value })}
                        placeholder="जस्तै: पेम्बा दोर्जे तामाङ"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        दरखास्तवालाको नाम (यदि जग्गाधनीभन्दा फरक भए)*
                      </label>
                      <input
                        type="text"
                        value={formData.applicantName}
                        onChange={(e) => setFormData({ ...formData, applicantName: e.target.value })}
                        placeholder="जस्तै: पेम्बा दोर्जे तामाङ"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        सम्पर्क फोन नम्बर*
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.applicantPhone}
                        onChange={(e) => setFormData({ ...formData, applicantPhone: e.target.value })}
                        placeholder="९८४१२३४५६७"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        नागरिकता नम्बर*
                      </label>
                      <input
                        type="text"
                        value={formData.applicantCitizenship}
                        onChange={(e) => setFormData({ ...formData, applicantCitizenship: e.target.value })}
                        placeholder="२३-०१-७४-०२३४५"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>

                  {/* ── भवन निर्माण मार्गदर्शन, २०८२: जग्गा स्वामित्व प्रकार ── */}
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1.5px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                      <FileCheck size={18} color="#4338ca" />
                      <strong style={{ fontSize: '0.86rem', color: '#1e1b4b' }}>
                        जग्गा स्वामित्व विवरण (भवन निर्माण मार्गदर्शन, २०८२ बमोजिम)
                      </strong>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: formData.ownershipType.includes('भाडा') ? '1.5fr 1fr' : '1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#334155' }}>
                          स्वामित्वको किसिम*
                        </label>
                        <select
                          value={formData.ownershipType}
                          onChange={(e) => setFormData({ ...formData, ownershipType: e.target.value })}
                          style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                        >
                          <option value="आफ्नै (Self-Owned)">🏠 आफ्नै जग्गा (Self-Owned)</option>
                          <option value="भाडा/लिज (Leased/Rented)">📑 जग्गा भाडा / लिजमा लिएको (Leased/Rented)</option>
                          <option value="पारिवारिक/मन्जुरीनामा (Family/Consent)">👨‍👩‍👧‍👦 पारिवारिक / मन्जुरीनामा (Family/Consent)</option>
                        </select>
                      </div>

                      {formData.ownershipType.includes('भाडा') && (
                        <div>
                          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#b45309' }}>
                            भाडा सम्झौता अवधि (वर्ष)*
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="99"
                            value={formData.leasePeriodYears}
                            onChange={(e) => setFormData({ ...formData, leasePeriodYears: parseFloat(e.target.value) || 1 })}
                            placeholder="१५"
                            style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #fde68a', background: '#fffbeb', fontSize: '0.85rem', fontWeight: 700 }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Notice per Guidance 2082 */}
                    {formData.ownershipType.includes('भाडा') && (
                      <div style={{ marginTop: '0.75rem', padding: '0.65rem 0.85rem', background: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', fontSize: '0.78rem', color: '#92400e' }}>
                        ⚠️ <strong>मार्गदर्शन २०८२ नियम:</strong> यदि जग्गा भाडामा लिएर बनाउने हो भने चरण ४ मा न्यूनतम सम्झौता अवधि र शर्त खुलेको <strong>जग्गा भाडाको सम्झौता (Lease Agreement)</strong> कागजात अनिवार्य अपलोड गर्नुपर्नेछ।
                      </div>
                    )}

                    {formData.ownershipType.includes('मन्जुरीनामा') && (
                      <div style={{ marginTop: '0.75rem', padding: '0.65rem 0.85rem', background: '#f5f3ff', borderRadius: '8px', border: '1px solid #ddd6fe', fontSize: '0.78rem', color: '#6d28d9' }}>
                        ℹ️ <strong>मार्गदर्शन २०८२ नियम:</strong> जग्गाधनी र दरखास्तवाला फरक भएको अवस्थामा वडा कार्यालय वा नोटरीबाट प्रमाणित <strong>मन्जुरीनामा र नाता प्रमाणित प्रमाणपत्र</strong> चरण ४ मा अपलोड गर्नुपर्नेछ।
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Land & Cadastral Details */}
              {currentStep === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        वडा नं.*
                      </label>
                      <select
                        value={formData.wardNumber}
                        onChange={(e) => setFormData({ ...formData, wardNumber: Number(e.target.value) })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      >
                        {getTenantWardNumbers().map((w) => (
                          <option key={w} value={w}>वडा नं. {w}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        नापी सिट नं.*
                      </label>
                      <input
                        type="text"
                        value={formData.sheetNo}
                        onChange={(e) => setFormData({ ...formData, sheetNo: e.target.value })}
                        placeholder="२३-क-०४"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        कित्ता नम्बर*
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.kittaNo}
                        onChange={(e) => setFormData({ ...formData, kittaNo: e.target.value })}
                        placeholder="जस्तै: ४५२"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        क्षेत्रफल (रोपनी-आना-पैसा-दाम)*
                      </label>
                      <input
                        type="text"
                        value={formData.landAreaRopani}
                        onChange={(e) => setFormData({ ...formData, landAreaRopani: e.target.value })}
                        placeholder="०-६-२-० (२०० वर्ग मिटर)"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        टोल / बस्तीको नाम
                      </label>
                      <input
                        type="text"
                        value={formData.toleAddress}
                        onChange={(e) => setFormData({ ...formData, toleAddress: e.target.value })}
                        placeholder="भोताङ मानेडाँडा"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>

                  {/* Four Boundaries */}
                  <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.5rem' }}>
                      चारकिल्ला विवरण (Four Boundaries)
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                      <input
                        type="text"
                        placeholder="पूर्व: सडक वा कित्ता नं..."
                        value={formData.eastBoundary}
                        onChange={(e) => setFormData({ ...formData, eastBoundary: e.target.value })}
                        style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                      <input
                        type="text"
                        placeholder="पश्चिम: कित्ता नं वा खोल्सो..."
                        value={formData.westBoundary}
                        onChange={(e) => setFormData({ ...formData, westBoundary: e.target.value })}
                        style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                      <input
                        type="text"
                        placeholder="उत्तर: मुख्य सडक..."
                        value={formData.northBoundary}
                        onChange={(e) => setFormData({ ...formData, northBoundary: e.target.value })}
                        style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                      <input
                        type="text"
                        placeholder="दक्षिण: बारी वा छिमेकी..."
                        value={formData.southBoundary}
                        onChange={(e) => setFormData({ ...formData, southBoundary: e.target.value })}
                        style={{ padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                      />
                    </div>
                  </div>

                  {/* GPS Detection */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem', background: '#ecfdf5', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#065f46', display: 'block' }}>GPS अवस्थिति (Coordinates)</strong>
                      <span style={{ fontSize: '0.78rem', color: '#047857' }}>
                        Lat: {formData.gpsLat} | Lon: {formData.gpsLon} {gpsAccuracy && <span>({gpsAccuracy})</span>}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDetectGPS}
                      disabled={gpsDetecting}
                      style={{
                        padding: '0.45rem 0.9rem',
                        background: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <LocateFixed size={14} />
                      <span>{gpsDetecting ? 'खोज्दैछ...' : '📍 १-क्लिक GPS लिनुहोस्'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Building Engineering & NBC Parameters */}
              {currentStep === 3 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        भवनको वर्ग (Building Class)*
                      </label>
                      <select
                        value={formData.buildingClass}
                        onChange={(e) => setFormData({ ...formData, buildingClass: e.target.value })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      >
                        {BUILDING_CLASSES.filter((c) => c.id !== 'all').map((c) => (
                          <option key={c.id} value={c.label}>{c.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        प्रस्तावित प्रयोग (Usage Type)*
                      </label>
                      <select
                        value={formData.usageType}
                        onChange={(e) => setFormData({ ...formData, usageType: e.target.value })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      >
                        {USAGE_TYPES.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        संरचना प्रकार (Structure)*
                      </label>
                      <select
                        value={formData.structureType}
                        onChange={(e) => setFormData({ ...formData, structureType: e.target.value })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      >
                        {STRUCTURE_TYPES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        तला संख्या (Storeys)*
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="8"
                        value={formData.totalFloors}
                        onChange={(e) => setFormData({ ...formData, totalFloors: parseFloat(e.target.value) || 1 })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        प्लिन्थ क्षेत्रफल (sq.ft)*
                      </label>
                      <input
                        type="number"
                        min="100"
                        value={formData.plinthAreaSqFt}
                        onChange={(e) => setFormData({ ...formData, plinthAreaSqFt: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>

                  {/* NBC Parameters */}
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1.5px solid #e2e8f0' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e3a8a', display: 'block', marginBottom: '0.6rem' }}>
                      नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) मापदण्ड
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>सडक चौडाइ (ft)</label>
                        <input
                          type="number"
                          value={formData.roadWidthFt}
                          onChange={(e) => setFormData({ ...formData, roadWidthFt: parseFloat(e.target.value) || 0 })}
                          style={{ width: '100%', padding: '0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>अगाडि सेटब्याक (ft)</label>
                        <input
                          type="number"
                          value={formData.setbackFrontFt}
                          onChange={(e) => setFormData({ ...formData, setbackFrontFt: parseFloat(e.target.value) || 0 })}
                          style={{ width: '100%', padding: '0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>पछाडि सेटब्याक (ft)</label>
                        <input
                          type="number"
                          value={formData.setbackRearFt}
                          onChange={(e) => setFormData({ ...formData, setbackRearFt: parseFloat(e.target.value) || 0 })}
                          style={{ width: '100%', padding: '0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '2px' }}>दायाँ/बायाँ सेटब्याक (ft)</label>
                        <input
                          type="number"
                          value={formData.setbackSideFt}
                          onChange={(e) => setFormData({ ...formData, setbackSideFt: parseFloat(e.target.value) || 0 })}
                          style={{ width: '100%', padding: '0.45rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* ── भवन निर्माण मार्गदर्शन, २०८२: CAD Version & Structural Software ── */}
                  <div style={{ background: '#eff6ff', padding: '1rem', borderRadius: '12px', border: '1.5px solid #bfdbfe' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                      <Building2 size={18} color="#1d4ed8" />
                      <strong style={{ fontSize: '0.86rem', color: '#1e3a8a' }}>
                        डिजिटल क्याड भर्सन तथा स्ट्रक्चरल सफ्टवेयर (मार्गदर्शन २०८२ परिच्छेद ३)
                      </strong>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#1e3a8a' }}>
                          CAD Version (२०१६ भन्दा माथि खुलाउनुपर्ने)*
                        </label>
                        <select
                          value={formData.cadVersion}
                          onChange={(e) => setFormData({ ...formData, cadVersion: e.target.value })}
                          style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #93c5fd', fontSize: '0.85rem' }}
                        >
                          <option value="AutoCAD 2024 (.dwg)">AutoCAD 2024 (.dwg)</option>
                          <option value="AutoCAD 2021 (.dwg)">AutoCAD 2021 (.dwg)</option>
                          <option value="AutoCAD 2018 (.dwg)">AutoCAD 2018 (.dwg)</option>
                          <option value="AutoCAD 2016 (.dwg)">AutoCAD 2016 (.dwg)</option>
                          <option value="ZWCAD 2024+ (.dwg)">ZWCAD 2024+ (.dwg)</option>
                          <option value="BricsCAD (.dwg)">BricsCAD (.dwg)</option>
                        </select>
                        <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px', display: 'block' }}>
                          मार्गदर्शन २०८२ अनुसार क्याड भर्सन २०१६ भन्दा माथि स्पष्ट खुलाउनुपर्नेछ।
                        </span>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#1e3a8a' }}>
                          स्ट्रक्चरल सफ्टवेयर रन फाइल (ETABS / SAP)*
                        </label>
                        <select
                          value={formData.structuralModelType}
                          onChange={(e) => setFormData({ ...formData, structuralModelType: e.target.value })}
                          style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #93c5fd', fontSize: '0.85rem' }}
                        >
                          <option value="ETABS (.edb)">ETABS Run-Ready File (.edb)</option>
                          <option value="SAP2000 (.sdb)">SAP2000 Run-Ready File (.sdb)</option>
                          <option value="STAAD.Pro (.std)">STAAD.Pro Model (.std)</option>
                          <option value="लागू नहुने (MRT/ग वर्ग)">लागू नहुने (MRT / ग वर्ग सरल भवन)</option>
                        </select>
                        <span style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px', display: 'block' }}>
                          ख र क वर्गका लागि रन-रेडी कम्प्युटर मोडेल फाइल चरण ४ मा अपलोड गर्नुपर्नेछ।
                        </span>
                      </div>
                    </div>

                    <div style={{ marginTop: '0.75rem' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem', color: '#1e3a8a' }}>
                        स्ट्रक्चरल ड्रइङ विवरण (Structural Drawing & Ductile Detailing)*
                      </label>
                      <select
                        value={formData.hasStructuralDrawing}
                        onChange={(e) => setFormData({ ...formData, hasStructuralDrawing: e.target.value })}
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #93c5fd', fontSize: '0.85rem' }}
                      >
                        <option value="हो (NBC 105:2020 / NBC 205 Ductile Detailing सहित)">
                          हो (NBC 105:2020 / NBC 205 Ductile Detailing सहितको विस्तृत स्ट्रक्चरल ड्रइङ)
                        </option>
                        <option value="साधारण मापदण्ड (MRT / ग वर्ग)">
                          साधारण मापदण्ड (NBC 201 / 202 Mandatory Rule of Thumb)
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Consultant & NEC Engineer */}
              {currentStep === 4 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        नक्सा डिजाइनर / कन्सल्टेन्सीको नाम*
                      </label>
                      <input
                        type="text"
                        value={formData.designerName}
                        onChange={(e) => setFormData({ ...formData, designerName: e.target.value })}
                        placeholder="इ. सुमन श्रेष्ठ (सिन्धु इन्जिनियरिङ)"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                        नेपाल इन्जिनियरिङ परिषद् (NEC) दर्ता नं.*
                      </label>
                      <input
                        type="text"
                        value={formData.necLicenseNo}
                        onChange={(e) => setFormData({ ...formData, necLicenseNo: e.target.value })}
                        placeholder="NEC-CIVIL-14205"
                        style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>

                  {/* ── भवन निर्माण मार्गदर्शन, २०८२: आवश्यक कागजात अपलोड स्लटहरू ── */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 800, color: '#1e1b4b', marginBottom: '0.4rem' }}>
                      आवश्यक कागजात तथा डिजिटल फाइलहरू (भवन निर्माण मार्गदर्शन, २०८२ परिच्छेद ३)
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      {/* Slot 1: Lalpurja */}
                      <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
                          📄 १. जग्गाधनी पुर्जा तथा नापी नक्सा (ब्लुप्रिन्ट)*
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '4px' }}>लालपुर्जा, नापी ट्रेस नक्सा र तिरो तिरेको रसिद (PDF)</div>
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ fontSize: '0.75rem', width: '100%' }} />
                      </div>

                      {/* Slot 2: Family Consent / Kinship */}
                      <div style={{ background: formData.ownershipType.includes('मन्जुरीनामा') ? '#f5f3ff' : '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: formData.ownershipType.includes('मन्जुरीनामा') ? '1.5px solid #c084fc' : '1px solid #cbd5e1' }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#6b21a8', marginBottom: '2px' }}>
                          👨‍👩‍👧‍👦 २. मन्जुरीनामा र नाता प्रमाणित {formData.ownershipType.includes('मन्जुरीनामा') ? '(अनिवार्य*)' : '(आवश्यक परे)'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '4px' }}>जग्गाधनी र दरखास्तवाला फरक भए वडा सिफारिस / मन्जुरीनामा</div>
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ fontSize: '0.75rem', width: '100%' }} />
                      </div>

                      {/* Slot 3: Lease Agreement */}
                      <div style={{ background: formData.ownershipType.includes('भाडा') ? '#fffbeb' : '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: formData.ownershipType.includes('भाडा') ? '1.5px solid #fcd34d' : '1px solid #cbd5e1' }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b45309', marginBottom: '2px' }}>
                          📑 ३. जग्गा भाडाको सम्झौता {formData.ownershipType.includes('भाडा') ? '(अनिवार्य*)' : '(भाडामा भए)'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '4px' }}>यदि जग्गा भाडामा लिएर बनाउने हो भने न्यूनतम अवधि खुल्ने सम्झौता</div>
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ fontSize: '0.75rem', width: '100%' }} />
                      </div>

                      {/* Slot 4: Architectural Drawing */}
                      <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
                          📐 ४. आर्किटेक्चरल ड्रइङ (CAD / PDF)*
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '4px' }}>{formData.cadVersion} वा PDF, लेआउट, एलिभेसन, सेक्सन</div>
                        <input type="file" accept=".dwg,.dxf,.pdf" style={{ fontSize: '0.75rem', width: '100%' }} />
                      </div>

                      {/* Slot 5: Structural Drawing */}
                      <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
                          🏗️ ५. स्ट्रक्चरल ड्रइङ (Structural Drawing)*
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '4px' }}>NBC 105:2020 / NBC 205 डक्टाइल डिटेलिङ (Rebar, Beams, Columns)</div>
                        <input type="file" accept=".dwg,.pdf" style={{ fontSize: '0.75rem', width: '100%' }} />
                      </div>

                      {/* Slot 6: ETABS or SAP run file */}
                      <div style={{ background: '#eff6ff', padding: '0.75rem', borderRadius: '10px', border: '1.5px solid #93c5fd' }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e3a8a', marginBottom: '2px' }}>
                          💻 ६. स्ट्रक्चरल डिजाइन ETABS अथवा SAP फाइल*
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#1d4ed8', marginBottom: '4px' }}>{formData.structuralModelType} रन-रेडी फाइल (.edb, .sdb, .std, .zip)</div>
                        <input type="file" accept=".edb,.sdb,.std,$et,.zip,.rar" style={{ fontSize: '0.75rem', width: '100%' }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 5: Automatic Fee Calculation & Submit */}
              {currentStep === 5 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: '#f0fdf4', padding: '1.25rem', borderRadius: '14px', border: '1.5px solid #bbf7d0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <Coins size={22} color="#16a34a" />
                      <strong style={{ fontSize: '1rem', color: '#166534' }}>नक्सा पास दस्तुर स्वतः निर्धारण (Automatic Fee Breakdown)</strong>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>कुल निर्मित क्षेत्रफल (Built-up Area):</span>
                        <strong>{liveCalculatedFee.built.toLocaleString()} वर्गफिट</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>प्रति वर्गफिट दस्तुर दर ({formData.buildingClass?.slice(0, 7)}):</span>
                        <strong>रु. {liveCalculatedFee.rate} / sq.ft</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>प्रशासनिक तथा सिफारिस सेवा शुल्क:</span>
                        <strong>रु. {liveCalculatedFee.svc.toLocaleString()}</strong>
                      </div>
                      <div style={{ height: '1px', background: '#bbf7d0', margin: '4px 0' }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800, color: '#14532d' }}>
                        <span>जम्मा बुझाउनुपर्ने नक्सा पास दस्तुर:</span>
                        <span>रु. {liveCalculatedFee.total.toLocaleString('ne-NP')}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: '0.9rem', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe', fontSize: '0.82rem', color: '#1e40af' }}>
                    <CheckCircle size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
                    दरखास्त पेश गरेपछि प्रणालीले स्वतः <strong>BPS-2081-XXX</strong> दर्ता नम्बर र आधिकारिक QR कोड उत्पादन गर्नेछ।
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div
              style={{
                padding: '1rem 1.75rem',
                borderTop: '1.5px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (currentStep > 1) setCurrentStep((prev) => prev - 1);
                  else setShowApplyModal(false);
                }}
                style={{
                  padding: '0.6rem 1.25rem',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                }}
              >
                {currentStep === 1 ? 'रद्द गर्नुहोस्' : '← अघिल्लो चरण'}
              </button>

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStep((prev) => prev + 1)}
                    style={{
                      padding: '0.6rem 1.4rem',
                      background: '#312e81',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <span>अर्को चरण →</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={createMutation.isPending}
                    onClick={() => createMutation.mutate(formData)}
                    style={{
                      padding: '0.6rem 1.6rem',
                      background: '#10b981',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 800,
                      fontSize: '0.9rem',
                    }}
                  >
                    {createMutation.isPending ? 'दर्ता हुँदैछ...' : '✓ घर-नक्सा दरखास्त दर्ता गर्नुहोस्'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

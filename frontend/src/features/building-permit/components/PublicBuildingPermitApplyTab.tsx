import React, { useMemo, useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import {
  Search,
  CheckCircle,
  CheckCircle2,
  ShieldCheck,
  Coins,
  Printer,
  HardHat,
} from 'lucide-react';
import {
  type BuildingPermit,
  BUILDING_CLASSES,
  USAGE_TYPES,
  STRUCTURE_TYPES,
  CAD_VERSIONS,
  STRUCTURAL_SOFTWARE_TYPES,
  OWNERSHIP_TYPES,
} from '../buildingPermitTypes';

export interface PublicBuildingPermitApplyTabProps {
  onNavigateTrack: () => void;
  onTrackSubmittedApplication: (permit: BuildingPermit) => void;
}

export const PublicBuildingPermitApplyTab: React.FC<PublicBuildingPermitApplyTabProps> = ({
  onNavigateTrack,
  onTrackSubmittedApplication,
}) => {
  const queryClient = useQueryClient();

  const [applyStep, setApplyStep] = useState(1);
  const [applySuccessData, setApplySuccessData] = useState<BuildingPermit | null>(null);
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    landOwnerName: '',
    applicantName: '',
    applicantPhone: '',
    applicantCitizenship: '',
    wardNumber: 3,
    toleAddress: '',
    sheetNo: '२३-क-०१',
    kittaNo: '',
    landAreaRopani: '०-६-२-०',
    eastBoundary: '',
    westBoundary: '',
    northBoundary: '',
    southBoundary: '',
    buildingClass: 'ख वर्ग (B - पेशागत / Engineered Design / RCC)',
    usageType: 'आवासीय (Residential)',
    structureType: 'आरसीसी फ्रेम स्ट्रक्चर (RCC Frame)',
    totalFloors: 2.5,
    plinthAreaSqFt: 1000,
    roadWidthFt: 20.0,
    setbackFrontFt: 5.0,
    setbackRearFt: 3.0,
    setbackSideFt: 3.0,
    farRatio: 1.5,
    groundCoveragePct: 55.0,
    gpsLat: 27.93412,
    gpsLon: 85.60218,
    designerName: '',
    necLicenseNo: '',
    // ── मार्गदर्शन २०८२ Fields ──
    ownershipType: 'आफ्नै (Self-Owned)',
    leasePeriodYears: 10,
    relationshipToOwner: 'जग्गाधनी स्वयम्',
    cadVersion: 'AutoCAD 2021 (.dwg)',
    structuralModelType: 'ETABS (.edb)',
    hasStructuralDrawing: 'हो (NBC 105:2020)',
  });


  const applyMutation = useMutation({
    mutationFn: async (payload: any) => {
      const liveTotal = Math.round(
        payload.plinthAreaSqFt * payload.totalFloors * (payload.buildingClass.includes('क वर्ग') ? 14 : 10) + 1500
      );
      const body = {
        ...payload,
        fourBoundaries: {
          east: payload.eastBoundary,
          west: payload.westBoundary,
          north: payload.northBoundary,
          south: payload.southBoundary,
        },
        totalBuiltAreaSqFt: payload.plinthAreaSqFt * payload.totalFloors,
        permitFee: liveTotal,
      };
      const res: any = await api.post('/building-permits', body);
      return res.data || res;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['public-building-permits'] });
      setApplySuccessData(data);
    },
    onError: () => {
      toast.error('दरखास्त पेश गर्न असफल भयो। कृपया सबै अनिवार्य फिल्डहरू रुजु गर्नुहोस्।');
    },
  });


  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      toast.error('ब्राउजरमा Geolocation उपलब्ध छैन।');
      return;
    }
    setGpsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lon = parseFloat(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy * 10) / 10;
        setFormData((prev) => ({ ...prev, gpsLat: lat, gpsLon: lon }));
        setGpsAccuracy(`±${acc} मिटर (सटीक)`);
        setGpsDetecting(false);
      },
      () => {
        setGpsDetecting(false);
        toast.error('GPS स्थान लिन सकिएन।');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Instant Scrutiny Check for Wizard Step 3
  const scrutinyPreview = useMemo(() => {
    const road = Number(formData.roadWidthFt) || 0;
    const front = Number(formData.setbackFrontFt) || 0;
    const rear = Number(formData.setbackRearFt) || 0;
    const side = Number(formData.setbackSideFt) || 0;
    const cov = Number(formData.groundCoveragePct) || 0;
    const far = Number(formData.farRatio) || 0;

    return {
      roadPass: road >= 14,
      frontPass: front >= (road >= 20 ? 5 : 4.5),
      rearPass: rear >= 3,
      sidePass: side >= 3,
      covPass: cov <= (formData.buildingClass.includes('क वर्ग') ? 50 : 60),
      farPass: far <= 2.0,
    };
  }, [formData.roadWidthFt, formData.setbackFrontFt, formData.setbackRearFt, formData.setbackSideFt, formData.groundCoveragePct, formData.farRatio, formData.buildingClass]);


  return (
    <>
        {applyStep > 0 && (
          <div style={{ marginTop: '2rem' }}>
            <div
              style={{
                background: '#ffffff',
                padding: '2rem',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              }}
            >
              {applySuccessData ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                  <div style={{ width: '70px', height: '70px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
                    <CheckCircle2 size={42} />
                  </div>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#166534', margin: '0 0 0.5rem 0' }}>
                    घर-नक्सा दरखास्त सफलतापूर्वक दर्ता भयो!
                  </h2>
                  <p style={{ fontSize: '1rem', color: '#475569', maxWidth: '600px', margin: '0 auto 1.5rem auto' }}>
                    तपाईंको दरखास्त नम्बर <strong>{applySuccessData.applicationNo}</strong> कायम भएको छ। पालिकाको प्राविधिक शाखाले कागजात रुजु गरी १५ दिने सूचना जारी गर्नेछ।
                  </p>
                  <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', padding: '1.25rem', borderRadius: '12px', display: 'inline-block', textAlign: 'left', marginBottom: '2rem' }}>
                    <div>दरखास्त नम्बर: <strong>{applySuccessData.applicationNo}</strong></div>
                    <div>जग्गाधनी: <strong>{applySuccessData.landOwnerName}</strong></div>
                    <div>कित्ता नम्बर: <strong>{applySuccessData.kittaNo}</strong></div>
                    <div>अनुमानित दस्तुर: <strong>रु. {Number(applySuccessData.permitFee).toLocaleString('ne-NP')}</strong></div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => {
                        const submitted = applySuccessData;
                        setApplySuccessData(null);
                        onTrackSubmittedApplication(submitted);
                      }}
                      style={{ padding: '0.75rem 1.4rem', background: '#312e81', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <Search size={16} /> यस दरखास्तको स्थिति ट्र्याक गर्नुहोस्
                    </button>
                    <button
                      onClick={() => window.print()}
                      style={{ padding: '0.75rem 1.4rem', background: '#ffffff', color: '#0f172a', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      <Printer size={16} /> दरखास्त निस्सा प्रिन्ट गर्नुहोस्
                    </button>
                    <button
                      onClick={() => {
                        setApplySuccessData(null);
                        setApplyStep(1);
                      }}
                      style={{ padding: '0.75rem 1.4rem', background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      + अर्को नयाँ दरखास्त भर्नुहोस्
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ borderBottom: '1.5px solid #f1f5f9', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      अनलाइन घर-नक्सा दरखास्त फारम (e-BPS Online Submission)
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.3rem 0 0 0' }}>
                      नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) मापदण्ड अनुसार अनलाइन विवरण भरी आफ्नै घरबाट नक्सा पेश गर्नुहोस्।
                    </p>
                  </div>

                  {/* Stepper Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '0.5rem', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                    {[
                      { step: 1, label: '१. जग्गाधनी विवरण' },
                      { step: 2, label: '२. जग्गा नापी र GPS' },
                      { step: 3, label: '३. भवन र संहिता मापदण्ड' },
                      { step: 4, label: '४. कागजात तथा ड्रइङ' },
                      { step: 5, label: '५. दस्तुर र पेश' },
                    ].map((s) => (
                      <div
                        key={s.step}
                        onClick={() => setApplyStep(s.step)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          cursor: 'pointer',
                          color: applyStep === s.step ? '#312e81' : applyStep > s.step ? '#059669' : '#94a3b8',
                          fontWeight: applyStep === s.step ? 800 : 600,
                          fontSize: '0.82rem',
                        }}
                      >
                        <span
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: applyStep === s.step ? '#312e81' : applyStep > s.step ? '#059669' : '#cbd5e1',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                          }}
                        >
                          {applyStep > s.step ? '✓' : s.step}
                        </span>
                        <span>{s.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Step 1: Personal / Landowner */}
                  {applyStep === 1 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                            जग्गाधनीको पूरा नाम (लालपुर्जा बमोजिम)*
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="उदा: पेम्बा दोर्जे तामाङ"
                            value={formData.landOwnerName}
                            onChange={(e) => setFormData({ ...formData, landOwnerName: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                            दरखास्तवालाको नाम (यदि जग्गाधनीभन्दा फरक भए)
                          </label>
                          <input
                            type="text"
                            placeholder="उदा: पेम्बा दोर्जे तामाङ"
                            value={formData.applicantName}
                            onChange={(e) => setFormData({ ...formData, applicantName: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                            सम्पर्क मोबाइल नम्बर*
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="९८४१२३४५६७"
                            value={formData.applicantPhone}
                            onChange={(e) => setFormData({ ...formData, applicantPhone: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                            नागरिकता नम्बर*
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="२३-०१-७४-०१२३४"
                            value={formData.applicantCitizenship}
                            onChange={(e) => setFormData({ ...formData, applicantCitizenship: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                            भवन निर्माण हुने वडा नं.*
                          </label>
                          <select
                            value={formData.wardNumber}
                            onChange={(e) => setFormData({ ...formData, wardNumber: Number(e.target.value) })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                          >
                            {getTenantWardNumbers().map((w) => (
                              <option key={w} value={w}>वडा नं {w}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* भवन निर्माण मार्गदर्शन, २०८२: जग्गा स्वामित्व तथा मन्जुरीनामा */}
                      <div style={{ background: '#f8fafc', padding: '1rem 1.25rem', borderRadius: '12px', border: '1.5px solid #e2e8f0', marginTop: '0.5rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1e293b', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          📜 भवन निर्माण मार्गदर्शन, २०८२ बमोजिम जग्गा स्वामित्व विवरण:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                              जग्गा स्वामित्व प्रकार*
                            </label>
                            <select
                              value={formData.ownershipType}
                              onChange={(e) => setFormData({ ...formData, ownershipType: e.target.value })}
                              style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                            >
                              {OWNERSHIP_TYPES.map((ot) => (
                                <option key={ot} value={ot}>{ot}</option>
                              ))}
                            </select>
                          </div>

                          {formData.ownershipType.includes('भाडाको जग्गा') && (
                            <div>
                              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                                भाडा सम्झौता अवधि (वर्ष)*
                              </label>
                              <input
                                type="number"
                                min="5"
                                max="99"
                                value={formData.leasePeriodYears}
                                onChange={(e) => setFormData({ ...formData, leasePeriodYears: Number(e.target.value) || 10 })}
                                placeholder="कम्तीमा १० वर्ष"
                                style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                              />
                            </div>
                          )}

                          <div>
                            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                              दरखास्तवाला र जग्गाधनी सम्बन्ध
                            </label>
                            <select
                              value={formData.relationshipToOwner}
                              onChange={(e) => setFormData({ ...formData, relationshipToOwner: e.target.value })}
                              style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                            >
                              <option value="जग्गाधनी स्वयम्">जग्गाधनी स्वयम्</option>
                              <option value="एकाघरको सदस्य (मन्जुरीनामा आवश्यक)">एकाघरको सदस्य (मन्जुरीनामा आवश्यक)</option>
                              <option value="भाडावाला / लिजधारक (सम्झौता आवश्यक)">भाडावाला / लिजधारक (सम्झौता आवश्यक)</option>
                              <option value="हकदार / प्रतिनिधि (वारिसनामा आवश्यक)">हकदार / प्रतिनिधि (वारिसनामा आवश्यक)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Land & GPS */}
                  {applyStep === 2 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>नापी सिट नं*</label>
                          <input
                            type="text"
                            value={formData.sheetNo}
                            onChange={(e) => setFormData({ ...formData, sheetNo: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>कित्ता नम्बर*</label>
                          <input
                            type="text"
                            required
                            placeholder="जस्तै: ४५२"
                            value={formData.kittaNo}
                            onChange={(e) => setFormData({ ...formData, kittaNo: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>क्षेत्रफल (रोपनी-आना-पैसा)*</label>
                          <input
                            type="text"
                            value={formData.landAreaRopani}
                            onChange={(e) => setFormData({ ...formData, landAreaRopani: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                      </div>

                      {/* 4 Boundaries */}
                      <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.6rem' }}>चारकिल्ला विवरण (साँध-सिमाना):</span>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                          <input
                            type="text"
                            placeholder="पूर्व: सडक वा कित्ता नं..."
                            value={formData.eastBoundary}
                            onChange={(e) => setFormData({ ...formData, eastBoundary: e.target.value })}
                            style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                          />
                          <input
                            type="text"
                            placeholder="पश्चिम: साँध वा कित्ता नं..."
                            value={formData.westBoundary}
                            onChange={(e) => setFormData({ ...formData, westBoundary: e.target.value })}
                            style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                          />
                          <input
                            type="text"
                            placeholder="उत्तर: बाटो वा खुला..."
                            value={formData.northBoundary}
                            onChange={(e) => setFormData({ ...formData, northBoundary: e.target.value })}
                            style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                          />
                          <input
                            type="text"
                            placeholder="दक्षिण: सिमाना वा खोल्सो..."
                            value={formData.southBoundary}
                            onChange={(e) => setFormData({ ...formData, southBoundary: e.target.value })}
                            style={{ padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                          />
                        </div>
                      </div>

                      {/* GPS */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem', background: '#ecfdf5', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                        <div>
                          <strong style={{ fontSize: '0.85rem', color: '#065f46', display: 'block' }}>GPS अवस्थिति (Coordinates)</strong>
                          <span style={{ fontSize: '0.78rem', color: '#047857' }}>Lat: {formData.gpsLat} | Lon: {formData.gpsLon} {gpsAccuracy && <span>({gpsAccuracy})</span>}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleDetectGPS}
                          disabled={gpsDetecting}
                          style={{ padding: '0.45rem 0.9rem', background: '#059669', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}
                        >
                          {gpsDetecting ? 'खोज्दैछ...' : '📍 १-क्लिक GPS लिनुहोस्'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Engineering & NBC Scrutiny */}
                  {applyStep === 3 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>भवनको वर्ग*</label>
                          <select
                            value={formData.buildingClass}
                            onChange={(e) => setFormData({ ...formData, buildingClass: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          >
                            {BUILDING_CLASSES.filter((c) => c.id !== 'all').map((c) => (
                              <option key={c.id} value={c.label}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>प्रस्तावित प्रयोग*</label>
                          <select
                            value={formData.usageType}
                            onChange={(e) => setFormData({ ...formData, usageType: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          >
                            {USAGE_TYPES.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>संरचना प्रकार*</label>
                          <select
                            value={formData.structureType}
                            onChange={(e) => setFormData({ ...formData, structureType: e.target.value })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          >
                            {STRUCTURE_TYPES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>तला संख्या (Storeys)*</label>
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            max="8"
                            value={formData.totalFloors}
                            onChange={(e) => setFormData({ ...formData, totalFloors: parseFloat(e.target.value) || 1 })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>प्लिन्थ एरिया (sq.ft)*</label>
                          <input
                            type="number"
                            value={formData.plinthAreaSqFt}
                            onChange={(e) => setFormData({ ...formData, plinthAreaSqFt: parseFloat(e.target.value) || 0 })}
                            style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                          />
                        </div>
                      </div>

                      {/* Live NBC 105:2020 Auto-Scrutiny Preview Card */}
                      <div style={{ background: '#f0fdfa', padding: '1.25rem', borderRadius: '14px', border: '1.5px solid #99f6e4' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                          <ShieldCheck size={20} color="#0f766e" />
                          <strong style={{ fontSize: '0.95rem', color: '#115e59' }}>
                            भवन संहिता (NBC 105:2020) अटो-स्क्रूटिनी प्रारम्भिक विश्लेषण
                          </strong>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.8rem' }}>
                          <div style={{ padding: '0.5rem', borderRadius: '6px', background: scrutinyPreview.roadPass ? '#dcfce7' : '#fee2e2', color: scrutinyPreview.roadPass ? '#15803d' : '#b91c1c' }}>
                            {scrutinyPreview.roadPass ? '✓' : '✗'} सडक चौडाइ: {formData.roadWidthFt} ft (न्यूनतम १४ ft)
                          </div>
                          <div style={{ padding: '0.5rem', borderRadius: '6px', background: scrutinyPreview.frontPass ? '#dcfce7' : '#fee2e2', color: scrutinyPreview.frontPass ? '#15803d' : '#b91c1c' }}>
                            {scrutinyPreview.frontPass ? '✓' : '✗'} अगाडि सेटब्याक: {formData.setbackFrontFt} ft (न्यूनतम ५ ft)
                          </div>
                          <div style={{ padding: '0.5rem', borderRadius: '6px', background: scrutinyPreview.sidePass ? '#dcfce7' : '#fee2e2', color: scrutinyPreview.sidePass ? '#15803d' : '#b91c1c' }}>
                            {scrutinyPreview.sidePass ? '✓' : '✗'} दायाँ/बायाँ सेटब्याक: {formData.setbackSideFt} ft (न्यूनतम ३ ft)
                          </div>
                          <div style={{ padding: '0.5rem', borderRadius: '6px', background: scrutinyPreview.covPass ? '#dcfce7' : '#fee2e2', color: scrutinyPreview.covPass ? '#15803d' : '#b91c1c' }}>
                            {scrutinyPreview.covPass ? '✓' : '✗'} कभरेज: {formData.groundCoveragePct}% (अधिकतम ६०%)
                          </div>
                        </div>
                      </div>

                      {/* भवन निर्माण मार्गदर्शन, २०८२: CAD र स्ट्रक्चरल सफ्टवेयर मापदण्ड */}
                      <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '14px', border: '1.5px solid #cbd5e1' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                          <HardHat size={20} color="#312e81" />
                          <strong style={{ fontSize: '0.95rem', color: '#1e1b4b' }}>
                            भवन निर्माण मार्गदर्शन, २०८२ प्राविधिक सफ्टवेयर विवरण
                          </strong>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', fontSize: '0.82rem' }}>
                          <div>
                            <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
                              AutoCAD संस्करण (२०१६ भन्दा माथि अनिवार्य)*
                            </label>
                            <select
                              value={formData.cadVersion}
                              onChange={(e) => setFormData({ ...formData, cadVersion: e.target.value })}
                              style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                            >
                              {CAD_VERSIONS.map((v) => (
                                <option key={v} value={v}>{v}</option>
                              ))}
                            </select>
                            <span style={{ fontSize: '0.72rem', color: '#059669', display: 'block', marginTop: '3px' }}>
                              ✓ मार्गदर्शन २०८२ अनुसार २०१६ वा सो भन्दा माथिल्लो संस्करण स्वीकृत हुने
                            </span>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
                              स्ट्रक्चरल एनालाइसिस सफ्टवेयर / फाइल प्रकार*
                            </label>
                            <select
                              value={formData.structuralModelType}
                              onChange={(e) => setFormData({ ...formData, structuralModelType: e.target.value })}
                              style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', background: '#fff' }}
                            >
                              {STRUCTURAL_SOFTWARE_TYPES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', marginTop: '3px' }}>
                              भूकम्प प्रतिरोधी गणना फाइल (.edb / .sdb)
                            </span>
                          </div>

                          <div>
                            <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem' }}>
                              डिजाइनर इन्जिनियर नाम र NEC दर्ता नं.*
                            </label>
                            <input
                              type="text"
                              placeholder="इ. सुमन श्रेष्ठ (NEC: 14205-Civil)"
                              value={formData.designerName}
                              onChange={(e) => setFormData({ ...formData, designerName: e.target.value })}
                              style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Documents Upload */}
                  {applyStep === 4 && (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
                        <div>
                          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#1e293b', margin: 0 }}>
                            📑 भवन निर्माण मार्गदर्शन, २०८२ बमोजिम अनिवार्य डिजिटल कागजात तथा ड्रइङ अपलोड:
                          </h4>
                          <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '3px 0 0 0' }}>
                            सबै फाइलहरू प्रस्ट बुझिने गरी स्क्यान गरिएको PDF, AutoCAD (.dwg), वा ETABS (.edb) फाइलमा अपलोड गर्नुहोस्।
                          </p>
                        </div>
                        <span style={{ fontSize: '0.75rem', padding: '4px 10px', background: '#dbeafe', color: '#1e40af', borderRadius: '20px', fontWeight: 700 }}>
                          मार्गदर्शन २०८२ मापदण्ड
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                        {[
                          {
                            title: '१. जग्गाधनी प्रमाण पुर्जा (Lalpurja)*',
                            cat: 'लालपुर्जा स्क्यान PDF',
                            badge: 'अनिवार्य',
                            badgeBg: '#fef2f2',
                            badgeColor: '#b91c1c',
                            accept: '.pdf,image/*',
                            desc: 'स्पष्ट कित्ता नं. र क्षेत्रफल देखिने'
                          },
                          {
                            title: '२. नापी नक्सा / ब्लुप्रिन्ट ट्रेस नक्सा*',
                            cat: 'नापी ट्रेस नक्सा',
                            badge: 'अनिवार्य',
                            badgeBg: '#fef2f2',
                            badgeColor: '#b91c1c',
                            accept: '.pdf,image/*',
                            desc: 'सम्बन्धित नापी शाखाबाट प्रमाणित ट्रेस'
                          },
                          {
                            title: '३. चालु आ.व. को मालपोत / सम्पत्ति कर चुक्ता रसिद*',
                            cat: 'मालपोत तिरो रसिद',
                            badge: 'अनिवार्य',
                            badgeBg: '#fef2f2',
                            badgeColor: '#b91c1c',
                            accept: '.pdf,image/*',
                            desc: 'गाउँपालिका वा वडाको चुक्ता रसिद'
                          },
                          {
                            title: '४. नागरिकता प्रमाणपत्र प्रतिलिपि*',
                            cat: 'नागरिकता PDF',
                            badge: 'अनिवार्य',
                            badgeBg: '#fef2f2',
                            badgeColor: '#b91c1c',
                            accept: '.pdf,image/*',
                            desc: 'जग्गाधनी र दरखास्तवालाको दुवै'
                          },
                          {
                            title: '५. मन्जुरीनामा र नाता प्रमाणित कागजात',
                            cat: 'मन्जुरीनामा / नाता प्रमाणित',
                            badge: formData.relationshipToOwner === 'जग्गाधनी स्वयम्' ? 'ऐच्छिक' : 'अनिवार्य (मार्गदर्शन २०८२)',
                            badgeBg: formData.relationshipToOwner === 'जग्गाधनी स्वयम्' ? '#f1f5f9' : '#fef3c7',
                            badgeColor: formData.relationshipToOwner === 'जग्गाधनी स्वयम्' ? '#64748b' : '#92400e',
                            accept: '.pdf,image/*',
                            desc: 'जग्गाधनी र दरखास्तवाला फरक भएमा अनिवार्य'
                          },
                          {
                            title: '६. जग्गा भाडा सम्झौता पत्र (Lease Agreement)',
                            cat: 'भाडा सम्झौता (कम्तीमा १० वर्ष)',
                            badge: formData.ownershipType.includes('भाडाको जग्गा') ? 'अनिवार्य (मार्गदर्शन २०८२)' : 'भाडामा भए मात्र',
                            badgeBg: formData.ownershipType.includes('भाडाको जग्गा') ? '#fef3c7' : '#f1f5f9',
                            badgeColor: formData.ownershipType.includes('भाडाको जग्गा') ? '#92400e' : '#64748b',
                            accept: '.pdf',
                            desc: 'भाडामा लिएर बनाउने भए कम्तीमा १० वर्षे सम्झौता'
                          },
                          {
                            title: '७. आर्किटेक्चरल ड्रइङ (Architectural Plans)*',
                            cat: 'AutoCAD (.dwg) वा PDF (२०१६ माथी)',
                            badge: 'AutoCAD 2016+ (.dwg)',
                            badgeBg: '#e0e7ff',
                            badgeColor: '#3730a3',
                            accept: '.dwg,.pdf',
                            desc: `रोजिएको संस्करण: ${formData.cadVersion}`
                          },
                          {
                            title: '८. स्ट्रक्चरल ड्रइङ (Structural Drawings)*',
                            cat: 'NBC 105:2020 Detail Drawings',
                            badge: 'NBC 105:2020',
                            badgeBg: '#e0e7ff',
                            badgeColor: '#3730a3',
                            accept: '.dwg,.pdf',
                            desc: 'फाउन्डेसन, पिलर, बिम, स्ल्याब र रिइन्फोर्समेन्ट'
                          },
                          {
                            title: '९. स्ट्रक्चरल डिजाइन प्रतिवेदन ETABs/SAP फाइल*',
                            cat: 'Structural Calculation (.edb / .sdb)',
                            badge: formData.structuralModelType,
                            badgeBg: '#dcfce7',
                            badgeColor: '#166534',
                            accept: '.edb,.sdb,.std,.pdf',
                            desc: 'ख तथा ग वर्गको भूकम्प प्रतिरोधी कम्प्युटर मोडेल'
                          },
                        ].map((doc, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '1.1rem',
                              background: '#ffffff',
                              borderRadius: '14px',
                              border: '1.5px dashed #cbd5e1',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.45rem',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <strong style={{ fontSize: '0.86rem', color: '#0f172a', lineHeight: 1.35 }}>{doc.title}</strong>
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  background: doc.badgeBg,
                                  color: doc.badgeColor,
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {doc.badge}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.74rem', color: '#475569' }}>{doc.cat}</span>
                            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>ℹ️ {doc.desc}</span>
                            <input
                              type="file"
                              accept={doc.accept}
                              style={{ fontSize: '0.76rem', marginTop: '0.5rem', padding: '0.3rem', border: '1px solid #e2e8f0', borderRadius: '6px', background: '#f8fafc' }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 5: Fee Preview & Submit */}
                  {applyStep === 5 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div style={{ background: '#f0fdf4', padding: '1.5rem', borderRadius: '16px', border: '1.5px solid #bbf7d0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                          <Coins size={24} color="#16a34a" />
                          <strong style={{ fontSize: '1.1rem', color: '#166534' }}>नक्सा पास दस्तुर स्वतः निर्धारण (Fee Breakdown)</strong>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>कुल निर्मित क्षेत्रफल (Built-up Area):</span>
                            <strong>{(formData.plinthAreaSqFt * formData.totalFloors).toLocaleString()} वर्गफिट</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>नक्सा पास दस्तुर दर ({formData.buildingClass.slice(0, 7)}):</span>
                            <strong>रु. {formData.buildingClass.includes('क वर्ग') ? 14 : 10} / sq.ft</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>प्रशासनिक सेवा शुल्क:</span>
                            <strong>रु. १५००</strong>
                          </div>
                          <div style={{ height: '1px', background: '#bbf7d0', margin: '6px 0' }} />
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 800, color: '#14532d' }}>
                            <span>जम्मा बुझाउनुपर्ने दस्तुर:</span>
                            <span>रु. {Math.round(formData.plinthAreaSqFt * formData.totalFloors * (formData.buildingClass.includes('क वर्ग') ? 14 : 10) + 1500).toLocaleString('ne-NP')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Guidance 2082 Application Review Summary */}
                      <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                        <strong style={{ fontSize: '0.9rem', color: '#1e1b4b', display: 'block', marginBottom: '0.75rem' }}>
                          📋 भवन निर्माण मार्गदर्शन, २०८२ प्राविधिक विवरण सारांश:
                        </strong>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem', fontSize: '0.82rem' }}>
                          <div><strong>जग्गाधनी:</strong> {formData.landOwnerName || 'उल्लेख नभएको'}</div>
                          <div><strong>दरखास्तवाला:</strong> {formData.applicantName || formData.landOwnerName} ({formData.relationshipToOwner})</div>
                          <div><strong>स्वामित्व:</strong> {formData.ownershipType} {formData.ownershipType.includes('भाडाको') ? `(${formData.leasePeriodYears} वर्ष)` : ''}</div>
                          <div><strong>स्थान:</strong> वडा नं. {formData.wardNumber}, कित्ता नं. {formData.kittaNo || '---'}</div>
                          <div><strong>CAD Version:</strong> {formData.cadVersion}</div>
                          <div><strong>स्ट्रक्चरल मोडेल:</strong> {formData.structuralModelType}</div>
                          <div><strong>संहिता मापदण्ड:</strong> NBC 105:2020</div>
                          <div><strong>डिजाइनर:</strong> {formData.designerName || 'इन्जिनियर रोस्टरबाट'}</div>
                        </div>
                      </div>

                      <div style={{ padding: '1rem', background: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe', fontSize: '0.85rem', color: '#1e40af' }}>
                        <CheckCircle size={18} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'text-bottom' }} />
                        अनलाइन दरखास्त पेश गरेपछि प्रणालीले स्वतः दर्ता नम्बर उत्पादन गर्नेछ। तपाईंले घरमै बसी यसको स्थिति ट्र्याक गर्न सक्नुहुनेछ।
                      </div>
                    </div>
                  )}

                  {/* Form Step Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', borderTop: '1.5px solid #f1f5f9', paddingTop: '1.25rem' }}>
                    <button
                      type="button"
                      disabled={applyStep === 1}
                      onClick={() => setApplyStep((p) => Math.max(1, p - 1))}
                      style={{ padding: '0.65rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: applyStep === 1 ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                    >
                      ← अघिल्लो चरण
                    </button>

                    {applyStep < 5 ? (
                      <button
                        type="button"
                        onClick={() => setApplyStep((p) => Math.min(5, p + 1))}
                        style={{ padding: '0.65rem 1.5rem', background: '#312e81', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem' }}
                      >
                        अर्को चरण →
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={applyMutation.isPending}
                        onClick={() => applyMutation.mutate(formData)}
                        style={{ padding: '0.75rem 2rem', background: '#10b981', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 800, fontSize: '0.95rem' }}
                      >
                        {applyMutation.isPending ? 'पेश हुँदैछ...' : '✓ अनलाइन दरखास्त पेश गर्नुहोस्'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
    </>
  );
};

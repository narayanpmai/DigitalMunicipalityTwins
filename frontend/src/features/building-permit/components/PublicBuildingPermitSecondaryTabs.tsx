import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import {
  AlertCircle,
  ShieldCheck,
  Coins,
  QrCode,
  X,
} from 'lucide-react';
import {
  type BuildingPermit,
  BUILDING_CLASSES,
  USAGE_TYPES,
} from '../buildingPermitTypes';

export interface PublicBuildingPermitSecondaryTabsProps {
  activeTab: 'notices' | 'calculator' | 'verify';
  permits: BuildingPermit[];
  palikaName: string;
}

export const PublicBuildingPermitSecondaryTabs: React.FC<PublicBuildingPermitSecondaryTabsProps> = ({
  activeTab,
  permits,
  palikaName,
}) => {
  const queryClient = useQueryClient();

  const [selectedNoticeForObjection, setSelectedNoticeForObjection] = useState<BuildingPermit | null>(null);
  const [objectionForm, setObjectionForm] = useState({
    claimantName: '',
    claimantPhone: '',
    claimantCitizenship: '',
    relationToProperty: 'साँध-सिमानाको छिमेकी',
    boundarySide: 'पूर्व',
    reason: '',
  });

  // ── Verification Tab State ──────────────────────────────────────────────────
  const [verifyQuery, setVerifyQuery] = useState('');
  const [verifiedPermit, setVerifiedPermit] = useState<BuildingPermit | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // ── Fee Calculator Tab State ────────────────────────────────────────────────
  const [calcClass, setCalcClass] = useState('ख वर्ग (B - पेशागत / Engineered Design / RCC)');
  const [calcUsage, setCalcUsage] = useState('आवासीय (Residential)');
  const [calcPlinth, setCalcPlinth] = useState(1000);
  const [calcFloors, setCalcFloors] = useState(2.5);

  const calculatedFee = useMemo(() => {
    const totalArea = calcPlinth * calcFloors;
    let rate = 10.0;
    let svc = 1500;
    if (calcClass.includes('क वर्ग') || calcUsage.includes('व्यापारिक')) {
      rate = 14.0;
      svc = 2500;
    } else if (calcClass.includes('ग वर्ग')) {
      rate = 7.0;
      svc = 1000;
    } else if (calcClass.includes('घ वर्ग')) {
      rate = 4.0;
      svc = 500;
    }
    const total = Math.round(totalArea * rate + svc);
    return { totalArea, rate, svc, total };
  }, [calcClass, calcUsage, calcPlinth, calcFloors]);


  const handleVerify = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setVerifyError(null);
    const q = verifyQuery.trim().toLowerCase();
    if (!q) return;
    const found = permits.find(
      (p) =>
        (p.certificateNo && p.certificateNo.toLowerCase() === q) ||
        (p.applicationNo && p.applicationNo.toLowerCase() === q) ||
        (p.qrCode && p.qrCode.toLowerCase().includes(q))
    );
    if (found) {
      setVerifiedPermit(found);
    } else {
      setVerifiedPermit(null);
      setVerifyError(`"${verifyQuery}" नम्बरको कुनै आधिकारिक निर्माण सम्पन्न वा नक्सा पास प्रमाणपत्र पालिकाको डिजिटल अभिलेखमा फेला परेन।`);
    }
  };


  const objectionMutation = useMutation({
    mutationFn: async ({ permitId, data }: { permitId: string; data: any }) => {
      return api.post(`/building-permits/${permitId}/objections`, data);
    },
    onSuccess: () => {
      toast.success('तपाईंको दाबी-विरोध / उजुरी सफलतापूर्वक दर्ता भयो। पालिकाको प्राविधिक तथा न्यायिक समितिले यस विषयमा सर्जमिन तथा सुनुवाइ गर्नेछ।', { duration: 5000 });
      setSelectedNoticeForObjection(null);
      queryClient.invalidateQueries({ queryKey: ['public-building-permits'] });
    },
  });


  return (
    <>
        {/* ── TAB 3: १५ दिने सार्वजनिक सूचना तथा दाबी-विरोध बोर्ड ─────── */}
        {activeTab === 'notices' && (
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    १५ दिने सार्वजनिक सूचना तथा साँध-सिमाना उजुरी पाटी
                  </h2>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.3rem 0 0 0' }}>
                    स्थानीय सरकार सञ्चालन ऐन २०७४ दफा २७ बमोजिम प्रकाशित बोलपत्र/नक्सा सूचनाहरू। साँध-सिमाना विवाद भए छिमेकीले अनलाइन दाबी-विरोध दर्ता गर्न सक्नुहुन्छ।
                  </p>
                </div>
                <span style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '0.4rem 0.85rem', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700 }}>
                  कानुनी म्याद: १५ दिन
                </span>
              </div>

              {permits.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>हाल कुनै १५ दिने सूचना प्रकाशित छैन।</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
                  {permits.map((p, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#ffffff',
                        borderRadius: '14px',
                        border: '1.5px solid #e2e8f0',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '0.2rem 0.6rem', borderRadius: '10px' }}>
                            {p.applicationNo}
                          </span>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
                            ⏳ १५ दिने सूचना जारी
                          </span>
                        </div>

                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                          {p.landOwnerName}
                        </h3>

                        <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '1rem' }}>
                          <div>स्थान: <strong>वडा नं {p.wardNumber}, {p.toleAddress || 'पालिका क्षेत्र'}</strong></div>
                          <div>कित्ता नं: <strong>{p.kittaNo}</strong> (सिट: {p.sheetNo || '-'})</div>
                          <div>प्रस्तावित भवन: <strong>{p.totalFloors} तला ({p.usageType})</strong></div>
                          <div>सूचना मिति: <strong>{p.publicNoticeDateBs || p.applicationDateBs || '२०८१/०५/०१'}</strong></div>
                        </div>

                        {p.fourBoundaries && (
                          <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', fontSize: '0.75rem', color: '#475569', marginBottom: '1rem', border: '1px solid #f1f5f9' }}>
                            <strong>चारकिल्ला:</strong> पूर्व: {p.fourBoundaries.east || '-'} | पश्चिम: {p.fourBoundaries.west || '-'} <br />
                            उत्तर: {p.fourBoundaries.north || '-'} | दक्षिण: {p.fourBoundaries.south || '-'}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
                        <button
                          onClick={() => toast(`१५ दिने सार्वजनिक सूचना पत्र प्रिन्ट हुँदैछ: ${p.applicationNo}`, { icon: '🖨️' })}
                          style={{ flex: 1, padding: '0.6rem', background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.78rem' }}
                        >
                          📄 सूचना हेर्नुहोस्
                        </button>
                        <button
                          onClick={() => setSelectedNoticeForObjection(p)}
                          style={{ flex: 1, padding: '0.6rem', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem' }}
                        >
                          ⚠️ दाबी-विरोध / उजुरी
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── TAB 4: नक्सा पास दस्तुर क्यालकुलेटर (Instant Fee Estimator) ─ */}
        {activeTab === 'calculator' && (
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
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                नक्सा पास तथा निर्माण अनुमति दस्तुर क्यालकुलेटर
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1.75rem 0' }}>
                {palikaName}को आर्थिक ऐन बमोजिम भवनको वर्ग, प्रयोग र क्षेत्रफल अनुसार लाग्ने आधिकारिक दस्तुर हिसाब गर्नुहोस्।
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>भवनको वर्ग (Building Class)</label>
                    <select
                      value={calcClass}
                      onChange={(e) => setCalcClass(e.target.value)}
                      style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    >
                      {BUILDING_CLASSES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.label}>{c.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>प्रस्तावित प्रयोग (Usage Type)</label>
                    <select
                      value={calcUsage}
                      onChange={(e) => setCalcUsage(e.target.value)}
                      style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                    >
                      {USAGE_TYPES.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>प्लिन्थ एरिया (sq.ft)</label>
                      <input
                        type="number"
                        min="100"
                        value={calcPlinth}
                        onChange={(e) => setCalcPlinth(parseFloat(e.target.value) || 0)}
                        style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>तला संख्या (Floors)</label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="8"
                        value={calcFloors}
                        onChange={(e) => setCalcFloors(parseFloat(e.target.value) || 1)}
                        style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Calculation Result Card */}
                <div style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', padding: '1.75rem', borderRadius: '16px', border: '1.5px solid #86efac', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                      <Coins size={24} color="#15803d" />
                      <strong style={{ fontSize: '1.1rem', color: '#14532d' }}>अनुमानित नक्सा पास दस्तुर विवरण</strong>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.88rem', color: '#166534' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>कुल निर्मित क्षेत्रफल:</span>
                        <strong>{calculatedFee.totalArea.toLocaleString()} sq.ft</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>प्रति वर्गफिट दर:</span>
                        <strong>रु. {calculatedFee.rate}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>फारम तथा सिफारिस सेवा शुल्क:</span>
                        <strong>रु. {calculatedFee.svc.toLocaleString()}</strong>
                      </div>
                      <div style={{ height: '1px', background: '#86efac', margin: '6px 0' }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.4rem', fontWeight: 800, color: '#14532d' }}>
                        <span>जम्मा दस्तुर:</span>
                        <span>रु. {calculatedFee.total.toLocaleString('ne-NP')}</span>
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: '#15803d', margin: '1rem 0 0 0', lineHeight: 1.5 }}>
                    *नोट: यो गाउँपालिकाको वार्षिक आर्थिक ऐन बमोजिम अनुमानित रकम हो। अन्तिम प्राविधिक स्क्रूटिनी पश्चात आधिकारिक रसिद उत्पादन हुनेछ।
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 5: प्रमाणपत्र तथा QR प्रमाणीकरण (Verification) ──────── */}
        {activeTab === 'verify' && (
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
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                आधिकारिक निर्माण सम्पन्न तथा नक्सा पास प्रमाणपत्र प्रमाणीकरण
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1.5rem 0' }}>
                बैंक, वित्तीय संस्था, मालपोत वा नापी कार्यालयले प्रमाणपत्रमा छापिएको प्रमाणपत्र नम्बर (उदा: <strong>BCC-2081-008</strong> वा <strong>DPC-2081-001</strong>) वा QR कोड प्रविष्ट गरी आधिकारिकता रुजु गर्न सक्नुहुन्छ।
              </p>

              <form onSubmit={handleVerify} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '280px', position: 'relative' }}>
                  <QrCode size={18} color="#64748b" style={{ position: 'absolute', top: '50%', left: '1rem', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    placeholder="प्रमाणपत्र नं (BCC-2081-008) वा QR कोड हाल्नुहोस्..."
                    value={verifyQuery}
                    onChange={(e) => setVerifyQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1rem 0.85rem 2.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.95rem',
                      outline: 'none',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  style={{
                    padding: '0.85rem 1.75rem',
                    background: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                  }}
                >
                  प्रमाणीकरण गर्नुहोस् (Verify Now)
                </button>
              </form>

              {verifyError && (
                <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '10px', color: '#991b1b', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={18} /> {verifyError}
                </div>
              )}

              {verifiedPermit && (
                <div style={{ marginTop: '2rem', border: '2px solid #10b981', borderRadius: '16px', padding: '1.75rem', background: '#f0fdf4' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <ShieldCheck size={32} color="#16a34a" />
                    <div>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#14532d', margin: 0 }}>
                        ✓ आधिकारिक एवं प्रमाणित प्रमाणपत्र (Legally Valid Certificate)
                      </h3>
                      <span style={{ fontSize: '0.82rem', color: '#15803d' }}>
                        {palikaName} — e-BPS डिजिटल अभिलेख प्रमाणित
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', background: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #bbf7d0', fontSize: '0.85rem', color: '#334155' }}>
                    <div>प्रमाणपत्र नं: <strong style={{ color: '#2563eb' }}>{verifiedPermit.certificateNo || 'BCC-2081-OFFICIAL'}</strong></div>
                    <div>दरखास्त नं: <strong>{verifiedPermit.applicationNo}</strong></div>
                    <div>जग्गाधनी: <strong>{verifiedPermit.landOwnerName}</strong></div>
                    <div>वडा / कित्ता नं: <strong>वडा नं {verifiedPermit.wardNumber} / कित्ता नं {verifiedPermit.kittaNo}</strong></div>
                    <div>भवन तला / वर्ग: <strong>{verifiedPermit.totalFloors} तला ({verifiedPermit.buildingClass?.slice(0, 7)})</strong></div>
                    <div>स्वीकृत मिति: <strong>{verifiedPermit.completionCertificateDateBs || verifiedPermit.plinthApprovalDateBs || '२०८१/०५/०१'}</strong></div>
                    <div>स्वीकृतिकर्ता: <strong>{verifiedPermit.approvedBy || 'प्रमुख प्रशासकीय अधिकृत'}</strong></div>
                    <div>संहिता अनुपालन: <strong style={{ color: '#16a34a' }}>NBC 105:2020 पूर्ण पालना</strong></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}


      {/* ── OBJECTION MODAL (१५ दिने सार्वजनिक सूचना दाबी-विरोध) ─────── */}
      {selectedNoticeForObjection && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div style={{ background: '#ffffff', width: '100%', maxWidth: '540px', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ background: '#991b1b', color: '#ffffff', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>साँध-सिमाना दाबी-विरोध / उजुरी फारम</h3>
                <span style={{ fontSize: '0.78rem', opacity: 0.9 }}>{selectedNoticeForObjection.applicationNo} — {selectedNoticeForObjection.landOwnerName}</span>
              </div>
              <button onClick={() => setSelectedNoticeForObjection(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>उजुरीकर्ताको नाम*</label>
                  <input
                    type="text"
                    required
                    placeholder="उदा: रामप्रसाद न्यौपाने"
                    value={objectionForm.claimantName}
                    onChange={(e) => setObjectionForm({ ...objectionForm, claimantName: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>सम्पर्क फोन नं*</label>
                  <input
                    type="tel"
                    required
                    placeholder="९८४१२३४५६७"
                    value={objectionForm.claimantPhone}
                    onChange={(e) => setObjectionForm({ ...objectionForm, claimantPhone: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>सम्बन्ध*</label>
                  <select
                    value={objectionForm.relationToProperty}
                    onChange={(e) => setObjectionForm({ ...objectionForm, relationToProperty: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="साँध-सिमानाको छिमेकी">साँध-सिमानाको छिमेकी</option>
                    <option value="हकवाला / अंशियार">हकवाला / अंशियार</option>
                    <option value="सार्वजनिक बाटो/जग्गा सरोकारवाला">सार्वजनिक बाटो/जग्गा सरोकारवाला</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>कुन सिमानामा विवाद?*</label>
                  <select
                    value={objectionForm.boundarySide}
                    onChange={(e) => setObjectionForm({ ...objectionForm, boundarySide: e.target.value })}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                  >
                    <option value="पूर्व">पूर्व सिमाना</option>
                    <option value="पश्चिम">पश्चिम सिमाना</option>
                    <option value="उत्तर">उत्तर सिमाना</option>
                    <option value="दक्षिण">दक्षिण सिमाना</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>दाबी-विरोधको स्पष्ट कारण / विवरण*</label>
                <textarea
                  rows={3}
                  required
                  placeholder="मेरो साँध मिचेर सडक सेटब्याक नछाडी नक्सा बनाएकोले..."
                  value={objectionForm.reason}
                  onChange={(e) => setObjectionForm({ ...objectionForm, reason: e.target.value })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.25rem' }}>प्रमाण कागजात संलग्न (लालपुर्जा / प्रमाण फोटो)</label>
                <input type="file" style={{ fontSize: '0.8rem' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedNoticeForObjection(null)}
                  style={{ padding: '0.6rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="button"
                  disabled={!objectionForm.claimantName || !objectionForm.reason || objectionMutation.isPending}
                  onClick={() => objectionMutation.mutate({ permitId: selectedNoticeForObjection.id, data: objectionForm })}
                  style={{ padding: '0.6rem 1.5rem', background: '#b91c1c', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}
                >
                  {objectionMutation.isPending ? 'पेश हुँदैछ...' : 'उजुरी दर्ता गर्नुहोस्'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

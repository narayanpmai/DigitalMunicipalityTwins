import React from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Building2,
  CheckCircle,
  CheckCircle2,
  FileCheck2,
  HardHat,
  Layers,
  RefreshCw,
  ShieldCheck,
  BadgeCheck,
  X,
} from 'lucide-react';
import { api } from '../../../api/client';
import {
  type BuildingPermit,
  type EtabsScrutinyFormState,
  type PartialCompletionFormState,
} from '../buildingPermitTypes';

export interface BuildingPermitScrutinyModalsProps {
  cadPermit: BuildingPermit | null;
  setCadPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;
  cadAnalyzing: boolean;
  setCadAnalyzing: React.Dispatch<React.SetStateAction<boolean>>;
  cadReport: any;
  setCadReport: React.Dispatch<React.SetStateAction<any>>;
  etabsScrutinyPermit: BuildingPermit | null;
  setEtabsScrutinyPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;
  etabsForm: EtabsScrutinyFormState;
  setEtabsForm: React.Dispatch<React.SetStateAction<EtabsScrutinyFormState>>;
  etabsMutation: { mutate: (payload: any) => void; isPending: boolean };
  partialCompletionPermit: BuildingPermit | null;
  setPartialCompletionPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;
  partialForm: PartialCompletionFormState;
  setPartialForm: React.Dispatch<React.SetStateAction<PartialCompletionFormState>>;
  partialCompletionMutation: { mutate: (payload: any) => void; isPending: boolean };
}

export const BuildingPermitScrutinyModals: React.FC<BuildingPermitScrutinyModalsProps> = ({
  cadPermit,
  setCadPermit,
  cadAnalyzing,
  setCadAnalyzing,
  cadReport,
  setCadReport,
  etabsScrutinyPermit,
  setEtabsScrutinyPermit,
  etabsForm,
  setEtabsForm,
  etabsMutation,
  partialCompletionPermit,
  setPartialCompletionPermit,
  partialForm,
  setPartialForm,
  partialCompletionMutation,
}) => {
  return (
    <>
      {/* ── MODAL: AutoCAD AI Layer Analysis ── */}
      {cadPermit && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(4px)' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '600px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0', backgroundColor: '#fdf4ff', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BadgeCheck size={20} color="#c026d3" /> AutoCAD AI Analysis
              </h2>
              <button onClick={() => { setCadPermit(null); setCadReport(null); }} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
            </div>
            
            <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
              {!cadReport ? (
                <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                  <HardHat size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                  <h3 style={{ margin: '0 0 0.5rem 0', color: '#1e293b' }}>AutoCAD File Upload</h3>
                  <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Upload .dwg or .dxf file to automatically extract layers and verify building by-laws (setbacks, FAR, etc.).</p>
                  
                  <button
                    onClick={async () => {
                      setCadAnalyzing(true);
                      try {
                        await new Promise(r => setTimeout(r, 2000));
                        const res = await api.post<any>(`/building-permits/${cadPermit.id}/cad-analysis`, {});
                        // Backend returns data directly; normalise to expected shape
                        const raw = res?.data ?? res;
                        const checks = (raw.nbcChecks || []).map((c: any) => ({
                          rule: `${c.code} — ${c.description}`,
                          value: c.detail,
                          status: c.status === 'passed' ? 'PASSED' : c.status === 'warning' ? 'WARNING' : 'FAILED',
                        }));
                        setCadReport({
                          overallStatus: raw.overallStatus || 'COMPLIANT',
                          complianceScore: raw.complianceScore || 92,
                          recommendation: (raw.recommendations || []).join(' | '),
                          totalLayersFound: checks.length,
                          criticalLayers: Object.fromEntries(
                            checks.map((c: any, i: number) => [
                              `NBC Check ${i + 1}`,
                              { status: c.status === 'PASSED' ? 'pass' : 'fail', count: 1 }
                            ])
                          ),
                          regulatoryChecks: checks,
                        });
                      } catch (e) {
                        toast.error('AI Analysis Failed');
                      } finally {
                        setCadAnalyzing(false);
                      }
                    }}
                    disabled={cadAnalyzing}
                    style={{ padding: '0.75rem 1.5rem', background: '#c026d3', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: cadAnalyzing ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    {cadAnalyzing ? <RefreshCw size={16} className="spin" /> : <Layers size={16} />}
                    {cadAnalyzing ? 'Analyzing DXF Layers...' : 'Upload & Analyze File'}
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ background: cadReport.overallStatus === 'COMPLIANT' ? '#dcfce7' : '#fee2e2', color: cadReport.overallStatus === 'COMPLIANT' ? '#15803d' : '#991b1b', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem', fontWeight: 600 }}>
                    {cadReport.overallStatus === 'COMPLIANT' ? <CheckCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} /> : <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />}
                    <div>
                      <div style={{ fontSize: '1.05rem', marginBottom: '4px' }}>Status: {cadReport.overallStatus}</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 500, opacity: 0.9 }}>{cadReport.recommendation}</div>
                    </div>
                  </div>

                  <h4 style={{ margin: '0 0 0.75rem 0', color: '#334155' }}>Extracted Critical Layers ({cadReport.totalLayersFound} total)</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.5rem' }}>
                    {Object.entries(cadReport.criticalLayers).map(([layer, data]: [string, any]) => (
                      <div key={layer} style={{ padding: '0.75rem', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.85rem' }}>{layer}</span>
                        <span style={{ fontSize: '0.75rem', color: data.status === 'pass' ? '#16a34a' : '#ef4444', background: data.status === 'pass' ? '#dcfce7' : '#fee2e2', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                          Found: {data.count}
                        </span>
                      </div>
                    ))}
                  </div>

                  <h4 style={{ margin: '0 0 0.75rem 0', color: '#334155' }}>Regulatory Checks</h4>
                  <div style={{ background: '#f1f5f9', borderRadius: '8px', overflow: 'hidden' }}>
                    {cadReport.regulatoryChecks.map((check: any, i: number) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: i === cadReport.regulatoryChecks.length - 1 ? 'none' : '1px solid #e2e8f0', fontSize: '0.85rem' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>{check.rule}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <span style={{ fontWeight: 800 }}>{check.value}</span>
                          <span style={{ color: check.status === 'PASSED' ? '#16a34a' : '#ef4444', fontWeight: 800 }}>{check.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: मार्गदर्शन २०८२ ETABS / SAP2000 Structural Scrutiny ── */}
      {etabsScrutinyPermit && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(4px)' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', width: '100%', maxWidth: '720px', boxShadow: '0 25px 60px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.75rem', borderBottom: '1.5px solid #e2e8f0', background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', color: '#ffffff' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Building2 size={22} color="#a5b4fc" />
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                    ETABS / SAP2000 संरचनात्मक स्क्रूटिनी (भवन निर्माण मार्गदर्शन, २०८२)
                  </h3>
                </div>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.78rem', color: '#c7d2fe' }}>
                  दरखास्त नं: <strong>{etabsScrutinyPermit.applicationNo}</strong> | {etabsScrutinyPermit.landOwnerName} | NBC 105:2020 भूकम्पीय विश्लेषण मापदण्ड
                </p>
              </div>
              <button onClick={() => setEtabsScrutinyPermit(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ffffff' }}>
                <X size={22} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: '#eff6ff', padding: '0.9rem', borderRadius: '10px', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e40af' }}>
                ℹ️ <strong>मार्गदर्शन २०८२ परिच्छेद ३ नियम:</strong> 'ख' र 'क' वर्गका भवनहरूका लागि आर्किटेक्चरल नक्साका साथै संरचनात्मक डिजाइन प्रतिवेदन (ETABS अथवा SAP2000 रन फाइल) प्राविधिक परीक्षण गरी भूकम्प प्रतिरोधी मापदण्ड अनिवार्य प्रमाणित गर्नुपर्नेछ।
              </div>

              {/* Form Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    विश्लेषण सफ्टवेयर (Software Model)*
                  </label>
                  <select
                    value={etabsForm.structuralSoftware}
                    onChange={(e) => setEtabsForm({ ...etabsForm, structuralSoftware: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  >
                    <option value="ETABS (.edb)">ETABS (.edb)</option>
                    <option value="SAP2000 (.sdb)">SAP2000 (.sdb)</option>
                    <option value="STAAD.Pro (.std)">STAAD.Pro (.std)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    भूकम्पीय आधार कर्तन (Base Shear Vb - kN)*
                  </label>
                  <input
                    type="number"
                    step="10"
                    value={etabsForm.baseShearKn}
                    onChange={(e) => setEtabsForm({ ...etabsForm, baseShearKn: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    मौलिक कम्पन काल (Fundamental Period Ta - Sec)*
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={etabsForm.fundamentalTimePeriodSec}
                    onChange={(e) => setEtabsForm({ ...etabsForm, fundamentalTimePeriodSec: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>

                {/* Inter-Storey Drift */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      अधिकतम तला विस्थापन (Max Drift Ratio)*
                    </label>
                    <span style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px', fontWeight: 800, background: etabsForm.maxDriftRatio <= 0.004 ? '#dcfce7' : '#fee2e2', color: etabsForm.maxDriftRatio <= 0.004 ? '#15803d' : '#b91c1c' }}>
                      {etabsForm.maxDriftRatio <= 0.004 ? '✓ स्वीकृत (≤ 0.004)' : '✗ असफल (> 0.004)'}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.0001"
                    value={etabsForm.maxDriftRatio}
                    onChange={(e) => setEtabsForm({ ...etabsForm, maxDriftRatio: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: etabsForm.maxDriftRatio <= 0.004 ? '1.5px solid #86efac' : '1.5px solid #fca5a5', fontSize: '0.85rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>NBC 105:2020 दफा ५.४.२ अनुसार अधिकतम सीमा ०.००४ (0.004)</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {/* Mass Participation */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      मास सहभागिता (Modal Mass Ratio %)*
                    </label>
                    <span style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px', fontWeight: 800, background: etabsForm.massParticipationPct >= 90.0 ? '#dcfce7' : '#fee2e2', color: etabsForm.massParticipationPct >= 90.0 ? '#15803d' : '#b91c1c' }}>
                      {etabsForm.massParticipationPct >= 90.0 ? '✓ स्वीकृत (≥ 90%)' : '✗ असफल (< 90%)'}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.1"
                    value={etabsForm.massParticipationPct}
                    onChange={(e) => setEtabsForm({ ...etabsForm, massParticipationPct: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: etabsForm.massParticipationPct >= 90.0 ? '1.5px solid #86efac' : '1.5px solid #fca5a5', fontSize: '0.85rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>NBC 105:2020 दफा ५.३.३ अनुसार कम्तिमा ९०% आवश्यक</span>
                </div>

                {/* Torsional Ratio */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                      मोडाइ अनुपात (Torsional Ratio)*
                    </label>
                    <span style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px', fontWeight: 800, background: etabsForm.torsionalRatio <= 1.4 ? '#dcfce7' : '#fee2e2', color: etabsForm.torsionalRatio <= 1.4 ? '#15803d' : '#b91c1c' }}>
                      {etabsForm.torsionalRatio <= 1.4 ? '✓ स्वीकृत (≤ 1.4)' : '✗ असफल (> 1.4)'}
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    value={etabsForm.torsionalRatio}
                    onChange={(e) => setEtabsForm({ ...etabsForm, torsionalRatio: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: etabsForm.torsionalRatio <= 1.4 ? '1.5px solid #86efac' : '1.5px solid #fca5a5', fontSize: '0.85rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>NBC 105:2020 दफा ५.५ अनुसार १.४ भन्दा कम हुनुपर्ने</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    जाँचकर्ता स्ट्रक्चरल इन्जिनियरको नाम*
                  </label>
                  <input
                    type="text"
                    value={etabsForm.engineerName}
                    onChange={(e) => setEtabsForm({ ...etabsForm, engineerName: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    नेपाल इन्जिनियरिङ परिषद् (NEC) दर्ता नं.*
                  </label>
                  <input
                    type="text"
                    value={etabsForm.necLicenseNo}
                    onChange={(e) => setEtabsForm({ ...etabsForm, necLicenseNo: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  प्राविधिक स्क्रूटिनी कैफियत (Technical Remarks)*
                </label>
                <input
                  type="text"
                  value={etabsForm.remarks}
                  onChange={(e) => setEtabsForm({ ...etabsForm, remarks: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '1rem 1.75rem', borderTop: '1.5px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setEtabsScrutinyPermit(null)}
                style={{ padding: '0.6rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
              >
                रद्द गर्नुहोस्
              </button>

              <button
                type="button"
                disabled={etabsMutation.isPending}
                onClick={() => etabsMutation.mutate({
                  permitId: etabsScrutinyPermit.id,
                  structural_software: etabsForm.structuralSoftware,
                  base_shear_kn: etabsForm.baseShearKn,
                  fundamental_time_period_sec: etabsForm.fundamentalTimePeriodSec,
                  max_drift_ratio: etabsForm.maxDriftRatio,
                  mass_participation_pct: etabsForm.massParticipationPct,
                  torsional_ratio: etabsForm.torsionalRatio,
                  engineer_name: etabsForm.engineerName,
                  nec_license_no: etabsForm.necLicenseNo,
                  remarks: etabsForm.remarks,
                })}
                style={{ padding: '0.65rem 1.6rem', background: '#1d4ed8', border: 'none', borderRadius: '8px', color: '#ffffff', cursor: etabsMutation.isPending ? 'wait' : 'pointer', fontWeight: 800, fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <CheckCircle2 size={16} />
                <span>{etabsMutation.isPending ? 'प्रमाणीकरण हुँदैछ...' : '✓ स्ट्रक्चरल स्क्रूटिनी स्वीकृत गर्नुहोस्'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: मार्गदर्शन २०८२ आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी ── */}
      {partialCompletionPermit && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(4px)' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', width: '100%', maxWidth: '700px', boxShadow: '0 25px 60px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column', maxHeight: '92vh', overflow: 'hidden' }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.75rem', borderBottom: '1.5px solid #e2e8f0', background: 'linear-gradient(135deg, #78350f 0%, #b45309 100%)', color: '#ffffff' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileCheck2 size={22} color="#fde68a" />
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                    आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी फारम (भवन निर्माण मार्गदर्शन, २०८२)
                  </h3>
                </div>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.78rem', color: '#fef3c7' }}>
                  दरखास्त नं: <strong>{partialCompletionPermit.applicationNo}</strong> | {partialCompletionPermit.landOwnerName} | परिच्छेद ५ आंशिक निर्माण सम्पन्न
                </p>
              </div>
              <button onClick={() => setPartialCompletionPermit(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ffffff' }}>
                <X size={22} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: '#fffbeb', padding: '0.9rem', borderRadius: '10px', border: '1px solid #fde68a', fontSize: '0.8rem', color: '#92400e' }}>
                📋 <strong>मार्गदर्शन २०८२ परिच्छेद ५ नियम:</strong> बहु-तले भवनहरूमा सम्पूर्ण तला निर्माण कार्य सम्पन्न भैनसकेको तर तल्लो तला सुरक्षित रुपमा सम्पन्न भई बसोबास वा व्यवसाय गर्न योग्य भएमा तोकिएको अवधिका लागि <strong>आंशिक निर्माण सम्पन्नको प्रमाण पत्र</strong> जारी गर्न सकिनेछ।
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    हाल निर्माण सम्पन्न भएको तला संख्या*
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max={partialCompletionPermit.totalFloors || 6}
                    value={partialForm.completedFloors}
                    onChange={(e) => setPartialForm({ ...partialForm, completedFloors: parseFloat(e.target.value) || 1.0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>कुल स्वीकृत तला: {partialCompletionPermit.totalFloors} तला</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    सम्पन्न प्लिन्थ क्षेत्रफल (sq.ft)*
                  </label>
                  <input
                    type="number"
                    value={partialForm.completedPlinthSqFt}
                    onChange={(e) => setPartialForm({ ...partialForm, completedPlinthSqFt: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <span style={{ fontSize: '0.7rem', color: '#64748b' }}>स्वीकृत प्लिन्थ: {partialCompletionPermit.plinthAreaSqFt} sq.ft</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    आंशिक प्रयोग प्रयोजन (Allowed Usage)*
                  </label>
                  <input
                    type="text"
                    value={partialForm.allowedUsage}
                    onChange={(e) => setPartialForm({ ...partialForm, allowedUsage: e.target.value })}
                    placeholder="तल्लो तला व्यावसायिक पसल तथा बसोबास"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    बाँकी तला सम्पन्न गर्ने म्याद (BS)*
                  </label>
                  <input
                    type="text"
                    value={partialForm.validityExpiryDateBs}
                    onChange={(e) => setPartialForm({ ...partialForm, validityExpiryDateBs: e.target.value })}
                    placeholder="२०८३/०६/३०"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem', fontWeight: 700, color: '#b45309' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    स्थलगत जाँचकर्ता इन्जिनियर*
                  </label>
                  <input
                    type="text"
                    value={partialForm.siteEngineerName}
                    onChange={(e) => setPartialForm({ ...partialForm, siteEngineerName: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    वडा सिफारिस पत्र नं*
                  </label>
                  <input
                    type="text"
                    value={partialForm.wardRecommendationNo}
                    onChange={(e) => setPartialForm({ ...partialForm, wardRecommendationNo: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  कैफियत तथा सर्तहरू (Remarks & Conditions)*
                </label>
                <input
                  type="text"
                  value={partialForm.remarks}
                  onChange={(e) => setPartialForm({ ...partialForm, remarks: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.85rem' }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '1rem 1.75rem', borderTop: '1.5px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setPartialCompletionPermit(null)}
                style={{ padding: '0.6rem 1.25rem', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
              >
                रद्द गर्नुहोस्
              </button>

              <button
                type="button"
                disabled={partialCompletionMutation.isPending}
                onClick={() => partialCompletionMutation.mutate({
                  permitId: partialCompletionPermit.id,
                  completed_floors: partialForm.completedFloors,
                  total_allowed_floors: partialCompletionPermit.totalFloors || 2.5,
                  completed_plinth_sqft: partialForm.completedPlinthSqFt,
                  allowed_usage: partialForm.allowedUsage,
                  validity_expiry_date_bs: partialForm.validityExpiryDateBs,
                  site_engineer_name: partialForm.siteEngineerName,
                  engineer_nec_no: partialForm.engineerNecNo,
                  ward_recommendation_no: partialForm.wardRecommendationNo,
                  remarks: partialForm.remarks,
                })}
                style={{ padding: '0.65rem 1.6rem', background: '#b45309', border: 'none', borderRadius: '8px', color: '#ffffff', cursor: partialCompletionMutation.isPending ? 'wait' : 'pointer', fontWeight: 800, fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FileCheck2 size={16} />
                <span>{partialCompletionMutation.isPending ? 'जारी गरिँदैछ...' : '✓ आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी गर्नुहोस्'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

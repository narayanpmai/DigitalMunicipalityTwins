import React from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Building2,
  CheckCircle,
  Coins,
  CreditCard,
  Eye,
  FileCheck,
  FileText,
  HardHat,
  Layers,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { type useLetterheadConfig } from '../../../components/common/CentralLetterhead';
import { usePrompt } from '../../../components/common/ConfirmDialog';
import {
  WORKFLOW_STAGES,
  type BuildingPermit,
  type BuildingPermitApplyFormState,
  type EtabsScrutinyFormState,
  type PartialCompletionFormState,
} from '../buildingPermitTypes';
import { BuildingPermitApplyModal } from './BuildingPermitApplyModal';
import { BuildingPermitPrintModal } from './BuildingPermitPrintModal';
import { BuildingPermitScrutinyModals } from './BuildingPermitScrutinyModals';

export type BuildingPermitPrintableDoc = {
  permit: BuildingPermit;
  type:
    | 'dpc'
    | 'superstructure'
    | 'permanent'
    | 'partial_completion'
    | 'completion'
    | 'receipt'
    | 'notice'
    | 'sarjamin'
    | 'storey_addition';
};

export interface BuildingPermitModalsProps {
  lh: ReturnType<typeof useLetterheadConfig>;
  getStageIndex: (statusStr: string) => number;
  liveCalculatedFee: { built: number; rate: number; svc: number; total: number };
  gpsDetecting: boolean;
  gpsAccuracy: string | null;
  handleDetectGPS: () => void;

  showApplyModal: boolean;
  setShowApplyModal: React.Dispatch<React.SetStateAction<boolean>>;
  currentStep: number;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  formData: BuildingPermitApplyFormState;
  setFormData: React.Dispatch<React.SetStateAction<BuildingPermitApplyFormState>>;
  createMutation: { mutate: (data: any) => void; isPending: boolean };

  inspectingPermit: BuildingPermit | null;
  setInspectingPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;
  advanceMutation: {
    mutate: (args: { id: string; nextStatus: string; officerName?: string; technicalReport?: string }) => void;
    isPending: boolean;
  };

  viewingPermit: BuildingPermit | null;
  setViewingPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;

  reviewingDocsPermit: BuildingPermit | null;
  setReviewingDocsPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;
  docStatusMutation: {
    mutate: (args: { permitId: string; docId: string; status: string; remarks?: string }) => void;
    isPending: boolean;
  };

  reviewingObjectionsPermit: BuildingPermit | null;
  setReviewingObjectionsPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;

  printableDoc: BuildingPermitPrintableDoc | null;
  setPrintableDoc: React.Dispatch<React.SetStateAction<BuildingPermitPrintableDoc | null>>;

  payingPermit: BuildingPermit | null;
  setPayingPermit: React.Dispatch<React.SetStateAction<BuildingPermit | null>>;
  paymentMutation: {
    mutate: (args: { permitId: string; gateway: string; transactionId: string }) => void;
    isPending: boolean;
  };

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

/**
 * Lazy-loaded modals for BuildingPermitPage (5-Step Apply Wizard, Site Inspection,
 * Details, Document Scrutiny, Objections, Printable Official Certificates,
 * Payment Gateway, AutoCAD AI, ETABS Scrutiny, and Partial Completion Certificate).
 */
export const BuildingPermitModals: React.FC<BuildingPermitModalsProps> = ({
  lh,
  getStageIndex,
  liveCalculatedFee,
  gpsDetecting,
  gpsAccuracy,
  handleDetectGPS,
  showApplyModal,
  setShowApplyModal,
  currentStep,
  setCurrentStep,
  formData,
  setFormData,
  createMutation,
  inspectingPermit,
  setInspectingPermit,
  advanceMutation,
  viewingPermit,
  setViewingPermit,
  reviewingDocsPermit,
  setReviewingDocsPermit,
  docStatusMutation,
  reviewingObjectionsPermit,
  setReviewingObjectionsPermit,
  printableDoc,
  setPrintableDoc,
  payingPermit,
  setPayingPermit,
  paymentMutation,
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
  const { promptText, promptModal } = usePrompt();
  return (
    <>
      {/* ── MODAL: प्राविधिक नापजाँच एवं निरीक्षण Drawer ────────────────── */}
      {inspectingPermit && (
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
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              padding: '1.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 800 }}>प्राविधिक जाँच प्रतिवेदन</span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                  {inspectingPermit.applicationNo} — {inspectingPermit.landOwnerName}
                </h3>
              </div>
              <button onClick={() => setInspectingPermit(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={22} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.85rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.9rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>वडा नं: <strong>{inspectingPermit.wardNumber}</strong></div>
                  <div>कित्ता नं: <strong>{inspectingPermit.kittaNo}</strong></div>
                  <div>भवन वर्ग: <strong>{inspectingPermit.buildingClass || 'ख वर्ग'}</strong></div>
                  <div>तला: <strong>{inspectingPermit.totalFloors}</strong></div>
                  <div>सडक चौडाइ: <strong>{inspectingPermit.roadWidthFt || 20} फिट</strong></div>
                  <div>अगाडि सेटब्याक: <strong>{inspectingPermit.setbackFrontFt || 5} फिट</strong></div>
                </div>
              </div>

              {/* Technical Inspection Checklist */}
              <div>
                <strong style={{ fontSize: '0.9rem', color: '#1e293b', display: 'block', marginBottom: '0.5rem' }}>
                  स्थलगत प्राविधिक जाँच चेकलिस्ट (NBC 105:2020 Compliance Checklist)
                </strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {[
                    'सडक केन्द्रबाट तोकिएको न्यूनतम ५ फिट सेटब्याक कायम गरिएको छ।',
                    'दायाँ, बायाँ तथा पछाडि ३ फिट खुला सिमाना छाडिएको छ।',
                    'प्लिन्थ लेभल सडक सतहभन्दा कम्तिमा १.५ फिट माथि उठाइएको छ।',
                    'जगको गहिराइ, कङ्क्रिटिङ ग्रेड र डण्डी (Rebar) साइज नक्सा बमोजिम छ।',
                    'सेप्टिक ट्याङ्क र सोक पिट सिमानाबाट कम्तिमा १० फिट दूरीमा छ।',
                    'भूकम्प प्रतिरोधी टाई-बिम र ब्यान्ड (Sill/Lintel Band) पूर्ण पालना भएको।',
                  ].map((check, i) => (
                    <label
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '0.45rem 0.65rem',
                        background: '#f8fafc',
                        borderRadius: '6px',
                        border: '1px solid #e2e8f0',
                        cursor: 'pointer',
                      }}
                    >
                      <input type="checkbox" defaultChecked />
                      <span style={{ fontSize: '0.8rem', color: '#334155' }}>{check}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                  स्थलगत प्राविधिक प्रतिवेदन / कैफियत
                </label>
                <textarea
                  rows={3}
                  defaultValue={inspectingPermit.technicalReport || 'स्थलगत प्राविधिक नापजाँच सम्पन्न। मापदण्ड अनुसार निर्माण भएको प्रमाणित।'}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              {/* Action Buttons to Advance Stage */}
              <div style={{ borderTop: '1.5px solid #e2e8f0', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  हालको अवस्था: <strong>{inspectingPermit.status}</strong>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {inspectingPermit.status !== 'भवन निर्माण सम्पन्न प्रमाणपत्र जारी' && (
                    <button
                      onClick={() => {
                        const curIdx = getStageIndex(inspectingPermit.status);
                        const nextStage = WORKFLOW_STAGES[curIdx + 1] || WORKFLOW_STAGES[WORKFLOW_STAGES.length - 1];
                        advanceMutation.mutate({
                          id: inspectingPermit.id,
                          nextStatus: nextStage,
                          officerName: 'इ. सन्तोष खड्का (पालिका इन्जिनियर)',
                        });
                      }}
                      style={{
                        padding: '0.6rem 1.25rem',
                        background: '#10b981',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <span>अर्को चरणमा स्वीकृत गर्नुहोस् →</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: View Full Details ──────────────────────────────── */}
      {viewingPermit && (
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
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              padding: '1.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: '#4338ca', fontWeight: 800 }}>e-BPS फाइल विवरण</span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                  {viewingPermit.applicationNo} — {viewingPermit.landOwnerName}
                </h3>
              </div>
              <button onClick={() => setViewingPermit(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={22} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div>जग्गाधनी: <strong>{viewingPermit.landOwnerName}</strong></div>
                <div>सम्पर्क: <strong>{viewingPermit.applicantPhone || '-'}</strong></div>
                <div>वडा नं: <strong>{viewingPermit.wardNumber}</strong></div>
                <div>टोल: <strong>{viewingPermit.toleAddress || '-'}</strong></div>
                <div>नापी सिट नं: <strong>{viewingPermit.sheetNo || '-'}</strong></div>
                <div>कित्ता नं: <strong style={{ color: '#0284c7' }}>{viewingPermit.kittaNo}</strong></div>
                <div>क्षेत्रफल: <strong>{viewingPermit.landAreaRopani || viewingPermit.landArea}</strong></div>
                <div>भवन वर्ग: <strong>{viewingPermit.buildingClass || 'ख वर्ग'}</strong></div>
                <div>संरचना प्रकार: <strong>{viewingPermit.structureType}</strong></div>
                <div>तला / उचाइ: <strong>{viewingPermit.totalFloors} तला</strong></div>
                <div>प्लिन्थ क्षेत्रफल: <strong>{viewingPermit.plinthAreaSqFt} sq.ft</strong></div>
                <div>कुल निर्मित: <strong>{viewingPermit.totalBuiltAreaSqFt} sq.ft</strong></div>
                <div>नक्सा दस्तुर: <strong style={{ color: '#15803d' }}>रु. {viewingPermit.permitFee?.toLocaleString()}</strong></div>
                <div>रसिद नं: <strong>{viewingPermit.receiptNo}</strong></div>
                <div>डिजाइनर: <strong>{viewingPermit.designerName || '-'}</strong></div>
                <div>NEC नं: <strong>{viewingPermit.necLicenseNo || '-'}</strong></div>
              </div>

              {viewingPermit.fourBoundaries && (
                <div style={{ background: '#f1f5f9', padding: '0.9rem', borderRadius: '10px' }}>
                  <strong style={{ fontSize: '0.82rem', color: '#334155', display: 'block', marginBottom: '4px' }}>चारकिल्ला विवरण:</strong>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    पूर्व: {viewingPermit.fourBoundaries.east || '-'} | पश्चिम: {viewingPermit.fourBoundaries.west || '-'} <br />
                    उत्तर: {viewingPermit.fourBoundaries.north || '-'} | दक्षिण: {viewingPermit.fourBoundaries.south || '-'}
                  </div>
                </div>
              )}

              {viewingPermit.technicalReport && (
                <div style={{ background: '#eff6ff', padding: '0.9rem', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                  <strong style={{ fontSize: '0.82rem', color: '#1e40af', display: 'block', marginBottom: '4px' }}>प्राविधिक प्रतिवेदन:</strong>
                  <div style={{ fontSize: '0.82rem', color: '#1e3a8a' }}>{viewingPermit.technicalReport}</div>
                </div>
              )}

              {/* NBC 105:2020 Auto-Scrutiny Card */}
              <div style={{ background: '#f0fdfa', padding: '1rem', borderRadius: '12px', border: '1.5px solid #99f6e4' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  <ShieldCheck size={18} color="#0f766e" />
                  <strong style={{ fontSize: '0.88rem', color: '#115e59' }}>भवन संहिता (NBC 105:2020) अटो-स्क्रूटिनी विश्लेषण प्रतिवेदन</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.78rem' }}>
                  <div style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', background: viewingPermit.roadWidthFt && viewingPermit.roadWidthFt >= 14 ? '#dcfce7' : '#fee2e2', color: viewingPermit.roadWidthFt && viewingPermit.roadWidthFt >= 14 ? '#15803d' : '#b91c1c' }}>
                    {viewingPermit.roadWidthFt && viewingPermit.roadWidthFt >= 14 ? '✓' : '✗'} सडक चौडाइ: {viewingPermit.roadWidthFt || 20} ft (न्यूनतम १४ ft)
                  </div>
                  <div style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', background: viewingPermit.setbackFrontFt && viewingPermit.setbackFrontFt >= 5 ? '#dcfce7' : '#fee2e2', color: viewingPermit.setbackFrontFt && viewingPermit.setbackFrontFt >= 5 ? '#15803d' : '#b91c1c' }}>
                    {viewingPermit.setbackFrontFt && viewingPermit.setbackFrontFt >= 5 ? '✓' : '✗'} अगाडि सेटब्याक: {viewingPermit.setbackFrontFt || 5} ft (न्यूनतम ५ ft)
                  </div>
                  <div style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', background: viewingPermit.setbackRearFt && viewingPermit.setbackRearFt >= 3 ? '#dcfce7' : '#fee2e2', color: viewingPermit.setbackRearFt && viewingPermit.setbackRearFt >= 3 ? '#15803d' : '#b91c1c' }}>
                    {viewingPermit.setbackRearFt && viewingPermit.setbackRearFt >= 3 ? '✓' : '✗'} पछाडि सेटब्याक: {viewingPermit.setbackRearFt || 3} ft (न्यूनतम ३ ft)
                  </div>
                  <div style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', background: viewingPermit.groundCoveragePct && viewingPermit.groundCoveragePct <= 60 ? '#dcfce7' : '#fee2e2', color: viewingPermit.groundCoveragePct && viewingPermit.groundCoveragePct <= 60 ? '#15803d' : '#b91c1c' }}>
                    {viewingPermit.groundCoveragePct && viewingPermit.groundCoveragePct <= 60 ? '✓' : '✗'} कभरेज: {viewingPermit.groundCoveragePct || 55}% (अधिकतम ६०%)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: डिजिटल ड्रइङ तथा कागजात स्क्रूटिनी रिपोजिटोरी ───── */}
      {reviewingDocsPermit && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1.25rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '780px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: '#6d28d9', fontWeight: 800 }}>ई-नक्सा डिजिटल ड्रइङ तथा कागजात रिपोजिटोरी</span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                  {reviewingDocsPermit.applicationNo} — {reviewingDocsPermit.landOwnerName}
                </h3>
              </div>
              <button onClick={() => setReviewingDocsPermit(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={22} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {(reviewingDocsPermit.documents && reviewingDocsPermit.documents.length > 0
                ? reviewingDocsPermit.documents
                : [
                    { id: 'd1', category: 'lalpurja', title: '१. जग्गाधनी प्रमाण पुर्जा (Lalpurja)', fileName: 'Lalpurja_Copy.pdf', fileSize: '2.4 MB', status: 'approved', uploadedAt: '२०८१/०५/०१' },
                    { id: 'd2', category: 'trace_map', title: '२. नापी नक्सा / ब्लुप्रिन्ट ट्रेस प्रतिलिपि', fileName: 'Cadastral_Trace_Map.pdf', fileSize: '3.1 MB', status: 'approved', uploadedAt: '२०८१/०५/०१' },
                    { id: 'd3', category: 'tax_clearance', title: '३. चालु आ.व. को मालपोत तिरो रसिद', fileName: 'Tax_Clearance_Receipt.pdf', fileSize: '1.2 MB', status: 'approved', uploadedAt: '२०८१/०५/०१' },
                    { id: 'd4', category: 'citizenship', title: '४. नागरिकता प्रमाणपत्र प्रतिलिपि', fileName: 'Citizenship_Scan.pdf', fileSize: '1.5 MB', status: 'approved', uploadedAt: '२०८१/०५/०१' },
                    { id: 'd5', category: 'architectural', title: '५. आर्किटेक्चरल ड्रइङ (Plans, Elevations)', fileName: 'Architectural_Plans.dwg.pdf', fileSize: '8.4 MB', status: 'approved', uploadedAt: '२०८१/०५/०१' },
                    { id: 'd6', category: 'structural', title: '६. स्ट्रक्चरल डिजाइन ड्रइङ तथा विश्लेषण प्रतिवेदन', fileName: 'Structural_Analysis.pdf', fileSize: '6.2 MB', status: 'approved', uploadedAt: '२०८१/०५/०१' },
                    { id: 'd7', category: 'sanitary_electrical', title: '७. विद्युतीय तथा सेनेटरी नक्सा', fileName: 'MEP_Drawings.pdf', fileSize: '2.8 MB', status: 'pending', uploadedAt: '२०८१/०५/०१' },
                  ]
              ).map((doc: any) => {
                const isApp = doc.status === 'approved';
                const isRej = doc.status === 'rejected';

                return (
                  <div key={doc.id} style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <FileText size={18} color="#4338ca" />
                        <strong style={{ fontSize: '0.88rem', color: '#1e293b' }}>{doc.title}</strong>
                        <span style={{ fontSize: '0.72rem', padding: '1px 6px', borderRadius: '4px', background: isApp ? '#dcfce7' : isRej ? '#fee2e2' : '#fef3c7', color: isApp ? '#15803d' : isRej ? '#b91c1c' : '#b45309', fontWeight: 700 }}>
                          {isApp ? '✓ स्वीकृत' : isRej ? '⚠️ सच्याउनुपर्ने' : '⏳ रुजु बाँकी'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px', marginLeft: '26px' }}>
                        फाइल: <strong>{doc.fileName}</strong> | साइज: {doc.fileSize || '2 MB'} | अपलोड: {doc.uploadedAt || '२०८१/०५/२५'}
                        {doc.remarks && <span style={{ color: '#b91c1c', marginLeft: '8px' }}>कैफियत: {doc.remarks}</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        onClick={() => toast(`कागजात पूर्वावलोकन खुल्दैछ: ${doc.fileName}`, { icon: '📄' })}
                        style={{ padding: '0.4rem 0.75rem', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                      >
                        <Eye size={13} /> हेर्नुहोस्
                      </button>
                      <button
                        onClick={() => docStatusMutation.mutate({ permitId: reviewingDocsPermit.id, docId: doc.id, status: 'approved', remarks: 'मापदण्ड अनुसार रुजु सम्पन्न' })}
                        style={{ padding: '0.4rem 0.75rem', background: '#dcfce7', border: '1px solid #bbf7d0', color: '#15803d', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}
                      >
                        ✓ स्वीकृत
                      </button>
                      <button
                        onClick={async () => {
                          const rem = await promptText({
                            title: 'सच्याउनुपर्ने कैफियत',
                            message: 'सच्याउनुपर्ने कैफियत लेख्नुहोस् (उदा: सिमाना सेटब्याक स्पष्ट नदेखिएको):',
                            confirmText: 'पेश गर्नुहोस्',
                            required: true,
                          });
                          if (rem && rem.trim()) docStatusMutation.mutate({ permitId: reviewingDocsPermit.id, docId: doc.id, status: 'rejected', remarks: rem.trim() });
                        }}
                        style={{ padding: '0.4rem 0.75rem', background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}
                      >
                        ⚠️ कैफियत
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: १५ दिने सूचना तथा दाबी-विरोध व्यवस्थापन ───────── */}
      {reviewingObjectionsPermit && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1.25rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: '#b91c1c', fontWeight: 800 }}>१५ दिने सार्वजनिक सूचना तथा दाबी-विरोध व्यवस्थापन</span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                  {reviewingObjectionsPermit.applicationNo} — {reviewingObjectionsPermit.landOwnerName}
                </h3>
              </div>
              <button onClick={() => setReviewingObjectionsPermit(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={22} />
              </button>
            </div>

            <div style={{ background: '#fef3c7', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #fde68a', fontSize: '0.82rem', color: '#92400e', marginBottom: '1.25rem' }}>
              <strong>सूचना स्थिति:</strong> १५ दिने सूचना जारी मिति: <strong>{reviewingObjectionsPermit.publicNoticeDateBs || '२०८१/०५/०१'}</strong> | म्याद: १५ दिन | जम्मा दर्ता उजुरीहरू: <strong>{reviewingObjectionsPermit.objections?.length || 0} वटा</strong>
            </div>

            {!reviewingObjectionsPermit.objections || reviewingObjectionsPermit.objections.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '0.85rem' }}>
                यस भवनको १५ दिने म्यादभित्र कुनै पनि साँध-सिमाना दाबी-विरोध वा उजुरी दर्ता भएको छैन।
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {reviewingObjectionsPermit.objections.map((obj: any, idx: number) => (
                  <div key={idx} style={{ background: '#ffffff', padding: '1rem', borderRadius: '10px', border: '1.5px solid #fca5a5' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <strong style={{ fontSize: '0.9rem', color: '#991b1b' }}>{obj.claimantName}</strong> ({obj.relationToProperty || 'छिमेकी'})
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>सम्पर्क: {obj.claimantPhone} | विवादित सिमाना: <strong>{obj.boundarySide}</strong> | मिति: {obj.filedDateBs}</div>
                      </div>
                      <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '4px', background: obj.status === 'settled' ? '#dcfce7' : '#fee2e2', color: obj.status === 'settled' ? '#15803d' : '#991b1b', fontWeight: 700 }}>
                        {obj.status === 'settled' ? '✓ मेलमिलाप सम्पन्न' : '⚠️ विचाराधीन'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#334155', marginTop: '0.5rem', background: '#fff5f5', padding: '0.5rem', borderRadius: '6px' }}>
                      <strong>उजुरी व्यहोरा:</strong> {obj.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}


      {/* ── MODAL: Payment Gateway Integration ── */}
      {payingPermit && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.75)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(4px)' }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '450px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={20} color="#be123c" /> अनलाइन भुक्तानी
              </h2>
              <button onClick={() => setPayingPermit(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
            </div>
            
            <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
              <div style={{ background: '#f1f5f9', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#64748b' }}>आवेदक:</span>
                  <span style={{ fontWeight: 700 }}>{payingPermit.applicantName}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#64748b' }}>कित्ता नं:</span>
                  <span style={{ fontWeight: 700 }}>{payingPermit.kittaNo}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span style={{ color: '#64748b' }}>कुल दस्तुर:</span>
                  <span style={{ fontWeight: 800, color: '#be123c', fontSize: '1.1rem' }}>रु. {payingPermit.permitFee?.toLocaleString()}</span>
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.75rem', color: '#334155' }}>भुक्तानी माध्यम छान्नुहोस्:</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                <button
                  onClick={() => paymentMutation.mutate({ permitId: payingPermit.id, gateway: 'eSewa', transactionId: 'TXN-' + Date.now() })}
                  disabled={paymentMutation.isPending}
                  style={{ padding: '0.8rem', border: '1px solid #22c55e', borderRadius: '10px', background: '#f0fdf4', color: '#16a34a', fontWeight: 800, cursor: paymentMutation.isPending ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: paymentMutation.isPending ? 0.7 : 1 }}
                >
                  <Coins size={18} /> eSewa मार्फत तिर्नुहोस्
                </button>
                <button
                  onClick={() => paymentMutation.mutate({ permitId: payingPermit.id, gateway: 'Khalti', transactionId: 'TXN-' + Date.now() })}
                  disabled={paymentMutation.isPending}
                  style={{ padding: '0.8rem', border: '1px solid #8b5cf6', borderRadius: '10px', background: '#f5f3ff', color: '#7c3aed', fontWeight: 800, cursor: paymentMutation.isPending ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: paymentMutation.isPending ? 0.7 : 1 }}
                >
                  <Coins size={18} /> Khalti मार्फत तिर्नुहोस्
                </button>
                <button
                  onClick={() => paymentMutation.mutate({ permitId: payingPermit.id, gateway: 'ConnectIPS', transactionId: 'TXN-' + Date.now() })}
                  disabled={paymentMutation.isPending}
                  style={{ padding: '0.8rem', border: '1px solid #3b82f6', borderRadius: '10px', background: '#eff6ff', color: '#2563eb', fontWeight: 800, cursor: paymentMutation.isPending ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: paymentMutation.isPending ? 0.7 : 1 }}
                >
                  <Coins size={18} /> ConnectIPS
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BuildingPermitApplyModal
        showApplyModal={showApplyModal}
        setShowApplyModal={setShowApplyModal}
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        formData={formData}
        setFormData={setFormData}
        liveCalculatedFee={liveCalculatedFee}
        gpsDetecting={gpsDetecting}
        gpsAccuracy={gpsAccuracy}
        handleDetectGPS={handleDetectGPS}
        createMutation={createMutation}
      />
      <BuildingPermitPrintModal
        lh={lh}
        printableDoc={printableDoc}
        setPrintableDoc={setPrintableDoc}
      />
      <BuildingPermitScrutinyModals
        cadPermit={cadPermit}
        setCadPermit={setCadPermit}
        cadAnalyzing={cadAnalyzing}
        setCadAnalyzing={setCadAnalyzing}
        cadReport={cadReport}
        setCadReport={setCadReport}
        etabsScrutinyPermit={etabsScrutinyPermit}
        setEtabsScrutinyPermit={setEtabsScrutinyPermit}
        etabsForm={etabsForm}
        setEtabsForm={setEtabsForm}
        etabsMutation={etabsMutation}
        partialCompletionPermit={partialCompletionPermit}
        setPartialCompletionPermit={setPartialCompletionPermit}
        partialForm={partialForm}
        setPartialForm={setPartialForm}
        partialCompletionMutation={partialCompletionMutation}
      />
      {promptModal}
    </>
  );
};

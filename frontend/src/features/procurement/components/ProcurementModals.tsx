import React, { useEffect, useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import {
  FileText,
  X,
  CheckCircle,
  Upload,
  UploadCloud,
  FileSpreadsheet,
  Trash2,
  CheckSquare,
  Square,
  Paperclip,
} from 'lucide-react';
import { DEFAULT_REQUIREMENTS, type Tender } from '../procurementConstants';

export interface ProcurementModalsProps {
  showAddModal: boolean;
  initialWizardStep: number;
  onCloseAddModal: () => void;
  selectedTenderForUpload: Tender | null;
  onCloseUploadModal: () => void;
  drawerTender: Tender | null;
  onCloseDrawer: () => void;
}

export const ProcurementModals: React.FC<ProcurementModalsProps> = ({
  showAddModal,
  initialWizardStep,
  onCloseAddModal,
  selectedTenderForUpload,
  onCloseUploadModal,
  drawerTender,
  onCloseDrawer,
}) => {
  const queryClient = useQueryClient();

  // Upload modal form states for editing existing tender
  const [uploadModalNotice, setUploadModalNotice] = useState<{ name: string; size: string } | null>(null);
  const [uploadModalBoq, setUploadModalBoq] = useState<{ name: string; size: string } | null>(null);
  const [uploadModalDrawings, setUploadModalDrawings] = useState<{ name: string; size: string } | null>(null);
  const [uploadModalReqs, setUploadModalReqs] = useState<string[]>([]);
  const [newReqInput, setNewReqInput] = useState('');

  // Advance Stage Form State in Drawer
  const [stageRemarks, setStageRemarks] = useState('');
  const [nextStageChoice, setNextStageChoice] = useState('');
  const [awardedToInput, setAwardedToInput] = useState('');
  const [awardedAmountInput, setAwardedAmountInput] = useState<number>(0);
  const [awardedPanInput, setAwardedPanInput] = useState('');

  // 7-Step New IFB Wizard Form State
  const [wizardStep, setWizardStep] = useState(initialWizardStep);
  const [wizardData, setWizardData] = useState({
    title: '',
    description: '',
    proposalDetails: '',
    sector: 'सडक तथा यातायात पूर्वाधार',
    wardNo: '३',
    procurementMethod: 'खुला राष्ट्रिय बोलपत्र (NCB)',
    estimatedAmountNPR: 4500000,
    bidSecurityAmountNPR: 112500,
    bidDocFeeNPR: 3000,
    publishDateBs: '२०८१-०५-०१',
    submissionDeadlineBs: '२०८१-०५-३१',
    fiscalYear: '२०८१/०८२',
    bankName: 'नेपाल बैंक लिमिटेड, मेलम्ची शाखा',
    depositAccountNo: '१२३०१००००५८ (धरौटी खाता)',
    revenueAccountNo: '१२३०१००००८९ (आन्तरिक राजस्व खाता)',
    noticeFileName: 'बोलपत्र-आह्वान-सूचना.pdf',
    noticeFileSize: '1.2 MB',
    boqFileName: 'BOQ-सडक-स्तरोन्नति.xlsx',
    boqFileSize: '480 KB',
    drawingsFileName: 'प्राविधिक-नक्सा-स्पेसिफिकेसन.pdf',
    drawingsFileSize: '3.5 MB',
    selectedRequirements: DEFAULT_REQUIREMENTS.slice(0, 6),
    customRequirementInput: '',
  });

  useEffect(() => {
    if (showAddModal) {
      setWizardStep(initialWizardStep);
    }
  }, [showAddModal, initialWizardStep]);

  useEffect(() => {
    if (!selectedTenderForUpload) return;
    const t = selectedTenderForUpload;
    const existingDocs = t.documents || [];
    const noticeDoc = existingDocs.find((d: any) => d.type === 'notice');
    const boqDoc = existingDocs.find((d: any) => d.type === 'boq');
    const drawingsDoc = existingDocs.find((d: any) => d.type === 'drawings');

    setUploadModalNotice(
      noticeDoc
        ? { name: noticeDoc.filename || noticeDoc.name, size: noticeDoc.size || '1.4 MB' }
        : { name: `${t.procurementNo || 'Notice'}-सूचना.pdf`, size: '1.4 MB' }
    );
    setUploadModalBoq(
      boqDoc
        ? { name: boqDoc.filename || boqDoc.name, size: boqDoc.size || '480 KB' }
        : { name: `${t.procurementNo || 'BOQ'}-परिमाण.xlsx`, size: '480 KB' }
    );
    setUploadModalDrawings(
      drawingsDoc
        ? { name: drawingsDoc.filename || drawingsDoc.name, size: drawingsDoc.size || '3.2 MB' }
        : null
    );
    setUploadModalReqs(
      t.requirements && t.requirements.length > 0 ? [...t.requirements] : [...DEFAULT_REQUIREMENTS.slice(0, 6)]
    );
    setNewReqInput('');
  }, [selectedTenderForUpload]);

  useEffect(() => {
    if (!drawerTender) return;
    setAwardedToInput(drawerTender.awardedVendorName || drawerTender.awardedTo || '');
    setAwardedAmountInput(
      drawerTender.contractAmountNPR ||
        drawerTender.awardedAmount ||
        Math.round((drawerTender.estimatedAmountNPR || drawerTender.estimatedAmount || 0) * 0.88)
    );
    setAwardedPanInput(drawerTender.awardedVendorPan || '');
    setStageRemarks('');

    if (drawerTender.status === 'advertised' || drawerTender.status?.includes('Published')) {
      setNextStageChoice('evaluation');
    } else if (drawerTender.status === 'evaluation' || drawerTender.status?.includes('Evaluation')) {
      setNextStageChoice('awarded');
    } else if (drawerTender.status === 'awarded' || drawerTender.status?.includes('LOI')) {
      setNextStageChoice('contracted');
    } else if (drawerTender.status === 'contracted' || drawerTender.status?.includes('Contract')) {
      setNextStageChoice('completed');
    } else {
      setNextStageChoice('completed');
    }
  }, [drawerTender]);

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post('/procurement', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurement-tenders'] });
      queryClient.invalidateQueries({ queryKey: ['procurement-stats'] });
      onCloseAddModal();
      setWizardStep(1);
    },
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return api.put(`/procurement/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurement-tenders'] });
      queryClient.invalidateQueries({ queryKey: ['procurement-stats'] });
      onCloseUploadModal();
      toast.success('कागजात तथा मापदण्डहरू सफलतापूर्वक सुरक्षित भयो!');
    },
  });

  // Advance Stage Mutation
  const advanceMutation = useMutation({
    mutationFn: async ({ id, status, awardedTo, awardedAmount, awardedVendorPan, remarks }: any) => {
      return api.post(`/procurement/${id}/advance-stage`, {
        status,
        awardedTo,
        awardedAmount,
        awardedVendorPan,
        remarks,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurement-tenders'] });
      queryClient.invalidateQueries({ queryKey: ['procurement-stats'] });
      onCloseDrawer();
    },
  });

  // Auto calculate fee and security when estimated amount changes
  const handleEstimatedAmountChange = (amount: number) => {
    const bidSecurity = Math.round((amount * 0.025) / 500) * 500;
    let docFee = 3000;
    if (amount <= 2000000) docFee = 1000;
    else if (amount <= 10000000) docFee = 2000;
    else if (amount <= 50000000) docFee = 3000;
    else docFee = 5000;

    setWizardData((prev) => ({
      ...prev,
      estimatedAmountNPR: amount,
      bidSecurityAmountNPR: bidSecurity,
      bidDocFeeNPR: docFee,
    }));
  };

  return (
    <>
      {/* 4. Stage Progression Drawer */}
      {drawerTender && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: '450px',
          background: '#fff',
          boxShadow: '-4px 0 25px rgba(0,0,0,0.15)',
          zIndex: 1000,
          padding: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 700 }}>प्रक्रियागत कार्यप्रवाह (Workflow)</div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0.2rem 0', color: '#0f172a' }}>
                बोलपत्र कारवाही तथा चरण अद्यावधिक
              </h2>
            </div>
            <button
              onClick={() => onCloseDrawer()}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>
          </div>

          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
            <div style={{ fontWeight: 700, color: '#1d4ed8' }}>{drawerTender.procurementNo || drawerTender.tenderNumber}</div>
            <div style={{ fontWeight: 600, color: '#0f172a', margin: '0.25rem 0' }}>{drawerTender.title}</div>
            <div style={{ color: '#64748b', fontSize: '0.8rem' }}>
              लागत अनुमान: रु. {Number(drawerTender.estimatedAmountNPR || drawerTender.estimatedAmount).toLocaleString('ne-NP')} · हालको अवस्था: <strong>{drawerTender.stageLabel || drawerTender.status}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                अर्को चरण छनोट गर्नुहोस्:
              </label>
              <select
                value={nextStageChoice}
                onChange={(e) => setNextStageChoice(e.target.value)}
                style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
              >
                <option value="evaluation">प्राविधिक तथा आर्थिक मूल्याङ्कन (Bid Evaluation)</option>
                <option value="awarded">७ दिने आशयको सूचना (Letter of Intent - LOI)</option>
                <option value="contracted">ठेक्का सम्झौता तथा कार्यान्वयन (Contract Awarded)</option>
                <option value="completed">कार्य सम्पन्न तथा फरफारक (Work Completed)</option>
              </select>
            </div>

            {(nextStageChoice === 'awarded' || nextStageChoice === 'contracted') && (
              <>
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                    सफल बोलपत्रदाता (कम्पनी / फर्म):
                  </label>
                  <input
                    type="text"
                    value={awardedToInput}
                    onChange={(e) => setAwardedToInput(e.target.value)}
                    placeholder="उदा: हिमचुली-जलजला जे.भी. निर्माण सेवा"
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                    कबोल रकम (रु.):
                  </label>
                  <input
                    type="number"
                    value={awardedAmountInput}
                    onChange={(e) => setAwardedAmountInput(Number(e.target.value))}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                    व्यवसायीको प्यान / भ्याट नं:
                  </label>
                  <input
                    type="text"
                    value={awardedPanInput}
                    onChange={(e) => setAwardedPanInput(e.target.value)}
                    placeholder="उदा: ३०१४८२९१०"
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                  />
                </div>
              </>
            )}

            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                प्राविधिक कैफियत / निर्णय व्यहोरा:
              </label>
              <textarea
                rows={3}
                value={stageRemarks}
                onChange={(e) => setStageRemarks(e.target.value)}
                placeholder="सार्वजनिक खरिद ऐन, २०६३ को दफा अनुसार मूल्याङ्कन समिति/कार्यपालिकाको निर्णय..."
                style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              onClick={() => onCloseDrawer()}
              style={{ flex: 1, padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}
            >
              रद्द गर्नुहोस्
            </button>
            <button
              disabled={advanceMutation.isPending}
              onClick={() => {
                advanceMutation.mutate({
                  id: drawerTender.id,
                  status: nextStageChoice,
                  awardedTo: awardedToInput,
                  awardedAmount: awardedAmountInput,
                  awardedVendorPan: awardedPanInput,
                  remarks: stageRemarks,
                });
              }}
              style={{
                flex: 1,
                padding: '0.65rem',
                borderRadius: '8px',
                border: 'none',
                background: '#2563eb',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {advanceMutation.isPending ? 'दर्ता हुँदैछ...' : 'स्वीकृत तथा अगाडि बढाउनुहोस्'}
            </button>
          </div>
        </div>
      )}

      {/* 5. 5-Step IFB Tender Wizard Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            maxWidth: '680px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            {/* Modal Header with Clickable Steps */}
            <div style={{
              padding: '1.25rem 1.75rem 0.75rem 1.75rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                    नयाँ सार्वजनिक बोलपत्र / ठेक्का आह्वान (New IFB)
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
                    चरण {wizardStep} / ७: {
                      wizardStep === 1 ? 'आयोजना तथा बजेट शीर्षक' :
                      wizardStep === 2 ? 'लागत अनुमान र धरौटी स्वतः हिसाब' :
                      wizardStep === 3 ? 'खरिद विधि र म्याद' :
                      wizardStep === 4 ? '📁 बोलपत्र सूचना तथा BOQ कागजात अपलोड' :
                      wizardStep === 5 ? '📋 आवश्यक न्यूनतम योग्यता तथा मापदण्ड' :
                      wizardStep === 6 ? 'बैंक खाता विवरण' : 'पुनरावलोकन तथा राष्ट्रिय सूचना प्रकाशन'
                    }
                  </div>
                </div>
                <button
                  onClick={() => onCloseAddModal()}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Step Navigation Bar */}
              <div style={{ display: 'flex', gap: '0.35rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                {[
                  { step: 1, label: '१. आयोजना' },
                  { step: 2, label: '२. लागत' },
                  { step: 3, label: '३. म्याद' },
                  { step: 4, label: '४. 📁 BOQ/सूचना', highlight: true },
                  { step: 5, label: '५. 📋 मापदण्ड', highlight: true },
                  { step: 6, label: '६. बैंक' },
                  { step: 7, label: '७. प्रकाशन' },
                ].map((s) => {
                  const isActive = wizardStep === s.step;
                  return (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => setWizardStep(s.step)}
                      style={{
                        padding: '0.35rem 0.65rem',
                        borderRadius: '6px',
                        border: '1px solid',
                        borderColor: isActive ? '#2563eb' : s.highlight ? '#a7f3d0' : '#e2e8f0',
                        background: isActive ? '#2563eb' : s.highlight ? '#ecfdf5' : '#fff',
                        color: isActive ? '#fff' : s.highlight ? '#047857' : '#475569',
                        fontSize: '0.75rem',
                        fontWeight: isActive || s.highlight ? 700 : 500,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.15s'
                      }}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1 }}>
              {/* Step 1: Project & Budget */}
              {wizardStep === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      आयोजना / खरिद कार्यको पूरा नाम *
                    </label>
                    <input
                      type="text"
                      placeholder="उदा: थाङपालधाप देखि भोताङ जोड्ने सडक स्तरोन्नति तथा कालोपत्रे निर्माण कार्य"
                      value={wizardData.title}
                      onChange={(e) => setWizardData({ ...wizardData, title: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                        क्षेत्रगत वर्गीकरण (Sector)
                      </label>
                      <select
                        value={wizardData.sector}
                        onChange={(e) => setWizardData({ ...wizardData, sector: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                      >
                        <option value="सडक तथा यातायात पूर्वाधार">सडक तथा यातायात पूर्वाधार</option>
                        <option value="स्वास्थ्य तथा भवन पूर्वाधार">स्वास्थ्य तथा भवन पूर्वाधार</option>
                        <option value="खानेपानी तथा सरसफाइ">खानेपानी तथा सरसफाइ</option>
                        <option value="शिक्षा तथा खेलकुद">शिक्षा तथा खेलकुद</option>
                        <option value="सूचना प्रविधि तथा सुशासन">सूचना प्रविधि तथा सुशासन</option>
                        <option value="कृषि तथा आर्थिक विकास">कृषि तथा आर्थिक विकास</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                        वडा नं / कार्यक्षेत्र
                      </label>
                      <select
                        value={wizardData.wardNo}
                        onChange={(e) => setWizardData({ ...wizardData, wardNo: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                      >
                        {getTenantWardNumbers().map(w => (
                          <option key={w} value={String(w)}>वडा नं {w}</option>
                        ))}
                        <option value="१-८">पालिका स्तरीय (समग्र वडा)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      खरिद कार्यको संक्षिप्त विवरण
                    </label>
                    <textarea
                      rows={3}
                      placeholder="कार्यको विस्तृत परिधि, स्पेसिफिकेसन वा नर्म्स..."
                      value={wizardData.description}
                      onChange={(e) => setWizardData({ ...wizardData, description: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Cost & Security */}
              {wizardStep === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      इन्जिनियरिङ लागत अनुमान रकम (रु. भ्याट बाहेक) *
                    </label>
                    <input
                      type="number"
                      value={wizardData.estimatedAmountNPR}
                      onChange={(e) => handleEstimatedAmountChange(Number(e.target.value))}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem', fontWeight: 700 }}
                    />
                  </div>

                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '1rem' }}>
                    <div style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 700, marginBottom: '0.5rem' }}>
                      ⚡ सार्वजनिक खरिद नियमावली अनुसार स्वचालित हिसाब:
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem' }}>
                      <div>
                        बोलपत्र धरौटी (२.५%):<br />
                        <strong style={{ color: '#dc2626' }}>रु. {wizardData.bidSecurityAmountNPR.toLocaleString('ne-NP')}</strong>
                      </div>
                      <div>
                        फाराम दस्तुर (PPMO नियमानुसार):<br />
                        <strong style={{ color: '#047857' }}>रु. {wizardData.bidDocFeeNPR.toLocaleString('ne-NP')}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Method & Deadline */}
              {wizardStep === 3 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      खरिद विधि (Procurement Method)
                    </label>
                    <select
                      value={wizardData.procurementMethod}
                      onChange={(e) => setWizardData({ ...wizardData, procurementMethod: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    >
                      <option value="खुला राष्ट्रिय बोलपत्र (NCB)">खुला राष्ट्रिय बोलपत्र (NCB - ३० दिने म्याद)</option>
                      <option value="सिलबन्दी दरभाउ पत्र (SQ)">सिलबन्दी दरभाउ पत्र (SQ - १५ दिने म्याद)</option>
                      <option value="प्रत्यक्ष खरिद (Direct)">प्रत्यक्ष खरिद (Direct)</option>
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                        विज्ञापन प्रकाशित मिति (वि.सं.)
                      </label>
                      <input
                        type="text"
                        value={wizardData.publishDateBs}
                        onChange={(e) => setWizardData({ ...wizardData, publishDateBs: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                        दाखिला अन्तिम म्याद (वि.सं.)
                      </label>
                      <input
                        type="text"
                        value={wizardData.submissionDeadlineBs}
                        onChange={(e) => setWizardData({ ...wizardData, submissionDeadlineBs: e.target.value })}
                        style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: BOQ, Notice & Document Upload */}
              {wizardStep === 4 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '0.85rem 1rem', borderRadius: '10px', fontSize: '0.82rem', color: '#166534' }}>
                    <strong>⚡ बोलपत्र कागजात तथा BOQ अपलोड:</strong> यहाँ अपलोड गरिएका सूचना र BOQ फाइलहरू निर्माण व्यवसायीहरूले e-GP तथा पालिकाको सार्वजनिक पोर्टलबाट डाउनलोड गर्न सक्नेछन्।
                  </div>

                  {/* 1. Tender Notice (IFB Notice) */}
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', background: '#fafafa' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <FileText size={16} color="#2563eb" /> १. बोलपत्र आह्वानको आधिकारिक सूचना (IFB Notice) *
                      </label>
                      <span style={{ fontSize: '0.72rem', background: '#eff6ff', color: '#1d4ed8', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                        PDF / Word
                      </span>
                    </div>

                    {wizardData.noticeFileName ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <CheckCircle size={18} color="#16a34a" />
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e40af' }}>{wizardData.noticeFileName}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>साइज: {wizardData.noticeFileSize || '1.2 MB'} · अपलोड सम्पन्न</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWizardData({ ...wizardData, noticeFileName: '', noticeFileSize: '' })}
                          style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '0.3rem' }}
                          title="हटाउनुहोस्"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <div style={{ border: '2px dashed #cbd5e1', padding: '1.25rem', borderRadius: '8px', textAlign: 'center', background: '#fff' }}>
                        <UploadCloud size={28} color="#64748b" style={{ margin: '0 auto 0.4rem auto' }} />
                        <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                          यहाँ क्लिक गरेर आधिकारिक बोलपत्र सूचना फाइल छान्नुहोस्
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.2rem' }}>.PDF, .DOCX, वा स्क्यान गरिएको फाइल</div>
                        <input
                          type="file"
                          accept=".pdf,.docx,.doc,.jpg,.png"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setWizardData({
                                ...wizardData,
                                noticeFileName: file.name,
                                noticeFileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                              });
                            }
                          }}
                          style={{ display: 'block', width: '100%', marginTop: '0.5rem', fontSize: '0.75rem' }}
                        />
                      </div>
                    )}
                  </div>

                  {/* 2. Bill of Quantities (BOQ) */}
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', background: '#fafafa' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <FileSpreadsheet size={16} color="#059669" /> २. परिमाणको बिल (BOQ - Bill of Quantities) *
                      </label>
                      <button
                        type="button"
                        onClick={() => toast('BOQ नमुना ढाँचा (.xlsx) डाउनलोड हुँदैछ...')}
                        style={{ background: 'none', border: 'none', color: '#059669', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                      >
                        📥 नमुना ढाँचा (Template)
                      </button>
                    </div>

                    {wizardData.boqFileName ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <CheckCircle size={18} color="#059669" />
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#065f46' }}>{wizardData.boqFileName}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>साइज: {wizardData.boqFileSize || '480 KB'} · २८ वटा आईटम लोड भयो</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWizardData({ ...wizardData, boqFileName: '', boqFileSize: '' })}
                          style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '0.3rem' }}
                          title="हटाउनुहोस्"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <div style={{ border: '2px dashed #cbd5e1', padding: '1.25rem', borderRadius: '8px', textAlign: 'center', background: '#fff' }}>
                        <FileSpreadsheet size={28} color="#059669" style={{ margin: '0 auto 0.4rem auto' }} />
                        <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                          यहाँ क्लिक गरेर BOQ (Excel / PDF) फाइल अपलोड गर्नुहोस्
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.2rem' }}>.XLSX, .XLS, .CSV वा .PDF ढाँचामा</div>
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv,.pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setWizardData({
                                ...wizardData,
                                boqFileName: file.name,
                                boqFileSize: `${(file.size / 1024).toFixed(0)} KB`
                              });
                            }
                          }}
                          style={{ display: 'block', width: '100%', marginTop: '0.5rem', fontSize: '0.75rem' }}
                        />
                      </div>
                    )}
                  </div>

                  {/* 3. Drawings & Specs */}
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', background: '#fafafa' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Paperclip size={16} color="#d97706" /> ३. प्राविधिक स्पेसिफिकेसन तथा नक्सा (Drawings & Specs)
                      </label>
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>ऐच्छिक (Optional)</span>
                    </div>

                    {wizardData.drawingsFileName ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <CheckCircle size={18} color="#d97706" />
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#92400e' }}>{wizardData.drawingsFileName}</div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>साइज: {wizardData.drawingsFileSize || '3.5 MB'}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWizardData({ ...wizardData, drawingsFileName: '', drawingsFileSize: '' })}
                          style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '0.3rem' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <input
                        type="file"
                        accept=".pdf,.dwg,.zip,.rar"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setWizardData({
                              ...wizardData,
                              drawingsFileName: file.name,
                              drawingsFileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                            });
                          }
                        }}
                        style={{ fontSize: '0.8rem', width: '100%' }}
                      />
                    )}
                  </div>

                  {/* 4. Proposal Details / Scope */}
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      ४. प्रस्ताव आह्वानको विस्तृत परिधि तथा शर्तहरू (Scope of Work / Proposal Details)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="कार्यको विस्तृत परिधि, गुणस्तर मापदण्ड, वा नर्म्स बारे थप जानकारी..."
                      value={wizardData.proposalDetails || ''}
                      onChange={(e) => setWizardData({ ...wizardData, proposalDetails: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>
                </div>
              )}

              {/* Step 5: Eligibility & Mandatory Requirements */}
              {wizardStep === 5 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: '#fefce8', border: '1px solid #fef08a', padding: '0.85rem 1rem', borderRadius: '10px', fontSize: '0.82rem', color: '#854d0e' }}>
                    <strong>📋 सार्वजनिक खरिद ऐन २०६३ बमोजिमका योग्यता तथा सर्तहरू:</strong> निर्माण व्यवसायीहरूले बोलपत्र पेश गर्दा अनिवार्य संलग्न गर्नुपर्ने कागजात र न्यूनतम मापदण्डहरू छनोट गर्नुहोस्।
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                      आवश्यक कागजात तथा मापदण्ड छनोट ({wizardData.selectedRequirements.length} वटा छानिएको):
                    </span>
                    <button
                      type="button"
                      onClick={() => setWizardData({ ...wizardData, selectedRequirements: [...DEFAULT_REQUIREMENTS] })}
                      style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      सबै छान्नुहोस्
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '280px', overflowY: 'auto' }}>
                    {DEFAULT_REQUIREMENTS.map((req, idx) => {
                      const isChecked = wizardData.selectedRequirements.includes(req);
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            const newReqs = isChecked
                              ? wizardData.selectedRequirements.filter(r => r !== req)
                              : [...wizardData.selectedRequirements, req];
                            setWizardData({ ...wizardData, selectedRequirements: newReqs });
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.65rem 0.85rem',
                            borderRadius: '8px',
                            border: '1px solid',
                            borderColor: isChecked ? '#86efac' : '#e2e8f0',
                            background: isChecked ? '#f0fdf4' : '#fff',
                            cursor: 'pointer',
                            fontSize: '0.82rem',
                            fontWeight: isChecked ? 600 : 400,
                            color: isChecked ? '#166534' : '#334155',
                            transition: 'all 0.15s'
                          }}
                        >
                          {isChecked ? <CheckCircle size={16} color="#16a34a" /> : <Square size={16} color="#94a3b8" />}
                          <span>{req}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add Custom Requirement */}
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      + थप विशेष मापदण्ड थप्नुहोस् (Custom Requirement):
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input
                        type="text"
                        placeholder="उदा: सिन्धुपाल्चोक जिल्ला भित्र न्यूनतम १ वर्षको कार्य अनुभव भएको हुनुपर्ने..."
                        value={wizardData.customRequirementInput}
                        onChange={(e) => setWizardData({ ...wizardData, customRequirementInput: e.target.value })}
                        style={{ flex: 1, padding: '0.6rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (wizardData.customRequirementInput.trim()) {
                            setWizardData({
                              ...wizardData,
                              selectedRequirements: [...wizardData.selectedRequirements, wizardData.customRequirementInput.trim()],
                              customRequirementInput: ''
                            });
                          }
                        }}
                        style={{ padding: '0.6rem 1rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        थप्नुहोस्
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 6: Bank Details */}
              {wizardStep === 6 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      बैंकको नाम तथा शाखा
                    </label>
                    <input
                      type="text"
                      value={wizardData.bankName}
                      onChange={(e) => setWizardData({ ...wizardData, bankName: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      धरौटी खाता नं (Deposit Account)
                    </label>
                    <input
                      type="text"
                      value={wizardData.depositAccountNo}
                      onChange={(e) => setWizardData({ ...wizardData, depositAccountNo: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                      आन्तरिक राजस्व खाता नं (Revenue Account)
                    </label>
                    <input
                      type="text"
                      value={wizardData.revenueAccountNo}
                      onChange={(e) => setWizardData({ ...wizardData, revenueAccountNo: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                  </div>
                </div>
              )}

              {/* Step 7: Review & Publish */}
              {wizardStep === 7 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a', marginBottom: '0.6rem' }}>
                      {wizardData.title || 'नयाँ बोलपत्र कार्य'}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.8 }}>
                      खरिद विधि: <strong>{wizardData.procurementMethod}</strong><br />
                      क्षेत्र / वडा नं: <strong>{wizardData.sector} · वडा नं {wizardData.wardNo}</strong><br />
                      लागत अनुमान: <strong>रु. {wizardData.estimatedAmountNPR.toLocaleString('ne-NP')}</strong><br />
                      धरौटी रकम: <strong style={{ color: '#dc2626' }}>रु. {wizardData.bidSecurityAmountNPR.toLocaleString('ne-NP')} (२.५%)</strong><br />
                      फाराम दस्तुर: <strong>रु. {wizardData.bidDocFeeNPR.toLocaleString('ne-NP')}</strong><br />
                      दाखिला म्याद: <strong>{wizardData.submissionDeadlineBs} दिउँसो १२:०० बजेसम्म</strong>
                    </div>

                    <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px dashed #cbd5e1', fontSize: '0.82rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '0.35rem' }}>संलग्न आधिकारिक कागजातहरू:</div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '0.2rem 0.5rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <FileText size={13} /> सूचना: {wizardData.noticeFileName || 'उपलब्ध छ'}
                        </span>
                        <span style={{ background: '#ecfdf5', color: '#047857', padding: '0.2rem 0.5rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <FileSpreadsheet size={13} /> BOQ: {wizardData.boqFileName || 'उपलब्ध छ'}
                        </span>
                        <span style={{ background: '#fef3c7', color: '#b45309', padding: '0.2rem 0.5rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <CheckSquare size={13} /> मापदण्डहरू: {wizardData.selectedRequirements.length} वटा छानिएको
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ color: '#047857', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f0fdf4', padding: '0.75rem', borderRadius: '8px' }}>
                    <CheckCircle size={18} /> यो बोलपत्र स्वीकृत भएपछि PPMO ई-जिपी (e-GP) पोर्टल र पालिकाको सार्वजनिक पेजमा स्वतः प्रकाशित हुनेछ।
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Navigation */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.75rem',
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <button
                type="button"
                disabled={wizardStep === 1}
                onClick={() => setWizardStep(wizardStep - 1)}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  color: wizardStep === 1 ? '#94a3b8' : '#334155',
                  fontWeight: 600,
                  cursor: wizardStep === 1 ? 'not-allowed' : 'pointer'
                }}
              >
                &larr; अघिल्लो
              </button>

              {wizardStep < 7 ? (
                <button
                  type="button"
                  disabled={!wizardData.title}
                  onClick={() => setWizardStep(wizardStep + 1)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: !wizardData.title ? 'not-allowed' : 'pointer'
                  }}
                >
                  अर्को चरण &rarr;
                </button>
              ) : (
                <button
                  type="button"
                  disabled={createMutation.isPending}
                  onClick={() => {
                    createMutation.mutate({
                      title: wizardData.title,
                      description: wizardData.description,
                      proposalDetails: wizardData.proposalDetails,
                      sector: wizardData.sector,
                      wardNo: wizardData.wardNo,
                      method: wizardData.procurementMethod.includes('SQ') ? 'request_for_quotation' : 'open_tendering',
                      status: 'advertised',
                      estimatedAmount: wizardData.estimatedAmountNPR,
                      bidSecurityAmount: wizardData.bidSecurityAmountNPR,
                      bidDocFee: wizardData.bidDocFeeNPR,
                      advertisedDateBs: wizardData.publishDateBs,
                      deadlineDateBs: wizardData.submissionDeadlineBs,
                      requirements: wizardData.selectedRequirements,
                      documents: [
                        { name: 'बोलपत्र आह्वान सूचना (Notice)', type: 'notice', filename: wizardData.noticeFileName || 'IFB-Notice.pdf', size: wizardData.noticeFileSize || '1.2 MB', url: `/uploads/${wizardData.noticeFileName || 'IFB-Notice.pdf'}` },
                        { name: 'परिमाणको बिल (BOQ)', type: 'boq', filename: wizardData.boqFileName || 'BOQ-Document.xlsx', size: wizardData.boqFileSize || '480 KB', url: `/uploads/${wizardData.boqFileName || 'BOQ-Document.xlsx'}` },
                        ...(wizardData.drawingsFileName ? [{ name: 'प्राविधिक नक्सा (Drawings)', type: 'drawings', filename: wizardData.drawingsFileName, size: wizardData.drawingsFileSize || '3.5 MB', url: `/uploads/${wizardData.drawingsFileName}` }] : []),
                      ],
                    });
                  }}
                  style={{
                    padding: '0.6rem 1.5rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#16a34a',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)'
                  }}
                >
                  {createMutation.isPending ? 'प्रकाशन हुँदैछ...' : 'बोलपत्र आह्वान गर्नुहोस्'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. Dedicated Document & BOQ Upload Modal for ANY Tender */}
      {selectedTenderForUpload && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1100,
          padding: '1rem'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            maxWidth: '680px',
            width: '100%',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.25rem 1.75rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <UploadCloud size={20} color="#059669" />
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                    ठेक्का कागजात, BOQ तथा मापदण्ड व्यवस्थापन
                  </h3>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#1d4ed8', fontWeight: 600, marginTop: '0.2rem' }}>
                  {selectedTenderForUpload.procurementNo || selectedTenderForUpload.tenderNumber} · {selectedTenderForUpload.title}
                </div>
              </div>
              <button
                onClick={() => onCloseUploadModal()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.82rem', color: '#065f46' }}>
                यस ठेक्काका लागि बोलपत्र सूचना (Notice), BOQ तथा योग्यता मापदण्डहरू यहाँबाट अपलोड, परिवर्तन वा अद्यावधिक गर्न सक्नुहुन्छ।
              </div>

              {/* 1. Tender Notice (PDF) */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <FileText size={16} color="#2563eb" /> १. बोलपत्र आह्वानको आधिकारिक सूचना (Notice PDF)
                  </label>
                  <span style={{ fontSize: '0.72rem', background: '#eff6ff', color: '#1d4ed8', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                    PDF / Word
                  </span>
                </div>

                {uploadModalNotice ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <CheckCircle size={18} color="#16a34a" />
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e40af' }}>{uploadModalNotice.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>साइज: {uploadModalNotice.size} · तयार छ</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => toast(`फाइल ${uploadModalNotice.name} डाउनलोड हुँदैछ...`)}
                        style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        डाउनलोड
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadModalNotice(null)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setUploadModalNotice({ name: f.name, size: `${(f.size / (1024 * 1024)).toFixed(1)} MB` });
                    }}
                    style={{ fontSize: '0.8rem', width: '100%' }}
                  />
                )}
              </div>

              {/* 2. Bill of Quantities (BOQ) */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <FileSpreadsheet size={16} color="#059669" /> २. परिमाणको बिल (BOQ - Bill of Quantities Excel)
                  </label>
                  <button
                    type="button"
                    onClick={() => toast('BOQ नमुना ढाँचा डाउनलोड हुँदैछ...')}
                    style={{ background: 'none', border: 'none', color: '#059669', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    📥 BOQ Template
                  </button>
                </div>

                {uploadModalBoq ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <CheckCircle size={18} color="#059669" />
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#065f46' }}>{uploadModalBoq.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>साइज: {uploadModalBoq.size} · निर्माण व्यवसायीले भर्ने एक्सेल BOQ</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => toast(`BOQ ${uploadModalBoq.name} डाउनलोड हुँदैछ...`)}
                        style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        डाउनलोड
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadModalBoq(null)}
                        style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setUploadModalBoq({ name: f.name, size: `${(f.size / 1024).toFixed(0)} KB` });
                    }}
                    style={{ fontSize: '0.8rem', width: '100%' }}
                  />
                )}
              </div>

              {/* 3. Drawings / Specs */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1rem', background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Paperclip size={16} color="#d97706" /> ३. प्राविधिक स्पेसिफिकेसन तथा नक्सा (Drawings & Specs)
                  </label>
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>PDF / ZIP</span>
                </div>

                {uploadModalDrawings ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <CheckCircle size={18} color="#d97706" />
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#92400e' }}>{uploadModalDrawings.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>साइज: {uploadModalDrawings.size}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadModalDrawings(null)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,.zip,.dwg"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setUploadModalDrawings({ name: f.name, size: `${(f.size / (1024 * 1024)).toFixed(1)} MB` });
                    }}
                    style={{ fontSize: '0.8rem', width: '100%' }}
                  />
                )}
              </div>

              {/* 4. Requirements Checklist */}
              <div>
                <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#0f172a', display: 'block', marginBottom: '0.5rem' }}>
                  ४. आवश्यक न्यूनतम योग्यता तथा मापदण्डहरू ({uploadModalReqs.length} वटा छानिएको):
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '200px', overflowY: 'auto' }}>
                  {DEFAULT_REQUIREMENTS.map((req, idx) => {
                    const isChecked = uploadModalReqs.includes(req);
                    return (
                      <div
                        key={idx}
                        onClick={() => {
                          const updated = isChecked ? uploadModalReqs.filter(r => r !== req) : [...uploadModalReqs, req];
                          setUploadModalReqs(updated);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '6px',
                          border: '1px solid',
                          borderColor: isChecked ? '#86efac' : '#e2e8f0',
                          background: isChecked ? '#f0fdf4' : '#fff',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          color: isChecked ? '#166534' : '#334155'
                        }}
                      >
                        {isChecked ? <CheckCircle size={15} color="#16a34a" /> : <Square size={15} color="#94a3b8" />}
                        <span>{req}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Add new requirement */}
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="थप मापदण्ड थप्नुहोस्..."
                    value={newReqInput}
                    onChange={(e) => setNewReqInput(e.target.value)}
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newReqInput.trim()) {
                        setUploadModalReqs([...uploadModalReqs, newReqInput.trim()]);
                        setNewReqInput('');
                      }
                    }}
                    style={{ padding: '0.5rem 0.85rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    थप्नुहोस्
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              alignItems: 'center',
              padding: '1rem 1.75rem',
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc'
            }}>
              <button
                type="button"
                onClick={() => onCloseUploadModal()}
                style={{
                  padding: '0.6rem 1.25rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  color: '#334155',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                रद्द गर्नुहोस्
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => {
                  const docs = [
                    ...(uploadModalNotice ? [{ name: 'बोलपत्र सूचना (Notice)', type: 'notice', filename: uploadModalNotice.name, size: uploadModalNotice.size, url: `/uploads/${uploadModalNotice.name}` }] : []),
                    ...(uploadModalBoq ? [{ name: 'परिमाणको बिल (BOQ)', type: 'boq', filename: uploadModalBoq.name, size: uploadModalBoq.size, url: `/uploads/${uploadModalBoq.name}` }] : []),
                    ...(uploadModalDrawings ? [{ name: 'प्राविधिक नक्सा (Drawings)', type: 'drawings', filename: uploadModalDrawings.name, size: uploadModalDrawings.size, url: `/uploads/${uploadModalDrawings.name}` }] : []),
                  ];

                  updateMutation.mutate({
                    id: selectedTenderForUpload.id,
                    data: {
                      documents: docs,
                      requirements: uploadModalReqs,
                    }
                  });
                }}
                style={{
                  padding: '0.6rem 1.5rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#059669',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.35)'
                }}
              >
                {updateMutation.isPending ? 'सुरक्षित हुँदैछ...' : 'कागजात तथा मापदण्ड सुरक्षित गर्नुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

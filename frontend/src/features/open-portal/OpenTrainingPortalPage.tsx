import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Award,
  Calendar,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Plus,
  Printer,
  QrCode,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import {
  openPortalApi,
  type TrainingApplicationItem,
  type TrainingCertificateItem,
  type TrainingProgramItem,
} from '../../api/openPortal';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';

type PublicTab = 'programs' | 'track' | 'verify';
type AdminTab = 'programs' | 'applications' | 'attendance' | 'certificates';

const TRAINING_THEMES = [
  'सीप विकास र स्वरोजगार',
  'कृषि तथा पशुपालन प्रविधि',
  'सूचना प्रविधि र डिजिटल साक्षरता',
  'महिला उद्यमशीलता तथा हस्तकला',
  'निर्माण तथा मर्मतसम्भार (प्लम्बर/इलेक्ट्रिसियन)',
  'प्रकोप उद्धार तथा स्वास्थ्य सचेतना',
];

const cardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.5rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.84rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.76rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

export const OpenTrainingPortalPage: React.FC<{ isPublic?: boolean }> = ({ isPublic = false }) => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();
  const defaultFy = activeFiscalYear || currentFiscalYear?.name || '२०८३/०८४';
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const palikaProvince = settings?.province || '';
  const palikaAddress = settings?.address || `${palikaName} कार्यपालिकाको कार्यालय`;
  const logoUrl =
    settings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png';

  const qrParam = searchParams.get('qr') || '';
  const [publicTab, setPublicTab] = useState<PublicTab>(qrParam ? 'verify' : 'programs');
  const [adminTab, setAdminTab] = useState<AdminTab>('programs');
  const [themeFilter, setThemeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [applyModalProg, setApplyModalProg] = useState<TrainingProgramItem | null>(null);
  const [showCreateProgModal, setShowCreateProgModal] = useState(false);
  const [selectedProgId, setSelectedProgId] = useState<string>('');
  const [trackCode, setTrackCode] = useState('');
  const [verifyTokenInput, setVerifyTokenInput] = useState(qrParam);
  const [printCertData, setPrintCertData] = useState<{
    cert: TrainingCertificateItem;
    municipalityName: string;
    province: string;
    address: string;
    logoUrl: string;
    qrDataUrl: string;
  } | null>(null);

  const [applyForm, setApplyForm] = useState({
    applicantName: '',
    citizenshipNo: '',
    wardNo: 1,
    phone: '',
    email: '',
    targetCategory: 'खुला / युवा',
    qualification: 'SLC / SEE वा सो सरह',
    motivation: '',
    supportingDocUrl: '',
  });

  const [newProgForm, setNewProgForm] = useState({
    title: '',
    sectorTheme: TRAINING_THEMES[0],
    trainerOrInstitute: 'पालिका सीप विकास तालिम केन्द्र',
    quotaSeats: 30,
    targetGroup: 'बेरोजगार युवा, महिला तथा लक्षित वर्ग',
    venue: 'गाउँपालिका सभाहल',
    wardNo: 0,
    startDateBs: '२०८३-०९-१०',
    endDateBs: '२०८३-०९-१७',
    applicationDeadlineBs: '२०८३-०९-०७',
    applicationDeadlineAt: '',
    durationDays: 7,
    description: '',
  });

  const { data: pubData, isLoading: isPubLoading } = useQuery({
    queryKey: ['open-training-public', tenantId, themeFilter, searchTerm],
    queryFn: () =>
      openPortalApi.getPublicTrainingPrograms({
        sectorTheme: themeFilter !== 'all' ? themeFilter : undefined,
        search: searchTerm || undefined,
      }),
    enabled: isPublic,
  });

  const { data: adminProgsData, isLoading: isAdminProgsLoading } = useQuery({
    queryKey: ['open-training-admin-progs', tenantId],
    queryFn: () => openPortalApi.listProgramsAdmin(),
    enabled: !isPublic,
  });

  const activeProgId = selectedProgId || adminProgsData?.items?.[0]?.id || '';
  const { data: adminAppsData, refetch: refetchApps } = useQuery({
    queryKey: ['open-training-apps', tenantId, activeProgId],
    queryFn: () => openPortalApi.listApplicationsAdmin(activeProgId),
    enabled: !isPublic && Boolean(activeProgId) && adminTab !== 'programs',
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['open-training-public'] });
    queryClient.invalidateQueries({ queryKey: ['open-training-admin-progs'] });
    queryClient.invalidateQueries({ queryKey: ['open-training-apps'] });
  };

  const applyMutation = useMutation({
    mutationFn: () => {
      if (!applyModalProg) throw new Error('तालिम छानिएको छैन।');
      return openPortalApi.applyTrainingPublic(applyModalProg.id, applyForm);
    },
    onSuccess: (res) => {
      invalidateAll();
      setApplyModalProg(null);
      setNotice({
        type: 'success',
        text: `तालिम आवेदन दर्ता सफल भयो! तपाईंको दर्ता कोड: ${res.registrationCode} (सुरक्षित राख्नुहोस्)।`,
      });
      setApplyForm({ ...applyForm, applicantName: '', citizenshipNo: '', phone: '', email: '', motivation: '' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const trackMutation = useMutation({
    mutationFn: () => openPortalApi.trackTrainingPublic(trackCode),
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const verifyCertMutation = useMutation({
    mutationFn: (token: string) => openPortalApi.verifyCertificatePublic(token),
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  useEffect(() => {
    if (qrParam) {
      verifyCertMutation.mutate(qrParam);
    }
  }, [qrParam]);

  const createProgramMutation = useMutation({
    mutationFn: () =>
      openPortalApi.createProgramAdmin({
        ...newProgForm,
        fiscalYear: defaultFy,
        applicationDeadlineAt: newProgForm.applicationDeadlineAt
          ? new Date(newProgForm.applicationDeadlineAt).toISOString()
          : null,
      }),
    onSuccess: () => {
      invalidateAll();
      setShowCreateProgModal(false);
      setNotice({ type: 'success', text: 'नयाँ खुला तालिम कार्यक्रम प्रकाशित गरियो।' });
    },
  });

  const updateAppStatusMutation = useMutation({
    mutationFn: ({ appId, payload }: { appId: string; payload: Record<string, any> }) =>
      openPortalApi.updateApplicationStatusAdmin(appId, payload),
    onSuccess: () => {
      refetchApps();
      invalidateAll();
    },
  });

  const openPrintableCertificate = async (cert: TrainingCertificateItem, meta?: { municipalityName?: string; province?: string; address?: string; logoUrl?: string }) => {
    const verifyUrl = `${window.location.origin}/open-training?qr=${encodeURIComponent(cert.qrToken)}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });
    setPrintCertData({
      cert,
      municipalityName: meta?.municipalityName || palikaName,
      province: meta?.province || palikaProvince,
      address: meta?.address || palikaAddress,
      logoUrl: meta?.logoUrl || logoUrl,
      qrDataUrl,
    });
  };

  const issueCertificateMutation = useMutation({
    mutationFn: (a: TrainingApplicationItem) =>
      openPortalApi.issueCertificateAdmin(a.programId, a.id, { attendancePercent: a.attendancePercent || 100 }),
    onSuccess: async (res) => {
      refetchApps();
      invalidateAll();
      await openPrintableCertificate(res.certificate, res);
      setNotice({ type: 'success', text: `QR प्रमाणपत्र जारी गरियो (${res.certificate.certificateNo})।` });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const handleUploadSupportingDoc = async (file: File) => {
    try {
      const res = await openPortalApi.uploadTrainingDoc(file);
      setApplyForm((f) => ({ ...f, supportingDocUrl: res.url }));
      setNotice({ type: 'success', text: `दस्तावेज अपलोड सफल (${res.filename})।` });
    } catch (e: any) {
      setNotice({ type: 'error', text: e?.response?.data?.detail || e.message });
    }
  };

  const programsList = isPublic ? pubData?.items || [] : adminProgsData?.items || [];
  const applicationsList = adminAppsData?.items || [];
  const headerPalika = isPublic ? pubData?.municipalityName || palikaName : palikaName;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', padding: isPublic ? '1.2rem' : '0', maxWidth: '1260px', margin: '0 auto', color: '#0F172A' }}>
      {/* Hero Banner */}
      <div
        className="no-print"
        style={{
          background: 'linear-gradient(135deg, #064E3B 0%, #047857 55%, #0D9488 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '1.35rem 1.5rem',
          boxShadow: '0 10px 26px rgba(4, 120, 87, 0.22)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
          <div>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '0.16rem 0.65rem', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 800 }}>
              {isPublic ? 'खुला नागरिक तालिम र सीप विकास पोर्टल' : 'पालिका तालिम व्यवस्थापन, छनोट र QR प्रमाणपत्र केन्द्र'}
            </span>
            <h1 style={{ margin: '0.45rem 0 0', fontSize: '1.48rem', fontWeight: 800 }}>
              {headerPalika} — खुला नागरिक तालिम, अनलाइन सहभागिता तथा QR प्रमाणपत्र प्रणाली
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#D1FAE5' }}>
              सीपमूलक तालिम अनलाइन आवेदन, दोहोरो दर्ता रोकथाम, छनोट सूची, हाजिरी ट्र्याकिङ र Dynamic Letterhead + QR प्रमाणपत्र
            </p>
          </div>
          <div style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: '10px', padding: '0.6rem 0.9rem', fontSize: '0.8rem', fontWeight: 700 }}>
            आ.व. {isPublic ? pubData?.fiscalYear || defaultFy : defaultFy} • सक्रिय तालिम: {programsList.filter((p) => p.isAcceptingApplications).length}
          </div>
        </div>
      </div>

      {notice && (
        <div className="no-print" style={{ padding: '0.75rem 1rem', borderRadius: '10px', border: `1px solid ${notice.type === 'success' ? '#86EFAC' : '#FCA5A5'}`, backgroundColor: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2', color: notice.type === 'success' ? '#166534' : '#991B1B', fontWeight: 700, fontSize: '0.84rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}><X size={16} /></button>
        </div>
      )}

      {/* Tabs */}
      {isPublic ? (
        <div className="no-print" style={{ ...cardStyle, padding: '0.6rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'programs' as PublicTab, label: '१. खुलेका नागरिक तालिम सूचना', icon: GraduationCap },
            { id: 'track' as PublicTab, label: '२. मेरो आवेदन र छनोट स्टेटस', icon: Search },
            { id: 'verify' as PublicTab, label: '३. QR तालिम प्रमाणपत्र प्रमाणीकरण', icon: QrCode },
          ].map((t) => {
            const Icon = t.icon;
            const active = publicTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setPublicTab(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.68rem', borderRadius: '10px', border: active ? '1.5px solid #047857' : '1px solid #E2E8F0', backgroundColor: active ? '#047857' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                <Icon size={16} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="no-print" style={{ ...cardStyle, padding: '0.65rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'programs' as AdminTab, label: '१. तालिम कार्यक्रम सिर्जना र कोटा व्यवस्थापन', icon: GraduationCap },
            { id: 'applications' as AdminTab, label: '२. नागरिक आवेदन र छनोट सूची (Shortlist/Select)', icon: Users },
            { id: 'attendance' as AdminTab, label: '३. हाजिरी % र तालिम नतिजा अद्यावधिक', icon: CheckCircle2 },
            { id: 'certificates' as AdminTab, label: '४. QR डिजिटल प्रमाणपत्र र Dynamic Letterhead प्रिन्ट', icon: Award },
          ].map((t) => {
            const Icon = t.icon;
            const active = adminTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setAdminTab(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.68rem', borderRadius: '10px', border: active ? '1.5px solid #047857' : '1px solid #E2E8F0', backgroundColor: active ? '#047857' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                <Icon size={16} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TRAINING PROGRAMS GRID (Public or Admin) */}
      {((isPublic && publicTab === 'programs') || (!isPublic && adminTab === 'programs')) && (
        <div className="no-print" style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input type="text" placeholder="तालिमको नाम वा प्रशिक्षक खोज्नुहोस्..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ ...inputStyle, width: '230px' }} />
              <select value={themeFilter} onChange={(e) => setThemeFilter(e.target.value)} style={{ ...inputStyle, width: '230px' }}>
                <option value="all">सबै विषयगत क्षेत्रहरू</option>
                {TRAINING_THEMES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            {!isPublic && (
              <button type="button" onClick={() => setShowCreateProgModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <Plus size={15} /> नयाँ तालिम थप्नुहोस्
              </button>
            )}
          </div>

          {(isPublic ? isPubLoading : isAdminProgsLoading) ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>तालिम कार्यक्रम लोड हुँदैछ...</div>
          ) : programsList.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
              हाल कुनै खुला नागरिक तालिम कार्यक्रम उपलब्ध छैन।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '0.9rem' }}>
              {programsList.map((p) => (
                <div key={p.id} style={{ ...cardStyle, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.55rem', backgroundColor: '#F8FFFC' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#047857', backgroundColor: '#D1FAE5', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      {p.programCode} • {p.sectorTheme}
                    </span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: p.isAcceptingApplications ? '#DCFCE7' : '#FEE2E2', color: p.isAcceptingApplications ? '#166534' : '#991B1B' }}>
                      {p.isAcceptingApplications ? 'आवेदन खुला' : p.status}
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800 }}>{p.title}</h3>
                  <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                    प्रशिक्षक/संस्था: <strong>{p.trainerOrInstitute}</strong> • लक्षित: {p.targetGroup}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#334155', flexWrap: 'wrap', gap: '0.35rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><MapPin size={12} /> {p.venue}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><Calendar size={12} /> {p.startDateBs} – {p.endDateBs} ({p.durationDays} दिन)</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.45rem', borderTop: '1px solid #E2E8F0' }}>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0F172A' }}>
                      कोटा: {p.quotaSeats} सिट • आवेदक: {p.applicantCount ?? 0} • छानिएका: {p.selectedCount ?? 0}
                    </span>
                    {isPublic ? (
                      <button
                        type="button"
                        disabled={!p.isAcceptingApplications}
                        onClick={() => setApplyModalProg(p)}
                        style={{ padding: '0.42rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: p.isAcceptingApplications ? '#047857' : '#CBD5E1', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: p.isAcceptingApplications ? 'pointer' : 'not-allowed' }}
                      >
                        {p.isAcceptingApplications ? 'अनलाइन आवेदन दिनुहोस्' : 'बन्द'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProgId(p.id);
                          setAdminTab('applications');
                        }}
                        style={{ padding: '0.42rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                      >
                        आवेदक र प्रमाणपत्र ({p.applicantCount ?? 0})
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PUBLIC: TRACK APPLICATION */}
      {isPublic && publicTab === 'track' && (
        <div className="no-print" style={{ ...cardStyle, padding: '1.2rem' }}>
          <h3 style={{ margin: '0 0 0.6rem', fontWeight: 800 }}>मेरो तालिम आवेदन तथा छनोट अवस्था जाँच</h3>
          <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '460px' }}>
            <input type="text" placeholder="दर्ता कोड (उदा: TRN-A1B2C3)" value={trackCode} onChange={(e) => setTrackCode(e.target.value)} style={inputStyle} />
            <button type="button" onClick={() => trackMutation.mutate()} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>जाँच गर्नुहोस्</button>
          </div>
          {trackMutation.data && (
            <div style={{ marginTop: '0.85rem', padding: '0.85rem', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div>आवेदक: <strong>{trackMutation.data.applicantName}</strong> (वडा {trackMutation.data.wardNo})</div>
              <div>तालिम: <strong>{trackMutation.data.programTitle}</strong> ({trackMutation.data.startDateBs})</div>
              <div>छनोट अवस्था: <strong>{trackMutation.data.selectionStatus}</strong> • हाजिरी: {trackMutation.data.attendancePercent}% • नतिजा: {trackMutation.data.completionResult}</div>
              {trackMutation.data.certificateQrToken && (
                <div style={{ marginTop: '0.35rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyTokenInput(trackMutation.data.certificateQrToken || '');
                      setPublicTab('verify');
                      verifyCertMutation.mutate(trackMutation.data.certificateQrToken || '');
                    }}
                    style={{ padding: '0.35rem 0.75rem', borderRadius: '6px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}
                  >
                    डिजिटल प्रमाणपत्र प्रमाणित गर्नुहोस् ({trackMutation.data.certificateNo})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* PUBLIC: QR CERTIFICATE VERIFICATION */}
      {isPublic && publicTab === 'verify' && (
        <div className="no-print" style={{ ...cardStyle, padding: '1.2rem' }}>
          <h3 style={{ margin: '0 0 0.6rem', fontWeight: 800 }}>तालिम प्रमाणपत्र QR प्रमाणीकरण (Digital Verification)</h3>
          <div style={{ display: 'flex', gap: '0.5rem', maxWidth: '480px' }}>
            <input type="text" placeholder="प्रमाणपत्र QR टोकन (उदा: TRNQR-...)" value={verifyTokenInput} onChange={(e) => setVerifyTokenInput(e.target.value)} style={inputStyle} />
            <button type="button" onClick={() => verifyCertMutation.mutate(verifyTokenInput)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>प्रमाणित</button>
          </div>
          {verifyCertMutation.data && (
            <div style={{ marginTop: '0.9rem', padding: '1rem', borderRadius: '10px', backgroundColor: verifyCertMutation.data.valid ? '#ECFDF5' : '#FEF2F2', border: '1px solid #86EFAC' }}>
              <div style={{ fontWeight: 800, color: verifyCertMutation.data.valid ? '#166534' : '#991B1B', marginBottom: '0.4rem' }}>
                {verifyCertMutation.data.valid ? '✓ आधिकारिक तालिम प्रमाणपत्र प्रमाणित भयो' : '✗ प्रमाणपत्र रद्द गरिएको छ'}
              </div>
              <div style={{ fontSize: '0.84rem' }}>
                सहभागी: <strong>{verifyCertMutation.data.certificate.participantName}</strong> (नागरिकता: {verifyCertMutation.data.certificate.citizenshipNo})<br />
                तालिम: <strong>{verifyCertMutation.data.certificate.trainingTitle}</strong><br />
                संस्था/प्रशिक्षक: {verifyCertMutation.data.certificate.trainerOrInstitute} • हाजिरी: {verifyCertMutation.data.certificate.attendancePercent}%<br />
                प्रमाणपत्र नं.: <strong>{verifyCertMutation.data.certificate.certificateNo}</strong> • जारी मिति: {verifyCertMutation.data.certificate.issuedDateBs}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADMIN: APPLICATIONS / ATTENDANCE / CERTIFICATES */}
      {!isPublic && adminTab !== 'programs' && (
        <div className="no-print" style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>सहभागी छनोट, हाजिरी र QR प्रमाणपत्र व्यवस्थापन</h2>
            <select value={activeProgId} onChange={(e) => setSelectedProgId(e.target.value)} style={{ ...inputStyle, width: '340px' }}>
              {programsList.map((p) => (
                <option key={p.id} value={p.id}>{p.programCode} — {p.title}</option>
              ))}
            </select>
          </div>

          {applicationsList.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>यस तालिममा कुनै आवेदन दर्ता भएको छैन।</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.79rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem' }}>दर्ता कोड र आवेदक</th>
                    <th style={{ padding: '0.5rem' }}>नागरिकता / वडा / वर्ग</th>
                    <th style={{ padding: '0.5rem' }}>छनोट अवस्था</th>
                    <th style={{ padding: '0.5rem' }}>हाजिरी %</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>QR प्रमाणपत्र</th>
                  </tr>
                </thead>
                <tbody>
                  {applicationsList.map((a) => (
                    <tr key={a.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.5rem' }}>
                        <div style={{ fontWeight: 700 }}>{a.applicantName}</div>
                        <div style={{ fontSize: '0.69rem', color: '#64748B' }}>{a.registrationCode} • {a.phone}</div>
                      </td>
                      <td style={{ padding: '0.5rem' }}>ना.नं. {a.citizenshipNo} • वडा {a.wardNo} ({a.targetCategory})</td>
                      <td style={{ padding: '0.5rem' }}>
                        <select
                          value={a.selectionStatus}
                          onChange={(e) => updateAppStatusMutation.mutate({ appId: a.id, payload: { selectionStatus: e.target.value } })}
                          style={{ ...inputStyle, width: '130px', padding: '0.28rem' }}
                        >
                          <option value="applied">दर्ता (Applied)</option>
                          <option value="shortlisted">सर्टलिस्ट</option>
                          <option value="selected">छनोट (Selected)</option>
                          <option value="rejected">अस्वीकृत</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          defaultValue={a.attendancePercent}
                          onBlur={(e) => updateAppStatusMutation.mutate({ appId: a.id, payload: { attendancePercent: Number(e.target.value) } })}
                          style={{ ...inputStyle, width: '72px', padding: '0.28rem' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                        {a.certificate ? (
                          <button
                            type="button"
                            onClick={() => openPrintableCertificate(a.certificate!)}
                            style={{ padding: '0.32rem 0.68rem', borderRadius: '6px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            <Printer size={12} /> प्रिन्ट ({a.certificate.certificateNo})
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={a.selectionStatus !== 'selected' || issueCertificateMutation.isPending}
                            onClick={() => issueCertificateMutation.mutate(a)}
                            style={{ padding: '0.32rem 0.68rem', borderRadius: '6px', border: 'none', backgroundColor: a.selectionStatus === 'selected' ? '#047857' : '#CBD5E1', color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', cursor: a.selectionStatus === 'selected' ? 'pointer' : 'not-allowed' }}
                          >
                            QR प्रमाणपत्र जारी
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PRINTABLE DYNAMIC LETTERHEAD CERTIFICATE MODAL */}
      {printCertData && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1400, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '820px', padding: '1.5rem', maxHeight: '95vh', overflowY: 'auto' }}>
            <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <button type="button" onClick={() => window.print()} style={{ padding: '0.45rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Printer size={14} /> प्रिन्ट / PDF
              </button>
              <button type="button" onClick={() => setPrintCertData(null)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>बन्द</button>
            </div>
            <div style={{ border: '6px double #0F4C81', padding: '2rem', borderRadius: '8px', backgroundColor: '#FFFDF7' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #B91C1C', paddingBottom: '0.75rem', marginBottom: '1.2rem' }}>
                <img src={printCertData.logoUrl} alt="Logo" style={{ width: '74px', height: '74px', objectFit: 'contain' }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.85rem', color: '#B91C1C', fontWeight: 700 }}>{printCertData.province}</div>
                  <div style={{ fontSize: '1.45rem', color: '#B91C1C', fontWeight: 900 }}>{printCertData.municipalityName}</div>
                  <div style={{ fontSize: '0.82rem', color: '#1E293B', fontWeight: 700 }}>{printCertData.address}</div>
                </div>
                <img src={printCertData.qrDataUrl} alt="QR Verification" style={{ width: '88px', height: '88px', border: '1px solid #CBD5E1' }} />
              </div>

              <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                <span style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', padding: '0.35rem 1.4rem', borderRadius: '999px', fontSize: '1.1rem', fontWeight: 800 }}>
                  तालिम प्रमाण-पत्र (TRAINING CERTIFICATE)
                </span>
              </div>

              <p style={{ fontSize: '1rem', lineHeight: 1.85, textAlign: 'justify', color: '#0F172A' }}>
                प्रस्तुत प्रमाण-पत्र श्री/सुश्री <strong>{printCertData.cert.participantName}</strong> (नागरिकता नं.: <strong>{printCertData.cert.citizenshipNo}</strong>, वडा नं. {printCertData.cert.wardNo}) ले यस {printCertData.municipalityName} र <strong>{printCertData.cert.trainerOrInstitute}</strong> द्वारा मिति <strong>{printCertData.cert.startDateBs}</strong> देखि <strong>{printCertData.cert.endDateBs}</strong> सम्म सञ्चालित <strong>“{printCertData.cert.trainingTitle}”</strong> विषयको तालिममा <strong>{printCertData.cert.attendancePercent}%</strong> हाजिरीसहित सफलतापूर्वक सहभागी भई उत्तीर्ण गर्नुभएकोले स-सम्मान प्रदान गरिएको छ।
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '2.2rem', fontSize: '0.82rem' }}>
                <div>
                  <div>प्रमाणपत्र नं.: <strong>{printCertData.cert.certificateNo}</strong></div>
                  <div>QR टोकन: <code>{printCertData.cert.qrToken}</code></div>
                  <div>जारी मिति (वि.सं.): {printCertData.cert.issuedDateBs}</div>
                </div>
                <div style={{ textAlign: 'center', borderTop: '1px dashed #334155', paddingTop: '0.35rem', minWidth: '180px' }}>
                  <strong>{printCertData.cert.issuedByName}</strong><br />प्रमाणित गर्ने अधिकारी
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PUBLIC MODAL: APPLY TO TRAINING */}
      {applyModalProg && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '600px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>अनलाइन तालिम आवेदन: {applyModalProg.title}</h3>
              <button type="button" onClick={() => setApplyModalProg(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>आवेदकको पूरा नाम*</label>
                <input type="text" value={applyForm.applicantName} onChange={(e) => setApplyForm({ ...applyForm, applicantName: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>नागरिकता नं.*</label>
                <input type="text" value={applyForm.citizenshipNo} onChange={(e) => setApplyForm({ ...applyForm, citizenshipNo: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>वडा नं.*</label>
                <input type="number" min="1" max="32" value={applyForm.wardNo} onChange={(e) => setApplyForm({ ...applyForm, wardNo: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>मोबाइल नं.*</label>
                <input type="text" value={applyForm.phone} onChange={(e) => setApplyForm({ ...applyForm, phone: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>लक्षित समूह</label>
                <input type="text" value={applyForm.targetCategory} onChange={(e) => setApplyForm({ ...applyForm, targetCategory: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>शैक्षिक योग्यता / अनुभव</label>
                <input type="text" value={applyForm.qualification} onChange={(e) => setApplyForm({ ...applyForm, qualification: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>नागरिकता वा सिफारिस प्रति (.pdf/.jpg/.png)</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUploadSupportingDoc(e.target.files[0])} style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>तालिम लिनुको उद्देश्य</label>
                <textarea rows={2} value={applyForm.motivation} onChange={(e) => setApplyForm({ ...applyForm, motivation: e.target.value })} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setApplyModalProg(null)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
              <button type="button" disabled={applyMutation.isPending} onClick={() => applyMutation.mutate()} style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Send size={14} /> आवेदन दर्ता गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN MODAL: CREATE TRAINING PROGRAM */}
      {showCreateProgModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '620px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>नयाँ खुला नागरिक तालिम प्रकाशन</h3>
              <button type="button" onClick={() => setShowCreateProgModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>तालिमको शीर्षक*</label>
                <input type="text" value={newProgForm.title} onChange={(e) => setNewProgForm({ ...newProgForm, title: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>विषयगत क्षेत्र</label>
                <select value={newProgForm.sectorTheme} onChange={(e) => setNewProgForm({ ...newProgForm, sectorTheme: e.target.value })} style={inputStyle}>
                  {TRAINING_THEMES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>प्रशिक्षक / संस्था</label>
                <input type="text" value={newProgForm.trainerOrInstitute} onChange={(e) => setNewProgForm({ ...newProgForm, trainerOrInstitute: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>कोटा सिट संख्या</label>
                <input type="number" value={newProgForm.quotaSeats} onChange={(e) => setNewProgForm({ ...newProgForm, quotaSeats: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>स्थान</label>
                <input type="text" value={newProgForm.venue} onChange={(e) => setNewProgForm({ ...newProgForm, venue: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सुरु मिति (वि.सं.)</label>
                <input type="text" value={newProgForm.startDateBs} onChange={(e) => setNewProgForm({ ...newProgForm, startDateBs: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>अन्त्य मिति (वि.सं.)</label>
                <input type="text" value={newProgForm.endDateBs} onChange={(e) => setNewProgForm({ ...newProgForm, endDateBs: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>आवेदन अन्तिम समय (AD)</label>
                <input type="datetime-local" value={newProgForm.applicationDeadlineAt} onChange={(e) => setNewProgForm({ ...newProgForm, applicationDeadlineAt: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>लक्षित समूह</label>
                <input type="text" value={newProgForm.targetGroup} onChange={(e) => setNewProgForm({ ...newProgForm, targetGroup: e.target.value })} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowCreateProgModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
              <button type="button" disabled={createProgramMutation.isPending} onClick={() => createProgramMutation.mutate()} style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#047857', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>तालिम प्रकाशित गर्नुहोस्</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

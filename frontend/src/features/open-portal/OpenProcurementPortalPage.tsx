import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  LockOpen,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trophy,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  openPortalApi,
  type BoqItem,
  type ProcurementNoticeItem,
  type VendorSubmissionItem,
} from '../../api/openPortal';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';

type AdminTab = 'notices' | 'rosters' | 'evaluate' | 'awards';
type PublicTab = 'notices' | 'vendor_register' | 'track';

const NOTICE_TYPE_LABELS: Record<string, string> = {
  goods: 'मालसामान आपूर्ति (Goods)',
  works: 'निर्माण कार्य (Works)',
  consulting: 'परामर्श सेवा (Consulting/EOI)',
};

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

const formatNpr = (amt?: number | null): string => {
  const v = Number(amt || 0);
  if (v >= 10000000) return `रु. ${(v / 10000000).toFixed(2)} करोड`;
  if (v >= 100000) return `रु. ${(v / 100000).toFixed(2)} लाख`;
  return `रु. ${v.toLocaleString()}`;
};

export const OpenProcurementPortalPage: React.FC<{ isPublic?: boolean }> = ({ isPublic = false }) => {
  const queryClient = useQueryClient();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();
  const defaultFy = activeFiscalYear || currentFiscalYear?.name || '२०८३/०८४';
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const [publicTab, setPublicTab] = useState<PublicTab>('notices');
  const [adminTab, setAdminTab] = useState<AdminTab>('notices');
  const [noticeTypeFilter, setNoticeTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Selected notice for bidding or comparative evaluation
  const [bidModalNotice, setBidModalNotice] = useState<ProcurementNoticeItem | null>(null);
  const [evalNoticeId, setEvalNoticeId] = useState<string>('');
  const [showCreateNoticeModal, setShowCreateNoticeModal] = useState(false);

  // Track lookups
  const [trackCode, setTrackCode] = useState('');
  const [vendorTrackInput, setVendorTrackInput] = useState('');

  // Public Vendor Registration Form
  const [vendorForm, setVendorForm] = useState({
    firmName: '',
    contactPerson: '',
    panVatNo: '',
    registrationNo: '',
    taxClearanceFy: defaultFy,
    vendorType: 'supplier',
    sectorCategory: 'निर्माण तथा पूर्वाधार / सामग्री आपूर्ति',
    wardNo: 1,
    address: '',
    phone: '',
    email: '',
    registrationDocUrl: '',
    taxClearanceUrl: '',
  });

  // Public Bid/Proposal Form
  const [bidForm, setBidForm] = useState({
    vendorName: '',
    panVatNo: '',
    phone: '',
    email: '',
    quotedAmountNpr: 0,
    technicalProposalSummary: '',
    technicalDocUrl: '',
    financialDocUrl: '',
    itemRates: [] as Array<{ itemName: string; unit: string; qty: number; unitRate: number }>,
  });

  // Admin Create Notice Form
  const [newNoticeForm, setNewNoticeForm] = useState({
    title: '',
    noticeType: 'goods',
    procurementMethod: 'sq',
    estimatedAmountNpr: 500000,
    boqTorSummary: '',
    publishDateBs: '२०८३-०९-०१',
    deadlineDateBs: '२०८३-०९-१५',
    deadlineAt: '',
    syncToProcurement: true,
    boqText: 'कम्प्युटर तथा प्रिन्टर सेट|थान|5\nनेटवर्क उपकरण जडान|सेट|1',
  });

  // Queries
  const { data: pubData, isLoading: isPubLoading } = useQuery({
    queryKey: ['open-procurement-public', tenantId, noticeTypeFilter, searchTerm],
    queryFn: () =>
      openPortalApi.getPublicProcurementOverview({
        noticeType: noticeTypeFilter !== 'all' ? noticeTypeFilter : undefined,
        search: searchTerm || undefined,
      }),
    enabled: isPublic,
  });

  const { data: adminNoticesData, isLoading: isAdminNoticesLoading } = useQuery({
    queryKey: ['open-procurement-admin-notices', tenantId, noticeTypeFilter],
    queryFn: () =>
      openPortalApi.listNoticesAdmin({
        noticeType: noticeTypeFilter !== 'all' ? noticeTypeFilter : undefined,
      }),
    enabled: !isPublic,
  });

  const { data: adminRostersData } = useQuery({
    queryKey: ['open-procurement-admin-rosters', tenantId],
    queryFn: () => openPortalApi.listRostersAdmin(),
    enabled: !isPublic && (adminTab === 'rosters' || adminTab === 'notices'),
  });

  const activeEvalNoticeId = evalNoticeId || adminNoticesData?.items?.[0]?.id || '';
  const { data: submissionsData, refetch: refetchSubmissions } = useQuery({
    queryKey: ['open-procurement-submissions', tenantId, activeEvalNoticeId],
    queryFn: () => openPortalApi.listSubmissionsAdmin(activeEvalNoticeId),
    enabled: !isPublic && Boolean(activeEvalNoticeId) && (adminTab === 'evaluate' || adminTab === 'awards'),
  });

  const [evalScores, setEvalScores] = useState<Record<string, { tech: number; fin: number; status: string; remarks: string }>>({});

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['open-procurement-public'] });
    queryClient.invalidateQueries({ queryKey: ['open-procurement-admin-notices'] });
    queryClient.invalidateQueries({ queryKey: ['open-procurement-admin-rosters'] });
    queryClient.invalidateQueries({ queryKey: ['open-procurement-submissions'] });
  };

  const handleUploadStrictDoc = async (file: File, onUrl: (url: string) => void) => {
    try {
      const res = await openPortalApi.uploadProcurementDoc(file);
      onUrl(res.url);
      setNotice({ type: 'success', text: `दस्तावेज सुरक्षित रूपमा अपलोड भयो (${res.filename})।` });
    } catch (e: any) {
      setNotice({ type: 'error', text: e?.response?.data?.detail || e.message });
    }
  };

  const registerVendorMutation = useMutation({
    mutationFn: () => openPortalApi.registerVendorPublic(vendorForm),
    onSuccess: (res) => {
      invalidateAll();
      setNotice({
        type: 'success',
        text: `सूचीकृत दर्ता आवेदन सफल भयो! तपाईंको दर्ता टोकन: ${res.rosterToken} (अवस्था: समीक्षाधीन)।`,
      });
      setVendorForm({ ...vendorForm, firmName: '', panVatNo: '', registrationNo: '', phone: '', email: '' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const submitBidMutation = useMutation({
    mutationFn: () => {
      if (!bidModalNotice) throw new Error('सूचना छानिएको छैन।');
      return openPortalApi.submitBidPublic(bidModalNotice.id, bidForm);
    },
    onSuccess: (res) => {
      invalidateAll();
      setBidModalNotice(null);
      setNotice({
        type: 'success',
        text: `दरभाउ/प्रस्ताव सिलबन्दी रूपमा पेश भयो! ट्र्याकिङ कोड: ${res.submissionCode} (सुरक्षित राख्नुहोस्)।`,
      });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const trackSubQuery = useMutation({
    mutationFn: () => openPortalApi.trackSubmissionPublic(trackCode),
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const trackVendorQuery = useMutation({
    mutationFn: () => openPortalApi.trackVendorPublic(vendorTrackInput),
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const createNoticeMutation = useMutation({
    mutationFn: () => {
      const boqItems: BoqItem[] = newNoticeForm.boqText
        .split('\n')
        .map((ln) => ln.trim())
        .filter(Boolean)
        .map((ln) => {
          const [itemName = '', unit = 'थान', qty = '1'] = ln.split('|').map((x) => x.trim());
          return { itemName, unit, qty: Number(qty) || 1 };
        });
      return openPortalApi.createNoticeAdmin({
        ...newNoticeForm,
        fiscalYear: defaultFy,
        boqItems,
        deadlineAt: newNoticeForm.deadlineAt ? new Date(newNoticeForm.deadlineAt).toISOString() : null,
      });
    },
    onSuccess: () => {
      invalidateAll();
      setShowCreateNoticeModal(false);
      setNotice({ type: 'success', text: 'नयाँ खरिद / परामर्श सूचना प्रकाशित गरियो।' });
    },
    onError: (e: any) => setNotice({ type: 'error', text: e?.response?.data?.detail || e.message }),
  });

  const rosterDecisionMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'approved' | 'rejected' }) =>
      openPortalApi.decideRosterAdmin(id, { decision }),
    onSuccess: () => {
      invalidateAll();
      setNotice({ type: 'success', text: 'आपूर्तिकर्ता/परामर्शदाता सूची अवस्था अद्यावधिक गरियो।' });
    },
  });

  const openSealedMutation = useMutation({
    mutationFn: (id: string) => openPortalApi.openSealedSubmissions(id),
    onSuccess: (res) => {
      refetchSubmissions();
      invalidateAll();
      setNotice({ type: 'success', text: `${res.openedCount} वटा सिलबन्दी प्रस्ताव खोलियो। अब मूल्याङ्कन गर्न सकिन्छ।` });
    },
  });

  const evaluateMutation = useMutation({
    mutationFn: (submissions: VendorSubmissionItem[]) => {
      const evaluations = submissions.map((s) => {
        const sc = evalScores[s.id];
        return {
          submissionId: s.id,
          technicalScore: sc?.tech ?? s.technicalScore ?? 0,
          financialScore: sc?.fin ?? s.financialScore ?? 0,
          selectionResult: sc?.status || (s.selectionResult === 'submitted' ? 'qualified' : s.selectionResult),
          remarks: sc?.remarks ?? s.evaluatorRemarks ?? '',
        };
      });
      return openPortalApi.evaluateSubmissionsAdmin(activeEvalNoticeId, evaluations);
    },
    onSuccess: () => {
      refetchSubmissions();
      invalidateAll();
      setNotice({ type: 'success', text: 'तुलनात्मक मूल्याङ्कन स्कोर र वरीयता (Rank) सुरक्षित गरियो।' });
    },
  });

  const awardMutation = useMutation({
    mutationFn: (submissionId: string) => openPortalApi.awardNoticeWinner(activeEvalNoticeId, submissionId),
    onSuccess: () => {
      refetchSubmissions();
      invalidateAll();
      setNotice({ type: 'success', text: 'विजयी आपूर्तिकर्ता/परामर्शदाता छनोट र ई-बोलपत्र सिङ्क सम्पन्न भयो।' });
    },
  });

  const openBidModal = (n: ProcurementNoticeItem) => {
    setBidForm({
      vendorName: '',
      panVatNo: '',
      phone: '',
      email: '',
      quotedAmountNpr: n.estimatedAmountNpr || 0,
      technicalProposalSummary: '',
      technicalDocUrl: '',
      financialDocUrl: '',
      itemRates: (n.boqItems || []).map((b) => ({
        itemName: b.itemName,
        unit: b.unit,
        qty: b.qty,
        unitRate: 0,
      })),
    });
    setBidModalNotice(n);
  };

  const noticesList = isPublic ? pubData?.notices || [] : adminNoticesData?.items || [];
  const approvedVendors = pubData?.approvedVendors || [];
  const adminRosters = adminRostersData?.items || [];
  const evalSubmissions = submissionsData?.items || [];
  const headerPalika = isPublic ? pubData?.municipalityName || palikaName : palikaName;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem', padding: isPublic ? '1.2rem' : '0', maxWidth: '1260px', margin: '0 auto', color: '#0F172A' }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0A2540 0%, #0F4C81 60%, #1D4ED8 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '1.35rem 1.5rem',
          boxShadow: '0 10px 26px rgba(15, 76, 129, 0.22)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center' }}>
          <div>
            <span style={{ backgroundColor: 'rgba(16, 185, 129, 0.22)', border: '1px solid rgba(16,185,129,0.5)', color: '#A7F3D0', padding: '0.16rem 0.65rem', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 800 }}>
              {isPublic ? 'सार्वजनिक ई-खरिद, दरभाउ तथा परामर्श सेवा पोर्टल' : 'पालिका प्रशासन — ई-खरिद र रोस्टर नियन्त्रण'}
            </span>
            <h1 style={{ margin: '0.45rem 0 0', fontSize: '1.48rem', fontWeight: 800 }}>
              {headerPalika} — एकीकृत खरिद, परामर्श तथा आपूर्तिकर्ता रोस्टर प्रणाली
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#CBD5E1' }}>
              सूचीकृत फर्म/परामर्शदाता दर्ता, सिलबन्दी अनलाइन दरभाउ/ToR प्रस्ताव पेश, र पारदर्शी तुलनात्मक मूल्याङ्कन (Comparative Sheet)
            </p>
          </div>
          <div style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: '10px', padding: '0.6rem 0.9rem', fontSize: '0.8rem', fontWeight: 700 }}>
            आ.व. {isPublic ? pubData?.fiscalYear || defaultFy : defaultFy} • खुलेका सूचना: {noticesList.filter((n) => n.isAcceptingSubmissions).length}
          </div>
        </div>
      </div>

      {notice && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', border: `1px solid ${notice.type === 'success' ? '#86EFAC' : '#FCA5A5'}`, backgroundColor: notice.type === 'success' ? '#ECFDF5' : '#FEF2F2', color: notice.type === 'success' ? '#166534' : '#991B1B', fontWeight: 700, fontSize: '0.84rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}><X size={16} /></button>
        </div>
      )}

      {/* Navigation Tabs: Balanced 2-row Admin Dock OR Mobile-friendly Public Tabs */}
      {isPublic ? (
        <div style={{ ...cardStyle, padding: '0.6rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'notices' as PublicTab, label: '१. खुलेका खरिद / परामर्श सूचना', icon: Briefcase },
            { id: 'vendor_register' as PublicTab, label: '२. आपूर्तिकर्ता / परामर्शदाता दर्ता', icon: Building2 },
            { id: 'track' as PublicTab, label: '३. सूचीकृत रोस्टर र आवेदन स्टेटस जाँच', icon: Search },
          ].map((t) => {
            const Icon = t.icon;
            const active = publicTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setPublicTab(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.68rem', borderRadius: '10px', border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0', backgroundColor: active ? '#0F4C81' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                <Icon size={16} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div style={{ ...cardStyle, padding: '0.65rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
          {[
            { id: 'notices' as AdminTab, label: '१. खरिद / परामर्श सूचना व्यवस्थापन (BOQ/ToR)', icon: FileText },
            { id: 'rosters' as AdminTab, label: '२. आपूर्तिकर्ता / परामर्शदाता रोस्टर स्वीकृति', icon: Users },
            { id: 'evaluate' as AdminTab, label: '३. सिलबन्दी प्रस्ताव र तुलनात्मक मूल्याङ्कन (Comparative)', icon: ShieldCheck },
            { id: 'awards' as AdminTab, label: '४. विजयी छनोट र ई-बोलपत्र सिङ्क नतिजा', icon: Trophy },
          ].map((t) => {
            const Icon = t.icon;
            const active = adminTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setAdminTab(t.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', padding: '0.68rem', borderRadius: '10px', border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0', backgroundColor: active ? '#0F4C81' : '#F8FAFC', color: active ? '#FFFFFF' : '#1E293B', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}>
                <Icon size={16} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* VIEW: NOTICES (Public or Admin) */}
      {((isPublic && publicTab === 'notices') || (!isPublic && adminTab === 'notices')) && (
        <div style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input type="text" placeholder="सूचना नं. वा शीर्षक खोज्नुहोस्..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ ...inputStyle, width: '230px' }} />
              <select value={noticeTypeFilter} onChange={(e) => setNoticeTypeFilter(e.target.value)} style={{ ...inputStyle, width: '220px' }}>
                <option value="all">सबै प्रकार (Goods/Works/Consulting)</option>
                <option value="goods">मालसामान आपूर्ति (Goods)</option>
                <option value="works">निर्माण कार्य (Works)</option>
                <option value="consulting">परामर्श सेवा (Consulting)</option>
              </select>
            </div>
            {!isPublic && (
              <button type="button" onClick={() => setShowCreateNoticeModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                <Plus size={15} /> नयाँ खरिद/परामर्श सूचना
              </button>
            )}
          </div>

          {(isPublic ? isPubLoading : isAdminNoticesLoading) ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>सूचनाहरू लोड हुँदैछन्...</div>
          ) : noticesList.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
              हाल कुनै खरिद वा परामर्श सूचना प्रकाशित गरिएको छैन।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '0.9rem' }}>
              {noticesList.map((n) => (
                <div key={n.id} style={{ ...cardStyle, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', backgroundColor: '#FAFCFF' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0F4C81', backgroundColor: '#E0F2FE', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      {n.noticeNo} • {NOTICE_TYPE_LABELS[n.noticeType] || n.noticeType}
                    </span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: n.isAcceptingSubmissions ? '#DCFCE7' : '#FEE2E2', color: n.isAcceptingSubmissions ? '#166534' : '#991B1B' }}>
                      {n.isAcceptingSubmissions ? 'आवेदन खुला' : `बन्द (${n.status})`}
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>{n.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.77rem', color: '#475569' }}>{n.boqTorSummary || 'BOQ / ToR विवरण संलग्न'}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#334155', paddingTop: '0.4rem', borderTop: '1px solid #E2E8F0' }}>
                    <span>अनुमानित: <strong>{formatNpr(n.estimatedAmountNpr)}</strong></span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock size={12} /> म्याद: <strong>{n.deadlineDateBs || '-'}</strong>
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.2rem' }}>
                    <span style={{ fontSize: '0.72rem', color: '#64748B' }}>प्राप्त प्रस्ताव: {n.submissionCount ?? 0} वटा</span>
                    {isPublic ? (
                      <button
                        type="button"
                        disabled={!n.isAcceptingSubmissions}
                        onClick={() => openBidModal(n)}
                        style={{ padding: '0.42rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: n.isAcceptingSubmissions ? '#059669' : '#CBD5E1', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: n.isAcceptingSubmissions ? 'pointer' : 'not-allowed' }}
                      >
                        {n.isAcceptingSubmissions ? 'दरभाउ / प्रस्ताव पेश गर्नुहोस्' : 'म्याद समाप्त'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEvalNoticeId(n.id);
                          setAdminTab('evaluate');
                        }}
                        style={{ padding: '0.42rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer' }}
                      >
                        प्रस्ताव मूल्याङ्कन ({n.submissionCount ?? 0})
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PUBLIC: VENDOR / CONSULTANT ROSTER REGISTRATION */}
      {isPublic && publicTab === 'vendor_register' && (
        <div style={{ ...cardStyle, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>आपूर्तिकर्ता / निर्माण व्यवसायी / परामर्शदाता सूचीकृत दर्ता फाराम</h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.78rem', color: '#64748B' }}>
              दर्ता प्रमाणपत्र र कर चुक्ता (.pdf, .jpg, .png मात्र) सहित पालिकाको खरिद रोस्टरमा सूचीकृत हुनुहोस्:
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>फर्म / संस्था / परामर्शदाताको नाम*</label>
              <input type="text" value={vendorForm.firmName} onChange={(e) => setVendorForm({ ...vendorForm, firmName: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>PAN / VAT नं.*</label>
              <input type="text" value={vendorForm.panVatNo} onChange={(e) => setVendorForm({ ...vendorForm, panVatNo: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>प्रकार*</label>
              <select value={vendorForm.vendorType} onChange={(e) => setVendorForm({ ...vendorForm, vendorType: e.target.value })} style={inputStyle}>
                <option value="supplier">आपूर्तिकर्ता (Supplier)</option>
                <option value="contractor">निर्माण व्यवसायी (Contractor)</option>
                <option value="consultant">परामर्शदाता / विशेषज्ञ (Consultant)</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>विषयगत क्षेत्र</label>
              <input type="text" value={vendorForm.sectorCategory} onChange={(e) => setVendorForm({ ...vendorForm, sectorCategory: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>सम्पर्क व्यक्ति</label>
              <input type="text" value={vendorForm.contactPerson} onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>फोन नं.</label>
              <input type="text" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>फर्म दर्ता प्रमाणपत्र (.pdf/.jpg/.png)</label>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUploadStrictDoc(e.target.files[0], (url) => setVendorForm((f) => ({ ...f, registrationDocUrl: url })))} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>कर चुक्ता प्रमाणपत्र (.pdf/.jpg/.png)</label>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUploadStrictDoc(e.target.files[0], (url) => setVendorForm((f) => ({ ...f, taxClearanceUrl: url })))} style={inputStyle} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" disabled={registerVendorMutation.isPending} onClick={() => registerVendorMutation.mutate()} style={{ padding: '0.55rem 1.35rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
              रोस्टर दर्ता आवेदन पठाउनुहोस्
            </button>
          </div>
        </div>
      )}

      {/* PUBLIC: TRACK SUBMISSION + APPROVED DIRECTORY */}
      {isPublic && publicTab === 'track' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.9rem' }}>
            <div style={{ ...cardStyle, padding: '1.1rem' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontWeight: 800 }}>दरभाउ / प्रस्ताव स्टेटस जाँच</h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="text" placeholder="ट्र्याकिङ कोड (उदा: SUB-A1B2C3)" value={trackCode} onChange={(e) => setTrackCode(e.target.value)} style={inputStyle} />
                <button type="button" onClick={() => trackSubQuery.mutate()} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>खोज</button>
              </div>
              {trackSubQuery.data && (
                <div style={{ marginTop: '0.75rem', padding: '0.75rem', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.8rem' }}>
                  <div>फर्म: <strong>{trackSubQuery.data.vendorName}</strong></div>
                  <div>सूचना: {trackSubQuery.data.noticeTitle}</div>
                  <div>सिलबन्दी अवस्था: <strong>{trackSubQuery.data.sealedLockStatus}</strong> • नतिजा: <strong>{trackSubQuery.data.selectionResult}</strong></div>
                </div>
              )}
            </div>
            <div style={{ ...cardStyle, padding: '1.1rem' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontWeight: 800 }}>रोस्टर दर्ता स्वीकृति जाँच</h3>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="text" placeholder="टोकन (VR-...) वा PAN/VAT नं." value={vendorTrackInput} onChange={(e) => setVendorTrackInput(e.target.value)} style={inputStyle} />
                <button type="button" onClick={() => trackVendorQuery.mutate()} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>जाँच</button>
              </div>
              {trackVendorQuery.data && (
                <div style={{ marginTop: '0.75rem', padding: '0.75rem', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.8rem' }}>
                  <div>फर्म: <strong>{trackVendorQuery.data.firmName}</strong></div>
                  <div>अवस्था: <strong>{trackVendorQuery.data.approvalStatus}</strong> ({trackVendorQuery.data.rosterToken})</div>
                </div>
              )}
            </div>
          </div>

          <div style={{ ...cardStyle, padding: '1.1rem' }}>
            <h3 style={{ margin: '0 0 0.65rem', fontWeight: 800 }}>स्वीकृत सूचीकृत आपूर्तिकर्ता तथा परामर्शदाता रोस्टर ({approvedVendors.length})</h3>
            {approvedVendors.length === 0 ? (
              <div style={{ color: '#64748B', fontSize: '0.82rem' }}>हाल स्वीकृत रोस्टर विवरण उपलब्ध छैन।</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', textAlign: 'left', borderBottom: '1px solid #E2E8F0' }}>
                    <th style={{ padding: '0.5rem' }}>रोस्टर कोड</th>
                    <th style={{ padding: '0.5rem' }}>फर्म / परामर्शदाता</th>
                    <th style={{ padding: '0.5rem' }}>प्रकार र क्षेत्र</th>
                    <th style={{ padding: '0.5rem' }}>ठेगाना</th>
                  </tr>
                </thead>
                <tbody>
                  {approvedVendors.map((v) => (
                    <tr key={v.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.5rem', fontWeight: 700 }}>{v.rosterToken}</td>
                      <td style={{ padding: '0.5rem', fontWeight: 700 }}>{v.firmName}</td>
                      <td style={{ padding: '0.5rem' }}>{v.vendorType} • {v.sectorCategory}</td>
                      <td style={{ padding: '0.5rem' }}>{v.address || `वडा ${v.wardNo}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ADMIN: VENDOR ROSTER MANAGEMENT */}
      {!isPublic && adminTab === 'rosters' && (
        <div style={{ ...cardStyle, padding: '1.2rem' }}>
          <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', fontWeight: 800 }}>आपूर्तिकर्ता तथा परामर्शदाता रोस्टर स्वीकृति तालिका</h2>
          {adminRosters.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>कुनै रोस्टर आवेदन दर्ता भएको छैन।</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '0.55rem' }}>फर्म / परामर्शदाता</th>
                    <th style={{ padding: '0.55rem' }}>PAN/VAT र सम्पर्क</th>
                    <th style={{ padding: '0.55rem' }}>प्रकार / क्षेत्र</th>
                    <th style={{ padding: '0.55rem' }}>कागजात</th>
                    <th style={{ padding: '0.55rem' }}>अवस्था</th>
                    <th style={{ padding: '0.55rem', textAlign: 'right' }}>CAO निर्णय</th>
                  </tr>
                </thead>
                <tbody>
                  {adminRosters.map((v) => (
                    <tr key={v.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.55rem' }}>
                        <div style={{ fontWeight: 700 }}>{v.firmName}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{v.rosterToken}</div>
                      </td>
                      <td style={{ padding: '0.55rem' }}>{v.panVatNo} • {v.phone || '-'}</td>
                      <td style={{ padding: '0.55rem' }}>{v.vendorType} • {v.sectorCategory}</td>
                      <td style={{ padding: '0.55rem', fontSize: '0.72rem' }}>
                        {v.registrationDocUrl ? <a href={v.registrationDocUrl} target="_blank" rel="noreferrer">दर्ता</a> : '-'} {' / '}
                        {v.taxClearanceUrl ? <a href={v.taxClearanceUrl} target="_blank" rel="noreferrer">कर चुक्ता</a> : '-'}
                      </td>
                      <td style={{ padding: '0.55rem', fontWeight: 700 }}>{v.approvalStatus}</td>
                      <td style={{ padding: '0.55rem', textAlign: 'right', display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                        <button type="button" onClick={() => rosterDecisionMutation.mutate({ id: v.id, decision: 'approved' })} style={{ padding: '0.3rem 0.55rem', borderRadius: '6px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><CheckCircle2 size={12} /> स्वीकृत</button>
                        <button type="button" onClick={() => rosterDecisionMutation.mutate({ id: v.id, decision: 'rejected' })} style={{ padding: '0.3rem 0.55rem', borderRadius: '6px', border: 'none', backgroundColor: '#DC2626', color: '#FFFFFF', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><XCircle size={12} /> अस्वीकृत</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ADMIN: COMPARATIVE EVALUATION & AWARD */}
      {!isPublic && (adminTab === 'evaluate' || adminTab === 'awards') && (
        <div style={{ ...cardStyle, padding: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                {adminTab === 'evaluate' ? 'सिलबन्दी प्रस्ताव खोल्ने र तुलनात्मक मूल्याङ्कन (Comparative Sheet)' : 'विजयी छनोट र ठेक्का/परामर्श सिङ्क'}
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select value={activeEvalNoticeId} onChange={(e) => setEvalNoticeId(e.target.value)} style={{ ...inputStyle, width: '320px' }}>
                {noticesList.map((n) => (
                  <option key={n.id} value={n.id}>{n.noticeNo} — {n.title}</option>
                ))}
              </select>
              {activeEvalNoticeId && (
                <button type="button" onClick={() => openSealedMutation.mutate(activeEvalNoticeId)} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: 'none', backgroundColor: '#D97706', color: '#FFFFFF', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <LockOpen size={14} /> सिलबन्दी खोल्नुहोस् (Unseal)
                </button>
              )}
            </div>
          </div>

          {evalSubmissions.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>यस सूचनामा कुनै प्रस्ताव प्राप्त भएको छैन।</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.79rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem' }}>वरीयता</th>
                    <th style={{ padding: '0.5rem' }}>प्रस्तावक फर्म / PAN</th>
                    <th style={{ padding: '0.5rem' }}>अवस्था</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>कबोल रकम (रु.)</th>
                    <th style={{ padding: '0.5rem' }}>प्राविधिक स्कोर</th>
                    <th style={{ padding: '0.5rem' }}>आर्थिक स्कोर</th>
                    <th style={{ padding: '0.5rem' }}>जम्मा स्कोर</th>
                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>विजयी छनोट</th>
                  </tr>
                </thead>
                <tbody>
                  {evalSubmissions.map((s) => {
                    const cur = evalScores[s.id] || {
                      tech: s.technicalScore || 0,
                      fin: s.financialScore || 0,
                      status: s.selectionResult,
                      remarks: s.evaluatorRemarks || '',
                    };
                    return (
                      <tr key={s.id} style={{ borderBottom: '1px solid #E2E8F0', backgroundColor: s.selectionResult === 'selected' ? '#ECFDF5' : 'transparent' }}>
                        <td style={{ padding: '0.5rem', fontWeight: 800 }}>#{s.evaluationRank ?? '-'}</td>
                        <td style={{ padding: '0.5rem' }}>
                          <div style={{ fontWeight: 700 }}>{s.vendorName}</div>
                          <div style={{ fontSize: '0.69rem', color: '#64748B' }}>{s.submissionCode} • PAN: {s.panVatNo}</div>
                        </td>
                        <td style={{ padding: '0.5rem' }}>
                          {s.sealedLockStatus === 'sealed' ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: '#B45309', fontWeight: 700 }}><Lock size={12} /> सिलबन्दी</span>
                          ) : (
                            <span>{s.selectionResult}</span>
                          )}
                        </td>
                        <td style={{ padding: '0.5rem', textAlign: 'right', fontWeight: 700 }}>
                          {s.sealedLockStatus === 'sealed' ? 'गोप्य (सिलबन्दी)' : formatNpr(s.quotedAmountNpr)}
                        </td>
                        <td style={{ padding: '0.5rem' }}>
                          <input type="number" disabled={s.sealedLockStatus === 'sealed'} value={cur.tech} onChange={(e) => setEvalScores({ ...evalScores, [s.id]: { ...cur, tech: Number(e.target.value) } })} style={{ ...inputStyle, width: '72px' }} />
                        </td>
                        <td style={{ padding: '0.5rem' }}>
                          <input type="number" disabled={s.sealedLockStatus === 'sealed'} value={cur.fin} onChange={(e) => setEvalScores({ ...evalScores, [s.id]: { ...cur, fin: Number(e.target.value) } })} style={{ ...inputStyle, width: '72px' }} />
                        </td>
                        <td style={{ padding: '0.5rem', fontWeight: 800 }}>{(cur.tech + cur.fin).toFixed(1)}</td>
                        <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                          <button
                            type="button"
                            disabled={s.sealedLockStatus === 'sealed' || awardMutation.isPending}
                            onClick={() => awardMutation.mutate(s.id)}
                            style={{ padding: '0.35rem 0.7rem', borderRadius: '6px', border: 'none', backgroundColor: s.selectionResult === 'selected' ? '#059669' : '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', cursor: s.sealedLockStatus === 'sealed' ? 'not-allowed' : 'pointer' }}
                          >
                            {s.selectionResult === 'selected' ? '✓ छनोट भएको' : 'विजयी छनोट'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                <button type="button" onClick={() => evaluateMutation.mutate(evalSubmissions)} style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>
                  स्कोर गणना र स्वचालित Rank सुरक्षित गर्नुहोस्
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PUBLIC MODAL: SUBMIT BID / PROPOSAL */}
      {bidModalNotice && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '680px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>प्रस्ताव पेश: {bidModalNotice.title}</h3>
              <button type="button" onClick={() => setBidModalNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>फर्म / परामर्शदाताको नाम*</label>
                <input type="text" value={bidForm.vendorName} onChange={(e) => setBidForm({ ...bidForm, vendorName: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>PAN / VAT नं.*</label>
                <input type="text" value={bidForm.panVatNo} onChange={(e) => setBidForm({ ...bidForm, panVatNo: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>सम्पर्क फोन</label>
                <input type="text" value={bidForm.phone} onChange={(e) => setBidForm({ ...bidForm, phone: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>कुल कबोल रकम (रु.)*</label>
                <input type="number" min="1" value={bidForm.quotedAmountNpr} onChange={(e) => setBidForm({ ...bidForm, quotedAmountNpr: Number(e.target.value) })} style={inputStyle} />
              </div>
            </div>

            {bidForm.itemRates.length > 0 && (
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '0.65rem' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, marginBottom: '0.4rem' }}>BOQ दररेट विवरण (स्वचालित जम्मा):</div>
                {bidForm.itemRates.map((ir, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.4rem', alignItems: 'center', marginBottom: '0.35rem', fontSize: '0.78rem' }}>
                    <span>{ir.itemName} ({ir.qty} {ir.unit})</span>
                    <input
                      type="number"
                      placeholder="दर (रु.)"
                      value={ir.unitRate}
                      onChange={(e) => {
                        const rate = Number(e.target.value);
                        const next = bidForm.itemRates.map((row, idx) => (idx === i ? { ...row, unitRate: rate } : row));
                        const total = next.reduce((acc, r) => acc + r.qty * r.unitRate, 0);
                        setBidForm({ ...bidForm, itemRates: next, quotedAmountNpr: total > 0 ? total : bidForm.quotedAmountNpr });
                      }}
                      style={inputStyle}
                    />
                    <strong>{formatNpr(ir.qty * ir.unitRate)}</strong>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div>
                <label style={labelStyle}>प्राविधिक प्रस्ताव (.pdf/.jpg/.png)</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUploadStrictDoc(e.target.files[0], (url) => setBidForm((f) => ({ ...f, technicalDocUrl: url })))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>आर्थिक प्रस्ताव (.pdf/.jpg/.png)</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && handleUploadStrictDoc(e.target.files[0], (url) => setBidForm((f) => ({ ...f, financialDocUrl: url })))} style={inputStyle} />
              </div>
            </div>
            <div>
              <label style={labelStyle}>संक्षिप्त प्राविधिक अनुभव / कार्ययोजना</label>
              <textarea rows={2} value={bidForm.technicalProposalSummary} onChange={(e) => setBidForm({ ...bidForm, technicalProposalSummary: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setBidModalNotice(null)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
              <button type="button" disabled={submitBidMutation.isPending} onClick={() => submitBidMutation.mutate()} style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Send size={14} /> सिलबन्दी प्रस्ताव पेश गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN MODAL: CREATE NOTICE */}
      {showCreateNoticeModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1300, padding: '1rem' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', width: '100%', maxWidth: '640px', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800 }}>नयाँ खरिद / परामर्श सूचना प्रकाशन</h3>
              <button type="button" onClick={() => setShowCreateNoticeModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>सूचनाको शीर्षक*</label>
                <input type="text" value={newNoticeForm.title} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, title: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>प्रकार</label>
                <select value={newNoticeForm.noticeType} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, noticeType: e.target.value })} style={inputStyle}>
                  <option value="goods">मालसामान आपूर्ति (Goods)</option>
                  <option value="works">निर्माण कार्य (Works)</option>
                  <option value="consulting">परामर्श सेवा (Consulting)</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>खरिद विधि</label>
                <select value={newNoticeForm.procurementMethod} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, procurementMethod: e.target.value })} style={inputStyle}>
                  <option value="sq">सिलबन्दी दरभाउपत्र (SQ)</option>
                  <option value="ncb">खुला बोलपत्र (NCB)</option>
                  <option value="direct">सोझै खरिद (Direct)</option>
                  <option value="consulting">परामर्श सेवा (EOI/RFP)</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>लागत अनुमान (रु.)</label>
                <input type="number" value={newNoticeForm.estimatedAmountNpr} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, estimatedAmountNpr: Number(e.target.value) })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>आवेदन अन्तिम मिति (वि.सं.)</label>
                <input type="text" value={newNoticeForm.deadlineDateBs} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, deadlineDateBs: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>स्वचालित म्याद समय (AD Cutoff)</label>
                <input type="datetime-local" value={newNoticeForm.deadlineAt} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, deadlineAt: e.target.value })} style={inputStyle} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, marginTop: '1.2rem' }}>
                <input type="checkbox" checked={newNoticeForm.syncToProcurement} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, syncToProcurement: e.target.checked })} />
                ई-बोलपत्र मोड्युलसँग सिङ्क गर्नुहोस्
              </label>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>BOQ वस्तुहरू (`नाम|एकाइ|परिमाण` प्रति पंक्ति)</label>
                <textarea rows={3} value={newNoticeForm.boqText} onChange={(e) => setNewNoticeForm({ ...newNoticeForm, boqText: e.target.value })} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowCreateNoticeModal(false)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
              <button type="button" disabled={createNoticeMutation.isPending} onClick={() => createNoticeMutation.mutate()} style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, cursor: 'pointer' }}>सूचना प्रकाशित गर्नुहोस्</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

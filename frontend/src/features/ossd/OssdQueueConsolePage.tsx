import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  HeartHandshake,
  Layers,
  MessageSquareHeart,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings2,
  Tv,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { ossdApi, type IssueTokenPayload, type OssdToken } from '../../api/ossd';
import { OssdFeedbackPanel } from './OssdFeedbackPanel';
import { OssdKpiReportPanel } from './OssdKpiReportPanel';
import { OssdGovernancePanel } from './OssdGovernancePanel';
import { CitizenPortalPage } from '../citizen-portal/CitizenPortalPage';
import { Citizen360Page } from '../citizen-360/Citizen360Page';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number | null | undefined) =>
  String(v ?? '').replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

const PRIORITY_OPTIONS = [
  { code: 'normal', label: 'सामान्य सेवाग्राही', badgeColor: '#475569', bg: '#f1f5f9' },
  { code: 'pregnant_lactating', label: 'गर्भवती तथा सुत्केरी महिला (प्राथमिकता)', badgeColor: '#be185d', bg: '#fce7f3' },
  { code: 'senior_citizen', label: 'ज्येष्ठ नागरिक (प्राथमिकता)', badgeColor: '#b45309', bg: '#fef3c7' },
  { code: 'disability', label: 'अपाङ्गता भएका व्यक्ति (प्राथमिकता)', badgeColor: '#6d28d9', bg: '#ede9fe' },
  { code: 'infirm', label: 'अशक्त व्यक्ति (प्राथमिकता)', badgeColor: '#9f1239', bg: '#ffe4e6' },
  { code: 'woman_with_child_under_5', label: '५ वर्ष मुनिका नाबालक साथमा आएका महिला (प्राथमिकता)', badgeColor: '#0369a1', bg: '#e0f2fe' },
];

const QUICK_SERVICES = [
  'नागरिकता सिफारिस',
  'जन्म / मृत्यु / विवाह दर्ता',
  'व्यवसाय दर्ता तथा नवीकरण',
  'मालपोत / एकीकृत सम्पत्ति कर',
  'घर नक्सा पास / निर्माण इजाजत',
  'सामाजिक सुरक्षा भत्ता',
  'नाता प्रमाणित सिफारिस',
  'गुनासो / सूचना माग',
];

const DESK_ORDER = ['help_desk', 'darta_chalani', 'subject_branch', 'revenue_desk', 'delivery_desk'];

const STATUS_BADGE: Record<string, { label: string; bg: string; color: string }> = {
  waiting: { label: 'प्रतीक्षारत', bg: '#fef3c7', color: '#92400e' },
  called: { label: 'बोलाइएको', bg: '#dbeafe', color: '#1e40af' },
  serving: { label: 'सेवामा', bg: '#dcfce7', color: '#166534' },
  completed: { label: 'सम्पन्न', bg: '#e2e8f0', color: '#334155' },
  no_show: { label: 'अनुपस्थित', bg: '#fee2e2', color: '#991b1b' },
  cancelled: { label: 'रद्द', bg: '#f1f5f9', color: '#64748b' },
};

export const OssdQueueConsolePage: React.FC<{
  defaultTab?: 'queue' | 'citizens' | 'feedback' | 'kpi' | 'governance';
  defaultCitizenView?: 'registry' | '360';
}> = ({ defaultTab = 'queue', defaultCitizenView = 'registry' }) => {
  const queryClient = useQueryClient();
  const [mainTab, setMainTab] = useState<'queue' | 'citizens' | 'feedback' | 'kpi' | 'governance'>(defaultTab);
  const [citizenView, setCitizenView] = useState<'registry' | '360'>(defaultCitizenView);
  const [wardNumber, setWardNumber] = useState<number>(0);
  const [activeDesk, setActiveDesk] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [printToken, setPrintToken] = useState<OssdToken | null>(null);
  const [transferToken, setTransferToken] = useState<OssdToken | null>(null);
  const [transferTarget, setTransferTarget] = useState<string>('darta_chalani');
  const [transferAppNo, setTransferAppNo] = useState<string>('');
  const [transferBranch, setTransferBranch] = useState<string>('');
  const [transferRemarks, setTransferRemarks] = useState<string>('');
  const [transferSms, setTransferSms] = useState<boolean>(false);
  const [lookupQuery, setLookupQuery] = useState<string>('');
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [returningInfo, setReturningInfo] = useState<any>(null);

  const [form, setForm] = useState<IssueTokenPayload>({
    citizenName: '',
    citizenPhone: '',
    citizenshipNo: '',
    serviceName: 'नागरिकता सिफारिस',
    priorityType: 'normal',
    wardNumber: 0,
    startDeskCode: 'help_desk',
    slaTargetMinutes: 30,
    isOfflineBackentry: false,
    sendSms: false,
    remarks: '',
  });

  const { data: desks = [] } = useQuery({
    queryKey: ['ossd-desks', wardNumber],
    queryFn: () => ossdApi.getDesks(wardNumber),
  });

  const { data: stats } = useQuery({
    queryKey: ['ossd-stats', wardNumber],
    queryFn: () => ossdApi.getStats({ wardNumber }),
    refetchInterval: 8000,
  });

  const { data: tokens = [], isLoading, refetch } = useQuery({
    queryKey: ['ossd-tokens', wardNumber, activeDesk, statusFilter, search],
    queryFn: () =>
      ossdApi.listTokens({
        wardNumber,
        deskCode: activeDesk,
        status: statusFilter,
        search: search.trim() || undefined,
      }),
    refetchInterval: 8000,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['ossd-tokens'] });
    queryClient.invalidateQueries({ queryKey: ['ossd-stats'] });
    queryClient.invalidateQueries({ queryKey: ['ossd-live-display'] });
  };

  const issueMutation = useMutation({
    mutationFn: (payload: IssueTokenPayload) => ossdApi.issueToken(payload),
    onSuccess: (created) => {
      toast.success(`टोकन ${created.tokenNo} सफलतापूर्वक जारी भयो!`);
      setShowIssueModal(false);
      setPrintToken(created);
      setForm((prev) => ({
        ...prev,
        citizenName: '',
        citizenPhone: '',
        citizenshipNo: '',
        remarks: '',
      }));
      invalidateAll();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'टोकन जारी गर्न सकिएन।');
    },
  });

  const callNextMutation = useMutation({
    mutationFn: (deskCode: string) => ossdApi.callNext(deskCode, wardNumber),
    onSuccess: (tok) => {
      toast.success(`टोकन ${tok.tokenNo} (${tok.currentCounterNo}) मा बोलाइयो!`);
      invalidateAll();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'यस डेस्कमा प्रतीक्षारत टोकन छैन।');
    },
  });

  const actionMutation = useMutation({
    mutationFn: ({ tokenId, payload }: { tokenId: string; payload: any }) =>
      ossdApi.performAction(tokenId, payload),
    onSuccess: (updated, vars) => {
      const actionLabels: Record<string, string> = {
        call: 'बोलाइयो',
        recall: 'पुनः बोलाइयो',
        start_serving: 'सेवा सुरु भयो',
        transfer: 'अर्को डेस्कमा सारियो',
        complete: 'सेवा सम्पन्न भयो',
        no_show: 'अनुपस्थित चिन्ह लगाइयो',
        cancel: 'रद्द गरियो',
      };
      toast.success(`टोकन ${updated.tokenNo}: ${actionLabels[vars.payload.action] || 'अद्यावधिक भयो'}`);
      setTransferToken(null);
      invalidateAll();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'कार्य सम्पन्न गर्न सकिएन।');
    },
  });

  const nextDeskFor = (currentCode: string): string => {
    const idx = DESK_ORDER.indexOf(currentCode);
    if (idx >= 0 && idx < DESK_ORDER.length - 1) return DESK_ORDER[idx + 1];
    return 'delivery_desk';
  };

  const openTransferModal = (tok: OssdToken) => {
    setTransferToken(tok);
    setTransferTarget(nextDeskFor(tok.currentDeskCode));
    setTransferAppNo(tok.applicationNo || '');
    setTransferBranch(tok.assignedBranch || '');
    setTransferRemarks('');
    setTransferSms(false);
  };

  const handleCitizenLookup = async () => {
    const q = lookupQuery.trim() || String(form.citizenshipNo || form.citizenPhone || '').trim();
    if (q.length < 3) {
      toast.error('नागरिकता नं., NID वा मोबाइल नम्बर प्रविष्टि गर्नुहोस्।');
      return;
    }
    setLookupLoading(true);
    try {
      const data = await ossdApi.lookupReturningCitizen(q);
      setReturningInfo(data);
      if (data.found) {
        setForm((prev) => ({
          ...prev,
          citizenName: data.fullName || prev.citizenName,
          citizenPhone: data.phone || prev.citizenPhone,
          citizenshipNo: data.citizenshipNo || prev.citizenshipNo,
          priorityType:
            data.suggestedPriorityType && data.suggestedPriorityType !== 'normal'
              ? data.suggestedPriorityType
              : prev.priorityType,
        }));
        toast.success(`पुनः सेवाग्राही पहिचान भयो (${toNp(data.totalPreviousServices)} अघिल्ला सेवा) — विवरण अटो-फिल गरियो!`);
      } else {
        toast('नयाँ सेवाग्राही — पहिलो पटक विवरण दर्ता हुँदैछ।');
      }
    } catch {
      toast.error('सेवाग्राही खोजी गर्न सकिएन।');
    } finally {
      setLookupLoading(false);
    }
  };

  const handlePrintSlip = (tok: OssdToken) => {
    const w = window.open('', '_blank', 'width=360,height=480');
    if (!w) return;
    w.document.write(`
      <html><head><title>टोकन ${tok.tokenNo}</title>
      <style>
        body { font-family: sans-serif; width: 280px; margin: 0 auto; padding: 12px; text-align: center; }
        .token { font-size: 42px; font-weight: 900; margin: 8px 0; letter-spacing: 2px; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: ${tok.isPriority ? '#fce7f3' : '#e2e8f0'}; color: ${tok.isPriority ? '#9d174d' : '#1e293b'}; }
        .meta { text-align: left; font-size: 12px; margin-top: 12px; border-top: 1px dashed #94a3b8; padding-top: 8px; line-height: 1.7; }
      </style></head><body>
        <div style="font-weight:700;font-size:14px;">एकद्वार सेवाकेन्द्र (OSSD)</div>
        <div style="font-size:11px;color:#475569;">${tok.wardNumber === 0 ? 'पालिका केन्द्र' : `वडा नं. ${toNp(tok.wardNumber)}`}</div>
        <div class="token">${tok.tokenNo}</div>
        <div class="badge">${tok.priorityLabelNp}</div>
        <div class="meta">
          <div><b>सेवाग्राही:</b> ${tok.citizenName}</div>
          <div><b>सेवा:</b> ${tok.serviceName}</div>
          <div><b>डेस्क / काउन्टर:</b> ${tok.currentCounterNo} (${tok.currentDeskNameNp})</div>
          <div><b>अनुमानित प्रतीक्षा:</b> करिब ${toNp(tok.estimatedWaitMinutes)} मिनेट</div>
          <div><b>मिति:</b> ${tok.tokenDate}</div>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  const deskLabelMap = useMemo(() => {
    const m: Record<string, string> = {};
    desks.forEach((d) => {
      m[d.deskCode] = `${d.counterNo} — ${d.deskNameNp}`;
    });
    return m;
  }, [desks]);

  return (
    <div style={{ padding: '1rem 1.25rem', maxWidth: '1480px', margin: '0 auto' }}>
      {/* Sleek Hero Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1rem',
          background: 'linear-gradient(135deg, #0c3b66 0%, #154d8c 55%, #1d4ed8 100%)',
          color: '#fff',
          padding: '1.15rem 1.4rem',
          borderRadius: '14px',
          boxShadow: '0 6px 20px rgba(15, 76, 129, 0.16)',
        }}
      >
        <div style={{ minWidth: '280px', flex: '1 1 360px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.73rem', fontWeight: 700, background: 'rgba(255,255,255,0.14)', padding: '0.2rem 0.65rem', borderRadius: '999px', marginBottom: '0.35rem' }}>
            एकद्वार सेवा प्रवाह कार्यविधि, २०८३ • एकीकृत नागरिक तथा सेवाकेन्द्र प्रणाली
          </div>
          <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, letterSpacing: '0.1px' }}>
            एकद्वार सेवाकेन्द्र (OSSD) तथा सेवाग्राही पोर्टल
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center', justifyContent: 'flex-end' }}>
          <select
            value={wardNumber}
            onChange={(e) => {
              const w = Number(e.target.value);
              setWardNumber(w);
              setForm((prev) => ({ ...prev, wardNumber: w }));
            }}
            style={{
              padding: '0.5rem 0.85rem',
              borderRadius: '9px',
              border: '1px solid rgba(255,255,255,0.32)',
              background: 'rgba(255,255,255,0.14)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            <option value={0} style={{ color: '#0f172a' }}>पालिका एकद्वार केन्द्र</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((w) => (
              <option key={w} value={w} style={{ color: '#0f172a' }}>
                वडा नं. {toNp(w)} सेवाकेन्द्र
              </option>
            ))}
          </select>

          <a
            href={`/ossd-tv?ward=${wardNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '9px',
              background: 'rgba(14, 165, 233, 0.92)',
              color: '#fff',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '0.85rem',
              boxShadow: '0 2px 8px rgba(14, 165, 233, 0.3)',
            }}
          >
            <Tv size={15} /> प्रतीक्षा कक्ष TV <ExternalLink size={12} />
          </a>

          <button
            onClick={() => setShowIssueModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 1rem',
              borderRadius: '9px',
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontWeight: 800,
              cursor: 'pointer',
              fontSize: '0.86rem',
              boxShadow: '0 2px 8px rgba(22, 163, 74, 0.35)',
            }}
          >
            <Plus size={16} /> नयाँ टोकन जारी
          </button>
        </div>
      </div>

      {/* Clean Single-Row Segmented Tab Bar */}
      <div
        style={{
          background: '#f1f5f9',
          padding: '5px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginBottom: '1.1rem',
          overflowX: 'auto',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(150px, 1fr))',
            gap: '5px',
          }}
        >
          {[
            { id: 'queue', label: 'टोकन र ५-डेस्क', sub: 'दफा ५', icon: <Layers size={15} /> },
            { id: 'citizens', label: 'सेवाग्राही लगत (KYC)', sub: 'नागरिक पोर्टल', icon: <UserCheck size={15} /> },
            { id: 'feedback', label: 'सन्तुष्टि र पृष्ठपोषण', sub: 'दफा ६', icon: <MessageSquareHeart size={15} /> },
            { id: 'kpi', label: 'KPI र प्रतिवेदन', sub: 'अनुसूची ६-७', icon: <BarChart3 size={15} /> },
            { id: 'governance', label: 'सञ्चालन र समिति', sub: 'दफा ९-१३', icon: <Settings2 size={15} /> },
          ].map((tab) => {
            const active = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  padding: '0.6rem 0.75rem',
                  borderRadius: '9px',
                  border: 'none',
                  background: active ? '#0f4c81' : 'transparent',
                  color: active ? '#fff' : '#334155',
                  fontWeight: active ? 800 : 700,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  whiteSpace: 'nowrap',
                  boxShadow: active ? '0 2px 8px rgba(15, 76, 129, 0.25)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    padding: '0.08rem 0.4rem',
                    borderRadius: '999px',
                    background: active ? 'rgba(255,255,255,0.2)' : '#e2e8f0',
                    color: active ? '#e0f2fe' : '#64748b',
                    fontWeight: 700,
                  }}
                >
                  {tab.sub}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {mainTab === 'citizens' ? (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'inline-flex', gap: '0.45rem', background: '#fff', padding: '0.35rem', borderRadius: '10px', border: '1px solid #e2e8f0', width: 'fit-content' }}>
            <button
              onClick={() => setCitizenView('registry')}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: '8px',
                border: 'none',
                background: citizenView === 'registry' ? '#0f4c81' : 'transparent',
                color: citizenView === 'registry' ? '#fff' : '#475569',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              सेवाग्राही दर्ता तथा लगत (KYC)
            </button>
            <button
              onClick={() => setCitizenView('360')}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: '8px',
                border: 'none',
                background: citizenView === '360' ? '#0f4c81' : 'transparent',
                color: citizenView === '360' ? '#fff' : '#475569',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              नागरिक ३६० (MDM) विश्लेषण
            </button>
          </div>
          <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            {citizenView === '360' ? <Citizen360Page /> : <CitizenPortalPage embedded />}
          </div>
        </div>
      ) : mainTab === 'feedback' ? (
        <OssdFeedbackPanel wardNumber={wardNumber} />
      ) : mainTab === 'kpi' ? (
        <OssdKpiReportPanel wardNumber={wardNumber} />
      ) : mainTab === 'governance' ? (
        <OssdGovernancePanel wardNumber={wardNumber} />
      ) : (
      <>
      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1.1rem',
        }}
      >
        {[
          { label: 'आजको कुल टोकन', value: toNp(stats?.totalTokens ?? 0), icon: <Users size={17} />, color: '#0f4c81', bg: '#eff6ff' },
          { label: 'प्राथमिकता सेवाग्राही', value: toNp(stats?.priorityTokens ?? 0), icon: <HeartHandshake size={17} />, color: '#be185d', bg: '#fdf2f8' },
          { label: 'प्रतीक्षारत (Waiting)', value: toNp(stats?.waitingCount ?? 0), icon: <Clock size={17} />, color: '#d97706', bg: '#fffbeb' },
          { label: 'सेवामा रहेका', value: toNp(stats?.servingCount ?? 0), icon: <Bell size={17} />, color: '#2563eb', bg: '#eff6ff' },
          { label: 'सम्पन्न सेवा', value: toNp(stats?.completedCount ?? 0), icon: <CheckCircle2 size={17} />, color: '#16a34a', bg: '#f0fdf4' },
          {
            label: 'औसत सेवा समय / SLA',
            value: `${toNp(stats?.avgServiceMinutes ?? 0)} मि. (${toNp(stats?.slaCompliancePct ?? 100)}%)`,
            icon: <Clock size={17} />,
            color: '#7c3aed',
            bg: '#f5f3ff',
          },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderTop: `3px solid ${card.color}`,
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '0.76rem', fontWeight: 700 }}>
              <span>{card.label}</span>
              <span style={{ color: card.color, background: card.bg, padding: '0.3rem', borderRadius: '8px', display: 'inline-flex' }}>{card.icon}</span>
            </div>
            <div style={{ marginTop: '0.35rem', fontSize: '1.3rem', fontWeight: 900, color: card.color }}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* 5-Desk Pipeline Header + Balanced Single-Row 5-Column Stepper (अनुसूची-३) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a' }}>
          अनुसूची-३: ५-डेस्क एकीकृत कार्यप्रवाह (डेस्क छान्नुहोस् वा अर्को टोकन बोलाउनुहोस्)
        </div>
        <button
          onClick={() => setActiveDesk('all')}
          style={{
            padding: '0.32rem 0.75rem',
            borderRadius: '999px',
            border: activeDesk === 'all' ? '1.5px solid #0f4c81' : '1px solid #cbd5e1',
            background: activeDesk === 'all' ? '#0f4c81' : '#fff',
            color: activeDesk === 'all' ? '#fff' : '#334155',
            fontSize: '0.76rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          सबै डेस्क एकीकृत दृश्य ({toNp(stats?.waitingCount ?? 0)} प्रतीक्षारत)
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.7rem',
          marginBottom: '1rem',
        }}
      >
        {desks.map((desk) => {
          const dStat = stats?.byDesk?.[desk.deskCode] || { waiting: 0, serving: 0, completed: 0 };
          const selected = activeDesk === desk.deskCode;
          return (
            <div
              key={desk.id}
              onClick={() => setActiveDesk(desk.deskCode)}
              style={{
                padding: '0.85rem 0.95rem',
                borderRadius: '12px',
                border: selected ? '2px solid #0f4c81' : '1px solid #e2e8f0',
                background: selected ? '#eff6ff' : '#fff',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.55rem',
                boxShadow: selected ? '0 4px 12px rgba(15, 76, 129, 0.12)' : '0 1px 2px rgba(0,0,0,0.03)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f4c81', background: '#dbeafe', padding: '0.12rem 0.5rem', borderRadius: '999px' }}>
                    चरण {toNp(desk.stepOrder)} • {desk.counterNo}
                  </span>
                  {dStat.waiting > 0 && (
                    <span
                      style={{
                        background: '#fef3c7',
                        color: '#92400e',
                        padding: '0.12rem 0.45rem',
                        borderRadius: '999px',
                        fontSize: '0.71rem',
                        fontWeight: 800,
                      }}
                    >
                      {toNp(dStat.waiting)} प्रतीक्षारत
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginTop: '0.4rem', lineHeight: 1.35 }}>
                  {desk.deskNameNp}
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  callNextMutation.mutate(desk.deskCode);
                }}
                disabled={callNextMutation.isPending || dStat.waiting === 0}
                style={{
                  width: '100%',
                  padding: '0.42rem 0.6rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: dStat.waiting > 0 ? '#0f4c81' : '#f1f5f9',
                  color: dStat.waiting > 0 ? '#fff' : '#94a3b8',
                  fontSize: '0.77rem',
                  fontWeight: 700,
                  cursor: dStat.waiting > 0 ? 'pointer' : 'not-allowed',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                }}
              >
                <Bell size={13} /> अर्को टोकन बोलाउनुहोस्
              </button>
            </div>
          );
        })}
      </div>

      {/* Filters Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#fff',
          padding: '0.85rem 1rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginBottom: '1rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: '240px', flex: 1, maxWidth: '380px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="टोकन नं., नाम, फोन वा दर्ता नम्बर खोज्नुहोस्..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem 0.5rem 2rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.88rem',
              }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
          >
            <option value="all">सबै अवस्था</option>
            <option value="waiting">प्रतीक्षारत</option>
            <option value="called">बोलाइएको</option>
            <option value="serving">सेवामा</option>
            <option value="completed">सम्पन्न</option>
            <option value="no_show">अनुपस्थित</option>
          </select>
        </div>

        <button
          onClick={() => refetch()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.85rem',
          }}
        >
          <RefreshCw size={14} /> रिफ्रेस
        </button>
      </div>

      {/* Token Queue Table */}
      <div
        style={{
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          overflowX: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '0.8rem' }}>टोकन नं.</th>
              <th style={{ padding: '0.8rem' }}>सेवाग्राही र प्राथमिकता वर्ग</th>
              <th style={{ padding: '0.8rem' }}>सेवा / दर्ता नं.</th>
              <th style={{ padding: '0.8rem' }}>हालको डेस्क / काउन्टर</th>
              <th style={{ padding: '0.8rem' }}>अवस्था</th>
              <th style={{ padding: '0.8rem' }}>समय / SLA</th>
              <th style={{ padding: '0.8rem', textAlign: 'right' }}>कार्य (Actions)</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  टोकन सूची लोड हुँदैछ...
                </td>
              </tr>
            ) : tokens.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                  आजको लागि कुनै टोकन भेटिएन। माथिको "नयाँ टोकन जारी गर्नुहोस्" बटनबाट सुरु गर्नुहोस्।
                </td>
              </tr>
            ) : (
              tokens.map((tok) => {
                const st = STATUS_BADGE[tok.status] || STATUS_BADGE.waiting;
                const isDone = tok.status === 'completed' || tok.status === 'cancelled';
                return (
                  <tr key={tok.id} style={{ borderBottom: '1px solid #f1f5f9', background: tok.isPriority && !isDone ? '#fffbfe' : '#fff' }}>
                    <td style={{ padding: '0.8rem', fontWeight: 900, fontSize: '1.05rem', color: tok.isPriority ? '#be185d' : '#0f4c81' }}>
                      {tok.tokenNo}
                      {tok.isOfflineBackentry && (
                        <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>कागजी ब्याक-इन्ट्री</div>
                      )}
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{tok.citizenName}</div>
                      {tok.citizenPhone && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>फोन: {tok.citizenPhone}</div>}
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: '0.2rem',
                          padding: '0.12rem 0.5rem',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: tok.isPriority ? '#fce7f3' : '#f1f5f9',
                          color: tok.isPriority ? '#9d174d' : '#475569',
                        }}
                      >
                        {tok.priorityLabelNp}
                      </span>
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      <div style={{ fontWeight: 700, color: '#1e293b' }}>{tok.serviceName}</div>
                      {tok.applicationNo && (
                        <div style={{ fontSize: '0.76rem', color: '#0369a1', fontWeight: 600 }}>
                          दर्ता नं.: {tok.applicationNo}
                        </div>
                      )}
                      {tok.assignedBranch && (
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>शाखा: {tok.assignedBranch}</div>
                      )}
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f4c81' }}>{tok.currentCounterNo}</div>
                      <div style={{ fontSize: '0.76rem', color: '#475569' }}>{tok.currentDeskNameNp}</div>
                    </td>
                    <td style={{ padding: '0.8rem' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '0.22rem 0.65rem',
                          borderRadius: '999px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          background: st.bg,
                          color: st.color,
                        }}
                      >
                        {st.label}
                      </span>
                    </td>
                    <td style={{ padding: '0.8rem', fontSize: '0.8rem', color: '#475569' }}>
                      {tok.totalServiceMinutes != null ? (
                        <div>
                          <b>{toNp(tok.totalServiceMinutes)} मिनेट</b>{' '}
                          <span style={{ color: tok.isWithinSla ? '#16a34a' : '#dc2626', fontWeight: 700 }}>
                            ({tok.isWithinSla ? 'SLA भित्र' : 'SLA नाघेको'})
                          </span>
                        </div>
                      ) : (
                        <div>अनुमानित: {toNp(tok.estimatedWaitMinutes)} मि.</div>
                      )}
                      {tok.waitMinutes != null && <div>प्रतीक्षा: {toNp(tok.waitMinutes)} मि.</div>}
                    </td>
                    <td style={{ padding: '0.8rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.35rem', justifyContent: 'flex-end' }}>
                        <button
                          title="टोकन स्लिप प्रिन्ट"
                          onClick={() => handlePrintSlip(tok)}
                          style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                        >
                          <Printer size={14} />
                        </button>

                        {!isDone && (
                          <>
                            <button
                              onClick={() => actionMutation.mutate({ tokenId: tok.id, payload: { action: tok.status === 'called' ? 'recall' : 'call' } })}
                              style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', border: 'none', background: '#2563eb', color: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                              <Bell size={13} /> {tok.status === 'called' ? 'पुनः बोलाउनुहोस्' : 'बोलाउनुहोस्'}
                            </button>

                            {tok.status !== 'serving' && (
                              <button
                                onClick={() => actionMutation.mutate({ tokenId: tok.id, payload: { action: 'start_serving' } })}
                                style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', border: 'none', background: '#059669', color: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                              >
                                <Play size={13} /> सेवा सुरु
                              </button>
                            )}

                            <button
                              onClick={() => openTransferModal(tok)}
                              style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', border: 'none', background: '#7c3aed', color: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                              अर्को डेस्क <ArrowRight size={13} />
                            </button>

                            <button
                              onClick={() => actionMutation.mutate({ tokenId: tok.id, payload: { action: 'complete', sendSms: Boolean(tok.citizenPhone) } })}
                              style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', border: 'none', background: '#16a34a', color: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                              <CheckCircle2 size={13} /> सम्पन्न
                            </button>

                            <button
                              title="अनुपस्थित (No Show)"
                              onClick={() => actionMutation.mutate({ tokenId: tok.id, payload: { action: 'no_show' } })}
                              style={{ padding: '0.35rem 0.5rem', borderRadius: '6px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer' }}
                            >
                              <XCircle size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Issue New Token Modal */}
      {showIssueModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '560px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', fontWeight: 800, color: '#0f4c81' }}>
              नयाँ एकद्वार सेवा टोकन जारी गर्नुहोस्
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#64748b' }}>
              दफा ५(४) बमोजिम प्राथमिकता वर्ग छान्दा स्वचालित रूपमा प्राथमिकता टोकन (P-) जारी हुन्छ।
            </p>

            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {/* Returning Citizen Instant Recognition Bar (Once-Only Policy) */}
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '0.75rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#0369a1', marginBottom: '0.35rem' }}>
                  पुनः सेवाग्राही पहिचान (Once-Only KYC — नागरिकता / NID / मोबाइल नं.)
                </label>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <input
                    type="text"
                    placeholder="नागरिकता नं. वा मोबाइल नं. हालेर खोज्नुहोस्..."
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid #7dd3fc', fontSize: '0.84rem' }}
                  />
                  <button
                    type="button"
                    disabled={lookupLoading}
                    onClick={handleCitizenLookup}
                    style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    {lookupLoading ? 'खोजिँदै...' : 'पहिचान गर्नुहोस्'}
                  </button>
                </div>

                {returningInfo?.found && (
                  <div style={{ marginTop: '0.6rem', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '0.6rem 0.75rem', fontSize: '0.8rem', color: '#14532d' }}>
                    <div style={{ fontWeight: 800 }}>
                      ✓ पुनः सेवाग्राही पहिचान भयो: {returningInfo.fullName} ({toNp(returningInfo.totalPreviousServices)} पटक सेवा लिइसकेको)
                    </div>
                    <div style={{ marginTop: '0.2rem', color: '#166534' }}>
                      पुनः प्रयोगयोग्य कागजात: {toNp(returningInfo.reusableDocuments?.length || 0)} • खुला गुनासो: {toNp(returningInfo.openComplaintsCount || 0)}
                    </div>
                    {returningInfo.activeApplications?.length > 0 && (
                      <div style={{ marginTop: '0.4rem' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.76rem' }}>सक्रिय अनलाइन आवेदन (टोकनसँग लिङ्क गर्न क्लिक गर्नुहोस्):</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.25rem' }}>
                          {returningInfo.activeApplications.map((a: any) => (
                            <button
                              key={a.applicationNo}
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  applicationNo: a.applicationNo,
                                  serviceName: a.serviceName || prev.serviceName,
                                }))
                              }
                              style={{
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                border: form.applicationNo === a.applicationNo ? '2px solid #15803d' : '1px solid #86efac',
                                background: '#fff',
                                color: '#15803d',
                                fontWeight: 700,
                                fontSize: '0.74rem',
                                cursor: 'pointer',
                              }}
                            >
                              लिङ्क: {a.applicationNo} ({a.serviceName})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  सेवाग्राहीको प्राथमिकता वर्ग *
                </label>
                <select
                  value={form.priorityType}
                  onChange={(e) => setForm({ ...form, priorityType: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.code} value={p.code}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  माग गरिएको सेवा *
                </label>
                <input
                  type="text"
                  value={form.serviceName}
                  onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.4rem' }}>
                  {QUICK_SERVICES.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => setForm({ ...form, serviceName: svc })}
                      style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: '999px',
                        border: '1px solid #cbd5e1',
                        background: form.serviceName === svc ? '#eff6ff' : '#f8fafc',
                        fontSize: '0.73rem',
                        cursor: 'pointer',
                      }}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    नागरिकता नं. (Once-Only KYC)
                  </label>
                  <input
                    type="text"
                    placeholder="जस्तै: २४-०१-७५-०१२३४"
                    value={form.citizenshipNo || ''}
                    onChange={(e) => setForm({ ...form, citizenshipNo: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    सेवाग्राहीको नाम
                  </label>
                  <input
                    type="text"
                    placeholder="पूरा नाम"
                    value={form.citizenName || ''}
                    onChange={(e) => setForm({ ...form, citizenName: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    मोबाइल नम्बर (SMS का लागि)
                  </label>
                  <input
                    type="text"
                    placeholder="98XXXXXXXX"
                    value={form.citizenPhone || ''}
                    onChange={(e) => setForm({ ...form, citizenPhone: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    सुरुवाती डेस्क
                  </label>
                  <select
                    value={form.startDeskCode || 'help_desk'}
                    onChange={(e) => setForm({ ...form, startDeskCode: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  >
                    {desks.map((d) => (
                      <option key={d.deskCode} value={d.deskCode}>{d.counterNo} — {d.deskNameNp}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.sendSms)}
                    onChange={(e) => setForm({ ...form, sendSms: e.target.checked })}
                  />
                  टोकन जानकारी SMS पठाउनुहोस्
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form.isOfflineBackentry)}
                    onChange={(e) => setForm({ ...form, isOfflineBackentry: e.target.checked })}
                  />
                  प्रणाली अवरुद्ध कागजी ब्याक-इन्ट्री (दफा ९(३))
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => setShowIssueModal(false)}
                style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                रद्द
              </button>
              <button
                disabled={issueMutation.isPending || !form.serviceName.trim()}
                onClick={() => issueMutation.mutate({ ...form, wardNumber })}
                style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                {issueMutation.isPending ? 'जारी हुँदैछ...' : 'टोकन जारी गर्नुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transfer to Next Desk Modal */}
      {transferToken && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 0.35rem', color: '#0f4c81', fontWeight: 800 }}>
              टोकन {transferToken.tokenNo} अर्को डेस्कमा सार्नुहोस्
            </h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#64748b' }}>
              हालको डेस्क: {deskLabelMap[transferToken.currentDeskCode] || transferToken.currentDeskNameNp}
            </p>
            <div style={{ display: 'grid', gap: '0.8rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  लक्ष्य डेस्क / कक्ष (अनुसूची-३) *
                </label>
                <select
                  value={transferTarget}
                  onChange={(e) => setTransferTarget(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                >
                  {desks.map((d) => (
                    <option key={d.deskCode} value={d.deskCode}>
                      चरण {toNp(d.stepOrder)}: {d.counterNo} — {d.deskNameNp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  दर्ता नम्बर (Unique Registration No. — दफा ५(८)(ख))
                </label>
                <input
                  type="text"
                  placeholder="जस्तै: OSSD-2083-0045"
                  value={transferAppNo}
                  onChange={(e) => setTransferAppNo(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              {transferTarget === 'subject_branch' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                    सम्बन्धित विषयगत शाखा
                  </label>
                  <input
                    type="text"
                    placeholder="जस्तै: प्रशासन / योजना / राजस्व / शिक्षा शाखा"
                    value={transferBranch}
                    onChange={(e) => setTransferBranch(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              )}
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.25rem' }}>
                  कैफियत / टिप्पणी
                </label>
                <input
                  type="text"
                  value={transferRemarks}
                  onChange={(e) => setTransferRemarks(e.target.value)}
                  style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={transferSms} onChange={(e) => setTransferSms(e.target.checked)} />
                सेवाग्राहीलाई डेस्क परिवर्तनको SMS सूचना पठाउनुहोस्
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => setTransferToken(null)}
                style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                रद्द
              </button>
              <button
                disabled={actionMutation.isPending}
                onClick={() =>
                  actionMutation.mutate({
                    tokenId: transferToken.id,
                    payload: {
                      action: 'transfer',
                      targetDeskCode: transferTarget,
                      applicationNo: transferAppNo || undefined,
                      assignedBranch: transferBranch || undefined,
                      remarks: transferRemarks || undefined,
                      sendSms: transferSms,
                    },
                  })
                }
                style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
              >
                सार्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Issued Token Confirmation + Print Modal */}
      {printToken && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div style={{ background: '#fff', borderRadius: '14px', width: '100%', maxWidth: '380px', padding: '1.5rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>टोकन जारी भयो</div>
            <div style={{ fontSize: '2.8rem', fontWeight: 900, color: printToken.isPriority ? '#be185d' : '#0f4c81', margin: '0.35rem 0' }}>
              {printToken.tokenNo}
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>{printToken.serviceName}</div>
            <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '0.25rem' }}>
              {printToken.currentCounterNo} — {printToken.currentDeskNameNp}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button
                onClick={() => handlePrintSlip(printToken)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 1rem', borderRadius: '8px', border: 'none', background: '#0f4c81', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
              >
                <Printer size={15} /> स्लिप प्रिन्ट
              </button>
              <button
                onClick={() => setPrintToken(null)}
                style={{ padding: '0.55rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                बन्द
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};

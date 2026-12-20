import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { usePagination } from '../../hooks/usePagination';
import {
  cooperativesApi,
  type Cooperative,
  type CooperativeNotice,
} from '../../api/cooperatives';
import {
  Landmark,
  TrendingUp,
  Users,
  Plus,
  ShieldAlert,
  DollarSign,
  Activity,
  Layers,
  ClipboardCheck,
  Send,
  PieChart,
  FileCheck,
  Printer,
  Bell,
  ShieldX,
} from 'lucide-react';
import { CooperativesModals } from './CooperativesModals';
import {
  CooperativesCopomisTab,
  CooperativesCrossCheckTab,
  CooperativesDirectoryTab,
  CooperativesFinancialsTab,
  CooperativesGisTab,
  CooperativesInspectionsTab,
  CooperativesNoticesTab,
} from './CooperativesTabPanels';

interface CooperativesPageProps {
  isPublic?: boolean;
}

export const CooperativesPage: React.FC<CooperativesPageProps> = ({ isPublic: propIsPublic }) => {
  const location = useLocation();
  const { user } = useAuth();
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || 'स्थानीय तह';
  const palikaOfficeTitle = settings?.office_title || 'गाउँ/नगर कार्यपालिकाको कार्यालय';
  const palikaAddress =
    settings?.address ||
    `${settings?.headquarters ? settings.headquarters + ', ' : ''}${settings?.district || ''}${settings?.province ? ', ' + settings.province : ''}`.trim() ||
    'नेपाल';
  const totalWardsCount = Math.max(1, Number(settings?.total_wards || 8));

  const isPublic =
    propIsPublic !== undefined
      ? propIsPublic
      : !location.pathname.startsWith('/app') || !user;

  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const [activeTab, setActiveTab] = useState<
    'directory' | 'financials' | 'gis' | 'inspections' | 'crosscheck' | 'notices' | 'copomis'
  >('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedRisk, setSelectedRisk] = useState<string>('all');

  const [selectedCoop, setSelectedCoop] = useState<Cooperative | null>(null);
  const [editingCoopId, setEditingCoopId] = useState<string | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showFinancialModal, setShowFinancialModal] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [showCopomisViewer, setShowCopomisViewer] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [selectedNoticeForPrint, setSelectedNoticeForPrint] = useState<CooperativeNotice | null>(null);

  const [newCoopForm, setNewCoopForm] = useState({
    name: '',
    name_en: '',
    coop_type: 'बचत तथा ऋण',
    ward_number: 1,
    tole_address: '',
    chairperson_name: '',
    chairperson_phone: '',
    manager_name: '',
    manager_phone: '',
    total_members_male: 50,
    total_members_female: 60,
    share_capital: 1000000,
    total_deposit: 5000000,
    total_loan_outstanding: 4500000,
    reserve_fund: 300000,
    liquidity_ratio: 16.5,
    npl_ratio: 2.5,
    latitude: 27.935,
    longitude: 85.635,
  });

  const [financialForm, setFinancialForm] = useState({
    fiscal_year: '२०८१/८२',
    period_type: 'त्रैमासिक',
    period_name: 'प्रथम त्रैमास (असोज मसान्त)',
    share_capital: 0,
    reserve_funds: 0,
    total_deposits: 0,
    total_loans: 0,
    performing_loans: 0,
    non_performing_loans: 0,
    liquid_assets: 0,
    total_assets: 0,
    net_profit_loss: 0,
  });

  const [inspectionForm, setInspectionForm] = useState({
    inspection_date_bs: '२०८१/०६/२२',
    inspector_name: 'सहकारी अधिकृत',
    inspection_type: 'नियमित स्थलगत निरीक्षण',
    compliance_score: 85,
    findings_summary: '',
    directives_issued: '',
    status: 'सुझाव कार्यान्वयनमा',
  });

  const [noticeForm, setNoticeForm] = useState({
    notice_type: 'तरलता सुधार तथा जोखिम न्यूनीकरण निर्देशन',
    issue_date_bs: '२०८१/०६/२५',
    deadline_date_bs: '२०८१/०७/१५',
    title: 'सहकारी ऐन बमोजिम तरलता अनुपात १५% कायम गर्न तथा भाखा नाघेको कर्जा असुली सम्बन्धी ताकेता पत्र',
    content:
      'तहाँ सहकारी संस्थाको पछिल्लो वित्तीय विवरण अध्ययन गर्दा तरलता अनुपात १०% भन्दा न्यून देखिएको हुँदा तत्काल निक्षेप सुरक्षा योजना लागु गरी १५ दिनभित्र सुधार प्रतिवेदन पेश गर्नुहुन सूचित गरिन्छ।',
    directives:
      '१) नयाँ जोखिमयुक्त कर्जा लगानी तत्काल रोक्ने। २) भाखा नाघेको कर्जा असुलीलाई तीव्रता दिने। ३) साप्ताहिक तरलता विवरण पालिकामा पेश गर्ने।',
    recipient_phone: '',
    sms_sent: true,
  });

  const { data: coopsData = [], refetch } = useQuery({
    queryKey: ['cooperatives', tenantId],
    queryFn: async () => {
      try {
        const res = await cooperativesApi.list();
        return Array.isArray(res) ? res : [];
      } catch {
        return [];
      }
    },
  });

  const cooperatives = coopsData;

  const { data: crossCheckData } = useQuery({
    queryKey: ['cooperatives-crosscheck'],
    queryFn: () => cooperativesApi.getCrossCheck(),
  });

  const { data: noticesList = [], refetch: refetchNotices } = useQuery({
    queryKey: ['cooperatives-notices'],
    queryFn: () => cooperativesApi.getAllNotices(),
  });

  const filteredCooperatives = useMemo(() => {
    return cooperatives.filter((c) => {
      const matchSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.registration_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.chairperson_name && c.chairperson_name.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchWard = selectedWard === 'all' || c.ward_number.toString() === selectedWard;
      const matchType = selectedType === 'all' || c.coop_type === selectedType;
      const matchRisk = selectedRisk === 'all' || c.risk_level.includes(selectedRisk);

      return matchSearch && matchWard && matchType && matchRisk;
    });
  }, [cooperatives, searchQuery, selectedWard, selectedType, selectedRisk]);

  const coopPagination = usePagination(
    filteredCooperatives,
    20,
    `${searchQuery}-${selectedWard}-${selectedType}-${selectedRisk}`,
  );

  const metrics = useMemo(() => {
    const total = cooperatives.length;
    const totalMembers = cooperatives.reduce((acc, c) => acc + (c.total_members || 0), 0);
    const totalDeposits = cooperatives.reduce((acc, c) => acc + (Number(c.total_deposit) || 0), 0);
    const totalLoans = cooperatives.reduce((acc, c) => acc + (Number(c.total_loan_outstanding) || 0), 0);
    const avgLiquidity = total > 0 ? cooperatives.reduce((acc, c) => acc + (c.liquidity_ratio || 0), 0) / total : 0;
    const avgNpl = total > 0 ? cooperatives.reduce((acc, c) => acc + (c.npl_ratio || 0), 0) / total : 0;
    const highRiskCount = cooperatives.filter((c) => c.risk_level.includes('उच्च')).length;

    return {
      total,
      totalMembers,
      totalDeposits,
      totalLoans,
      avgLiquidity: avgLiquidity.toFixed(1),
      avgNpl: avgNpl.toFixed(1),
      highRiskCount,
    };
  }, [cooperatives]);

  const registerMutation = useMutation({
    mutationFn: (data: any) => cooperativesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cooperatives'] });
      setShowRegisterModal(false);
      setEditingCoopId(null);
      toast.success('नयाँ सहकारी संस्था सफलतापूर्वक दर्ता भयो!');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => cooperativesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cooperatives'] });
      setShowRegisterModal(false);
      setEditingCoopId(null);
      toast.success('सहकारी संस्थाको विवरण सफलतापूर्वक अद्यावधिक गरियो!');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'विवरण अद्यावधिक गर्दा त्रुटि भयो।');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => cooperativesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cooperatives'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'विवरण हटाउँदा त्रुटि भयो।');
    },
  });

  const submitFinancialMutation = useMutation({
    mutationFn: (data: any) => {
      if (!selectedCoop) return Promise.reject();
      return cooperativesApi.submitFinancialReport(selectedCoop.id, data);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['cooperatives'] });
      setShowFinancialModal(false);
      toast.success(
        `वित्तीय विवरण प्रविष्ट भयो! PEARLS विश्लेषण: तरलता: ${res?.pearls_metrics?.liquidity_ratio}, खराब कर्जा: ${res?.pearls_metrics?.npl_ratio}`,
      );
    },
  });

  const submitInspectionMutation = useMutation({
    mutationFn: (data: any) => {
      if (!selectedCoop) return Promise.reject();
      return cooperativesApi.submitInspection(selectedCoop.id, data);
    },
    onSuccess: () => {
      setShowInspectionModal(false);
      toast.success('स्थलगत निरीक्षण प्रतिवेदन सफलतापूर्वक दर्ता भयो!');
    },
  });

  const issueNoticeMutation = useMutation({
    mutationFn: (data: any) => {
      if (!selectedCoop) return Promise.reject();
      return cooperativesApi.issueNotice(selectedCoop.id, data);
    },
    onSuccess: (createdNotice) => {
      refetchNotices();
      setShowNoticeModal(false);
      setSelectedNoticeForPrint(createdNotice);
      toast.success(
        `आधिकारिक ताकेता पत्र (चलानी नं ${createdNotice.notice_no}) जारी भयो र अध्यक्षको मोबाइलमा SMS प्रेषित गरियो!`,
      );
    },
  });

  const handleExportCopomis = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(cooperatives, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `copomis_${tenantId || 'palika'}_export_${new Date().toISOString().slice(0, 10)}.json`,
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  useEffect(() => {
    if (isPublic && (activeTab === 'crosscheck' || activeTab === 'copomis' || activeTab === 'notices')) {
      setActiveTab('directory');
    }
  }, [isPublic, activeTab]);

  const tabsList = isPublic
    ? [
        { id: 'directory', label: 'सहकारी विवरण (Directory)', icon: <Landmark size={16} />, badge: `${metrics.total} संस्था` },
        { id: 'financials', label: 'PEARLS वित्तीय प्रतिवेदन', icon: <PieChart size={16} />, badge: 'WOCCU मापदण्ड' },
        { id: 'gis', label: 'स्थानिक नक्सा (GIS Map)', icon: <Layers size={16} />, badge: 'GPS ट्विन' },
        { id: 'inspections', label: 'स्थलगत निरीक्षण प्रतिवेदन', icon: <ClipboardCheck size={16} />, badge: 'सुपरीवेक्षण' },
      ]
    : [
        { id: 'directory', label: 'सहकारी सूची तथा प्रोफाइल', icon: <Landmark size={16} />, badge: `${metrics.total} संस्था` },
        { id: 'financials', label: 'PEARLS वित्तीय विश्लेषण', icon: <PieChart size={16} />, badge: 'फाँटवारी' },
        { id: 'gis', label: 'स्थानिक नक्सा (GIS Twin)', icon: <Layers size={16} />, badge: 'GPS ट्विन' },
        { id: 'inspections', label: 'नियमन तथा स्थलगत निरीक्षण', icon: <ClipboardCheck size={16} />, badge: 'निरीक्षण दर्ता' },
        { id: 'crosscheck', label: 'दोहोरो ऋण तथा घरधुरी क्रस-चेक', icon: <ShieldX size={16} />, badge: 'अलर्ट' },
        { id: 'notices', label: 'नियामकीय ताकेता तथा नोटिस (SMS)', icon: <Bell size={16} />, badge: `${noticesList.length} पत्र` },
        { id: 'copomis', label: 'COPOMIS Gateway & Sync', icon: <FileCheck size={16} />, badge: 'सिङ्क गेटवे' },
      ];

  return (
    <div style={{ width: '100%', maxWidth: '100%', padding: '0 0 24px 0', boxSizing: 'border-box', color: '#1e293b' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                padding: '12px',
                background: isPublic ? 'linear-gradient(135deg, #0d9488, #0f766e)' : 'linear-gradient(135deg, #1d4ed8, #2563eb)',
                borderRadius: '14px',
                color: '#ffffff',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
              }}
            >
              <Landmark size={28} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>
                  {isPublic
                    ? 'सहकारी संस्था सार्वजनिक पारदर्शिता तथा नियमन प्रतिवेदन'
                    : 'सहकारी नियमन तथा व्यवस्थापन प्रणाली (COPOMIS Integrated)'}
                </h1>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    backgroundColor: isPublic ? '#f0fdfa' : '#eff6ff',
                    color: isPublic ? '#0f766e' : '#1d4ed8',
                    border: `1px solid ${isPublic ? '#99f6e4' : '#bfdbfe'}`,
                  }}
                >
                  {isPublic ? '🌐 खुला सार्वजनिक प्रतिवेदन (Public)' : '🔒 प्रशासनिक नियमन तथा डाटा प्रविष्टि (Admin)'}
                </span>
              </div>
              <p style={{ margin: '5px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                {palikaName} | स्थानीय सरकार सञ्चालन ऐन, २०७४ र सहकारी ऐन बमोजिम नियमन, PEARLS अनुगमन तथा GIS नक्साङ्कन
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          {!isPublic && (
            <button
              type="button"
              onClick={() => setShowCopomisViewer(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 16px',
                background: '#0f766e',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(15,118,110,0.2)',
              }}
            >
              <Send size={15} /> COPOMIS सिंक / डेटा एक्सपोर्ट
            </button>
          )}

          {isPublic ? (
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 16px',
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9px',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(37,99,235,0.2)',
              }}
            >
              <Printer size={15} /> सार्वजनिक प्रतिवेदन प्रिन्ट
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingCoopId(null);
                setNewCoopForm({
                  name: '',
                  name_en: '',
                  coop_type: 'बचत तथा ऋण',
                  ward_number: 1,
                  tole_address: '',
                  chairperson_name: '',
                  chairperson_phone: '',
                  manager_name: '',
                  manager_phone: '',
                  total_members_male: 50,
                  total_members_female: 60,
                  share_capital: 1000000,
                  total_deposit: 5000000,
                  total_loan_outstanding: 4500000,
                  reserve_fund: 300000,
                  liquidity_ratio: 16.5,
                  npl_ratio: 2.5,
                  latitude: 27.935,
                  longitude: 85.635,
                });
                setShowRegisterModal(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 18px',
                background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '9px',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
              }}
            >
              <Plus size={16} /> नयाँ सहकारी दर्ता
            </button>
          )}
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ background: '#ffffff', padding: '18px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '13px' }}>
            <span>कुल सहकारी संस्थाहरू</span>
            <Landmark size={18} color="#3b82f6" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>
            {metrics.total} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b' }}>संस्था</span>
          </div>
          <div style={{ fontSize: '12px', color: '#10b981', marginTop: '4px', fontWeight: 600 }}>
            १००% पालिका कार्यक्षेत्रमा दर्ता
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '13px' }}>
            <span>आबद्ध कुल सदस्य संख्या</span>
            <Users size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>
            {metrics.totalMembers.toLocaleString()} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b' }}>जना</span>
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            महिला सहभागिता ५८% भन्दा माथि
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '13px' }}>
            <span>कुल बचत निक्षेप (Deposits)</span>
            <DollarSign size={18} color="#10b981" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>
            रू {(metrics.totalDeposits / 10000000).toFixed(2)} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b' }}>करोड</span>
          </div>
          <div style={{ fontSize: '12px', color: '#10b981', marginTop: '4px', fontWeight: 600 }}>
            स्थानीय बचत परिचालन
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '13px' }}>
            <span>कुल कर्जा लगानी (Loans)</span>
            <TrendingUp size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>
            रू {(metrics.totalLoans / 10000000).toFixed(2)} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b' }}>करोड</span>
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            कृषि तथा साना उद्यम केन्द्रित
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '13px' }}>
            <span>औसत तरलता (PEARLS)</span>
            <Activity size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: Number(metrics.avgLiquidity) >= 15 ? '#10b981' : '#f59e0b', marginTop: '8px' }}>
            {metrics.avgLiquidity}%
          </div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
            मापदण्ड: कम्तीमा १०-१५%
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px', borderRadius: '14px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '13px' }}>
            <span>जोखिमयुक्त (Alerts)</span>
            <ShieldAlert size={18} color="#ef4444" />
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: metrics.highRiskCount > 0 ? '#ef4444' : '#10b981', marginTop: '8px' }}>
            {metrics.highRiskCount} <span style={{ fontSize: '13px', fontWeight: 500, color: '#64748b' }}>संस्था</span>
          </div>
          <div style={{ fontSize: '12px', color: '#ef4444', marginTop: '4px', fontWeight: 600 }}>
            भाखा नाघेको कर्जा {metrics.avgNpl}% (औसत)
          </div>
        </div>
      </div>

      {/* Tab Dock */}
      <div
        className={`gov-tab-dock ${tabsList.length <= 3 ? 'gov-tab-dock--3' : 'gov-tab-dock--4'}`}
        role="tablist"
        aria-label="सहकारी व्यवस्थापन खण्डहरू"
        style={{ marginBottom: '24px' }}
      >
        {tabsList.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id as any)}
              className={`gov-tab-btn${isActive ? ' active' : ''}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && <span className="gov-tab-badge">{tab.badge}</span>}
            </button>
          );
        })}
      </div>

      {activeTab === 'directory' && (
        <CooperativesDirectoryTab
          isPublic={isPublic}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedWard={selectedWard}
          setSelectedWard={setSelectedWard}
          selectedType={selectedType}
          setSelectedType={setSelectedType}
          selectedRisk={selectedRisk}
          setSelectedRisk={setSelectedRisk}
          onRefresh={() => refetch()}
          coopPagination={coopPagination}
          onOpenNotice={(c) => {
            setSelectedCoop(c);
            setNoticeForm({
              ...noticeForm,
              recipient_phone: c.chairperson_phone || c.phone || '',
              title: `${c.name} लाई तरलता तथा जोखिम नियन्त्रण सम्बन्धी आधिकारिक निर्देशन`,
            });
            setShowNoticeModal(true);
          }}
          onOpenFinancial={(c) => {
            setSelectedCoop(c);
            setFinancialForm({
              fiscal_year: '२०८१/८२',
              period_type: 'त्रैमासिक',
              period_name: 'प्रथम त्रैमास (असोज मसान्त)',
              share_capital: Number(c.share_capital) || 0,
              reserve_funds: Number(c.reserve_fund) || 0,
              total_deposits: Number(c.total_deposit) || 0,
              total_loans: Number(c.total_loan_outstanding) || 0,
              performing_loans: Number(c.total_loan_outstanding) * 0.95,
              non_performing_loans: Number(c.total_loan_outstanding) * 0.05,
              liquid_assets: Number(c.total_deposit) * 0.16,
              total_assets: Number(c.total_loan_outstanding) * 1.1,
              net_profit_loss: Number(c.share_capital) * 0.1,
            });
            setShowFinancialModal(true);
          }}
          onOpenInspection={(c) => {
            setSelectedCoop(c);
            setShowInspectionModal(true);
          }}
          onViewDetail={setSelectedCoop}
          onEditCoop={(c) => {
            setEditingCoopId(c.id);
            setNewCoopForm({
              name: c.name || '',
              name_en: c.name_en || '',
              coop_type: c.coop_type || 'बचत तथा ऋण',
              ward_number: Number(c.ward_number || 1),
              tole_address: c.tole_address || '',
              chairperson_name: c.chairperson_name || '',
              chairperson_phone: c.chairperson_phone || '',
              manager_name: c.manager_name || '',
              manager_phone: c.manager_phone || '',
              total_members_male: Number(c.total_members_male || 0),
              total_members_female: Number(c.total_members_female || 0),
              share_capital: Number(c.share_capital || 0),
              total_deposit: Number(c.total_deposit || 0),
              total_loan_outstanding: Number(c.total_loan_outstanding || 0),
              reserve_fund: Number(c.reserve_fund || 0),
              liquidity_ratio: Number(c.liquidity_ratio || 0),
              npl_ratio: Number(c.npl_ratio || 0),
              latitude: Number(c.latitude || 27.935),
              longitude: Number(c.longitude || 85.635),
            });
            setShowRegisterModal(true);
          }}
          onDeleteCoop={async (c) => {
            if (
              await confirm({
                title: 'सहकारी संस्था हटाउने पुष्टि',
                message: `के तपाईं "${c.name}" मेटाउन निश्चित हुनुहुन्छ?`,
                tone: 'danger',
                confirmText: 'मेटाउनुहोस्',
              })
            ) {
              deleteMutation.mutate(c.id);
            }
          }}
        />
      )}

      {activeTab === 'crosscheck' && !isPublic && (
        <CooperativesCrossCheckTab crossCheckData={crossCheckData} isPublic={isPublic} />
      )}

      {activeTab === 'notices' && !isPublic && (
        <CooperativesNoticesTab
          noticesList={noticesList}
          cooperatives={cooperatives}
          onPrintNotice={setSelectedNoticeForPrint}
        />
      )}

      {activeTab === 'financials' && (
        <CooperativesFinancialsTab
          cooperatives={cooperatives}
          avgLiquidity={metrics.avgLiquidity}
          avgNpl={metrics.avgNpl}
        />
      )}

      {activeTab === 'gis' && <CooperativesGisTab palikaName={palikaName} cooperatives={cooperatives} />}

      {activeTab === 'inspections' && (
        <CooperativesInspectionsTab
          cooperatives={cooperatives}
          isPublic={isPublic}
          onOpenInspection={(c) => {
            setSelectedCoop(c);
            setShowInspectionModal(true);
          }}
        />
      )}

      {activeTab === 'copomis' && !isPublic && (
        <CooperativesCopomisTab
          palikaName={palikaName}
          cooperatives={cooperatives}
          onExportCopomis={handleExportCopomis}
        />
      )}

      <CooperativesModals
        isPublic={isPublic}
        palikaName={palikaName}
        palikaOfficeTitle={palikaOfficeTitle}
        palikaAddress={palikaAddress}
        totalWardsCount={totalWardsCount}
        cooperatives={cooperatives}
        selectedCoop={selectedCoop}
        setSelectedCoop={setSelectedCoop}
        editingCoopId={editingCoopId}
        setEditingCoopId={setEditingCoopId}
        showRegisterModal={showRegisterModal}
        setShowRegisterModal={setShowRegisterModal}
        newCoopForm={newCoopForm}
        setNewCoopForm={setNewCoopForm}
        registerMutation={registerMutation}
        updateMutation={updateMutation}
        showFinancialModal={showFinancialModal}
        setShowFinancialModal={setShowFinancialModal}
        financialForm={financialForm}
        setFinancialForm={setFinancialForm}
        submitFinancialMutation={submitFinancialMutation}
        showInspectionModal={showInspectionModal}
        setShowInspectionModal={setShowInspectionModal}
        inspectionForm={inspectionForm}
        setInspectionForm={setInspectionForm}
        submitInspectionMutation={submitInspectionMutation}
        showNoticeModal={showNoticeModal}
        setShowNoticeModal={setShowNoticeModal}
        noticeForm={noticeForm}
        setNoticeForm={setNoticeForm}
        issueNoticeMutation={issueNoticeMutation}
        selectedNoticeForPrint={selectedNoticeForPrint}
        setSelectedNoticeForPrint={setSelectedNoticeForPrint}
        showCopomisViewer={showCopomisViewer}
        setShowCopomisViewer={setShowCopomisViewer}
        onExportCopomis={handleExportCopomis}
      />
      {confirmModal}
    </div>
  );
};

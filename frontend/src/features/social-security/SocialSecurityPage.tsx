import React, { Suspense, lazy, useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import {
  HeartHandshake,
  Search,
  Plus,
  Printer,
  X,
  CheckCircle,
  AlertCircle,
  Users,
  Wallet,
  CreditCard,
  UserCheck,
  RefreshCw,
  QrCode,
  FileSpreadsheet,
  Filter,
  Eye,
  FileText,
  Activity,
  BadgeAlert,
} from 'lucide-react';
import {
  socialSecurityApi,
  Beneficiary,
  QuarterlyPayroll,
  CATEGORY_RATES
} from '../../api/social-security';

const SocialSecuritySecondaryTabs = lazy(() =>
  import('./components/SocialSecuritySecondaryTabs').then((m) => ({
    default: m.SocialSecuritySecondaryTabs,
  }))
);
const SocialSecurityModals = lazy(() =>
  import('./components/SocialSecurityModals').then((m) => ({
    default: m.SocialSecurityModals,
  }))
);

type TabKey = 'beneficiaries' | 'payroll' | 'life_verification' | 'vital_linkage' | 'analytics';

export const SocialSecurityPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabKey>('beneficiaries');

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedWard, setSelectedWard] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [cardModalData, setCardModalData] = useState<Beneficiary | null>(null);
  const [payrollModalData, setPayrollModalData] = useState<QuarterlyPayroll | null>(null);
  const [showLifeVerifModal, setShowLifeVerifModal] = useState(false);
  const [detailModalData, setDetailModalData] = useState<Beneficiary | null>(null);

  // Queries
  const { data: beneficiaries = [], isLoading: isLoadingBeneficiaries } = useQuery({
    queryKey: ['ssis-beneficiaries'],
    queryFn: () => socialSecurityApi.getBeneficiaries(),
  });

  const { data: payrolls = [], isLoading: isLoadingPayrolls } = useQuery({
    queryKey: ['ssis-payrolls'],
    queryFn: () => socialSecurityApi.getQuarterlyPayrolls(),
  });

  const { data: lifeVerifications = [] } = useQuery({
    queryKey: ['ssis-life-verifications'],
    queryFn: () => socialSecurityApi.getLifeVerifications(),
  });

  const { data: vitalEvents = [] } = useQuery({
    queryKey: ['ssis-vital-events'],
    queryFn: () => socialSecurityApi.getVitalEvents(),
  });

  const { data: summary } = useQuery({
    queryKey: ['ssis-summary'],
    queryFn: () => socialSecurityApi.getSummary(),
  });

  // Mutations
  const renewMutation = useMutation({
    mutationFn: (id: string) => socialSecurityApi.renewBeneficiary(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['ssis-summary'] });
      toast.success('लाभग्राहीको चालु आव नवीकरण सम्पन्न भयो!');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      socialSecurityApi.cancelBeneficiary(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['ssis-summary'] });
      toast.success('लाभग्राहीको लगत कट्टा गरियो!');
    },
  });




  // Filtered Beneficiaries List
  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchSearch =
      b.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.beneficiaryId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.citizenshipNo.includes(searchTerm) ||
      (b.nationalIdNo && b.nationalIdNo.toLowerCase().includes(searchTerm.toLowerCase())) ||
      b.bankAccountNumber.includes(searchTerm);

    const matchCategory = selectedCategory === 'all' || b.category === selectedCategory;
    const matchWard = selectedWard === 'all' || b.wardNumber === Number(selectedWard);
    const matchStatus = selectedStatus === 'all' || b.status === selectedStatus;

    return matchSearch && matchCategory && matchWard && matchStatus;
  });

  const ssPagination = usePagination(filteredBeneficiaries);

  // Calculate live numbers
  const totalBeneficiaries = summary?.totalBeneficiaries ?? beneficiaries.length;
  const activeCount = summary?.activeCount ?? beneficiaries.filter((b) => b.status === 'सक्रिय' || b.status === 'नवीकृत').length;
  const renewedCount = summary?.renewedCount ?? beneficiaries.filter((b) => b.status === 'नवीकृत').length;
  const cancelledCount = summary?.cancelledCount ?? beneficiaries.filter((b) => b.status === 'लगत कट्टा').length;
  const quarterlyBudget = summary?.totalQuarterlyBudgetNPR ?? beneficiaries.filter((b) => b.status !== 'लगत कट्टा').reduce((s, b) => s + (b.quarterlyAllowanceNPR || b.monthlyAllowanceNPR * 3), 0);
  const renewalPercent = totalBeneficiaries > 0 ? Math.round((renewedCount / totalBeneficiaries) * 100) : 0;

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1600px', margin: '0 auto', color: '#1e293b' }}>
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 50%, #4338ca 100%)',
          color: '#fff',
          borderRadius: '16px',
          padding: '1.75rem 2rem',
          marginBottom: '1.5rem',
          boxShadow: '0 10px 25px -5px rgba(30, 58, 138, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(8px)',
              padding: '1rem',
              borderRadius: '14px',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <HeartHandshake size={36} color="#67e8f9" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
              <span
                style={{
                  background: '#f59e0b',
                  color: '#78350f',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '20px',
                  textTransform: 'uppercase',
                }}
              >
                DoNIDCR मानक
              </span>
              <span style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>
                पाँचपोखरी थाङपाल गाउँपालिका, सिन्धुपाल्चोक
              </span>
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
              सामाजिक सुरक्षा भत्ता तथा व्यक्तिगत घटना दर्ता प्रणाली (SSIS)
            </h1>
            <p style={{ margin: '0.35rem 0 0', opacity: 0.9, fontSize: '0.9rem', maxWidth: '850px' }}>
              नेपाल सरकारको सामाजिक सुरक्षा ऐन, २०७५ बमोजिम ७ वर्गका लाभग्राही अभिलेख, ई-नवीकरण, बायोमेट्रिक जीवन प्रमाणीकरण तथा प्रत्यक्ष बैंक खाता (DBT) निकासा व्यवस्थापन
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <a
            href="/api/v1/social-security/export-excel"
            download
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.15rem',
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              borderRadius: '10px',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
              textDecoration: 'none',
              backdropFilter: 'blur(4px)',
              transition: 'all 0.2s',
            }}
          >
            <FileSpreadsheet size={16} /> एक्सेल विवरण डाउनलोड
          </a>

          <button
            onClick={() => {
              if (payrolls.length > 0) {
                setPayrollModalData(payrolls[0]);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.15rem',
              background: '#0ea5e9',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.875rem',
              boxShadow: '0 4px 6px -1px rgba(14, 165, 233, 0.3)',
            }}
          >
            <Printer size={16} /> बैंक निकासा आदेश सिट
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.35rem',
              background: '#10b981',
              border: 'none',
              borderRadius: '10px',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
            }}
          >
            <Plus size={18} /> नयाँ लाभग्राही दर्ता
          </button>
        </div>
      </div>

      {/* KPI Stats Overview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        {/* Card 1: Total Beneficiaries */}
        <div
          style={{
            background: '#fff',
            padding: '1.25rem',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.825rem', color: '#64748b', fontWeight: 600 }}>कुल दर्ता लाभग्राही संख्या</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#1e293b', marginTop: '0.2rem' }}>
              {totalBeneficiaries.toLocaleString('ne-NP')} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#64748b' }}>जना</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
              <span style={{ fontSize: '0.75rem', background: '#ecfdf5', color: '#059669', padding: '0.15rem 0.5rem', borderRadius: '12px', fontWeight: 600 }}>
                सक्रिय: {activeCount}
              </span>
              <span style={{ fontSize: '0.75rem', background: '#fef3c7', color: '#b45309', padding: '0.15rem 0.5rem', borderRadius: '12px', fontWeight: 600 }}>
                नवीकृत: {renewedCount}
              </span>
            </div>
          </div>
          <div style={{ background: '#eff6ff', color: '#2563eb', padding: '0.9rem', borderRadius: '12px' }}>
            <Users size={28} />
          </div>
        </div>

        {/* Card 2: Quarterly Budget */}
        <div
          style={{
            background: '#fff',
            padding: '1.25rem',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.825rem', color: '#64748b', fontWeight: 600 }}>त्रैमासिक निकासा बजेट (Q3)</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#047857', marginTop: '0.2rem' }}>
              रु. {Number(quarterlyBudget).toLocaleString('ne-NP')}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <CreditCard size={13} color="#059669" /> शतप्रतिशत DBT बैंक खातामा जम्मा
            </div>
          </div>
          <div style={{ background: '#ecfdf5', color: '#059669', padding: '0.9rem', borderRadius: '12px' }}>
            <Wallet size={28} />
          </div>
        </div>

        {/* Card 3: Renewal & Life Verification */}
        <div
          style={{
            background: '#fff',
            padding: '1.25rem',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.825rem', color: '#64748b', fontWeight: 600 }}>चालु आव ई-नवीकरण दर</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0284c7', marginTop: '0.2rem' }}>
              {renewalPercent}% <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#64748b' }}>({renewedCount}/{totalBeneficiaries})</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '0.4rem' }}>
              साउन १ - भदौ मसान्त म्याद अवधि
            </div>
          </div>
          <div style={{ background: '#f0f9ff', color: '#0284c7', padding: '0.9rem', borderRadius: '12px' }}>
            <RefreshCw size={28} />
          </div>
        </div>

        {/* Card 4: Dropout / CRVS Alerts */}
        <div
          style={{
            background: '#fff',
            padding: '1.25rem',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.825rem', color: '#64748b', fontWeight: 600 }}>लगत कट्टा तथा घटना अलर्ट</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#b91c1c', marginTop: '0.2rem' }}>
              {cancelledCount} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#64748b' }}>जना</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <BadgeAlert size={13} /> मृत्यु तथा बसाइँसराइ लगत समायोजन
            </div>
          </div>
          <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.9rem', borderRadius: '12px' }}>
            <AlertCircle size={28} />
          </div>
        </div>
      </div>

      {/* Tab Navigation (Official Nepal Gov 5-Column Balanced Dock) */}
      <div
        className="gov-tab-dock gov-tab-dock--5"
        role="tablist"
        aria-label="सामाजिक सुरक्षा भत्ता व्यवस्थापन खण्डहरू"
        style={{ marginBottom: '1.5rem' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'beneficiaries'}
          onClick={() => setActiveTab('beneficiaries')}
          className={`gov-tab-btn${activeTab === 'beneficiaries' ? ' active' : ''}`}
        >
          <Users size={16} />
          <span>१. लाभग्राही तथा ई-परिचयपत्र</span>
          <span className="gov-tab-badge">{beneficiaries.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'payroll'}
          onClick={() => setActiveTab('payroll')}
          className={`gov-tab-btn${activeTab === 'payroll' ? ' active' : ''}`}
        >
          <Wallet size={16} />
          <span>२. त्रैमासिक DBT पेरोल</span>
          <span className="gov-tab-badge">४ किस्ता</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'life_verification'}
          onClick={() => setActiveTab('life_verification')}
          className={`gov-tab-btn${activeTab === 'life_verification' ? ' active' : ''}`}
        >
          <UserCheck size={16} />
          <span>३. वार्षिक जीवन प्रमाणीकरण</span>
          <span className="gov-tab-badge">{lifeVerifications.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vital_linkage'}
          onClick={() => setActiveTab('vital_linkage')}
          className={`gov-tab-btn${activeTab === 'vital_linkage' ? ' active' : ''}`}
        >
          <Activity size={16} />
          <span>४. घटना दर्ता अन्तरआबद्धता</span>
          <span className="gov-tab-badge">{vitalEvents.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analytics'}
          onClick={() => setActiveTab('analytics')}
          className={`gov-tab-btn${activeTab === 'analytics' ? ' active' : ''}`}
        >
          <FileText size={16} />
          <span>५. वडागत बजेट विश्लेषण</span>
        </button>
      </div>

      {/* TAB 1: BENEFICIARIES REGISTRY */}
      {activeTab === 'beneficiaries' && (
        <div>
          {/* Filter Bar */}
          <div
            style={{
              background: '#fff',
              padding: '1.15rem 1.25rem',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              marginBottom: '1.25rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ display: 'flex', flex: 1, minWidth: '300px', position: 'relative' }}>
              <Search
                size={18}
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#64748b',
                }}
              />
              <input
                type="text"
                placeholder="लाभग्राही संकेत, नाम, नागरिकता, NID वा बैंक खाता नम्बर खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.65rem 1rem 0.65rem 2.6rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.9rem',
                  color: '#0f172a',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{
                  padding: '0.65rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.875rem',
                  background: '#fff',
                  color: '#0f172a',
                  fontWeight: 500,
                }}
              >
                <option value="all">सबै भत्ताका वर्ग (All Categories)</option>
                {Object.keys(CATEGORY_RATES).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  padding: '0.65rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.875rem',
                  background: '#fff',
                  color: '#0f172a',
                  fontWeight: 500,
                }}
              >
                <option value="all">सबै वडा (Wards १-८)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>
                    वडा नं. {w}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{
                  padding: '0.65rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.875rem',
                  background: '#fff',
                  color: '#0f172a',
                  fontWeight: 500,
                }}
              >
                <option value="all">सबै अवस्था (All Status)</option>
                <option value="नवीकृत">नवीकृत (Renewed)</option>
                <option value="सक्रिय">सक्रिय (Active)</option>
                <option value="प्रमाणीकरण बाँकी">प्रमाणीकरण बाँकी (Pending)</option>
                <option value="लगत कट्टा">लगत कट्टा (Cancelled)</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div
            style={{
              background: '#fff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            }}
          >
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                  <tr>
                    <th style={{ padding: '0.9rem 1rem' }}>संकेत नं</th>
                    <th style={{ padding: '0.9rem 1rem' }}>लाभग्राहीको नाम</th>
                    <th style={{ padding: '0.9rem 1rem' }}>भत्ताको वर्ग</th>
                    <th style={{ padding: '0.9rem 1rem' }}>वडा / टोल</th>
                    <th style={{ padding: '0.9rem 1rem' }}>नागरिकता / NID</th>
                    <th style={{ padding: '0.9rem 1rem' }}>बैंक खाता विवरण</th>
                    <th style={{ padding: '0.9rem 1rem' }}>मासिक / त्रैमासिक दर</th>
                    <th style={{ padding: '0.9rem 1rem' }}>अवस्था</th>
                    <th style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>कार्य (Actions)</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingBeneficiaries ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                        लाभग्राही विवरण लोड हुँदैछ...
                      </td>
                    </tr>
                  ) : filteredBeneficiaries.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                        कुनै लाभग्राही फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    ssPagination.paginatedItems.map((b) => (
                      <tr
                        key={b.id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          transition: 'background 0.15s',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                      >
                        <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#1e40af' }}>
                          {b.beneficiaryId}
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{b.fullName}</div>
                          {b.fullNameEn && (
                            <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase' }}>
                              {b.fullNameEn}
                            </div>
                          )}
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                            लिङ्ग: {b.gender} {b.dateOfBirthBs && `| जन्म: ${b.dateOfBirthBs}`}
                          </div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span
                            style={{
                              background: '#e0f2fe',
                              color: '#0369a1',
                              padding: '0.3rem 0.65rem',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              display: 'inline-block',
                            }}
                          >
                            {b.category}
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#334155' }}>वडा नं. {b.wardNumber}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{b.tole || 'गाउँ क्षेत्र'}</div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem', color: '#334155' }}>
                          <div>{b.citizenshipNo || '-'}</div>
                          {b.nationalIdNo && (
                            <div style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 600 }}>
                              {b.nationalIdNo}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#1e293b' }}>{b.bankName}</div>
                          <div style={{ fontSize: '0.75rem', color: '#475569', fontFamily: 'monospace' }}>
                            {b.bankAccountNumber}
                          </div>
                          {b.bankBranch && (
                            <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{b.bankBranch}</div>
                          )}
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <div style={{ fontWeight: 700, color: '#047857', fontSize: '0.95rem' }}>
                            रु. {Number(b.quarterlyAllowanceNPR || b.monthlyAllowanceNPR * 3).toLocaleString('ne-NP')}
                          </div>
                          <div style={{ fontSize: '0.725rem', color: '#64748b' }}>
                            (रु. {Number(b.monthlyAllowanceNPR).toLocaleString('ne-NP')}/महिना)
                          </div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <span
                            style={{
                              background:
                                b.status === 'लगत कट्टा'
                                  ? '#fee2e2'
                                  : b.status === 'नवीकृत'
                                  ? '#dcfce7'
                                  : b.status === 'प्रमाणीकरण बाँकी'
                                  ? '#fef3c7'
                                  : '#e0e7ff',
                              color:
                                b.status === 'लगत कट्टा'
                                  ? '#b91c1c'
                                  : b.status === 'नवीकृत'
                                  ? '#15803d'
                                  : b.status === 'प्रमाणीकरण बाँकी'
                                  ? '#b45309'
                                  : '#3730a3',
                              padding: '0.3rem 0.7rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                          >
                            {b.status === 'नवीकृत' && <CheckCircle size={12} />}
                            {b.status === 'लगत कट्टा' && <X size={12} />}
                            {b.status || 'सक्रिय'}
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => setDetailModalData(b)}
                              title="विस्तृत विवरण हेर्नुहोस्"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#f8fafc',
                                border: '1px solid #cbd5e1',
                                color: '#334155',
                                borderRadius: '8px',
                                cursor: 'pointer',
                              }}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={() => setCardModalData(b)}
                              title="स्मार्ट परिचयपत्र प्रिन्ट गर्नुहोस्"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#eff6ff',
                                border: '1px solid #bfdbfe',
                                color: '#1d4ed8',
                                borderRadius: '8px',
                                cursor: 'pointer',
                              }}
                            >
                              <QrCode size={14} />
                            </button>
                            {b.status !== 'नवीकृत' && b.status !== 'लगत कट्टा' && (
                              <button
                                onClick={async () => {
                                  if (await confirm({ title: 'नवीकरण स्वीकृति पुष्टि', message: `${b.fullName} को चालु आव २०८१/०८२ नवीकरण स्वीकृत गर्ने?`, tone: 'primary', confirmText: 'स्वीकृत गर्नुहोस्' })) {
                                    renewMutation.mutate(b.id);
                                  }
                                }}
                                title="नवीकरण गर्नुहोस्"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#ecfdf5',
                                  border: '1px solid #a7f3d0',
                                  color: '#047857',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                }}
                              >
                                <RefreshCw size={14} />
                              </button>
                            )}
                            {b.status !== 'लगत कट्टा' && (
                              <button
                                onClick={() => {
                                  const r = prompt('लगत कट्टाको कारण प्रविष्ट गर्नुहोस् (उदा: मृत्यु, बसाइँसराइ):');
                                  if (r) cancelMutation.mutate({ id: b.id, reason: r });
                                }}
                                title="लगत कट्टा गर्नुहोस्"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#fef2f2',
                                  border: '1px solid #fecaca',
                                  color: '#b91c1c',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                }}
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={ssPagination.currentPage}
              totalPages={ssPagination.totalPages}
              totalItems={ssPagination.totalItems}
              pageSize={ssPagination.pageSize}
              startIndex={ssPagination.startIndex}
              endIndex={ssPagination.endIndex}
              onPageChange={ssPagination.setCurrentPage}
              onPageSizeChange={ssPagination.setPageSize}
            />
          </div>
        </div>
      )}

      {activeTab !== 'beneficiaries' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>ट्याब लोड हुँदैछ...</div>}>
          <SocialSecuritySecondaryTabs
            activeTab={activeTab}
            beneficiaries={beneficiaries}
            payrolls={payrolls}
            lifeVerifications={lifeVerifications}
            vitalEvents={vitalEvents}
            totalBeneficiaries={totalBeneficiaries}
            quarterlyBudget={quarterlyBudget}
            onOpenPayrollModal={(p) => setPayrollModalData(p)}
            onOpenLifeVerifModal={() => setShowLifeVerifModal(true)}
          />
        </Suspense>
      )}

      {(showAddModal ||
        Boolean(cardModalData) ||
        Boolean(payrollModalData) ||
        showLifeVerifModal ||
        Boolean(detailModalData)) && (
        <Suspense fallback={null}>
          <SocialSecurityModals
            beneficiaries={beneficiaries}
            showAddModal={showAddModal}
            onCloseAddModal={() => setShowAddModal(false)}
            cardModalData={cardModalData}
            onCloseCardModal={() => setCardModalData(null)}
            payrollModalData={payrollModalData}
            onClosePayrollModal={() => setPayrollModalData(null)}
            showLifeVerifModal={showLifeVerifModal}
            onCloseLifeVerifModal={() => setShowLifeVerifModal(false)}
            detailModalData={detailModalData}
            onCloseDetailModal={() => setDetailModalData(null)}
            onOpenCardFromDetail={(b) => {
              setDetailModalData(null);
              setCardModalData(b);
            }}
          />
        </Suspense>
      )}

      {confirmModal}
    </div>
  );
};

export default SocialSecurityPage;

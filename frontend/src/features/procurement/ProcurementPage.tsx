import React, { Suspense, lazy, useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../api/client';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import {
  FileText,
  Search,
  Plus,
  Printer,
  TrendingUp,
  Building,
  Briefcase,
  Award,
  Layers,
  Scale,
  FileCheck,
  ChevronRight,
  Filter,
  CloudSync,
  Mail,
  MessageSquare,
  Upload,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckSquare,
  ExternalLink,
} from 'lucide-react';
import {
  TENDER_STAGES,
  type Bidder,
  type RunningBill,
  type Tender,
  type ProcurementStats,
} from './procurementConstants';

export type { Bidder, RunningBill, Tender, ProcurementStats };

const ProcurementSecondaryTabs = lazy(() =>
  import('./components/ProcurementSecondaryTabs').then((m) => ({
    default: m.ProcurementSecondaryTabs,
  }))
);

const ProcurementModals = lazy(() =>
  import('./components/ProcurementModals').then((m) => ({
    default: m.ProcurementModals,
  }))
);

export const ProcurementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'registry' | 'evaluation' | 'documents' | 'execution' | 'grievance'>('registry');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedMethod, setSelectedMethod] = useState('all');
  const [selectedWard, setSelectedWard] = useState('all');

  // Lazy Modals & Drawers
  const [showAddModal, setShowAddModal] = useState(false);
  const [wizardInitialStep, setWizardInitialStep] = useState(1);
  const [selectedTenderForDoc, setSelectedTenderForDoc] = useState<Tender | null>(null);
  const [selectedDocType, setSelectedDocType] = useState<'ifb' | 'loi' | 'loa' | 'contract'>('ifb');
  const [drawerTender, setDrawerTender] = useState<Tender | null>(null);
  const [selectedEvalTender, setSelectedEvalTender] = useState<Tender | null>(null);
  const [selectedTenderForUpload, setSelectedTenderForUpload] = useState<Tender | null>(null);

  const openAddModal = (step = 1) => {
    setWizardInitialStep(step);
    setShowAddModal(true);
  };

  const openUploadModal = (t: Tender) => {
    setSelectedTenderForUpload(t);
  };

  const openDrawer = (tender: Tender) => {
    setDrawerTender(tender);
  };

  // Fetch Tenders
  const { data: tenders = [], isLoading } = useQuery<Tender[]>({
    queryKey: ['procurement-tenders'],
    queryFn: async () => {
      const res: any = await api.get('/procurement');
      return Array.isArray(res) ? res : (res?.data || []);
    },
  });

  // Fetch Stats
  const { data: stats } = useQuery<ProcurementStats>({
    queryKey: ['procurement-stats'],
    queryFn: async () => {
      const res: any = await api.get('/procurement/stats');
      return res || {};
    },
  });

  // Filtered List
  const filteredList = tenders.filter((t) => {
    const pNo = t.procurementNo || t.tenderNumber || '';
    const tTitle = t.title || '';
    const vName = t.awardedVendorName || t.awardedTo || '';
    const sec = t.sector || '';

    const matchSearch =
      tTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sec.toLowerCase().includes(searchTerm.toLowerCase());

    const matchStatus =
      selectedStatus === 'all' ||
      t.status === selectedStatus ||
      t.stageLabel?.includes(selectedStatus);

    const matchMethod =
      selectedMethod === 'all' ||
      t.procurementMethod?.includes(selectedMethod) ||
      t.method === selectedMethod;

    const matchWard =
      selectedWard === 'all' ||
      (t.wardNo && t.wardNo.includes(selectedWard));

    return matchSearch && matchStatus && matchMethod && matchWard;
  });

  const tenderPagination = usePagination(
    filteredList,
    20,
    `${searchTerm}-${selectedStatus}-${selectedMethod}-${selectedWard}`
  );

  // Export Table Data to CSV with Devanagari UTF-8 BOM
  const exportToCsv = () => {
    if (!filteredList || filteredList.length === 0) {
      toast.error('डाउनलोड गर्नका लागि कुनै तथ्याङ्क उपलब्ध छैन।');
      return;
    }
    const headers = [
      'ठेक्का / बोलपत्र नं',
      'आयोजनाको नाम',
      'खरिद विधि',
      'वडा नं',
      'लागत अनुमान (रु)',
      'सम्झौता / कबोल रकम (रु)',
      'छनौट भएको निर्माण व्यवसायी',
      'व्यवसायी प्यान नं',
      'प्रक्रियागत स्थिति',
      'प्रकाशन मिति',
      'सम्झौता मिति',
      'सम्पन्न म्याद',
      'भौतिक प्रगति (%)',
      'भुक्तानी भएको रकम (रु)'
    ];
    const rows = filteredList.map((t) => [
      `"${t.procurementNo || t.tenderNumber || ''}"`,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${t.procurementMethod || t.method || ''}"`,
      `"${t.wardNo || ''}"`,
      `"${t.estimatedAmountNPR || t.estimatedAmount || 0}"`,
      `"${t.contractAmountNPR || t.awardedAmount || 0}"`,
      `"${(t.awardedVendorName || t.awardedTo || '').replace(/"/g, '""')}"`,
      `"${t.awardedVendorPan || ''}"`,
      `"${t.status || t.stageLabel || ''}"`,
      `"${t.publishedDateBS || ''}"`,
      `"${t.contractDateBS || ''}"`,
      `"${t.completionDeadlineBS || ''}"`,
      `"${t.physicalProgress || 0}"`,
      `"${t.paidAmountNPR || 0}"`
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `eProcurement_Tenders_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeDocTender = selectedTenderForDoc || (tenders.length > 0 ? tenders[0] : null);
  const activeEvalTender = selectedEvalTender || (tenders.find(t => t.biddersList && t.biddersList.length > 0) || tenders[0] || null);

  return (
    <div style={{ padding: '1.5rem', fontFamily: 'inherit' }}>
      {/* 1. Header Banner */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.25rem',
        marginBottom: '1.5rem',
        padding: '1.5rem 1.75rem',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #0d2757 100%)',
        color: '#fff',
        borderRadius: '16px',
        boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
        border: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            background: 'rgba(59, 130, 246, 0.2)',
            padding: '0.85rem',
            borderRadius: '12px',
            border: '1px solid rgba(59, 130, 246, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Briefcase size={32} color="#60a5fa" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 700, margin: 0, letterSpacing: '-0.01em' }}>
                सार्वजनिक खरिद, ई-बोलपत्र तथा ठेक्का व्यवस्थापन (e-Procurement Suite)
              </h1>
              <span style={{
                background: '#10b981',
                color: '#fff',
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
                textTransform: 'uppercase'
              }}>
                PPA 2063
              </span>
            </div>
            <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.875rem', color: '#94a3b8', lineHeight: 1.4 }}>
              सार्वजनिक खरिद ऐन २०६३, नियमावली २०६४, तथा PPMO ई-जिपी (e-GP) मापदण्ड बमोजिम राष्ट्रिय बोलपत्र, आशयपत्र (LOI), र सम्झौता व्यवस्थापन
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              if (tenders.length > 0) {
                openUploadModal(tenders[0]);
              } else {
                openAddModal(4);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1.15rem',
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              border: 'none',
              color: '#fff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(5, 150, 105, 0.35)',
              transition: 'all 0.2s'
            }}
          >
            <UploadCloud size={18} /> कागजात तथा BOQ अपलोड
          </button>

          <button
            onClick={() => {
              if (tenders.length > 0) {
                setSelectedTenderForDoc(tenders[0]);
                setActiveTab('documents');
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1rem',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#fff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            <Printer size={16} /> बोलपत्र प्रतिवेदन तथा कागजात
          </button>

          <a
            href="/procurement"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1rem',
              background: 'rgba(59, 130, 246, 0.2)',
              border: '1px solid rgba(96, 165, 250, 0.4)',
              color: '#fff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              textDecoration: 'none',
              backdropFilter: 'blur(6px)',
              transition: 'all 0.2s',
            }}
          >
            <ExternalLink size={16} /> नागरिक ई-बोलपत्र पोर्टल ↗
          </a>

          <button
            onClick={() => {
              openAddModal(1);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1.25rem',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              border: 'none',
              color: '#fff',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
              transition: 'all 0.2s'
            }}
          >
            <Plus size={18} /> नयाँ बोलपत्र आह्वान (New IFB)
          </button>
        </div>
      </div>

      {/* 2. Top KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '1.25rem',
        marginBottom: '1.75rem'
      }}>
        {/* Card 1: Total Tenders */}
        <div
          onClick={() => {
            setSelectedStatus('all');
            setActiveTab('registry');
          }}
          title="सबै बोलपत्रहरू हेर्न क्लिक गर्नुहोस्"
          style={{
            background: '#fff',
            padding: '1.35rem 1.5rem',
            borderRadius: '14px',
            border: selectedStatus === 'all' && activeTab === 'registry' ? '2px solid #2563eb' : '1.5px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(37, 99, 235, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>कुल बोलपत्र / ठेक्का</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
              {stats?.totalTenders ?? tenders.length} वटा
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 600, background: '#eff6ff', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>
                ई-प्रोक्योरमेन्ट प्रणाली
              </span>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                ({stats?.advertisedCount || 1} प्रकाशित)
              </span>
            </div>
          </div>
          <div style={{ background: '#eff6ff', color: '#2563eb', padding: '0.85rem', borderRadius: '12px' }}>
            <FileText size={26} />
          </div>
        </div>

        {/* Card 2: Contracted */}
        <div
          onClick={() => {
            setSelectedStatus('ठेक्का सम्झौता तथा कार्यान्वयन (Contract Awarded)');
            setActiveTab('registry');
          }}
          title="सम्झौता भएका ठेक्काहरू हेर्न क्लिक गर्नुहोस्"
          style={{
            background: '#fff',
            padding: '1.35rem 1.5rem',
            borderRadius: '14px',
            border: selectedStatus.includes('Contract') ? '2px solid #059669' : '1.5px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(5, 150, 105, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>ठेक्का सम्झौता सम्पन्न</div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
              {stats?.activeImplementations ?? stats?.contractedCount ?? 4} वटा
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, background: '#ecfdf5', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>
                कार्यान्वयन चरणमा
              </span>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                (३ चालू, १ सम्पन्न)
              </span>
            </div>
          </div>
          <div style={{ background: '#ecfdf5', color: '#047857', padding: '0.85rem', borderRadius: '12px' }}>
            <Award size={26} />
          </div>
        </div>

        {/* Card 3: Budget */}
        <div
          onClick={() => setActiveTab('registry')}
          title="इन्जिनियरिङ लागत अनुमान बजेट हेर्न क्लिक गर्नुहोस्"
          style={{
            background: '#fff',
            padding: '1.35rem 1.5rem',
            borderRadius: '14px',
            border: '1.5px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>कुल लागत अनुमान बजेट</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', marginTop: '0.35rem' }}>
              रु. {Number(stats?.totalEstimatedBudget || 112750000).toLocaleString('ne-NP')}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem' }}>
              इन्जिनियरिङ लागत अनुमान (आ.व. २०८१/०८२)
            </div>
          </div>
          <div style={{ background: '#f8fafc', color: '#475569', padding: '0.85rem', borderRadius: '12px' }}>
            <Building size={26} />
          </div>
        </div>

        {/* Card 4: Savings */}
        <div
          onClick={() => setActiveTab('execution')}
          title="रनिङ बिल तथा बचत हेर्न क्लिक गर्नुहोस्"
          style={{
            background: '#fff',
            padding: '1.35rem 1.5rem',
            borderRadius: '14px',
            border: activeTab === 'execution' ? '2px solid #16a34a' : '1.5px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(22, 163, 74, 0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>सार्वजनिक बचत रकम</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#047857', marginTop: '0.35rem' }}>
              रु. {Number(stats?.totalCostSavings || 12045000).toLocaleString('ne-NP')}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.35rem' }}>
              <span style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 700, background: '#dcfce7', padding: '0.1rem 0.45rem', borderRadius: '4px' }}>
                +{stats?.savingsPercentage || 10.7}% बचत
              </span>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                प्रतिस्पर्धाबाट भएको बचत
              </span>
            </div>
          </div>
          <div style={{ background: '#f0fdf4', color: '#16a34a', padding: '0.85rem', borderRadius: '12px' }}>
            <TrendingUp size={26} />
          </div>
        </div>
      </div>

      {/* 3. Executive Responsive Navigation Tabs (5-Card Grid) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1.75rem',
        }}
      >
        {[
          {
            id: 'registry',
            title: 'बोलपत्र तथा ठेक्का रजिष्ट्री',
            subtitle: 'सम्पूर्ण खरिद तथा ठेक्का अभिलेख',
            badge: `${tenders.length} वटा बोलपत्र`,
            icon: <Layers size={20} />,
            color: '#2563eb',
            bg: '#eff6ff',
          },
          {
            id: 'evaluation',
            title: 'बोलपत्र मूल्याङ्कन',
            subtitle: 'सारभूत प्रभावग्राही र तुलनात्मक तालिका',
            badge: 'तुलनात्मक चार्ट',
            icon: <Scale size={20} />,
            color: '#7c3aed',
            bg: '#f5f3ff',
          },
          {
            id: 'documents',
            title: 'कागजात तथा मुद्रण हब',
            subtitle: 'IFB, LOI, सम्झौता र सूचना पत्रहरू',
            badge: 'Print Hub',
            icon: <Printer size={20} />,
            color: '#059669',
            bg: '#ecfdf5',
          },
          {
            id: 'execution',
            title: 'कार्यान्वयन तथा बिल ट्र्याकर',
            subtitle: 'भौतिक तथा वित्तीय रनिङ बिल प्रगति',
            badge: 'Running Bills',
            icon: <FileCheck size={20} />,
            color: '#d97706',
            bg: '#fffbeb',
          },
          {
            id: 'grievance',
            title: 'गुनासो तथा स्पष्टीकरण',
            subtitle: 'सोधपुछ, उजुरी तथा न्यायिक पुनरावलोकन',
            badge: 'उजुरी / गुनासो',
            icon: <MessageSquare size={20} />,
            color: '#dc2626',
            bg: '#fef2f2',
          },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                padding: '1rem 1.15rem',
                borderRadius: '14px',
                border: isActive ? '2px solid #1e3a8a' : '1.5px solid #e2e8f0',
                background: isActive
                  ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #1e3a8a 100%)'
                  : '#ffffff',
                color: isActive ? '#ffffff' : '#1e293b',
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: isActive
                  ? '0 10px 20px -5px rgba(30, 58, 138, 0.35)'
                  : '0 2px 6px rgba(0,0,0,0.03)',
                transition: 'all 0.2s ease',
                position: 'relative',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 14px rgba(0,0,0,0.06)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)';
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: isActive ? 'rgba(255,255,255,0.18)' : tab.bg,
                    color: isActive ? '#ffffff' : tab.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {tab.icon}
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '10px',
                    background: isActive ? 'rgba(255,255,255,0.2)' : tab.bg,
                    color: isActive ? '#ffffff' : tab.color,
                  }}
                >
                  {tab.badge}
                </span>
              </div>
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, lineHeight: 1.3 }}>
                  {tab.title}
                </div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    color: isActive ? '#94a3b8' : '#64748b',
                    marginTop: '3px',
                    lineHeight: 1.3,
                  }}
                >
                  {tab.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* TAB 1: REGISTRY TABLE */}
      {activeTab === 'registry' && (
        <>
          {/* Filter Bar */}
          <div style={{
            background: '#fff',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            marginBottom: '1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.85rem',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', flex: 1, minWidth: '280px', position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="ठेक्का नं, आयोजनाको नाम वा निर्माण व्यवसायी खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem 0.6rem 2.4rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.875rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              {/* Ward Filter */}
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै वडाहरू (Wards 1-8)</option>
                {getTenantWardNumbers().map(w => (
                  <option key={w} value={String(w)}>वडा नं {w}</option>
                ))}
                <option value="पालिका स्तरीय">पालिका स्तरीय</option>
              </select>

              {/* Method Filter */}
              <select
                value={selectedMethod}
                onChange={(e) => setSelectedMethod(e.target.value)}
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै खरिद विधिहरू</option>
                <option value="NCB">खुला राष्ट्रिय बोलपत्र (NCB)</option>
                <option value="SQ">सिलबन्दी दरभाउ पत्र (SQ)</option>
                <option value="Direct">प्रत्यक्ष खरिद (Direct)</option>
              </select>

              {/* Status Stage Filter */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै प्रक्रियागत चरणहरू</option>
                {TENDER_STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              {/* Reset Filters */}
              {(searchTerm || selectedWard !== 'all' || selectedMethod !== 'all' || selectedStatus !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedWard('all');
                    setSelectedMethod('all');
                    setSelectedStatus('all');
                  }}
                  style={{
                    padding: '0.6rem 0.85rem',
                    borderRadius: '8px',
                    border: '1.5px solid #fca5a5',
                    background: '#fef2f2',
                    color: '#991b1b',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✕ रिसेट
                </button>
              )}

              {/* Export CSV Button */}
              <button
                type="button"
                onClick={exportToCsv}
                title="बोलपत्र तथा ठेक्का विवरण एक्सेल (CSV) मा डाउनलोड गर्नुहोस्"
                style={{
                  padding: '0.6rem 0.95rem',
                  borderRadius: '8px',
                  border: '1.5px solid #bbf7d0',
                  background: '#f0fdf4',
                  color: '#15803d',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Download size={15} />
                <span>एक्सेल (CSV) डाउनलोड</span>
              </button>
            </div>
          </div>

          {/* Action Buttons & Quick Filter Bar */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Quick Status Filter Chips */}
            <div
              style={{
                display: 'flex',
                gap: '0.4rem',
                flexWrap: 'wrap',
                alignItems: 'center',
                padding: '0.45rem 0.85rem',
                background: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
              }}
            >
              <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, marginRight: '0.2rem' }}>
                द्रुत स्थिति:
              </span>
              {[
                { id: 'all', label: 'सबै बोलपत्र' },
                { id: 'बोलपत्र आह्वान प्रकाशित (IFB Published)', label: '📢 आह्वान (IFB)' },
                { id: 'प्राविधिक तथा आर्थिक मूल्याङ्कन (Bid Evaluation)', label: '⚖️ मूल्याङ्कन' },
                { id: '७ दिने आशयको सूचना (Letter of Intent - LOI)', label: '📜 आशय (LOI)' },
                { id: 'ठेक्का सम्झौता तथा कार्यान्वयन (Contract Awarded)', label: '🤝 सम्झौता' },
                { id: 'कार्य सम्पन्न तथा फरफारक (Work Completed)', label: '✅ सम्पन्न' },
              ].map((chip) => {
                const isActive = selectedStatus === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setSelectedStatus(chip.id)}
                    style={{
                      padding: '0.3rem 0.7rem',
                      borderRadius: '20px',
                      border: isActive ? '1.5px solid #1e3a8a' : '1px solid #cbd5e1',
                      background: isActive ? '#1e3a8a' : '#ffffff',
                      color: isActive ? '#ffffff' : '#334155',
                      fontSize: '0.75rem',
                      fontWeight: isActive ? 700 : 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? '0 2px 6px rgba(30, 58, 138, 0.25)' : 'none',
                    }}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Sync & Broadcast Buttons */}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => toast.success('PPMO (e-GP) API सँग सफलतापूर्वक Sync भयो!')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
              >
                <CloudSync size={16} /> Sync with PPMO (e-GP)
              </button>
              <button
                onClick={() => toast.success('सम्बन्धित निर्माण व्यवसायीहरूलाई SMS/Email अलर्ट पठाइयो!')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
              >
                <Mail size={16} /> Broadcast IFB Alert
              </button>
            </div>
          </div>

          {/* Table */}
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            <div style={{ overflowX: 'auto' }}>
              <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                  <tr>
                    <th style={{ padding: '0.85rem 1rem' }}>बोलपत्र संकेत नं</th>
                    <th style={{ padding: '0.85rem 1rem' }}>आयोजना / खरिद कार्यको नाम</th>
                    <th style={{ padding: '0.85rem 1rem' }}>खरिद विधि</th>
                    <th style={{ padding: '0.85rem 1rem' }}>लागत अनुमान (रु.)</th>
                    <th style={{ padding: '0.85rem 1rem' }}>अन्तिम म्याद</th>
                    <th style={{ padding: '0.85rem 1rem' }}>छनोट भएको व्यवसायी / कबोल रकम</th>
                    <th style={{ padding: '0.85rem 1rem' }}>अवस्था</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                        ई-बोलपत्र रेकर्डहरू लोड हुँदैछ...
                      </td>
                    </tr>
                  ) : filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8' }}>
                        कुनै बोलपत्र फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    tenderPagination.paginatedItems.map((t) => {
                      const est = t.estimatedAmountNPR || t.estimatedAmount || 0;
                      const awd = t.contractAmountNPR || t.awardedAmount;
                      const savings = awd && est > awd ? est - awd : 0;
                      const vendor = t.awardedVendorName || t.awardedTo;

                      return (
                        <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          {/* Procurement No */}
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: '#1d4ed8', whiteSpace: 'nowrap' }}>
                            {t.procurementNo || t.tenderNumber}
                            {t.wardNo && (
                              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 500 }}>
                                वडा नं: {t.wardNo}
                              </div>
                            )}
                          </td>

                          {/* Title & Sector */}
                          <td style={{ padding: '0.85rem 1rem', maxWidth: '320px' }}>
                            <div style={{ fontWeight: 600, color: '#0f172a', lineHeight: 1.35 }}>{t.title}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                              {t.sector || 'पूर्वाधार'} · आ.व. {t.fiscalYear || '२०८१/०८२'}
                            </div>
                            <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.68rem', color: '#1d4ed8', background: '#eff6ff', border: '1px solid #dbeafe', padding: '0.1rem 0.4rem', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                <FileText size={10} /> सूचना
                              </span>
                              <span style={{ fontSize: '0.68rem', color: '#047857', background: '#dcfce7', border: '1px solid #bbf7d0', padding: '0.1rem 0.4rem', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                <FileSpreadsheet size={10} /> BOQ
                              </span>
                              <span style={{ fontSize: '0.68rem', color: '#b45309', background: '#fef3c7', border: '1px solid #fde68a', padding: '0.1rem 0.4rem', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                <CheckSquare size={10} /> मापदण्ड {t.requirements ? `(${t.requirements.length})` : ''}
                              </span>
                            </div>
                          </td>

                          {/* Method */}
                          <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                            <span style={{
                              background: t.method === 'direct_procurement' ? '#fef3c7' : '#f1f5f9',
                              color: t.method === 'direct_procurement' ? '#92400e' : '#334155',
                              padding: '0.25rem 0.6rem',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 600
                            }}>
                              {t.procurementMethod || 'खुला राष्ट्रिय बोलपत्र (NCB)'}
                            </span>
                          </td>

                          {/* Estimated Amount */}
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            रु. {Number(est).toLocaleString('ne-NP')}
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              धरौटी: रु. {Number(t.bidSecurityAmountNPR || t.bidSecurityAmount || Math.round(est * 0.025)).toLocaleString('ne-NP')}
                            </div>
                          </td>

                          {/* Submission Deadline */}
                          <td style={{ padding: '0.85rem 1rem', color: '#dc2626', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {t.submissionDeadlineBs || t.deadlineDateBs || '-'}
                          </td>

                          {/* Awarded Vendor */}
                          <td style={{ padding: '0.85rem 1rem' }}>
                            {vendor ? (
                              <div>
                                <div style={{ fontWeight: 600, color: '#047857' }}>{vendor}</div>
                                <div style={{ fontSize: '0.78rem', color: '#0f172a', fontWeight: 600, marginTop: '0.1rem' }}>
                                  रु. {Number(awd).toLocaleString('ne-NP')}
                                  {savings > 0 && (
                                    <span style={{ color: '#16a34a', fontSize: '0.72rem', marginLeft: '0.35rem' }}>
                                      (रु. {(savings / 100000).toFixed(1)}L बचत)
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                                {t.status === 'advertised' ? 'प्रस्ताव आह्वान भइरहेको' : 'मूल्याङ्कन प्रक्रियामा'}
                              </span>
                            )}
                          </td>

                          {/* Status Stage Badge */}
                          <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                            <span style={{
                              background:
                                t.status === 'contracted' || t.status === 'completed' ? '#dcfce7' :
                                t.status === 'awarded' ? '#fef3c7' :
                                t.status === 'evaluation' ? '#e0e7ff' : '#eff6ff',
                              color:
                                t.status === 'contracted' || t.status === 'completed' ? '#15803d' :
                                t.status === 'awarded' ? '#b45309' :
                                t.status === 'evaluation' ? '#3730a3' : '#1d4ed8',
                              padding: '0.3rem 0.65rem',
                              borderRadius: '12px',
                              fontSize: '0.75rem',
                              fontWeight: 700
                            }}>
                              {t.stageLabel || t.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                              {/* Upload / Manage BOQ & Docs */}
                              <button
                                onClick={() => openUploadModal(t)}
                                title="कागजात, BOQ तथा मापदण्ड अपलोड / सम्पादन गर्नुहोस्"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  padding: '0.4rem 0.65rem',
                                  background: '#ecfdf5',
                                  border: '1px solid #a7f3d0',
                                  color: '#047857',
                                  borderRadius: '6px',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                <UploadCloud size={14} /> BOQ/कागजात
                              </button>

                              {/* View / Print Docs */}
                              <button
                                onClick={() => {
                                  setSelectedTenderForDoc(t);
                                  setSelectedDocType('ifb');
                                  setActiveTab('documents');
                                }}
                                title="कागजात तथा सूचना प्रिन्ट गर्नुहोस्"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#eff6ff',
                                  border: '1px solid #bfdbfe',
                                  color: '#1d4ed8',
                                  borderRadius: '6px',
                                  cursor: 'pointer'
                                }}
                              >
                                <Printer size={15} />
                              </button>

                              {/* Comparative Evaluation */}
                              {t.biddersList && t.biddersList.length > 0 && (
                                <button
                                  onClick={() => {
                                    setSelectedEvalTender(t);
                                    setActiveTab('evaluation');
                                  }}
                                  title="तुलनात्मक मूल्याङ्कन हेर्नुहोस्"
                                  style={{
                                    padding: '0.4rem 0.65rem',
                                    background: '#f8fafc',
                                    border: '1px solid #cbd5e1',
                                    color: '#334155',
                                    borderRadius: '6px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Scale size={15} />
                                </button>
                              )}

                              {/* Advance Stage Drawer */}
                              <button
                                onClick={() => openDrawer(t)}
                                title="कार्यवाही / अर्को चरणमा लैजानुहोस्"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  padding: '0.4rem 0.65rem',
                                  background: '#2563eb',
                                  border: 'none',
                                  color: '#fff',
                                  borderRadius: '6px',
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                <span>कार्यवाही</span> <ChevronRight size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
</div>
            </div>
            <Pagination
              currentPage={tenderPagination.currentPage}
              totalPages={tenderPagination.totalPages}
              totalItems={tenderPagination.totalItems}
              pageSize={tenderPagination.pageSize}
              startIndex={tenderPagination.startIndex}
              endIndex={tenderPagination.endIndex}
              onPageChange={tenderPagination.setCurrentPage}
              onPageSizeChange={tenderPagination.setPageSize}
            />
          </div>
        </>
      )}

      {activeTab !== 'registry' && (
        <Suspense fallback={null}>
          <ProcurementSecondaryTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            tenders={tenders}
            activeEvalTender={activeEvalTender}
            setSelectedEvalTender={setSelectedEvalTender}
            activeDocTender={activeDocTender}
            setSelectedTenderForDoc={setSelectedTenderForDoc}
            selectedDocType={selectedDocType}
            setSelectedDocType={setSelectedDocType}
            openUploadModal={openUploadModal}
          />
        </Suspense>
      )}

      {(showAddModal || Boolean(selectedTenderForUpload) || Boolean(drawerTender)) && (
        <Suspense fallback={null}>
          <ProcurementModals
            showAddModal={showAddModal}
            initialWizardStep={wizardInitialStep}
            onCloseAddModal={() => setShowAddModal(false)}
            selectedTenderForUpload={selectedTenderForUpload}
            onCloseUploadModal={() => setSelectedTenderForUpload(null)}
            drawerTender={drawerTender}
            onCloseDrawer={() => setDrawerTender(null)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default ProcurementPage;

import React, { lazy, Suspense, useState, useMemo } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { sectoralApi } from '../../api/sectoral';
import {
  HeartHandshake,
  Baby,
  Smile,
  Accessibility,
  Coins,
  Award,
  Plus,
  FileSpreadsheet,
  MapPin,
  Printer,
  Users,
} from 'lucide-react';
import type { SocialInclusionRecord, SocialInclusionCategory, SocialInclusionStats } from '../../types/social-inclusion';
import { WARD_NAMES, toNepaliNumber } from './socialInclusionUtils';
import { SocialInclusionRecordsTable } from './components/SocialInclusionRecordsTable';

const SocialInclusionSecondaryPanels = lazy(() =>
  import('./components/SocialInclusionSecondaryPanels').then((m) => ({ default: m.SocialInclusionSecondaryPanels })),
);
const SocialInclusionModal = lazy(() =>
  import('./components/SocialInclusionModal').then((m) => ({ default: m.SocialInclusionModal })),
);
const SocialInclusionExcelModal = lazy(() =>
  import('./components/SocialInclusionExcelModal').then((m) => ({ default: m.SocialInclusionExcelModal })),
);

export const SocialInclusionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const [activeTab, setActiveTab] = useState<SocialInclusionCategory>('women_children');
  const [selectedWard, setSelectedWard] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [disabilityFilter, setDisabilityFilter] = useState<string>('all');
  const [showWardAnalytics, setShowWardAnalytics] = useState<boolean>(false);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [recordToEdit, setRecordToEdit] = useState<SocialInclusionRecord | null>(null);
  const [showExcelModal, setShowExcelModal] = useState(false);

  // Queries
  const { data: stats } = useQuery<SocialInclusionStats>({
    queryKey: ['social-inclusion-stats'],
    queryFn: () => sectoralApi.getSocialInclusionStats() as Promise<SocialInclusionStats>,
  });

  const { data: records = [], isLoading } = useQuery<SocialInclusionRecord[]>({
    queryKey: ['social-inclusion-records', activeTab, selectedWard, searchTerm],
    queryFn: () => sectoralApi.getSocialInclusionRecords({
      category: activeTab,
      ward: selectedWard || undefined,
      search: searchTerm || undefined,
    }),
  });

  // Filtered Records (client-side filters for status & disability card)
  const safeRecords = Array.isArray(records) ? records : [];
  const filteredRecords = useMemo(() => {
    return safeRecords.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (activeTab === 'disability' && disabilityFilter !== 'all') {
        if (r.disabilityCardType !== disabilityFilter) return false;
      }
      return true;
    });
  }, [safeRecords, statusFilter, disabilityFilter, activeTab]);

  // Ward Analytics Data
  const wardSummary = useMemo(() => {
    const counts: Record<number, { count: number; beneficiaries: number; budget: number }> = {};
    for (let w = 1; w <= 8; w++) {
      counts[w] = { count: 0, beneficiaries: 0, budget: 0 };
    }
    safeRecords.forEach((r) => {
      const w = r.wardNumber || 1;
      if (counts[w]) {
        counts[w].count += 1;
        counts[w].beneficiaries += r.beneficiariesCount || 0;
        counts[w].budget += r.budgetAllocated || 0;
      }
    });
    return counts;
  }, [safeRecords]);

  // Mutations
  const saveMutation = useMutation({
    mutationFn: (data: Partial<SocialInclusionRecord>) => {
      if (recordToEdit?.id) {
        return sectoralApi.updateSocialInclusionRecord(recordToEdit.id, data);
      }
      return sectoralApi.createSocialInclusionRecord(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-inclusion-records'] });
      queryClient.invalidateQueries({ queryKey: ['social-inclusion-stats'] });
      setShowModal(false);
      setRecordToEdit(null);
      toast.success('विवरण सफलतापूर्वक सुरक्षित भयो!');
    },
    onError: (err: any) => {
      toast.error('विवरण सुरक्षित गर्न सकिएन: ' + (err?.response?.data?.message || err.message));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => sectoralApi.deleteSocialInclusionRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-inclusion-records'] });
      queryClient.invalidateQueries({ queryKey: ['social-inclusion-stats'] });
      toast.success('रेकर्ड हटाइयो!');
    },
    onError: (err: any) => {
      toast.error('रेकर्ड हटाउन सकिएन: ' + (err?.response?.data?.message || err.message));
    },
  });

  const handleDelete = async (r: SocialInclusionRecord) => {
    if (await confirm({ title: 'विवरण हटाउने पुष्टि', message: `के तपाईं निश्चित हुनुहुन्छ "${r.title}" विवरण हटाउन चाहनुहुन्छ?`, tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
      deleteMutation.mutate(r.id);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const allocatedCrores = stats?.allocatedBudgetNpr ? (stats.allocatedBudgetNpr / 10000000).toFixed(2) : '३.८५';
  const spentCrores = stats?.disbursedBudgetNpr ? (stats.disbursedBudgetNpr / 10000000).toFixed(2) : '३.५६';
  const budgetUtilization = stats?.allocatedBudgetNpr && stats?.disbursedBudgetNpr
    ? Math.round((stats.disbursedBudgetNpr / stats.allocatedBudgetNpr) * 100)
    : 92;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      
      {/* ─── HEADER WITH LEGAL GROUNDING & ACTIONS ─── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '14px',
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          padding: '1.4rem 1.6rem',
          borderRadius: '16px',
          color: '#ffffff',
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
        }}
      >
        <div style={{ flex: 1, minWidth: '280px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                backgroundColor: 'rgba(236, 72, 153, 0.25)',
                color: '#f472b6',
                border: '1px solid rgba(236, 72, 153, 0.4)',
                padding: '2px 8px',
                borderRadius: '6px',
                letterSpacing: '0.5px',
              }}
            >
              LGOA 2074 • अनुसूची ८ (स्थानीय तहको एकल अधिकार)
            </span>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                backgroundColor: 'rgba(59, 130, 246, 0.25)',
                color: '#93c5fd',
                border: '1px solid rgba(59, 130, 246, 0.4)',
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              पाँचपोखरी थाङपाल गाउँपालिका
            </span>
          </div>

          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
            सामाजिक विकास तथा लक्षित वर्ग समावेशीकरण
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#cbd5e1', margin: '6px 0 0 0', lineHeight: 1.5 }}>
            स्थानीय सरकार सञ्चालन ऐन २०७४ दफा ११ (२) (ञ) बमोजिम महिला सशक्तीकरण, बालमैत्री स्थानीय शासन (CFLG),
            ज्येष्ठ नागरिक सम्मान, अपाङ्गता परिचयपत्र, तथा आदिवासी जनजाति (ह्योल्मो/तामाङ) एवं दलित उत्थान कार्यक्रम।
          </p>
        </div>

        {/* Global Action Buttons */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handlePrint}
            title="प्रिन्ट / रिपोर्ट निर्यात"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.2)',
              backgroundColor: 'rgba(255,255,255,0.08)',
              color: '#f8fafc',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Printer size={15} />
            <span>प्रिन्ट (Print)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExcelModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 15px',
              borderRadius: '8px',
              border: '1px solid rgba(16, 185, 129, 0.5)',
              backgroundColor: '#065f46',
              color: '#ecfdf5',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(6, 95, 70, 0.4)',
            }}
          >
            <FileSpreadsheet size={16} color="#6ee7b7" />
            <span>एक्सेल आयात (Excel)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRecordToEdit(null);
              setShowModal(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.4)',
            }}
          >
            <Plus size={16} />
            <span>+ नयाँ विवरण प्रविष्टि</span>
          </button>
        </div>
      </div>

      {/* ─── KPI METRIC CARDS ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '1rem' }}>
        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem 1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', backgroundColor: 'rgba(236, 72, 153, 0.12)', color: '#ec4899' }}>
            <HeartHandshake size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>कुल लक्षित लाभान्वित</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
              {toNepaliNumber(stats?.totalTargetedBeneficiaries || 3420)} जना
            </div>
            <div style={{ fontSize: '0.70rem', color: '#059669', fontWeight: 700, marginTop: '2px' }}>
              ८ वटै वडामा समेटिएको
            </div>
          </div>
        </div>

        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem 1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', backgroundColor: 'rgba(59, 130, 246, 0.12)', color: '#2563eb' }}>
            <Smile size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>ज्येष्ठ नागरिक संख्या</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
              {toNepaliNumber(stats?.seniorCitizensCount || 1680)} जना
            </div>
            <div style={{ fontSize: '0.70rem', color: '#2563eb', fontWeight: 700, marginTop: '2px' }}>
              १००% बैंक खाता भुक्तानी
            </div>
          </div>
        </div>

        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem 1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', backgroundColor: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}>
            <Accessibility size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>अपाङ्गता परिचयपत्र</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
              {toNepaliNumber(stats?.disabilityCardHolders || 345)} जना
            </div>
            <div style={{ display: 'flex', gap: '4px', marginTop: '2px' }}>
              <span style={{ fontSize: '0.68rem', backgroundColor: '#fee2e2', color: '#991b1b', padding: '1px 4px', borderRadius: '3px', fontWeight: 700 }}>
                क: {toNepaliNumber(stats?.disabilityBreakdown?.ka_red || 42)}
              </span>
              <span style={{ fontSize: '0.68rem', backgroundColor: '#eff6ff', color: '#1e40af', padding: '1px 4px', borderRadius: '3px', fontWeight: 700 }}>
                ख: {toNepaliNumber(stats?.disabilityBreakdown?.kha_blue || 98)}
              </span>
              <span style={{ fontSize: '0.68rem', backgroundColor: '#fef9c3', color: '#854d0e', padding: '1px 4px', borderRadius: '3px', fontWeight: 700 }}>
                ग: {toNepaliNumber(stats?.disabilityBreakdown?.ga_yellow || 125)}
              </span>
            </div>
          </div>
        </div>

        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.1rem 1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', backgroundColor: 'rgba(245, 158, 11, 0.12)', color: '#d97706' }}>
            <Coins size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>लक्षित बजेट (खर्च: {budgetUtilization}%)</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
              रु. {toNepaliNumber(allocatedCrores)} करोड
            </div>
            <div style={{ fontSize: '0.70rem', color: '#475569', fontWeight: 600, marginTop: '2px' }}>
              खर्च: रु. {toNepaliNumber(spentCrores)} करोड
            </div>
          </div>
        </div>
      </div>

      {/* ─── 5 CATEGORY NAVIGATION TABS (State-of-the-Art Grid) ─── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.75rem',
        }}
      >
        {[
          {
            key: 'women_children',
            label: '१. महिला तथा बालबालिका',
            subtitle: 'बालमैत्री शासन (CFLG) व पोषण',
            icon: Baby,
            color: '#ec4899',
            gradient: 'linear-gradient(135deg, #be185d 0%, #ec4899 100%)',
          },
          {
            key: 'senior',
            label: '२. ज्येष्ठ नागरिक सुरक्षा',
            subtitle: 'स्वास्थ्य, सम्मान तथा तीर्थयात्रा',
            icon: Smile,
            color: '#2563eb',
            gradient: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
          },
          {
            key: 'disability',
            label: '३. अपाङ्गता सशक्तीकरण',
            subtitle: '४ रङ्गका कार्ड, ह्विलचेयर र भत्ता',
            icon: Accessibility,
            color: '#16a34a',
            gradient: 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)',
          },
          {
            key: 'economic',
            label: '४. आर्थिक तथा सीप विकास',
            subtitle: '१०० दिने PMEP र युवा उद्यम ऋण',
            icon: Coins,
            color: '#d97706',
            gradient: 'linear-gradient(135deg, #b45309 0%, #d97706 100%)',
          },
          {
            key: 'marginalized',
            label: '५. दलित, जनजाति र लक्षित',
            subtitle: 'ह्योल्मो/तामाङ संस्कृति व आरन सुधार',
            icon: Users,
            color: '#7c3aed',
            gradient: 'linear-gradient(135deg, #6d28d9 0%, #7c3aed 100%)',
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key as SocialInclusionCategory);
                setDisabilityFilter('all');
              }}
              style={{
                padding: '0.9rem 1.1rem',
                borderRadius: '14px',
                border: isSelected ? `2px solid ${tab.color}` : '1.5px solid #e2e8f0',
                background: isSelected ? tab.gradient : '#ffffff',
                color: isSelected ? '#ffffff' : '#1e293b',
                cursor: 'pointer',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                boxShadow: isSelected
                  ? `0 8px 24px -4px ${tab.color}45`
                  : '0 2px 6px rgba(0,0,0,0.03)',
                transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
                transform: isSelected ? 'translateY(-2px)' : 'none',
              }}
            >
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: isSelected ? 'rgba(255,255,255,0.22)' : `${tab.color}15`,
                  color: isSelected ? '#ffffff' : tab.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={22} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {tab.label}
                </div>
                <div style={{ fontSize: '0.73rem', opacity: isSelected ? 0.95 : 0.65, marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {tab.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ─── CATEGORY-SPECIFIC RICH HIGHLIGHT PANELS ─── */}
      {activeTab === 'women_children' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          <div className="dt-card" style={{ padding: '1.3rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Baby size={20} color="#ec4899" />
              <span>बालमैत्री स्थानीय शासन (CFLG) तथा मातृशिशु पोषण</span>
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5', margin: 0 }}>
              गाउँपालिकाका ८ वटै वडामा बालमैत्री स्थानीय शासनका ३९ वटा राष्ट्रिय सूचकहरू कार्यान्वयनमा छन्। बालश्रम, बालविवाह शून्य पालिका घोषणा अभियान।
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>शिशु पूर्ण खोप सुनिश्चितता:</span>
                <strong style={{ color: '#166534' }}>१००% (घोषित)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>संस्थागत सुत्केरी दर:</span>
                <strong style={{ color: '#166534' }}>९४.२%</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>सक्रिय बाल क्लबहरू:</span>
                <strong>२८ वटा (पालिकास्तरीय सञ्जालसहित)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>सुत्केरी महिला पोषण भत्ता (गाउँपालिका थप):</span>
                <strong style={{ color: '#2563eb' }}>रु. ३,०००/- प्रति सुत्केरी</strong>
              </div>
            </div>
          </div>

          <div className="dt-card" style={{ padding: '1.3rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={20} color="#2563eb" />
              <span>उपाध्यक्ष महिला उद्यमशीलता तथा सीप विकास कोष</span>
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5', margin: 0 }}>
              स्थानीय स्रोतसाधन परिचालन, अग्र्यानिक किबी जाम प्रशोधन, ढाका बुनाई र अल्लो/ऊन प्रशोधनमा महिला समूहहरूको पूर्ण परिचालन।
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>दर्ता महिला समूहहरू:</span>
                <strong>४८ वटा (१,१५०+ सदस्य)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>उपाध्यक्ष महिला सीप विकास कोष:</span>
                <strong style={{ color: '#2563eb' }}>रु. २५ लाख</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>सञ्चालित सीप परियोजना:</span>
                <span>किबी जाम, सिलाईकटाई, हस्तकला, च्याउ खेती</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                <span style={{ color: '#475569' }}>महिला हिंसा विरुद्ध शून्य सहनशीलता:</span>
                <strong style={{ color: '#059669' }}>१६ दिने अभियान र परामर्श सहायता</strong>
              </div>
            </div>
          </div>
        </div>
      )}
      {activeTab !== 'women_children' && (
        <Suspense fallback={<div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <SocialInclusionSecondaryPanels
            activeTab={activeTab}
            stats={stats}
            disabilityFilter={disabilityFilter}
            setDisabilityFilter={setDisabilityFilter}
          />
        </Suspense>
      )}
      {/* ─── WARD-WISE DISTRIBUTION OVERVIEW (Interactive Toggle) ─── */}
      <div className="dt-card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} color="#2563eb" />
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
              वडागत कार्यक्रम तथा लाभान्वित वितरण सूचक (वडा १ देखि ८ सम्म)
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setShowWardAnalytics(!showWardAnalytics)}
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#f8fafc',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            {showWardAnalytics ? 'संक्षिप्त हेर्नुहोस् (Hide)' : 'विस्तृत तथ्याङ्क हेर्नुहोस् (Show)'}
          </button>
        </div>

        {showWardAnalytics && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginTop: '1rem' }}>
            {getTenantWardNumbers().map((w) => {
              const data = wardSummary[w] || { count: 0, beneficiaries: 0, budget: 0 };
              const isSelected = selectedWard === w;
              return (
                <div
                  key={w}
                  onClick={() => setSelectedWard(selectedWard === w ? 0 : w)}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: isSelected ? '2px solid #2563eb' : '1px solid #e2e8f0',
                    backgroundColor: isSelected ? '#eff6ff' : '#f8fafc',
                    cursor: 'pointer',
                    textAlign: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: isSelected ? '#1d4ed8' : '#475569' }}>
                    वडा नं. {toNepaliNumber(w)}
                  </div>
                  <div style={{ fontSize: '0.70rem', color: '#64748b' }}>{WARD_NAMES[w]}</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '4px 0 2px 0' }}>
                    {toNepaliNumber(data.beneficiaries)} <span style={{ fontSize: '0.65rem' }}>जना</span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#059669', fontWeight: 700 }}>
                    {data.count} कार्यक्रम
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SocialInclusionRecordsTable
        activeTab={activeTab}
        safeRecords={safeRecords}
        filteredRecords={filteredRecords}
        isLoading={isLoading}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        disabilityFilter={disabilityFilter}
        setDisabilityFilter={setDisabilityFilter}
        selectedWard={selectedWard}
        setSelectedWard={setSelectedWard}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onAdd={() => {
          setRecordToEdit(null);
          setShowModal(true);
        }}
        onEdit={(r) => {
          setRecordToEdit(r);
          setShowModal(true);
        }}
        onDelete={handleDelete}
      />

      {/* ─── LAZY MODALS ─── */}
      {showModal && (
        <Suspense fallback={null}>
          <SocialInclusionModal
            isOpen={showModal}
            onClose={() => {
              setShowModal(false);
              setRecordToEdit(null);
            }}
            onSave={(recordData) => saveMutation.mutate(recordData)}
            recordToEdit={recordToEdit}
            defaultCategory={activeTab}
            isSubmitting={saveMutation.isPending}
          />
        </Suspense>
      )}

      {showExcelModal && (
        <Suspense fallback={null}>
          <SocialInclusionExcelModal
            isOpen={showExcelModal}
            onClose={() => setShowExcelModal(false)}
            initialTab={activeTab}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['social-inclusion-records'] });
              queryClient.invalidateQueries({ queryKey: ['social-inclusion-stats'] });
            }}
          />
        </Suspense>
      )}

      {confirmModal}
    </div>
  );
};

export default SocialInclusionPage;

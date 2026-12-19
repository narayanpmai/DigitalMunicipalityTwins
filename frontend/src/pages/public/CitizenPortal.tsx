import React, { Suspense, lazy, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTenant } from '../../context/TenantContext';
import { citizensApi, type CitizenRecord } from '../../api/citizens';
import { demographicsApi } from '../../api/demographics';
import { civicFeedApi } from '../../api/civicFeed';
import { api } from '../../api/client';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import { CitizenActivationCard } from '../../components/citizen/CitizenActivationCard';
import {
  Users,
  Search,
  Filter,
  Clock,
  Shield,
  ShieldCheck,
  Plus,
  Home,
  CheckCircle2,
  Phone,
  Eye,
  RefreshCw,
  Building2,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  MessageSquare,
  Vote,
  Sparkles,
  Bot,
} from 'lucide-react';

const SurveyIndicatorsTab = lazy(() =>
  import('../../features/citizen-portal/components/SurveyIndicatorsTab').then((m) => ({
    default: m.SurveyIndicatorsTab,
  }))
);
const HouseholdRegistryTab = lazy(() =>
  import('../../features/citizen-portal/components/HouseholdRegistryTab').then((m) => ({
    default: m.HouseholdRegistryTab,
  }))
);
const DemographicsAnalytics = lazy(() =>
  import('../../features/demographics/components/DemographicsAnalytics').then((m) => ({
    default: m.DemographicsAnalytics,
  }))
);
const CivicSocialFeedTab = lazy(() =>
  import('../../features/citizen-portal/components/CivicSocialFeedTab').then((m) => ({
    default: m.CivicSocialFeedTab,
  }))
);
const CitizenPortalModals = lazy(() =>
  import('../../features/citizen-portal/components/CitizenPortalModals').then((m) => ({
    default: m.CitizenPortalModals,
  }))
);

export type CitizenPortalViewMode = 'portal' | 'social' | 'directory' | 'households' | 'indicators' | 'analytics';

export const CitizenPortal: React.FC<{ initialView?: CitizenPortalViewMode }> = ({ initialView = 'portal' }) => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || 'स्थानीय तह';
  const totalWardsCount = Math.max(1, Number(settings?.total_wards) || 9);

  const wardsList = useMemo(
    () =>
      Array.from({ length: totalWardsCount }, (_, i) => ({
        wardNo: i + 1,
        name: `वडा नं. ${i + 1}`,
      })),
    [totalWardsCount]
  );

  const paramView = (searchParams.get('view') || searchParams.get('tab') || '') as CitizenPortalViewMode;
  const activeTab: CitizenPortalViewMode =
    ['portal', 'social', 'directory', 'households', 'indicators', 'analytics'].includes(paramView)
      ? paramView
      : initialView;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWard, setSelectedWard] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 12;

  // Lazy Modals
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [selectedCitizen, setSelectedCitizen] = useState<CitizenRecord | null>(null);
  const [registrationSuccessData, setRegistrationSuccessData] = useState<CitizenRecord | null>(null);
  const [socialQuickIntent, setSocialQuickIntent] = useState<{ nonce: number; category?: string; channel?: string } | null>(null);

  // 1. Fetch Verified Public Citizens
  const {
    data: citizens = [],
    isLoading: isCitizensLoading,
    refetch: refetchCitizens,
  } = useQuery<CitizenRecord[]>({
    queryKey: ['public-citizens', tenantId, searchTerm, selectedWard],
    queryFn: () => citizensApi.getPublic(searchTerm, selectedWard > 0 ? selectedWard : undefined),
    enabled: activeTab !== 'social',
  });

  // 2. Fetch Public Stats & Dashboard fallback
  const { data: stats } = useQuery({
    queryKey: ['public-citizen-stats', tenantId],
    queryFn: () => citizensApi.getStats(),
    enabled: activeTab !== 'social',
  });

  const { data: summaryMetrics } = useQuery({
    queryKey: ['demographics-summary-metrics', tenantId],
    queryFn: () => demographicsApi.getSummaryMetrics(),
    enabled: activeTab !== 'social',
  });

  const { data: dashFallback } = useQuery({
    queryKey: ['citizen-portal-dash-stats', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/dashboard/stats');
        return res?.data || res || null;
      } catch {
        return null;
      }
    },
    enabled: activeTab !== 'social',
    staleTime: 5 * 60 * 1000,
  });

  // 3. Fetch Live Civic Feed stats when on /civic-feed
  const { data: civicOverview } = useQuery({
    queryKey: ['civic-feed-posts', tenantId, 'all', 0, 'all', ''],
    queryFn: () => civicFeedApi.listPosts(),
    enabled: activeTab === 'social',
    staleTime: 30 * 1000,
  });

  const isSocialMode = activeTab === 'social';
  const civicStats = civicOverview?.stats;

  // Filtered & Paginated records
  const paginatedCitizens = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const safeCitizens = Array.isArray(citizens) ? citizens : [];
    return safeCitizens.slice(start, start + pageSize);
  }, [citizens, currentPage]);

  const totalPages = Math.ceil((Array.isArray(citizens) ? citizens : []).length / pageSize) || 1;

  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: '100vh', paddingBottom: '4rem' }}>
      {/* ── HERO BANNER ────────────────────────────────────────── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0d1f3c 0%, #1e3a8a 50%, #0284c7 100%)',
          color: '#ffffff',
          padding: '3rem 2rem 2.5rem 2rem',
          boxShadow: '0 4px 20px rgba(13, 31, 60, 0.15)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: '-5%',
            top: '-20%',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ width: '100%', maxWidth: '100%', margin: '0', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'rgba(255,255,255,0.12)', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '1rem', backdropFilter: 'blur(4px)' }}>
            <ShieldCheck size={16} color="#38bdf8" />
            <span>स्थानीय सरकार डिजिटल सुशासन तथा खुला तथ्यांक प्रणाली</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ maxWidth: '750px' }}>
              <h1 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0 0 0.65rem 0', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                {isSocialMode
                  ? 'नागरिक चौतारी, विकास तथा बजेट सुझाव मञ्च'
                  : activeTab === 'directory'
                  ? 'सार्वजनिक नागरिक लगत (Verified Citizens)'
                  : 'नागरिक पोर्टल तथा सेवाग्राही लगत'}
              </h1>
              <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
                {isSocialMode
                  ? `${palikaName} का नागरिक, टोल र पालिकाबीच विकास निर्माण निगरानी, आगामी बजेट प्राथमिकता सुझाव र प्रत्यक्ष सामाजिक संवादको खुला ड्यासबोर्ड।`
                  : activeTab === 'directory'
                  ? `${palikaName} बाट प्रमाणित सार्वजनिक नागरिक लगत विवरण (गोपनीयता संरक्षण सहित) ।`
                  : `${palikaName} का नागरिक लगत, डिजिटल परिचय र सेवा पहुँच प्रणाली । सिधै Google Account बाट वा छोटकरी विवरण भरेर तुरुन्त नागरिक पोर्टल Activate गर्न सक्नुहुन्छ ।`}
              </p>
            </div>

            {/* Top Action CTA Buttons */}
            <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
              {isSocialMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSocialQuickIntent({ nonce: Date.now(), category: 'बजेट निर्माण सुझाव' })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      backgroundColor: '#10b981',
                      color: '#ffffff',
                      border: 'none',
                      padding: '0.72rem 1.25rem',
                      borderRadius: '10px',
                      fontWeight: 800,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                    }}
                  >
                    <Plus size={18} />
                    विकास / बजेट सुझाव पठाउनुहोस्
                  </button>

                  <button
                    type="button"
                    onClick={() => setSocialQuickIntent({ nonce: Date.now(), channel: 'जनमत सर्वेक्षण' })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      backgroundColor: 'rgba(255,255,255,0.16)',
                      color: '#ffffff',
                      border: '1px solid rgba(255,255,255,0.32)',
                      padding: '0.72rem 1.15rem',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    <Vote size={17} />
                    बजेट प्राथमिकता मतदान
                  </button>

                  <Link
                    to="/ai-assistant"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      backgroundColor: '#6366f1',
                      color: '#ffffff',
                      padding: '0.72rem 1.15rem',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      textDecoration: 'none',
                      boxShadow: '0 4px 12px rgba(99, 102, 241, 0.35)',
                    }}
                  >
                    <Bot size={17} />
                    एआई सहायकसँग सोध्नुहोस्
                  </Link>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsRegisterModalOpen(true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      backgroundColor: '#10b981',
                      color: '#ffffff',
                      border: 'none',
                      padding: '0.75rem 1.4rem',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    <Plus size={18} />
                    नयाँ नागरिक अनलाइन दर्ता
                  </button>

                  <button
                    onClick={() => setIsTrackModalOpen(true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      backgroundColor: 'rgba(255,255,255,0.15)',
                      color: '#ffffff',
                      border: '1px solid rgba(255,255,255,0.3)',
                      padding: '0.75rem 1.2rem',
                      borderRadius: '10px',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      backdropFilter: 'blur(6px)',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.25)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.15)')}
                  >
                    <Clock size={16} />
                    दर्ता स्थिति जाँच गर्नुहोस्
                  </button>

                  <Link
                    to="/ebps?tab=apply"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      backgroundColor: '#6366f1',
                      color: '#ffffff',
                      border: 'none',
                      padding: '0.75rem 1.3rem',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    <Building2 size={18} />
                    घर-नक्सा पास अनलाइन आवेदन (e-BPS)
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Privacy Note Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginTop: '1.75rem',
              backgroundColor: 'rgba(15, 23, 42, 0.4)',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: '#94a3b8',
              border: '1px solid rgba(255,255,255,0.08)',
              width: 'fit-content',
            }}
          >
            <Shield size={16} color="#38bdf8" />
            <span>
              <strong>गोपनीयता संरक्षण:</strong> व्यक्तिगत सुरक्षाका लागि सार्वजनिक पोर्टलमा नागरिकता नम्बर र फोन नम्बर सुरक्षित रूपमा इन्क्रिप्ट/मास्क गरिएको छ । केवल प्रमाणीकृत लगत मात्र यहाँ सार्वजनिक गरिन्छ ।
            </span>
          </div>
        </div>
      </div>

      {/* ── KEY METRIC STATS ────────────────────────────────────── */}
      <div style={{ width: '100%', maxWidth: '100%', margin: '-1.5rem 0 1.75rem 0', padding: '0 0.5rem', position: 'relative', zIndex: 10 }}>
        {isSocialMode ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
            <div style={{ backgroundColor: '#ffffff', padding: '1.15rem 1.35rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderTop: '4px solid #0284c7', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ backgroundColor: '#e0f2fe', padding: '0.8rem', borderRadius: '12px', color: '#0284c7' }}>
                <MessageSquare size={26} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>जम्मा संवाद तथा सुझाव</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
                  {toNepaliDigits(civicStats?.totalPosts ?? 0)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: 600 }}>
                  टिप्पणी र प्रतिक्रिया: {toNepaliDigits(civicStats?.totalComments ?? 0)} वटा
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#ffffff', padding: '1.15rem 1.35rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderTop: '4px solid #10b981', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ backgroundColor: '#d1fae5', padding: '0.8rem', borderRadius: '12px', color: '#059669' }}>
                <Sparkles size={26} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>बजेट तथा विकास सुझाव</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
                  {toNepaliDigits((civicStats?.budgetSuggestions ?? 0) + (civicStats?.developmentSuggestions ?? 0))}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>
                  योजनामा समावेश: {toNepaliDigits(civicStats?.includedInPlanCount ?? 0)} वटा
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#ffffff', padding: '1.15rem 1.35rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderTop: '4px solid #8b5cf6', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ backgroundColor: '#ede9fe', padding: '0.8rem', borderRadius: '12px', color: '#7c3aed' }}>
                <Vote size={26} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>जनमत मतदान र समर्थन</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
                  {toNepaliDigits((civicStats?.totalPollVotes ?? 0) + (civicStats?.totalLikes ?? 0))}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#7c3aed', fontWeight: 600 }}>
                  सक्रिय सर्वेक्षण: {toNepaliDigits(civicStats?.activePolls ?? 0)} वटा
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: '#ffffff', padding: '1.15rem 1.35rem', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderTop: '4px solid #f59e0b', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ backgroundColor: '#fef3c7', padding: '0.8rem', borderRadius: '12px', color: '#d97706' }}>
                <ShieldCheck size={26} />
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>आधिकारिक पालिका जवाफ</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>
                  {toNepaliDigits(civicStats?.officialResponses ?? 0)}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#d97706', fontWeight: 600 }}>
                  प्रत्यक्ष अनुगमन र सुनुवाइ
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          {/* Total Citizens */}
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '1.25rem 1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              borderTop: '4px solid #0284c7',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
            }}
          >
            <div style={{ backgroundColor: '#e0f2fe', padding: '0.85rem', borderRadius: '12px', color: '#0284c7' }}>
              <Users size={28} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>कुल प्रमाणीकृत नागरिक लगत</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a' }}>
                {toNepaliDigits(Number(stats?.total || citizens.length || dashFallback?.totalPopulation || 0).toLocaleString('en-IN'))}
              </div>
              <div style={{ fontSize: '0.725rem', color: '#0284c7', fontWeight: 500 }}>पालिका रेकर्डमा अद्यावधिक</div>
            </div>
          </div>

          {/* Households */}
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '1.25rem 1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              borderTop: '4px solid #10b981',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
            }}
          >
            <div style={{ backgroundColor: '#d1fae5', padding: '0.85rem', borderRadius: '12px', color: '#10b981' }}>
              <Home size={28} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>दर्ता भएका घरधुरी</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a' }}>
                {toNepaliDigits((summaryMetrics?.householdRegistry?.registeredCount || dashFallback?.totalHouseholds || 0).toLocaleString('en-IN'))}
              </div>
              <div style={{ fontSize: '0.725rem', color: '#10b981', fontWeight: 500 }}>डिजिटल म्याट्रिक्समा आधिकारिक दर्ता</div>
            </div>
          </div>

          {/* Verification Rate */}
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '1.25rem 1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              borderTop: '4px solid #8b5cf6',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
            }}
          >
            <div style={{ backgroundColor: '#ede9fe', padding: '0.85rem', borderRadius: '12px', color: '#8b5cf6' }}>
              <ShieldCheck size={28} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>सार्वजनिक प्रमाणीकरण दर</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a' }}>१००%</div>
              <div style={{ fontSize: '0.725rem', color: '#8b5cf6', fontWeight: 500 }}>वडा कार्यालयबाट पूर्ण प्रमाणित</div>
            </div>
          </div>

          {/* Online Service */}
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '1.25rem 1.5rem',
              borderRadius: '12px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              borderTop: '4px solid #f59e0b',
              display: 'flex',
              alignItems: 'center',
              gap: '1.25rem',
            }}
          >
            <div style={{ backgroundColor: '#fef3c7', padding: '0.85rem', borderRadius: '12px', color: '#f59e0b' }}>
              <Clock size={28} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>अनलाइन दर्ता सुविधा</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a' }}>२४/७</div>
              <div style={{ fontSize: '0.725rem', color: '#f59e0b', fontWeight: 500 }}>डिजिटल आवेदन र ट्र्याकिङ</div>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* ── MAIN CONTENT SECTION (NO TABS — ROUTED VIA MENU) ─────── */}
      <div style={{ width: '100%', maxWidth: '100%', margin: '0', padding: '0 0.5rem' }}>
        {activeTab === 'portal' && (
          <>
            <CitizenActivationCard
              palikaName={palikaName}
              wardsList={wardsList}
              onActivated={() => {
                queryClient.invalidateQueries({ queryKey: ['public-citizen-stats'] });
              }}
            />

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1rem',
                marginBottom: '2rem',
              }}
            >
              <Link
                to="/civic-feed"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #ddd6fe',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ backgroundColor: '#ede9fe', color: '#7c3aed', padding: '0.85rem', borderRadius: '12px' }}>
                  <MessageSquare size={24} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}>नागरिक चौतारी तथा सामाजिक संवाद</div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>पालिका सूचना, टोल संवाद र जनमत सर्वेक्षण हेर्नुहोस् →</div>
                </div>
              </Link>

              <Link
                to="/verified-citizens"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #bae6fd',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ backgroundColor: '#e0f2fe', color: '#0284c7', padding: '0.85rem', borderRadius: '12px' }}>
                  <Users size={24} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '1rem' }}>सार्वजनिक नागरिक लगत ({citizens.length})</div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '2px' }}>वडागत प्रमाणित नागरिक लगत खोज्नुहोस् →</div>
                </div>
              </Link>
            </div>
          </>
        )}

        {/* ── VIEW: CITIZEN DIRECTORY ─────────────────────────── */}
        {activeTab === 'directory' && (
          <div>
            {/* Filter and Search Bar */}
            <div
              style={{
                backgroundColor: '#ffffff',
                padding: '1.25rem',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                marginBottom: '1.5rem',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {/* Search */}
              <div style={{ position: 'relative', flex: '1 1 320px' }}>
                <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="नाम, पेशा, वा टोलबाट खोज्नुहोस्..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  style={{
                    width: '100%',
                    padding: '0.65rem 1rem 0.65rem 2.5rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.9rem',
                    outline: 'none',
                    backgroundColor: '#f8fafc',
                  }}
                />
              </div>

              {/* Ward Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Filter size={16} color="#64748b" />
                <select
                  value={selectedWard}
                  onChange={(e) => {
                    setSelectedWard(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  style={{
                    padding: '0.65rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#334155',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value={0}>सबै वडाहरू (१-{totalWardsCount})</option>
                  {wardsList.map((w) => (
                    <option key={w.wardNo} value={w.wardNo}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Refresh button */}
              <button
                onClick={() => refetchCitizens()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.65rem 1rem',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  color: '#475569',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={14} />
                रिफ्रेस
              </button>
            </div>

            {/* Citizens Table / Card Grid */}
            {isCitizensLoading ? (
              <div style={{ textAlign: 'center', padding: '4rem', backgroundColor: '#ffffff', borderRadius: '12px' }}>
                <RefreshCw size={32} color="#0284c7" style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }} />
                <p style={{ color: '#64748b', fontWeight: 600 }}>सार्वजनिक नागरिक लगत लोड हुँदैछ...</p>
              </div>
            ) : citizens.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: '#ffffff', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                <Users size={48} color="#94a3b8" style={{ margin: '0 auto 1rem auto' }} />
                <h3 style={{ color: '#0f172a', margin: '0 0 0.5rem 0' }}>कुनै प्रमाणित नागरिक लगत भेटिएन</h3>
                <p style={{ color: '#64748b', maxWidth: '450px', margin: '0 auto 1.5rem auto', fontSize: '0.9rem' }}>
                  तपाईंले खोज्नुभएको नाम वा वडामा हालसम्म कुनै प्रमाणीकृत सार्वजनिक विवरण उपलब्ध छैन । नयाँ लगत प्रविष्टिका लागि अनलाइन फारम भर्न सक्नुहुन्छ ।
                </p>
                <button
                  onClick={() => setIsRegisterModalOpen(true)}
                  style={{
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.65rem 1.25rem',
                    borderRadius: '8px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + नयाँ नागरिक लगत दर्ता गर्नुहोस्
                </button>
              </div>
            ) : (
              <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>नागरिक कोड</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>पूरा नाम (नेपाली / English)</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>वडा र ठेगाना</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>लिङ्ग / उमेर</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>पेशा</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>सम्पर्क नम्बर</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600 }}>प्रमाणीकरण</th>
                        <th style={{ padding: '0.85rem 1rem', fontWeight: 600, textAlign: 'center' }}>विवरण</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedCitizens.map((citizen, idx) => (
                        <tr
                          key={citizen.id || idx}
                          style={{
                            borderBottom: '1px solid #f1f5f9',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          {/* Code */}
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: '#0369a1', fontFamily: 'monospace', fontSize: '0.85rem' }}>
                            {citizen.citizenCode || `CIT-${citizen.wardNumber}-00${idx + 1}`}
                          </td>

                          {/* Name */}
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{citizen.fullName}</div>
                            {citizen.fullNameEn && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{citizen.fullNameEn}</div>}
                          </td>

                          {/* Ward & Address */}
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                backgroundColor: '#e0f2fe',
                                color: '#0369a1',
                                padding: '0.15rem 0.5rem',
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                marginBottom: '0.2rem',
                              }}
                            >
                              वडा नं. {citizen.wardNumber}
                            </span>
                            <div style={{ fontSize: '0.8rem', color: '#475569' }}>{citizen.tole || citizen.address || palikaName}</div>
                          </td>

                          {/* Gender & Age */}
                          <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                            <div>
                              {citizen.gender === 'FEMALE' ? 'महिला' : citizen.gender === 'OTHER' ? 'अन्य' : 'पुरुष'}
                            </div>
                            {citizen.dobBs && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>वि.सं. {citizen.dobBs}</div>}
                          </td>

                          {/* Occupation */}
                          <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                            {citizen.occupation || 'कृषि / व्यवसाय'}
                          </td>

                          {/* Contact (Masked) */}
                          <td style={{ padding: '0.85rem 1rem', fontFamily: 'monospace', color: '#475569' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <Phone size={13} color="#94a3b8" />
                              <span>{citizen.phone || '९८४१***५६७'}</span>
                            </div>
                          </td>

                          {/* Verified Badge */}
                          <td style={{ padding: '0.85rem 1rem' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                backgroundColor: '#dcfce7',
                                color: '#15803d',
                                padding: '0.25rem 0.6rem',
                                borderRadius: '20px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                              }}
                            >
                              <CheckCircle2 size={13} />
                              पालिका प्रमाणित
                            </span>
                          </td>

                          {/* View Button */}
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                            <button
                              onClick={() => setSelectedCitizen(citizen)}
                              style={{
                                backgroundColor: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                color: '#0284c7',
                                padding: '0.4rem 0.75rem',
                                borderRadius: '6px',
                                fontSize: '0.8rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                              }}
                            >
                              <Eye size={14} />
                              हेर्नुहोस्
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem 1.25rem',
                    borderTop: '1px solid #e2e8f0',
                    backgroundColor: '#fafafa',
                  }}
                >
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    कुल <strong>{citizens.length}</strong> नागरिक लगत मध्ये{' '}
                    <strong>
                      {(currentPage - 1) * pageSize + 1}-
                      {Math.min(currentPage * pageSize, citizens.length)}
                    </strong>{' '}
                    देखाइएको छ
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: currentPage <= 1 ? '#f1f5f9' : '#ffffff',
                        color: currentPage <= 1 ? '#94a3b8' : '#334155',
                        cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        fontSize: '0.825rem',
                      }}
                    >
                      <ChevronLeft size={16} />
                      अघिल्लो
                    </button>

                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', padding: '0 0.5rem' }}>
                      {currentPage} / {totalPages}
                    </span>

                    <button
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      style={{
                        padding: '0.4rem 0.75rem',
                        borderRadius: '6px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: currentPage >= totalPages ? '#f1f5f9' : '#ffffff',
                        color: currentPage >= totalPages ? '#94a3b8' : '#334155',
                        cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        fontSize: '0.825rem',
                      }}
                    >
                      पछिल्लो
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: SURVEY INDICATORS ─────────────────────────── */}
        {activeTab === 'indicators' && (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Suspense fallback={null}><SurveyIndicatorsTab /></Suspense>
          </div>
        )}

        {/* ── TAB 3: HOUSEHOLD REGISTRY ────────────────────────── */}
        {activeTab === 'households' && (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Suspense fallback={null}><HouseholdRegistryTab isPublicMode={true} /></Suspense>
          </div>
        )}

        {/* ── TAB 4: ANALYTICS DASHBOARD ───────────────────────── */}
        {activeTab === 'analytics' && (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <Suspense fallback={null}><DemographicsAnalytics /></Suspense>
          </div>
        )}

        {/* ── TAB 5: CIVIC SOCIAL FEED & CHAUTARI ───────────────── */}
        {activeTab === 'social' && (
          <Suspense fallback={null}><CivicSocialFeedTab quickIntent={socialQuickIntent} /></Suspense>
        )}
      </div>


      {(isRegisterModalOpen || isTrackModalOpen || Boolean(selectedCitizen) || Boolean(registrationSuccessData)) && (
        <Suspense fallback={null}>
          <CitizenPortalModals
            palikaName={palikaName}
            wardsList={wardsList}
            isRegisterModalOpen={isRegisterModalOpen}
            setIsRegisterModalOpen={setIsRegisterModalOpen}
            isTrackModalOpen={isTrackModalOpen}
            setIsTrackModalOpen={setIsTrackModalOpen}
            selectedCitizen={selectedCitizen}
            setSelectedCitizen={setSelectedCitizen}
            registrationSuccessData={registrationSuccessData}
            setRegistrationSuccessData={setRegistrationSuccessData}
          />
        </Suspense>
      )}
    </div>
  );
};

import React, { Suspense, lazy, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../api/client';
import {
  Search,
  CheckCircle,
  AlertCircle,
  FileText,
  Clock,
  ShieldCheck,
  Compass,
  Coins,
  MapPin,
  Calendar,
  Phone,
  Ruler,
  FileSpreadsheet,
  Download,
  Plus,
  HelpCircle,
  ExternalLink,
  Layers,
  Sparkles,
  Info,
  HardHat,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';
import {
  type BuildingPermit,
  WORKFLOW_STAGES,
  CAD_VERSIONS,
  STRUCTURAL_SOFTWARE_TYPES,
  OWNERSHIP_TYPES,
} from '../../features/building-permit/buildingPermitTypes';

export { CAD_VERSIONS, STRUCTURAL_SOFTWARE_TYPES, OWNERSHIP_TYPES };

const PublicBuildingPermitApplyTab = lazy(() =>
  import('../../features/building-permit/components/PublicBuildingPermitApplyTab').then((m) => ({
    default: m.PublicBuildingPermitApplyTab,
  }))
);
const PublicBuildingPermitSecondaryTabs = lazy(() =>
  import('../../features/building-permit/components/PublicBuildingPermitSecondaryTabs').then((m) => ({
    default: m.PublicBuildingPermitSecondaryTabs,
  }))
);

export type EBPSPublicTab = 'admin' | 'track' | 'apply' | 'notices' | 'calculator' | 'verify';

export const PublicBuildingPermit: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  const [searchParams, setSearchParams] = useSearchParams();
  const queryTab = searchParams.get('tab');

  const getInitialTab = (): EBPSPublicTab => {
    if (queryTab && ['track', 'apply', 'notices', 'calculator', 'verify'].includes(queryTab)) {
      return queryTab as EBPSPublicTab;
    }
    // Default to 'track' for citizen portal
    return 'track';
  };

  const [activeTab, setActiveTab] = useState<EBPSPublicTab>(getInitialTab);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['track', 'apply', 'notices', 'calculator', 'verify'].includes(tab)) {
      setActiveTab(tab as EBPSPublicTab);
    } else if (!tab) {
      setActiveTab('track');
    }
  }, [searchParams]);

  const handleTabChange = (tabId: EBPSPublicTab) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  useEffect(() => {
    if (activeTab === 'apply' && !isAuthenticated) {
      toast.error('तपाईंले ई-नक्सा पासमा आवेदन दिनको लागि पहिले दर्ता (Register) गर्नुपर्दछ।');
      navigate('/register');
    }
  }, [activeTab, isAuthenticated, navigate]);

  // ── Track Tab State ──────────────────────────────────────────────────────────
  const [trackSearchQuery, setTrackSearchQuery] = useState('');
  const [trackedPermit, setTrackedPermit] = useState<BuildingPermit | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  // Fetch Public Tenders / Building Permits
  const { data: permits = [], isLoading } = useQuery<BuildingPermit[]>({
    queryKey: ['public-building-permits'],
    queryFn: async () => {
      const res: any = await api.get('/building-permits');
      return Array.isArray(res) ? res : (res?.data || []);
    },
  });

  // Track Application Query / Action
  const handleTrackSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setTrackError(null);
    const q = trackSearchQuery.trim().toLowerCase();
    if (!q) return;
    const found = permits.find(
      (p) =>
        (p.applicationNo && p.applicationNo.toLowerCase() === q) ||
        (p.kittaNo && p.kittaNo.toString() === q) ||
        (p.applicantPhone && p.applicantPhone.includes(q))
    );
    if (found) {
      setTrackedPermit(found);
    } else {
      setTrackedPermit(null);
      setTrackError(`"${trackSearchQuery}" दर्ता नम्बर वा कित्ता नम्बर भएको कुनै दरखास्त फेला परेन। कृपया पुनः जाँच गर्नुहोस्।`);
    }
  };

  return (
    <div style={{ fontFamily: "'Noto Sans Devanagari', 'Inter', sans-serif", background: '#f8fafc', minHeight: '100vh', paddingBottom: '5rem' }}>
      
      {/* ── Hero Header ────────────────────────────────────────────── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #090d16 0%, #0f172a 40%, #1e1b4b 75%, #312e81 100%)',
          color: '#ffffff',
          padding: '2.5rem 1.5rem 4.5rem 1.5rem',
          textAlign: 'center',
          position: 'relative',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div style={{ width: '100%', maxWidth: '1040px', margin: '0 auto' }}>
          
          {/* Top Bar: Guidance 2082 Compliance Tag & Subtle Staff Login */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.75rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '0.35rem 0.85rem', borderRadius: '20px', color: '#6ee7b7', fontSize: '0.78rem', fontWeight: 800 }}>
              <Sparkles size={14} color="#6ee7b7" />
              <span>भवन निर्माण मार्गदर्शन, २०८२ स्वीकृत (NBC 105:2020 Certified)</span>
            </div>

            <button
              type="button"
              onClick={() => handleTabChange('admin')}
              title="पालिका प्राविधिक तथा अधिकृतहरूको प्रशासनिक कन्सोल"
              style={{
                padding: '0.4rem 1rem',
                borderRadius: '20px',
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(255,255,255,0.08)',
                backdropFilter: 'blur(8px)',
                color: '#e0e7ff',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.18s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.22)';
              }}
            >
              <ShieldCheck size={14} color="#a5b4fc" />
              <span>🔐 प्राविधिक / कर्मचारी लगइन (Staff Portal)</span>
            </button>
          </div>

          {/* Portal Title Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.22)', padding: '0.4rem 1.1rem', borderRadius: '24px', color: '#c7d2fe', fontWeight: 700, fontSize: '0.84rem', marginBottom: '1rem', border: '1px solid rgba(165, 180, 252, 0.35)' }}>
            <Layers size={15} /> {palikaName} — डिजिटल घर-नक्सा पास प्रणाली (e-BPS)
          </div>

          {/* Main Hero Heading */}
          <h1 style={{ fontSize: '2.5rem', fontWeight: 900, margin: '0 0 0.85rem 0', lineHeight: 1.25, letterSpacing: '-0.025em', color: '#ffffff' }}>
            घर-नक्सा अनलाइन दरखास्त तथा डिजिटल प्रमाणीकरण
          </h1>

          {/* Subtitle */}
          <p style={{ fontSize: '1.05rem', color: '#cbd5e1', lineHeight: 1.6, margin: '0 auto 2rem', maxWidth: '760px' }}>
            नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) र भवन निर्माण मार्गदर्शन, २०८२ बमोजिम घर-नक्सा पेश, प्रत्यक्ष फाइल ट्र्याकिङ, १५ दिने सार्वजनिक सूचना र डिजिटल निर्माण सम्पन्न प्रमाणपत्र।
          </p>

          {/* ── Citizen Instant Tracking Search Box ── */}
          <div style={{ maxWidth: '680px', margin: '0 auto 1.75rem', position: 'relative' }}>
            <form
              onSubmit={(e) => {
                handleTrackSearch(e);
                handleTabChange('track');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#ffffff',
                borderRadius: '50px',
                padding: '6px 8px 6px 1.25rem',
                boxShadow: '0 12px 35px rgba(0, 0, 0, 0.35)',
                border: '2px solid rgba(255, 255, 255, 0.35)',
              }}
            >
              <Search size={20} color="#4f46e5" style={{ marginRight: '0.75rem', flexShrink: 0 }} />
              <input
                type="text"
                placeholder="दर्ता नं. (उदा: BPS-2081-001), कित्ता नं. वा फोन नम्बर हाल्नुहोस्..."
                value={trackSearchQuery}
                onChange={(e) => setTrackSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.95rem',
                  color: '#0f172a',
                  background: 'transparent',
                  fontFamily: 'inherit',
                }}
              />
              <button
                type="submit"
                style={{
                  background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '40px',
                  padding: '0.8rem 1.75rem',
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                  boxShadow: '0 4px 14px rgba(49, 46, 129, 0.4)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.02)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                <span>स्थिति खोज्नुहोस्</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>

          {/* ── Focused Citizen Action CTAs ── */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', marginBottom: '2.25rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleTabChange('apply')}
              style={{
                padding: '0.85rem 1.85rem',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                border: 'none',
                fontSize: '0.98rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(16, 185, 129, 0.45)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <Plus size={20} />
              <span>+ नयाँ घर-नक्सा दरखास्त पेश गर्नुहोस्</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('calculator')}
              style={{
                padding: '0.85rem 1.5rem',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.12)',
                backdropFilter: 'blur(8px)',
                color: '#ffffff',
                border: '1.5px solid rgba(255,255,255,0.3)',
                fontSize: '0.92rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.22)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.12)')}
            >
              <Coins size={18} color="#fcd34d" />
              <span>नक्सा दस्तुर क्यालकुलेटर</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/engineers-directory')}
              style={{
                padding: '0.85rem 1.5rem',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(8px)',
                color: '#ffffff',
                border: '1.5px solid rgba(255,255,255,0.3)',
                fontSize: '0.92rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.22)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.12)')}
            >
              <HardHat size={18} color="#93c5fd" />
              <span>इन्जिनियर रोस्टर</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/gis-map?filter=building_permit')}
              style={{
                padding: '0.85rem 1.5rem',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.12)',
                backdropFilter: 'blur(8px)',
                color: '#ffffff',
                border: '1.5px solid rgba(255,255,255,0.3)',
                fontSize: '0.92rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.22)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.12)')}
            >
              <Compass size={18} color="#67e8f9" />
              <span>GIS नक्सा</span>
            </button>
          </div>

          {/* ── 3 Key Features of Guidance 2082 ── */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              textAlign: 'left',
            }}
          >
            <div style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', padding: '1rem 1.25rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.14)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(59, 130, 246, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#93c5fd', fontWeight: 800, fontSize: '0.8rem' }}>
                  १
                </div>
                <strong style={{ fontSize: '0.92rem', color: '#ffffff' }}>अस्थायी प्रथम चरण (DPC)</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                स्वीकृत नक्सा अनुसार सडक सेटब्याक कायम गरी प्लिन्थ (DPC) निर्माणका लागि ७० दिने अस्थायी इजाजत।
              </p>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', padding: '1rem 1.25rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.14)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6ee7b7', fontWeight: 800, fontSize: '0.8rem' }}>
                  २
                </div>
                <strong style={{ fontSize: '0.92rem', color: '#ffffff' }}>दोस्रो चरण (Super Structure)</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                स्थलगत जाँच तथा ETABS/SAP स्ट्रक्चरल डक्टाइल डिटेलिङ परीक्षणपछि सुपरस्ट्रक्चर निर्माण अनुमति।
              </p>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', padding: '1rem 1.25rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.14)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fcd34d', fontWeight: 800, fontSize: '0.8rem' }}>
                  ३
                </div>
                <strong style={{ fontSize: '0.92rem', color: '#ffffff' }}>आंशिक निर्माण सम्पन्न प्रमाणपत्र</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                तल्लो तला सम्पन्न भई बसोबास योग्य भएमा मार्गदर्शन २०८२ परिच्छेद ५ बमोजिम तत्काल आंशिक BCC जारी।
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* ── Main Navigation Bar (5 Tabs — Official Nepal Gov Unified Dock) ── */}
      <div style={{ width: '100%', maxWidth: '100%', margin: '-2rem 0 0 0', padding: '0 0.5rem', position: 'relative', zIndex: 10 }}>
        <div className="gov-tab-dock gov-tab-dock--5" role="tablist" aria-label="घर-नक्सा पास पोर्टल खण्डहरू">
          {([
            { id: 'track', label: '१. नक्सा पास ट्र्याकिङ', desc: 'दर्ता स्थिति हेर्नुहोस्' },
            { id: 'apply', label: '२. अनलाइन दरखास्त', desc: 'नयाँ नक्सा पेश गर्नुहोस्', badge: 'नयाँ' },
            { id: 'notices', label: '३. १५ दिने सूचना बोर्ड', desc: 'साँध-सिमाना दाबी-विरोध' },
            { id: 'calculator', label: '४. दस्तुर क्यालकुलेटर', desc: 'नक्सा पास शुल्क हिसाब' },
            { id: 'verify', label: '५. प्रमाणपत्र प्रमाणीकरण', desc: 'QR तथा BCC रुजु' },
          ] as { id: string; label: string; desc: string; badge?: string }[]).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(tab.id as any)}
                className={`gov-tab-btn${isActive ? ' active' : ''}`}
                style={{ flexDirection: 'column', gap: '0.15rem', padding: '0.75rem 0.85rem', position: 'relative' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.86rem', fontWeight: 800 }}>
                  <span>{tab.label}</span>
                  {tab.badge && <span className="gov-tab-badge gov-tab-badge--live">{tab.badge}</span>}
                </div>
                <div style={{ fontSize: '0.71rem', opacity: isActive ? 0.92 : 0.72, fontWeight: 600 }}>
                  {tab.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* ── TAB: ई-नक्सा एडमिन ड्यासबोर्ड (Protected Engineer/Admin Console) ── */}
        {activeTab === 'admin' && (
          <div style={{ marginTop: '2rem' }}>
            <div
              style={{
                padding: '2.5rem 2rem',
                background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)',
                borderRadius: '16px',
                color: '#ffffff',
                textAlign: 'center',
                boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
              }}
            >
              <div style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
                <ShieldCheck size={32} color="#38bdf8" />
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 0.5rem' }}>
                🏛️ ई-नक्सा आधिकारिक प्राविधिक प्यानल (Municipal e-BPS Admin)
              </h3>
              <p style={{ color: '#cbd5e1', maxWidth: '640px', margin: '0 auto 1.5rem', fontSize: '0.92rem', lineHeight: 1.6 }}>
                यो खण्ड नक्सा पास स्वीकृति, स्थलगत जाँच (Site Inspection), NBC 105:2020 सुपरिवेक्षण तथा प्रमाणपत्र जारी गर्नका लागि पालिकाका आधिकारिक इन्जिनियर तथा प्राविधिक कर्मचारीका लागि मात्र सीमित गरिएको छ।
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleTabChange('track')}
                  style={{
                    padding: '0.65rem 1.4rem',
                    background: 'rgba(255,255,255,0.15)',
                    color: '#ffffff',
                    border: '1px solid rgba(255,255,255,0.25)',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🔍 नागरिक नक्सा ट्र्याकिङमा फर्कनुहोस्
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login?redirect=/app/ebps-admin')}
                  style={{
                    padding: '0.65rem 1.4rem',
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <ExternalLink size={16} /> कर्मचारी/इन्जिनियर लगइन गर्नुहोस्
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 1: नक्सा पास स्थिति ट्र्याकिङ (Live Tracking) ─────────── */}
        {activeTab === 'track' && (
          <div style={{ marginTop: '2rem' }}>
            <div
              style={{
                background: '#ffffff',
                padding: '2rem',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              }}
            >
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                घर-नक्सा दरखास्तको प्रत्यक्ष स्थिति (Live Application Tracker)
              </h2>
              <p style={{ fontSize: '0.88rem', color: '#64748b', margin: '0 0 1.5rem 0' }}>
                तपाईंको दरखास्त दर्ता नम्बर (उदा: <strong>BPS-2081-001</strong>), कित्ता नम्बर वा मोबाइल नम्बर प्रविष्ट गर्नुहोस्।
              </p>

              <form onSubmit={handleTrackSearch} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '280px', position: 'relative' }}>
                  <Search size={18} color="#64748b" style={{ position: 'absolute', top: '50%', left: '1rem', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    placeholder="दर्ता नं (BPS-2081-001) वा कित्ता नम्बर हाल्नुहोस्..."
                    value={trackSearchQuery}
                    onChange={(e) => setTrackSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.85rem 1rem 0.85rem 2.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.95rem',
                      outline: 'none',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  style={{
                    padding: '0.85rem 1.75rem',
                    background: '#312e81',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                  }}
                >
                  ट्र्याक गर्नुहोस् (Track Now)
                </button>
              </form>

              {trackError && (
                <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '10px', color: '#991b1b', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={18} /> {trackError}
                </div>
              )}

              {trackedPermit && (
                <div style={{ marginTop: '2rem', borderTop: '1.5px solid #f1f5f9', paddingTop: '1.75rem' }}>
                  {/* Status Banner */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                      border: '1.5px solid #93c5fd',
                      padding: '1.25rem',
                      borderRadius: '14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 800, textTransform: 'uppercase' }}>
                        दरखास्त दर्ता नं: {trackedPermit.applicationNo}
                      </span>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1e3a8a', margin: '2px 0 0 0' }}>
                        {trackedPermit.landOwnerName} — {trackedPermit.usageType}
                      </h3>
                      <div style={{ fontSize: '0.82rem', color: '#2563eb', marginTop: '3px' }}>
                        वडा नं: {trackedPermit.wardNumber} | कित्ता नं: {trackedPermit.kittaNo} | दर्ता मिति: {trackedPermit.applicationDateBs || '२०८१/०५/०१'}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.9rem', borderRadius: '20px', background: '#ffffff', border: '1.5px solid #60a5fa', color: '#1d4ed8', fontWeight: 800, fontSize: '0.85rem' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2563eb' }}></span>
                        {trackedPermit.status}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                        रसिद नं: {trackedPermit.receiptNo}
                      </div>
                    </div>
                  </div>

                  {/* 6-Stage Visual Workflow Stepper */}
                  <div style={{ marginBottom: '2rem' }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#334155', marginBottom: '1rem' }}>
                      नक्सा पास प्रकृया चरण (Workflow Pipeline Progress):
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem' }}>
                      {WORKFLOW_STAGES.map((stage, idx) => {
                        const curIdx = WORKFLOW_STAGES.findIndex((s) => s === trackedPermit.status || trackedPermit.status.includes(s));
                        const isDone = curIdx >= idx;
                        const isCurrent = curIdx === idx;

                        return (
                          <div
                            key={stage}
                            style={{
                              padding: '0.75rem',
                              borderRadius: '10px',
                              background: isCurrent ? '#312e81' : isDone ? '#f0fdf4' : '#f8fafc',
                              color: isCurrent ? '#ffffff' : isDone ? '#15803d' : '#94a3b8',
                              border: isCurrent ? '1.5px solid #312e81' : isDone ? '1.5px solid #bbf7d0' : '1px solid #e2e8f0',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontSize: '0.72rem', fontWeight: 800 }}>चरण {idx + 1}</div>
                            <div style={{ fontSize: '0.8rem', fontWeight: isCurrent ? 800 : 600, marginTop: '2px' }}>
                              {isDone && !isCurrent ? '✓ ' : ''}{stage}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      <strong style={{ fontSize: '0.85rem', color: '#1e293b', display: 'block', marginBottom: '0.5rem' }}>जग्गा तथा ठेगाना</strong>
                      <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                        <div>वडा / टोल: <strong>{trackedPermit.wardNumber} / {trackedPermit.toleAddress || 'पालिका क्षेत्र'}</strong></div>
                        <div>कित्ता नं: <strong>{trackedPermit.kittaNo}</strong> (सिट नं: {trackedPermit.sheetNo || '-'})</div>
                        <div>क्षेत्रफल: <strong>{trackedPermit.landAreaRopani || trackedPermit.landArea}</strong></div>
                        <div>सडक चौडाइ: <strong>{trackedPermit.roadWidthFt} फिट</strong></div>
                      </div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      <strong style={{ fontSize: '0.85rem', color: '#1e293b', display: 'block', marginBottom: '0.5rem' }}>भवन तथा इन्जिनियरिङ</strong>
                      <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                        <div>वर्ग / प्रयोग: <strong>{trackedPermit.buildingClass?.slice(0, 7)} / {trackedPermit.usageType}</strong></div>
                        <div>तला / संरचना: <strong>{trackedPermit.totalFloors} तला / {trackedPermit.structureType}</strong></div>
                        <div>प्लिन्थ / कुल निर्मित: <strong>{trackedPermit.plinthAreaSqFt} / {trackedPermit.totalBuiltAreaSqFt} sq.ft</strong></div>
                        <div>डिजाइनर: <strong>{trackedPermit.designerName || '-'}</strong> (NEC: {trackedPermit.necLicenseNo || '-'})</div>
                      </div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      <strong style={{ fontSize: '0.85rem', color: '#1e293b', display: 'block', marginBottom: '0.5rem' }}>दस्तुर तथा १५ दिने सूचना</strong>
                      <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                        <div>नक्सा पास दस्तुर: <strong style={{ color: '#15803d' }}>रु. {Number(trackedPermit.permitFee || 0).toLocaleString('ne-NP')}</strong></div>
                        <div>१५ दिने सूचना मिति: <strong>{trackedPermit.publicNoticeDateBs || 'जारी हुन बाँकी'}</strong></div>
                        <div>सर्जमिन सम्पन्न: <strong>{trackedPermit.sarjaminDateBs || 'प्रकृयामा'}</strong></div>
                        <div>प्रमाणपत्र नं: <strong style={{ color: '#2563eb' }}>{trackedPermit.certificateNo || 'स्वीकृत हुन बाँकी'}</strong></div>
                      </div>
                    </div>
                  </div>

                  {trackedPermit.technicalReport && (
                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '1rem', borderRadius: '10px', fontSize: '0.82rem', color: '#1e40af', marginBottom: '1.5rem' }}>
                      <strong>प्राविधिक स्थलगत प्रतिवेदन / कैफियत:</strong> {trackedPermit.technicalReport}
                    </div>
                  )}

                  {/* Action Buttons: Certificate Download & GIS Map Location */}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                    {trackedPermit.certificateNo && (
                      <button
                        onClick={() => toast(`आधिकारिक डिजिटल प्रमाणपत्र डाउनलोड हुँदैछ: ${trackedPermit.certificateNo}`, { icon: '📄' })}
                        style={{
                          padding: '0.85rem 1.75rem',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          fontSize: '0.95rem',
                          boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                        }}
                      >
                        <Download size={18} /> आधिकारिक निर्माण प्रमाणपत्र डाउनलोड गर्नुहोस् ({trackedPermit.certificateNo})
                      </button>
                    )}
                    {trackedPermit.gpsLat && (
                      <button
                        onClick={() => navigate(`/gis-map?filter=building_permit&ward=${trackedPermit.wardNumber}`)}
                        style={{
                          padding: '0.85rem 1.75rem',
                          background: '#0284c7',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          fontSize: '0.95rem',
                          boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
                        }}
                      >
                        <Compass size={18} /> 🗺️ डिजिटल ट्विन नक्सामा भवन हेर्नुहोस्
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'apply' && (
          <Suspense fallback={null}>
            <PublicBuildingPermitApplyTab
              onNavigateTrack={() => handleTabChange('track')}
              onTrackSubmittedApplication={(permit) => {
                setTrackSearchQuery(permit.applicationNo);
                setTrackedPermit(permit);
                handleTabChange('track');
              }}
            />
          </Suspense>
        )}

        {(activeTab === 'notices' || activeTab === 'calculator' || activeTab === 'verify') && (
          <Suspense fallback={null}>
            <PublicBuildingPermitSecondaryTabs
              activeTab={activeTab}
              permits={permits}
              palikaName={palikaName}
            />
          </Suspense>
        )}

        {/* ── CITIZEN INFORMATION & PROCESS GUIDE (७ मुख्य चरणहरू र निर्देशिका) ── */}
        <div style={{ marginTop: '3.5rem' }}>
          {/* Section Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#e0e7ff', color: '#3730a3', padding: '0.35rem 0.9rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 800, marginBottom: '0.6rem' }}>
              <HelpCircle size={15} /> नागरिक सहजीकरण तथा प्रक्रिया मार्गचित्र
            </div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem 0' }}>
              ई-नक्सा पास (e-BPS) प्रक्रियाका ७ मुख्य चरणहरू
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.95rem', maxWidth: '700px', margin: '0 auto' }}>
              {palikaName}मा घर निर्माण अनुमति प्राप्त गर्नका लागि पारदर्शी र व्यवस्थित ७-चरणे कार्यप्रवाह:
            </p>
          </div>

          {/* 7 Workflow Step Cards Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '3rem',
            }}
          >
            {[
              {
                step: '१',
                title: 'अनलाइन दरखास्त र कागजात',
                desc: 'नागरिकले अनलाइन पोर्टल वा वडा/पालिका केन्द्रबाट लालपुर्जा, नापी नक्सा र ड्रइङ सहित दरखास्त पेश गर्दछन्।',
                icon: <FileText size={22} color="#3b82f6" />,
                bg: '#eff6ff',
                border: '#bfdbfe',
              },
              {
                step: '२',
                title: 'वडा सर्जमिन तथा सिफारिस',
                desc: 'सम्बन्धित वडा प्राविधिक तथा जनप्रतिनिधिले स्थलगत अवलोकन गरी साँध-सिमाना सर्जमिन मुचुल्का तयार गर्दछन्।',
                icon: <MapPin size={22} color="#8b5cf6" />,
                bg: '#f5f3ff',
                border: '#ddd6fe',
              },
              {
                step: '३',
                title: '१५ दिने सार्वजनिक सूचना',
                desc: 'साँध-सिमाना तथा सार्वजनिक बाटोका छिमेकीहरूका लागि १५ दिने दाबी-विरोध सूचना अनलाइन बोर्डमा प्रकाशित हुन्छ।',
                icon: <Clock size={22} color="#f59e0b" />,
                bg: '#fffbeb',
                border: '#fde68a',
              },
              {
                step: '४',
                title: 'प्राविधिक तथा NBC स्क्रूटिनी',
                desc: 'इन्जिनियरिङ शाखाले राष्ट्रिय भवन संहिता (NBC 105:2020), सडक चौडाइ, सेटब्याक र कभरेजको स्वचालित जाँच गर्दछ।',
                icon: <Sparkles size={22} color="#06b6d4" />,
                bg: '#ecfeff',
                border: '#a5f3fc',
              },
              {
                step: '५',
                title: 'प्लिन्थ (DPC) निर्माण इजाजत',
                desc: 'दस्तुर भुक्तानी पश्चात जग (Plinth/DPC) तहसम्म निर्माण गर्नका लागि अस्थायी इजाजतपत्र जारी गरिन्छ।',
                icon: <Compass size={22} color="#10b981" />,
                bg: '#f0fdf4',
                border: '#bbf7d0',
              },
              {
                step: '६',
                title: 'स्थलगत सुपरिवेक्षण (DPC Check)',
                desc: 'DPC ढलानपछि प्राविधिकले स्थलगत नापजाँच गरी नक्सा अनुसार भए नभएको प्रमाणित गर्दछन्।',
                icon: <Ruler size={22} color="#6366f1" />,
                bg: '#eef2ff',
                border: '#c7d2fe',
              },
              {
                step: '७',
                title: 'निर्माण सम्पन्न प्रमाणपत्र (BCC)',
                desc: 'भवन पूर्ण निर्माण सम्पन्न भइसकेपछि QR कोड सहितको आधिकारिक अन्तिम निर्माण सम्पन्न प्रमाणपत्र प्रदान गरिन्छ।',
                icon: <ShieldCheck size={22} color="#059669" />,
                bg: '#ecfdf5',
                border: '#a7f3d0',
              },
            ].map((item) => (
              <div
                key={item.step}
                style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  border: `1.5px solid ${item.border}`,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item.icon}
                  </div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#64748b', background: '#f1f5f9', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item.step}
                  </span>
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: '0.2rem 0 0 0' }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom Grid: Required Documents & Helpdesk */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            {/* Required Documents Checklist */}
            <div
              style={{
                background: '#ffffff',
                padding: '1.75rem',
                borderRadius: '16px',
                border: '1.5px solid #e2e8f0',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                <FileSpreadsheet size={22} color="#2563eb" />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  आवेदन गर्दा आवश्यक पर्ने अनिवार्य कागजातहरू
                </h3>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem', color: '#334155' }}>
                {[
                  'जग्गाधनी प्रमाणपुर्जा (लालपुर्जा) को प्रमाणित प्रतिलिपि',
                  'चालु आर्थिक वर्षको स्थानीय कर / मालपोत चुक्ता गरेको रसिद',
                  'नापी शाखाबाट प्रमाणित ट्रेस नक्सा (ब्लुप्रिन्ट) र फिल्डबुक उतार',
                  'भवन निर्माण संहिता (NBC 105:2020) अनुरुप इन्जिनियरबाट तयार भएको नक्सा ड्रइङ (AutoCAD/PDF)',
                  'आवेदक तथा जग्गाधनीको नेपाली नागरिकता प्रमाणपत्रको प्रतिलिपि',
                  'सार्वजनिक वा निजी बाटोको चौडाइ प्रमाणित वडा मुचुल्का',
                  'हकवालाको मञ्जुरीनामा वा वारिसनामा (आवश्यक भएमा)',
                ].map((doc, idx) => (
                  <li key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                    <CheckCircle size={16} color="#16a34a" style={{ flexShrink: 0, marginTop: '3px' }} />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Helpdesk and Contact Info */}
            <div
              style={{
                background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
                color: '#ffffff',
                padding: '1.75rem',
                borderRadius: '16px',
                border: '1px solid rgba(255,255,255,0.15)',
                boxShadow: '0 8px 25px rgba(49, 46, 129, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Info size={22} color="#a5b4fc" />
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#ffffff' }}>
                    नागरिक सहायता कक्ष तथा सम्पर्क
                  </h3>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>
                  घर-नक्सा दरखास्त दर्ता गर्न, शुल्क हिसाब गर्न वा प्राविधिक सहयोगका लागि गाउँपालिकाको पूर्वाधार विकास तथा भवन निर्माण शाखामा प्रत्यक्ष सम्पर्क गर्न सक्नुहुन्छ।
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <MapPin size={16} color="#a5b4fc" />
                    <span>{palikaName} कार्यालय{settings?.headquarters ? `, ${settings.headquarters}` : ''}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <Phone size={16} color="#a5b4fc" />
                    <span>फोन: {isPanchpokhari ? '०११-५०५००१ / ९८५१२३४५६७' : (settings?.phone || 'कार्यालय सम्पर्क')}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <Calendar size={16} color="#a5b4fc" />
                    <span>कार्यालय समय: कार्तीक १६ देखी फाल्गुन १५ सम्म (०९–४), फाल्गुन १६ देखी कार्तीक १५ सम्म (०९–५)</span>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <span style={{ fontSize: '0.8rem', color: '#a5b4fc' }}>
                  e-BPS नागरिक सेवा हेल्पलाइन २४/७
                </span>
                <button
                  onClick={() => setActiveTab('apply')}
                  style={{
                    padding: '0.55rem 1.1rem',
                    background: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  अनलाइन दरखास्त सुरु गर्नुहोस् →
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

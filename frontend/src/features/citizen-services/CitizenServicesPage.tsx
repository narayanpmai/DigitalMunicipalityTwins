import React, { lazy, Suspense, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Clock,
  ArrowRight,
  AlertCircle,
  Loader2,
  Eye,
  Building2,
  FolderPlus,
  Filter,
  Layers,
  FileCheck,
  Map,
  FileEdit,
} from 'lucide-react';
import { SIFARISH_TEMPLATES, SifarishTemplate } from './sifarishTemplates';
import { citizenServicesApi } from '../../api/citizenServices';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTenant } from '../../context/TenantContext';
import { useWardScope } from '../../utils/wardScope';

const OfficialSifarishLetterhead = lazy(() =>
  import('./OfficialSifarishLetterhead').then((m) => ({ default: m.OfficialSifarishLetterhead })),
);
const OpenFormatComposer = lazy(() =>
  import('./OpenFormatComposer').then((m) => ({ default: m.OpenFormatComposer })),
);
const DynamicApplicationModal = lazy(() =>
  import('./DynamicApplicationModal').then((m) => ({ default: m.DynamicApplicationModal })),
);
const TrackingResultPanel = lazy(() =>
  import('./components/TrackingResultPanel').then((m) => ({ default: m.TrackingResultPanel })),
);
const TemplatesGalleryTab = lazy(() =>
  import('./components/TemplatesGalleryTab').then((m) => ({ default: m.TemplatesGalleryTab })),
);
const ApplicationsManagementTab = lazy(() =>
  import('./components/ApplicationsManagementTab').then((m) => ({ default: m.ApplicationsManagementTab })),
);

export const CitizenServicesPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { settings } = useTenant();
  const { assignedWard, isWardScopedUser, wardLabel } = useWardScope();
  const palikaName = (settings as any)?.palika_name || 'स्थानीय तह कार्यालय';
  
  // Main Navigation Tabs
  const [activeTab, setActiveTab] = useState<'catalog' | 'templates' | 'open_format' | 'management' | 'dynamic'>('catalog');

  // Filter & Search states
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingResult, setTrackingResult] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Modals
  const [selectedTemplateForApply, setSelectedTemplateForApply] = useState<SifarishTemplate | null>(null);
  const [selectedTemplateForPreview, setSelectedTemplateForPreview] = useState<{
    template: SifarishTemplate;
    applicantData?: any;
    isOfficialIssued?: boolean;
  } | null>(null);

  // Ward Officer Application Queue
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoadingApplications, setIsLoadingApplications] = useState(false);

  // Fetch applications for admin management (authenticated staff only)
  const fetchApplications = async () => {
    if (!isAuthenticated) return;
    setIsLoadingApplications(true);
    try {
      const data = await citizenServicesApi.getAll();
      setApplications(data);
    } catch (err) {
      console.error('Error fetching citizen applications:', err);
    } finally {
      setIsLoadingApplications(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchApplications();
    }
  }, [isAuthenticated]);

  // Quick tracking handler
  const handleTrackApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNo = trackingNumber.trim();
    if (!cleanNo) return;

    setIsSearching(true);
    setSearchError('');
    setTrackingResult(null);

    try {
      const data = await citizenServicesApi.track(cleanNo);
      setTrackingResult(data);
    } catch (err: any) {
      setSearchError(err?.response?.data?.message || err.message || 'उल्लेखित आवेदन नम्बर वा टोकन प्रणालीमा फेला परेन। कृपया नम्बर जाँच गर्नुहोस्।');
    } finally {
      setIsSearching(false);
    }
  };


  // Find template matching a service or format ID
  const getTemplateForService = (templateId?: string, serviceType?: string): SifarishTemplate => {
    if (templateId) {
      const found = SIFARISH_TEMPLATES.find((t) => t.id === templateId);
      if (found) return found;
    }
    if (serviceType) {
      const found = SIFARISH_TEMPLATES.find((t) => t.serviceType === serviceType);
      if (found) return found;
    }
    return SIFARISH_TEMPLATES[0]; // fallback
  };

  // Filter templates / catalog
  const filteredTemplates = SIFARISH_TEMPLATES.filter((tpl) => {
    const matchesSearch =
      !searchTerm ||
      tpl.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tpl.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tpl.department.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCat = activeCategory === 'all' || tpl.category === activeCategory;
    return matchesSearch && matchesCat;
  });


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontFamily: 'var(--font-family, sans-serif)' }}>
      {/* ─── PAGE HEADER & EXECUTIVE SUMMARY ─── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
            <Building2 size={24} color="#0284c7" />
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              नागरिक ई-सेवा तथा अनलाइन सिफारिस केन्द्र
            </h1>
          </div>
          <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>
            नेपाल सरकार स्थानीय सरकार सञ्चालन ऐन २०७४ बमोजिम डिजिटल सिफारिस ढाँचा, अनलाइन दरखास्त, र प्रत्यक्ष ट्र्याकिङ प्रणाली
          </p>
        </div>

        {/* Quick Action Badges */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => navigate('/gis-map?filter=citizen_service')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#4f46e5',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '0.45rem 0.9rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(79,70,229,0.3)',
            }}
          >
            <Map size={16} />
            <span>🗺️ GIS डिजिटल ट्विन सेवा डेस्क</span>
          </button>
          <div style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '0.4rem 0.75rem', fontSize: '0.8rem', color: '#1d4ed8', fontWeight: 700 }}>
            ✓ १२+ आधिकारिक ढाँचाहरू
          </div>
          <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.4rem 0.75rem', fontSize: '0.8rem', color: '#166534', fontWeight: 700 }}>
            ✓ डिजिटल छाप तथा QR कोड
          </div>
          <div style={{ backgroundColor: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '8px', padding: '0.4rem 0.75rem', fontSize: '0.8rem', color: '#7e22ce', fontWeight: 700 }}>
            ✓ घरमै बसी अनलाइन आवेदन
          </div>
          {wardLabel && (
            <div style={{ backgroundColor: '#fef3c7', border: '1px solid #fbbf24', borderRadius: '8px', padding: '0.4rem 0.75rem', fontSize: '0.8rem', color: '#92400e', fontWeight: 800 }}>
              🏛️ दफा १२ वडा डेस्क: {wardLabel}
            </div>
          )}
        </div>
      </div>

      {/* ─── LIVE TRACKING SEARCH BAR ─── */}
      <div
        className="dt-card"
        style={{
          background: 'linear-gradient(135deg, rgba(240, 249, 255, 0.95) 0%, rgba(224, 242, 254, 0.75) 100%)',
          border: '1px solid #7dd3fc',
          borderRadius: '12px',
          padding: '1.25rem',
          boxShadow: '0 4px 12px rgba(2, 132, 199, 0.08)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0369a1', margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Search size={18} />
            <span>अनलाइन सिफारिस / दरखास्त ट्र्याक गर्नुहोस् (Live Tracking)</span>
          </h2>
          <span style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 600 }}>
            टोकन नं. उदाहरण: SVC-2081-00101 वा PPK-SIF...
          </span>
        </div>

        <form onSubmit={handleTrackApplication} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="आफ्नो आवेदन वा टोकन नम्बर प्रविष्ट गर्नुहोस्..."
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            style={{
              flex: 1,
              minWidth: '260px',
              padding: '0.65rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #38bdf8',
              backgroundColor: '#ffffff',
              fontSize: '0.92rem',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={isSearching}
            style={{
              padding: '0.65rem 1.4rem',
              borderRadius: '8px',
              backgroundColor: '#0284c7',
              color: 'white',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
            }}
          >
            {isSearching ? <Loader2 size={16} className="spinner" /> : <Search size={16} />}
            <span>ट्र्याक गर्नुहोस्</span>
          </button>
        </form>

        {/* Quick Sample Tracking Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.76rem', color: '#0369a1', fontWeight: 700 }}>⚡ द्रुत नमुना टोकन:</span>
          {[
            { token: 'SVC-2081-00101', label: 'SVC-2081-00101 (नाता प्रमाणित)' },
            { token: 'SVC-2081-00103', label: 'SVC-2081-00103 (नागरिकता सिफारिस)' },
            { token: 'SVC-2026-00006', label: 'SVC-2026-00006 (अनलाइन दर्ता)' },
          ].map((item) => (
            <button
              key={item.token}
              type="button"
              onClick={() => {
                setTrackingNumber(item.token);
                setIsSearching(true);
                setSearchError('');
                fetch(`/api/v1/citizen-services/track/${encodeURIComponent(item.token)}`)
                  .then((r) => {
                    if (!r.ok) throw new Error('टोकन फेला परेन');
                    return r.json();
                  })
                  .then((d) => setTrackingResult(d))
                  .catch((err) => setSearchError(err.message))
                  .finally(() => setIsSearching(false));
              }}
              style={{
                fontSize: '0.74rem',
                padding: '0.2rem 0.55rem',
                borderRadius: '6px',
                backgroundColor: 'rgba(255,255,255,0.9)',
                border: '1px solid #7dd3fc',
                color: '#0284c7',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {searchError && (
          <div
            style={{
              marginTop: '0.75rem',
              padding: '0.65rem 1rem',
              borderRadius: '8px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#dc2626',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{searchError}</span>
          </div>
        )}

        {/* ─── LIVE TRACKING RESULT WITH 5-STAGE STEPPER ─── */}
        {trackingResult && (
          <Suspense fallback={<div style={{ marginTop: '1rem', padding: '1rem', color: '#64748b' }}>विवरण लोड हुँदैछ...</div>}>
            <TrackingResultPanel
              trackingResult={trackingResult}
              getTemplateForService={getTemplateForService}
              onPreview={setSelectedTemplateForPreview}
            />
          </Suspense>
        )}
      </div>

      {/* ─── TWO-ROW BALANCED EXECUTIVE TABS ─── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '0.85rem',
          marginBottom: '1rem',
        }}
      >
        {/* Tab 1: Catalog */}
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'catalog' ? '1.5px solid #1e40af' : '1.5px solid #e2e8f0',
            background: activeTab === 'catalog'
              ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'
              : '#ffffff',
            color: activeTab === 'catalog' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'catalog'
              ? '0 6px 20px -4px rgba(37, 99, 235, 0.35)'
              : '0 2px 6px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              background: activeTab === 'catalog' ? 'rgba(255,255,255,0.2)' : '#eff6ff',
              color: activeTab === 'catalog' ? '#ffffff' : '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Layers size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                १. नागरिक ई-सेवा क्याटलग
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: activeTab === 'catalog' ? 'rgba(255,255,255,0.25)' : '#dbeafe',
                  color: activeTab === 'catalog' ? '#ffffff' : '#1d4ed8',
                  flexShrink: 0,
                }}
              >
                १२+ ढाँचा
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', opacity: activeTab === 'catalog' ? 0.9 : 0.65, marginTop: '2px' }}>
              अनलाइन दरखास्त तथा सेवा सूची
            </div>
          </div>
        </button>

        {/* Tab 2: Format Library */}
        <button
          type="button"
          onClick={() => setActiveTab('templates')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'templates' ? '1.5px solid #1e40af' : '1.5px solid #e2e8f0',
            background: activeTab === 'templates'
              ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'
              : '#ffffff',
            color: activeTab === 'templates' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'templates'
              ? '0 6px 20px -4px rgba(37, 99, 235, 0.35)'
              : '0 2px 6px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              background: activeTab === 'templates' ? 'rgba(255,255,255,0.2)' : '#eff6ff',
              color: activeTab === 'templates' ? '#ffffff' : '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileCheck size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                २. सिफारिस ढाँचा पुस्तकालय
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: activeTab === 'templates' ? 'rgba(255,255,255,0.25)' : '#dbeafe',
                  color: activeTab === 'templates' ? '#ffffff' : '#1d4ed8',
                  flexShrink: 0,
                }}
              >
                ऐन २०७४
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', opacity: activeTab === 'templates' ? 0.9 : 0.65, marginTop: '2px' }}>
              मानक सिफारिस ढाँचा र मुद्रण
            </div>
          </div>
        </button>

        {/* Tab 4 (New): Open Custom Letterhead Format (खुल्ला ढाँचा) */}
        <button
          type="button"
          onClick={() => setActiveTab('open_format')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'open_format' ? '1.5px solid #0f766e' : '1.5px solid #e2e8f0',
            background: activeTab === 'open_format'
              ? 'linear-gradient(135deg, #0f766e 0%, #059669 100%)'
              : '#ffffff',
            color: activeTab === 'open_format' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'open_format'
              ? '0 6px 20px -4px rgba(5, 150, 105, 0.35)'
              : '0 2px 6px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              background: activeTab === 'open_format' ? 'rgba(255,255,255,0.2)' : '#ecfdf5',
              color: activeTab === 'open_format' ? '#ffffff' : '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileEdit size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                ३. खुल्ला ढाँचा (Open Format)
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: activeTab === 'open_format' ? 'rgba(255,255,255,0.25)' : '#d1fae5',
                  color: activeTab === 'open_format' ? '#ffffff' : '#065f46',
                  flexShrink: 0,
                }}
              >
                कस्टम पत्र
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', opacity: activeTab === 'open_format' ? 0.9 : 0.65, marginTop: '2px' }}>
              Dynamic Letterhead र खुल्ला पत्राचार
            </div>
          </div>
        </button>

        {/* Tab 3: Applications Queue (Authenticated Staff Only) */}
        {isAuthenticated && (
        <button
          type="button"
          onClick={() => {
            setActiveTab('management');
            fetchApplications();
          }}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'management' ? '1.5px solid #1e40af' : '1.5px solid #e2e8f0',
            background: activeTab === 'management'
              ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'
              : '#ffffff',
            color: activeTab === 'management' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'management'
              ? '0 6px 20px -4px rgba(37, 99, 235, 0.35)'
              : '0 2px 6px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              background: activeTab === 'management' ? 'rgba(255,255,255,0.2)' : '#eff6ff',
              color: activeTab === 'management' ? '#ffffff' : '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FolderPlus size={22} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                ३. प्राप्त अनलाइन आवेदनहरू
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '12px',
                  background: activeTab === 'management' ? '#ffffff' : '#2563eb',
                  color: activeTab === 'management' ? '#1e3a8a' : '#ffffff',
                  flexShrink: 0,
                }}
              >
                {applications.length} आवेदन
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', opacity: activeTab === 'management' ? 0.9 : 0.65, marginTop: '2px' }}>
              वडा निर्णय तथा कार्यसम्पादन सूची
            </div>
          </div>
        </button>
        )}
      </div>

      {/* ───────────────────────────────────────────────────────────────────────────
          TAB 1: CITIZEN SERVICES CATALOG (क्याटलग तथा अनलाइन आवेदन)
         ─────────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'catalog' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Category Filter Chips & Search */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.85rem',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.85rem 1.15rem',
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.03)',
            }}
          >
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { id: 'all', label: 'सबै सेवाहरू', icon: '🏛️' },
                { id: 'recommendation', label: 'सिफारिस सेवा', icon: '📝' },
                { id: 'property', label: 'सम्पत्ति तथा पूर्वाधार', icon: '🏠' },
                { id: 'business', label: 'उद्योग तथा व्यवसाय', icon: '💼' },
                { id: 'vital_events', label: 'पञ्जीकरण तथा व्यक्तिगत', icon: '📜' },
                { id: 'social', label: 'सामाजिक तथा विपन्नता', icon: '🤝' },
              ].map((cat) => {
                const isCatActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    style={{
                      padding: '0.45rem 0.95rem',
                      borderRadius: '9999px',
                      border: isCatActive ? '1px solid #2563eb' : '1px solid #e2e8f0',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      backgroundColor: isCatActive ? '#2563eb' : '#f8fafc',
                      color: isCatActive ? '#ffffff' : '#475569',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      boxShadow: isCatActive ? '0 2px 8px rgba(37, 99, 235, 0.25)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ position: 'relative', minWidth: '260px' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
              />
              <input
                type="text"
                placeholder="सेवा वा ढाँचा खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem 0.5rem 2.2rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  backgroundColor: '#f8fafc',
                  fontSize: '0.86rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s ease',
                }}
                onFocus={(e) => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.backgroundColor = '#ffffff'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.backgroundColor = '#f8fafc'; }}
              />
            </div>
          </div>

          {/* Catalog Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.25rem' }}>
            {filteredTemplates.map((template) => (
              <div
                key={template.id}
                className="dt-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '1.25rem',
                  gap: '1rem',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: 'white',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        padding: '0.2rem 0.55rem',
                        borderRadius: '9999px',
                        backgroundColor: '#e0f2fe',
                        color: '#0369a1',
                        fontWeight: 700,
                      }}
                    >
                      {template.department}
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: template.feeNpr === 'free' ? '#16a34a' : '#ea580c' }}>
                      {template.feeNpr === 'free' ? 'निःशुल्क' : `दस्तुर: रु. ${template.feeNpr}`}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.4, marginBottom: '0.4rem' }}>
                    {template.title}
                  </h3>

                  <div style={{ fontSize: '0.74rem', color: '#64748b', fontStyle: 'italic', marginBottom: '0.6rem' }}>
                    {template.legalReference}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#475569', marginBottom: '0.75rem' }}>
                    <Clock size={14} color="#0284c7" />
                    <span>लाग्ने समय: {template.timeEstimate}</span>
                  </div>

                  {/* Required Documents checklist */}
                  <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px', borderLeft: '3px solid #3b82f6' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                      आवश्यक कागजात तथा प्रमाणहरू:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5 }}>
                      {template.requiredDocs.slice(0, 3).map((doc, idx) => (
                        <li key={idx}>{doc}</li>
                      ))}
                      {template.requiredDocs.length > 3 && (
                        <li style={{ color: '#0284c7', fontWeight: 600 }}>+{template.requiredDocs.length - 3} थप कागजातहरू...</li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid #f1f5f9',
                    gap: '0.5rem',
                  }}
                >
                  <button
                    onClick={() => setSelectedTemplateForPreview({ template, isOfficialIssued: false })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.5rem 0.85rem',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: 'white',
                      color: '#334155',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Eye size={14} />
                    <span>ढाँचा हेर्नुहोस्</span>
                  </button>

                  <button
                    onClick={() => {
                      if (!isAuthenticated) {
                        toast.error('तपाईंले यो सेवा प्रयोग गर्नको लागि पहिले दर्ता (Register) गर्नुपर्दछ।');
                        navigate('/register');
                      } else {
                        setSelectedTemplateForApply(template);
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.5rem 1rem',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: '#2563eb',
                      color: 'white',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(37,99,235,0.25)',
                    }}
                  >
                    <span>अनलाइन आवेदन</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────────────
          TAB 2: OFFICIAL SIFARISH FORMAT LIBRARY (ढाँचा पुस्तकालय)
      {activeTab === 'templates' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <TemplatesGalleryTab
            palikaName={palikaName}
            onApply={setSelectedTemplateForApply}
            onPreview={setSelectedTemplateForPreview}
          />
        </Suspense>
      )}

      {/* TAB: OPEN / CUSTOM LETTER FORMAT (खुल्ला ढाँचा) */}
      {activeTab === 'open_format' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <OpenFormatComposer
            onSaved={(appNo) => {
              fetchApplications();
              setTrackingNumber(appNo);
            }}
            onFullScreenPreview={(tpl, applicantData) =>
              setSelectedTemplateForPreview({
                template: tpl,
                applicantData,
                isOfficialIssued: true,
              })
            }
          />
        </Suspense>
      )}

      {activeTab === 'management' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <ApplicationsManagementTab
            applications={applications}
            isLoadingApplications={isLoadingApplications}
            fetchApplications={fetchApplications}
            searchTerm={searchTerm}
            isWardScopedUser={isWardScopedUser}
            assignedWard={assignedWard}
            getTemplateForService={getTemplateForService}
            onPreview={setSelectedTemplateForPreview}
          />
        </Suspense>
      )}
      {/* ───────────────────────────────────────────────────────────────────────────
          MODAL: DYNAMIC ONLINE APPLICATION WIZARD
         ─────────────────────────────────────────────────────────────────────────── */}
      {selectedTemplateForApply && (
        <Suspense fallback={null}>
          <DynamicApplicationModal
            template={selectedTemplateForApply}
            onClose={() => setSelectedTemplateForApply(null)}
            onSuccess={(result) => {
              fetchApplications();
              setTrackingNumber(result.applicationNo);
            }}
          />
        </Suspense>
      )}

      {/* ───────────────────────────────────────────────────────────────────────────
          MODAL: OFFICIAL SIFARISH LETTERHEAD A4 PREVIEW & PRINT
         ─────────────────────────────────────────────────────────────────────────── */}
      {selectedTemplateForPreview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.8)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              maxWidth: '960px',
              width: '100%',
              maxHeight: '94vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>पत्र लोड हुँदैछ...</div>}>
              <OfficialSifarishLetterhead
                template={selectedTemplateForPreview.template}
                applicantData={
                  selectedTemplateForPreview.applicantData || {
                    applicantName: '[निवेदकको पूरा नाम]',
                    wardNumber: assignedWard ? String(assignedWard) : '',
                    purpose: selectedTemplateForPreview.template.title,
                  }
                }
                isOfficialIssued={selectedTemplateForPreview.isOfficialIssued}
                onClose={() => setSelectedTemplateForPreview(null)}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
};

export default CitizenServicesPage;

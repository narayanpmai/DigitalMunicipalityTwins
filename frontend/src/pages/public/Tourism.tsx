import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { tourismApi } from '../../api/tourism';
import { isPanchpokhariTenant } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import {
  Activity,
  AlertTriangle,
  Bed,
  CloudSun,
  Compass,
  Droplets,
  Footprints,
  Home,
  MapPin,
  Mountain,
  Navigation,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Users,
  Waves,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  PANCHPOKHARI_ROUTE,
  AAMA_YANGRI_ROUTE,
  TIPENI_CHHIMTI_ROUTE,
  type RouteStage,
} from '../../data/panchpokhariTourismRoutes';

const BookingModal = lazy(() =>
  import('../../features/tourism/components/BookingModal').then((m) => ({ default: m.BookingModal })),
);
const Terrain3DView = lazy(() =>
  import('../../components/maps/Terrain3DView').then((m) => ({ default: m.Terrain3DView })),
);
const TourismPublicSecondaryTabs = lazy(() =>
  import('../../features/tourism/components/TourismPublicSecondaryTabs').then((m) => ({
    default: m.TourismPublicSecondaryTabs,
  })),
);

export const Tourism: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  const [activeTab, setActiveTab] = useState<'trails' | 'lakes' | 'weather' | 'hotels' | 'heritage' | 'visitors' | 'destinations' | 'packages' | 'safety' | 'products'>(
    isPanchpokhari ? 'trails' : 'destinations'
  );
  useEffect(() => {
    if (!isPanchpokhari && ['trails', 'lakes', 'weather', 'safety'].includes(activeTab)) {
      setActiveTab('destinations');
    }
  }, [isPanchpokhari, activeTab]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoute, setSelectedRoute] = useState<'panchpokhari' | 'aama_yangri' | 'tipeni_chhimti'>('panchpokhari');
  const [activeStageId, setActiveStageId] = useState<string>('stage-1');
  const [show3DModal, setShow3DModal] = useState<boolean>(false);
  const [hoveredElevationPoint, setHoveredElevationPoint] = useState<RouteStage | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<{
    type: 'package' | 'hotel';
    name: string;
    price?: string;
  } | null>(null);

  // Queries
  const { data: destinations = [], isLoading: loadingDestinations } = useQuery({
    queryKey: ['public-destinations'],
    queryFn: () => tourismApi.getDestinations(),
  });

  const { data: packages = [], isLoading: loadingPackages } = useQuery({
    queryKey: ['public-packages'],
    queryFn: () => tourismApi.getPackages(),
  });

  const { data: hotels = [] } = useQuery({
    queryKey: ['public-hotels'],
    queryFn: () => tourismApi.getHotels(),
  });

  const toNepali = (num: number | undefined, fallback: string) => {
    if (num === undefined || num === null) return fallback;
    return String(num).replace(/[0-9]/g, d => '०१२३४५६७८९'[parseInt(d)]);
  };

  // Route Selection
  const currentRoute = useMemo(() => {
    if (selectedRoute === 'panchpokhari') return PANCHPOKHARI_ROUTE;
    if (selectedRoute === 'aama_yangri') return AAMA_YANGRI_ROUTE;
    return TIPENI_CHHIMTI_ROUTE;
  }, [selectedRoute]);

  const activeStage = useMemo(() => {
    return currentRoute.stages.find(s => s.id === activeStageId) || currentRoute.stages[0];
  }, [currentRoute, activeStageId]);

  // SVG Elevation Curve Calculations
  const svgWidth = 840;
  const svgHeight = 220;
  const padX = 60;
  const padY = 35;
  const maxAlt = Math.max(...currentRoute.stages.map(s => s.altitudeMeters), 4200);
  const minAlt = Math.min(...currentRoute.stages.map(s => s.altitudeMeters), 1000) - 200;

  const stagePoints = currentRoute.stages.map((stage, idx) => {
    const x = padX + (idx / Math.max(1, currentRoute.stages.length - 1)) * (svgWidth - padX * 2);
    const normalizedY = (stage.altitudeMeters - minAlt) / (maxAlt - minAlt);
    const y = svgHeight - padY - normalizedY * (svgHeight - padY * 2);
    return { ...stage, x, y };
  });

  const pathD = stagePoints.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = stagePoints[idx - 1];
    const cpX1 = prev.x + (pt.x - prev.x) / 2;
    const cpY1 = prev.y;
    const cpX2 = prev.x + (pt.x - prev.x) / 2;
    const cpY2 = pt.y;
    return `${acc} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${pt.x} ${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${stagePoints[stagePoints.length - 1].x} ${svgHeight - padY} L ${stagePoints[0].x} ${svgHeight - padY} Z`;

  return (
    <div style={{ width: '100%', maxWidth: '100%', margin: '0', padding: '1.5rem 0.5rem 4rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* ========================================================================= */}
      {/* TOP BANNER WITH GLASSMORPHISM & 3D VIRTUAL TOUR HIGHLIGHT */}
      {/* ========================================================================= */}
      <div style={{
        position: 'relative',
        borderRadius: '20px',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #031525 0%, #0c2d48 45%, #145da0 80%, #0284c7 100%)',
        color: '#ffffff',
        padding: '2.75rem 2.25rem',
        marginBottom: '2rem',
        boxShadow: '0 20px 35px -10px rgba(6, 23, 39, 0.35)',
        border: '1px solid rgba(255, 255, 255, 0.14)'
      }}>
        {/* Subtle glowing mountain backdrop elements */}
        <div style={{
          position: 'absolute',
          right: '-50px',
          bottom: '-40px',
          opacity: 0.15,
          pointerEvents: 'none',
        }}>
          <Mountain size={380} color="#ffffff" />
        </div>

        <div style={{ maxWidth: '850px', position: 'relative', zIndex: 2 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(255, 255, 255, 0.14)',
            backdropFilter: 'blur(10px)',
            padding: '0.4rem 1rem',
            borderRadius: '9999px',
            fontSize: '0.85rem',
            fontWeight: 700,
            marginBottom: '1rem',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            letterSpacing: '0.3px'
          }}>
            <Compass size={16} color="#38bdf8" /> {palikaName} — पर्यटन तथा सम्पदा डिजिटल जुम्ल्याहा (Digital Twin)
          </div>

          <h1 style={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1.25, margin: '0 0 0.85rem 0', letterSpacing: '-0.5px' }}>
            {isPanchpokhari
              ? 'पवित्र पाँचपोखरी, आमा याङ्ग्री पिक तथा ह्योल्मो संस्कृतिको ३D भर्चुअल टुर'
              : `${palikaName} — पर्यटकीय गन्तव्य, होमस्टे तथा सांस्कृतिक सम्पदा पोर्टल`}
          </h1>
          
          <p style={{ fontSize: '1.05rem', lineHeight: 1.65, opacity: 0.92, margin: '0 0 1.75rem 0' }}>
            {isPanchpokhari
              ? 'विश्वकै ९औं उच्च स्थानको ५ वटा पवित्र कुण्ड (४,१०० मी.), ह्योल्मो कुलदेवी शिखर (३,७७१ मी.), तिपेनी–छिम्ती सांस्कृतिक पदमार्ग, गतिशील ३D उचाइ प्रोफाइल, उच्च हिमाली प्रत्यक्ष मौसम गाइड, र २०+ दर्ता भएका सामुदायिक होमस्टे।'
              : `${palikaName}का प्रमुख पर्यटकीय गन्तव्य, सामुदायिक होमस्टे, होटल, सांस्कृतिक सम्पदा तथा स्थानीय उत्पादनहरूको एकीकृत डिजिटल पर्यटन निर्देशिका।`}
          </p>

          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
            {isPanchpokhari && (
            <>
            <button
              onClick={() => setActiveTab('trails')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                color: '#0f172a',
                border: 'none',
                padding: '0.75rem 1.4rem',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.92rem',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(56, 189, 248, 0.4)',
                transition: 'all 0.2s'
              }}
            >
              🗺️ ३ पदमार्ग तथा उचाइ प्रोफाइल
            </button>

            <button
              onClick={() => setActiveTab('lakes')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                background: 'rgba(255, 255, 255, 0.16)',
                backdropFilter: 'blur(8px)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                padding: '0.75rem 1.4rem',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.92rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              🌊 ५ पवित्र कुण्डहरू (Virtual Explorer)
            </button>
            </>
            )}

            <button
              onClick={() => setShow3DModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                background: '#0f172a',
                color: '#38bdf8',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                padding: '0.75rem 1.4rem',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.92rem',
                cursor: 'pointer',
              }}
            >
              🏔️ ३D टोपोग्राफिक मोडल (Isometric)
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* KPI STATS BAR */}
      {/* ========================================================================= */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem',
      }}>
        <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -2px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: '#e0f2fe', color: '#0284c7', padding: '0.9rem', borderRadius: '12px' }}>
            <Mountain size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>{isPanchpokhari ? 'अधिकतम उचाइ (पाँचपोखरी)' : 'दर्ता पर्यटकीय गन्तव्य'}</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0369a1', marginTop: '0.1rem' }}>{isPanchpokhari ? '४,१०० मी.' : `${toNepali(destinations.length, '०')} स्थल`}</div>
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -2px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: '#dcfce7', color: '#16a34a', padding: '0.9rem', borderRadius: '12px' }}>
            <Home size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>दर्ता भएका सामुदायिक होमस्टे</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#15803d', marginTop: '0.1rem' }}>
              {toNepali(isPanchpokhari ? Math.max(8, hotels.length) : hotels.length, isPanchpokhari ? '८' : '०')} वटा
            </div>
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -2px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: '#f3e8ff', color: '#7e22ce', padding: '0.9rem', borderRadius: '12px' }}>
            <Compass size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>{isPanchpokhari ? 'प्रमुख पदमार्ग रुटहरू' : 'टुर प्याकेजहरू'}</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#6b21a8', marginTop: '0.1rem' }}>
              {isPanchpokhari ? '३ प्रमुख ट्रेल' : `${toNepali(packages.length, '०')} प्याकेज`}
            </div>
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '1.25rem', borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -2px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.9rem', borderRadius: '12px' }}>
            <ShieldAlert size={28} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>२४/७ आपतकालीन उद्धार सेल</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#b91c1c', marginTop: '0.1rem' }}>{isPanchpokhari ? '९८५१२१००००' : (settings?.phone || '१०० / ११४४')}</div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* OFFICIAL NEPAL GOV BALANCED TAB DOCK + SEARCH                             */}
      {/* ========================================================================= */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.75rem' }}>
        <div
          className={`gov-tab-dock ${isPanchpokhari ? 'gov-tab-dock--5' : 'gov-tab-dock--3'}`}
          role="tablist"
          aria-label="पर्यटन तथा सम्पदा खण्डहरू"
        >
          {(isPanchpokhari ? [
            { id: 'trails', label: '१. पदमार्ग तथा ३D प्रोफाइल', icon: <Footprints size={15} /> },
            { id: 'lakes', label: '२. ५ पवित्र कुण्डहरू', icon: <Waves size={15} /> },
            { id: 'weather', label: '३. मौसम तथा क्यालेन्डर', icon: <CloudSun size={15} /> },
            { id: 'hotels', label: '४. सामुदायिक होमस्टे लगत', icon: <Home size={15} /> },
            { id: 'heritage', label: '५. ह्योल्मो संस्कृति र गुम्बा', icon: <Sparkles size={15} /> },
            { id: 'visitors', label: '६. पर्यटक/आगन्तुक तथ्याङ्क', icon: <Users size={15} /> },
            { id: 'destinations', label: '७. गन्तव्यहरू', icon: <Mountain size={15} /> },
            { id: 'packages', label: '८. ट्रेकिङ प्याकेज', icon: <Compass size={15} /> },
            { id: 'safety', label: '९. सुरक्षा र AMS उद्धार', icon: <ShieldAlert size={15} /> },
            { id: 'products', label: '१०. स्थानीय उत्पादन', icon: <ShoppingBag size={15} /> },
          ] : [
            { id: 'destinations', label: '१. पर्यटकीय गन्तव्यहरू', icon: <Mountain size={15} /> },
            { id: 'packages', label: '२. टुर तथा भ्रमण प्याकेज', icon: <Compass size={15} /> },
            { id: 'hotels', label: '३. होटल तथा होमस्टे लगत', icon: <Home size={15} /> },
            { id: 'heritage', label: '४. सांस्कृतिक सम्पदा', icon: <Sparkles size={15} /> },
            { id: 'visitors', label: '५. पर्यटक/आगन्तुक तथ्याङ्क', icon: <Users size={15} /> },
            { id: 'products', label: '६. स्थानीय उत्पादन', icon: <ShoppingBag size={15} /> },
          ]).map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`gov-tab-btn${activeTab === tab.id ? ' active' : ''}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Global Search */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ position: 'relative', width: '320px', maxWidth: '100%' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              placeholder="खोज्नुहोस् (स्थान, होमस्टे, कुण्ड)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.9rem 0.55rem 2.25rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                outline: 'none',
                background: '#ffffff',
              }}
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: TRAILS & DYNAMIC SVG ELEVATION 3D ROUTE TWIN */}
      {/* ========================================================================= */}
      {activeTab === 'trails' && (
        <div>
          {/* Route Switcher Buttons: 3 Major Routes */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <button
              onClick={() => {
                setSelectedRoute('panchpokhari');
                setActiveStageId('stage-1');
              }}
              style={{
                padding: '1.25rem',
                borderRadius: '14px',
                border: selectedRoute === 'panchpokhari' ? '2.5px solid #0284c7' : '1px solid #cbd5e1',
                background: selectedRoute === 'panchpokhari' ? '#f0f9ff' : '#ffffff',
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: selectedRoute === 'panchpokhari' ? '0 6px 12px rgba(2, 132, 199, 0.15)' : '0 2px 4px rgba(0,0,0,0.03)',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, background: '#0284c7', color: '#fff', padding: '0.2rem 0.65rem', borderRadius: '20px' }}>
                  शास्त्रीय तीर्थ यात्रा (५ दिन)
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0369a1' }}>४,१०० मी.</span>
              </div>
              <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800 }}>
                १. पाँचपोखरी पवित्र तीर्थ पदमार्ग
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
                मेलम्चीपुल ➔ भोताङ ➔ छिमिटि ➔ देउराली ➔ नोस्यामपाटी ➔ लौरीविनायक ➔ पाँचपोखरी कुण्ड
              </p>
            </button>

            <button
              onClick={() => {
                setSelectedRoute('aama_yangri');
                setActiveStageId('ay-stage-1');
              }}
              style={{
                padding: '1.25rem',
                borderRadius: '14px',
                border: selectedRoute === 'aama_yangri' ? '2.5px solid #7c3aed' : '1px solid #cbd5e1',
                background: selectedRoute === 'aama_yangri' ? '#faf5ff' : '#ffffff',
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: selectedRoute === 'aama_yangri' ? '0 6px 12px rgba(124, 58, 237, 0.15)' : '0 2px 4px rgba(0,0,0,0.03)',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, background: '#7c3aed', color: '#fff', padding: '0.2rem 0.65rem', borderRadius: '20px' }}>
                  ह्योल्मो सांस्कृतिक पिक (३ दिन)
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#6d28d9' }}>३,७७१ मी.</span>
              </div>
              <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800 }}>
                २. आमा याङ्ग्री पिक तथा ह्योल्मो ट्रेल
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
                काठमाडौं ➔ तार्केघ्याङ प्राचीन गुम्बा ➔ झाँक्री डाँडा ➔ आमा याङ्ग्री कुलदेवी छोर्तेन
              </p>
            </button>

            <button
              onClick={() => {
                setSelectedRoute('tipeni_chhimti');
                setActiveStageId('tc-stage-1');
              }}
              style={{
                padding: '1.25rem',
                borderRadius: '14px',
                border: selectedRoute === 'tipeni_chhimti' ? '2.5px solid #16a34a' : '1px solid #cbd5e1',
                background: selectedRoute === 'tipeni_chhimti' ? '#f0fdf4' : '#ffffff',
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: selectedRoute === 'tipeni_chhimti' ? '0 6px 12px rgba(22, 163, 74, 0.15)' : '0 2px 4px rgba(0,0,0,0.03)',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, background: '#16a34a', color: '#fff', padding: '0.2rem 0.65rem', borderRadius: '20px' }}>
                  सांस्कृतिक सर्किट (४ दिन)
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#15803d' }}>२,२०० मी.</span>
              </div>
              <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.1rem', color: '#0f172a', fontWeight: 800 }}>
                ३. तिपेनी–छिम्ती–मानेखर्क सम्पदा ट्रेल
              </h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b', lineHeight: 1.4 }}>
                मेलम्ची ➔ तिपेनी बजार ➔ मानेखर्क तामाङ सम्पदा ➔ छिम्ती झरना ➔ भोताङ किवी बगान
              </p>
            </button>
          </div>

          {/* Dynamic SVG Elevation Profile Cross-Section Chart */}
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '1.5rem',
            marginBottom: '1.5rem',
            boxShadow: '0 4px 10px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity size={20} color="#0284c7" /> गतिशील उचाइ प्रोफाइल चार्ट (Interactive Elevation Curve)
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  पदमार्गका वेपोइन्टहरूमा माउस होभर वा क्लिक गरी उचाइ, दूरी, र बाटोको प्रकृति जाँच गर्नुहोस्।
                </p>
              </div>

              {/* Altitude Zone Badges */}
              <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.75rem', fontWeight: 700, flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#15803d', background: '#dcfce7', padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                  🟢 सुरक्षित (&lt;२,५०० मी.)
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#b45309', background: '#fef3c7', padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                  🟡 अनुकूलन (२,५००-३,५०० मी.)
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#b91c1c', background: '#fee2e2', padding: '0.2rem 0.55rem', borderRadius: '6px' }}>
                  🔴 AMS सतर्कता (&gt;३,५०० मी.)
                </span>
              </div>
            </div>

            {/* SVG Chart Rendering Container */}
            <div style={{ width: '100%', overflowX: 'auto', background: '#0a101d', borderRadius: '12px', padding: '0.75rem 0.5rem' }}>
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', minWidth: '700px', height: 'auto', display: 'block' }}>
                <defs>
                  <linearGradient id="elevationGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                    <stop offset="45%" stopColor="#0284c7" stopOpacity="0.45" />
                    <stop offset="85%" stopColor="#16a34a" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.05" />
                  </linearGradient>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                </defs>

                {/* Horizontal Grid lines */}
                {[4000, 3000, 2000, 1000].map(gridAlt => {
                  if (gridAlt < minAlt || gridAlt > maxAlt) return null;
                  const normY = (gridAlt - minAlt) / (maxAlt - minAlt);
                  const gy = svgHeight - padY - normY * (svgHeight - padY * 2);
                  return (
                    <g key={gridAlt}>
                      <line x1={padX} y1={gy} x2={svgWidth - padX} y2={gy} stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                      <text x={padX - 8} y={gy + 4} fill="#64748b" fontSize="10" textAnchor="end" fontFamily="monospace">
                        {gridAlt}m
                      </text>
                    </g>
                  );
                })}

                {/* Shaded Area under Curve */}
                <path d={areaD} fill="url(#elevationGrad)" />

                {/* Main Profile Line Curve */}
                <path d={pathD} fill="none" stroke="#38bdf8" strokeWidth="3.5" filter="url(#glow)" />

                {/* Stage Points and Interactive Markers */}
                {stagePoints.map((pt) => {
                  const isSelected = pt.id === activeStage.id;
                  const isHovered = hoveredElevationPoint?.id === pt.id;
                  return (
                    <g
                      key={pt.id}
                      onClick={() => setActiveStageId(pt.id)}
                      onMouseEnter={() => setHoveredElevationPoint(pt)}
                      onMouseLeave={() => setHoveredElevationPoint(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Vertical line to ground */}
                      <line x1={pt.x} y1={pt.y} x2={pt.x} y2={svgHeight - padY} stroke={isSelected ? '#38bdf8' : 'rgba(255,255,255,0.15)'} strokeDasharray={isSelected ? 'none' : '2 2'} strokeWidth={isSelected ? 2 : 1} />
                      
                      {/* Outer pulse circle if selected */}
                      {isSelected && (
                        <circle cx={pt.x} cy={pt.y} r="14" fill="#38bdf8" opacity="0.3" />
                      )}

                      {/* Main Node */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected || isHovered ? 8 : 6}
                        fill={isSelected ? '#38bdf8' : pt.altitudeMeters >= 3500 ? '#ef4444' : pt.altitudeMeters >= 2500 ? '#f59e0b' : '#22c55e'}
                        stroke="#0f172a"
                        strokeWidth="2.5"
                      />

                      {/* Altitude Label */}
                      <text
                        x={pt.x}
                        y={pt.y - 12}
                        fill={isSelected ? '#38bdf8' : '#e2e8f0'}
                        fontSize="11"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {pt.altitudeMeters}m
                      </text>

                      {/* Stage Name below */}
                      <text
                        x={pt.x}
                        y={svgHeight - padY + 16}
                        fill={isSelected ? '#38bdf8' : '#94a3b8'}
                        fontSize="10"
                        fontWeight={isSelected ? 'bold' : 'normal'}
                        textAnchor="middle"
                      >
                        {pt.title.split('->').pop()?.trim().slice(0, 10)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Stepper Timeline Buttons */}
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            boxShadow: '0 4px 10px rgba(0,0,0,0.03)'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${currentRoute.stages.length}, 1fr)`,
              gap: '0.75rem',
              overflowX: 'auto',
              paddingBottom: '0.5rem'
            }}>
              {currentRoute.stages.map((stage) => {
                const isSelected = stage.id === activeStage.id;
                const isHighAltitude = stage.altitudeMeters >= 3500;
                const isModerateAltitude = stage.altitudeMeters >= 2500 && stage.altitudeMeters < 3500;
                const badgeBg = isHighAltitude ? '#fee2e2' : isModerateAltitude ? '#fef3c7' : '#dcfce7';
                const badgeColor = isHighAltitude ? '#b91c1c' : isModerateAltitude ? '#b45309' : '#15803d';

                return (
                  <button
                    key={stage.id}
                    onClick={() => setActiveStageId(stage.id)}
                    style={{
                      background: isSelected ? '#0f172a' : '#f8fafc',
                      color: isSelected ? '#ffffff' : '#334155',
                      border: isSelected ? '2px solid #38bdf8' : '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '1rem 0.75rem',
                      cursor: 'pointer',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.35rem',
                      boxShadow: isSelected ? '0 6px 14px rgba(15, 23, 42, 0.25)' : 'none',
                      transition: 'all 0.2s',
                      minWidth: '150px'
                    }}
                  >
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: isSelected ? 'rgba(255,255,255,0.2)' : badgeBg,
                      color: isSelected ? '#38bdf8' : badgeColor,
                      padding: '0.2rem 0.6rem',
                      borderRadius: '9999px'
                    }}>
                      चरण {toNepali(stage.stageNo, String(stage.stageNo))}
                    </span>

                    <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '0.2rem', color: isSelected ? '#38bdf8' : '#0f172a' }}>
                      {stage.altitudeMeters} मी.
                    </div>

                    <div style={{ fontSize: '0.82rem', fontWeight: 600, lineHeight: 1.3, textAlign: 'center' }}>
                      {stage.title.split('->').pop()?.trim()}
                    </div>

                    <div style={{ fontSize: '0.72rem', opacity: isSelected ? 0.8 : 0.6, marginTop: '0.2rem' }}>
                      ⏱️ {stage.durationHours}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Stage Detailed Twin Card */}
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1.5px solid #0284c7',
            padding: '1.75rem',
            marginBottom: '2rem',
            boxShadow: '0 8px 20px rgba(2, 132, 199, 0.08)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: '#e0f2fe', color: '#0369a1', padding: '0.25rem 0.75rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  <MapPin size={13} /> चरण नं. {activeStage.stageNo} • वडा नं. {activeStage.wardNo}
                </div>
                <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#0f172a', fontWeight: 800 }}>
                  {activeStage.title}
                </h2>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.85rem', color: '#64748b', flexWrap: 'wrap' }}>
                  <span>उचाइ: <strong style={{ color: '#0284c7' }}>{activeStage.altitudeMeters} मिटर</strong></span>
                  <span>उचाइ फरक: <strong style={{ color: '#0f172a' }}>{activeStage.elevationGain}</strong></span>
                  <span>दूरी: <strong style={{ color: '#0f172a' }}>{activeStage.distanceKm} कि.मी.</strong></span>
                  <span>समय: <strong style={{ color: '#0f172a' }}>{activeStage.durationHours}</strong></span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  onClick={() => window.open(`/gis-map?filter=viewpoint&lat=${activeStage.lat}&lng=${activeStage.lng}`, '_blank')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.65rem 1.1rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  <Navigation size={15} /> GIS नक्सामा लोकेट गर्नुहोस्
                </button>
                <button
                  onClick={() => setShow3DModal(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: '#0f172a',
                    color: '#38bdf8',
                    border: 'none',
                    padding: '0.65rem 1.1rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  🏔️ ३D टोपोग्राफी
                </button>
              </div>
            </div>

            {/* Stage Attributes Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.25rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#0284c7', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  <Droplets size={16} /> पिउने पानीको स्रोत
                </div>
                <div style={{ fontSize: '0.88rem', color: '#1e293b', lineHeight: 1.4 }}>
                  {activeStage.waterSupply}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: activeStage.networkStatus.includes('ntc') ? '#16a34a' : '#dc2626', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  {activeStage.networkStatus.includes('ntc') ? <Wifi size={16} /> : <WifiOff size={16} />} 
                  मोबाइल नेटवर्क कभरेज
                </div>
                <div style={{ fontSize: '0.88rem', color: '#1e293b', lineHeight: 1.4 }}>
                  {activeStage.networkStatus === 'ntc_4g' ? 'NTC 4G/3G द्रुत इन्टरनेट उपलब्ध' :
                   activeStage.networkStatus === 'ntc_weak' ? 'NTC (१-२ बार, केवल फोन कल / मौसम अनुसार)' :
                   'सम्पर्कविहीन (नो नेटवर्क)'}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#7c3aed', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                  <Bed size={16} /> बास तथा आवास व्यवस्था
                </div>
                <div style={{ fontSize: '0.88rem', color: '#1e293b', lineHeight: 1.4 }}>
                  {activeStage.accommodation}
                </div>
              </div>
            </div>

            {/* Caution Banner */}
            <div style={{
              background: activeStage.altitudeMeters >= 3500 ? '#fef2f2' : activeStage.altitudeMeters >= 2500 ? '#fffbeb' : '#f0fdf4',
              borderLeft: `4px solid ${activeStage.altitudeMeters >= 3500 ? '#ef4444' : activeStage.altitudeMeters >= 2500 ? '#f59e0b' : '#22c55e'}`,
              padding: '1rem 1.25rem',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              marginBottom: '1.25rem'
            }}>
              <AlertTriangle size={20} color={activeStage.altitudeMeters >= 3500 ? '#dc2626' : activeStage.altitudeMeters >= 2500 ? '#d97706' : '#16a34a'} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: activeStage.altitudeMeters >= 3500 ? '#991b1b' : activeStage.altitudeMeters >= 2500 ? '#92400e' : '#166534', marginBottom: '0.2rem' }}>
                  {activeStage.altitudeMeters >= 3500 ? '🚨 उच्च हिमाली तथा AMS सतर्कता सल्लाह' : '💡 यात्रा सल्लाह तथा सावधानी'}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.45 }}>
                  {activeStage.caution}
                </div>
              </div>
            </div>

            {/* Highlights Chips */}
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '0.5rem' }}>यस चरणका मुख्य आकर्षणहरू:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {activeStage.highlights.map((hl, idx) => (
                  <span key={idx} style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '0.25rem 0.65rem', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Sparkles size={12} color="#0284c7" /> {hl}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {activeTab !== 'trails' && (
        <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>विवरण लोड हुँदैछ...</div>}>
          <TourismPublicSecondaryTabs
            activeTab={activeTab}
            isPanchpokhari={isPanchpokhari}
            palikaName={palikaName}
            searchTerm={searchTerm}
            destinations={destinations}
            loadingDestinations={loadingDestinations}
            packages={packages}
            loadingPackages={loadingPackages}
            hotels={hotels}
            setSelectedBooking={setSelectedBooking}
          />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* 3D TOPOGRAPHIC TERRAIN MODAL */}
      {/* ========================================================================= */}
      {show3DModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#0f172a',
            color: '#fff',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '1050px',
            maxHeight: '92vh',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.2)',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
          }}>
            <div style={{ padding: '1.25rem 1.75rem', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mountain size={20} /> {palikaName} ३D टोपोग्राफिक मोडल (Isometric Elevation Twin)
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#94a3b8' }}>
                  {isPanchpokhari
                    ? '१,२०० मी. मेलम्ची उपत्यका देखि ४,१०० मी. पाँचपोखरी कुण्ड सम्मको वास्तविक भौगोलिक उचाइ सतह। माउसले घुमाउनुहोस् (Drag to rotate)।'
                    : 'भौगोलिक उचाइ सतह तथा डिजिटल नक्सा मोडल। माउसले घुमाउनुहोस् (Drag to rotate)।'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  onClick={() => window.open('/gis-map?filter=viewpoint', '_blank')}
                  style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '0.5rem 0.9rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700 }}
                >
                  🌐 Full GIS Map
                </button>
                <button
                  onClick={() => setShow3DModal(false)}
                  style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '0.5rem', borderRadius: '8px', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, position: 'relative', minHeight: '520px' }}>
              <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>३D नक्सा लोड हुँदैछ...</div>}>
                <Terrain3DView height="520px" />
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {/* Online Booking Modal */}
      {selectedBooking && (
        <Suspense fallback={null}>
          <BookingModal
            isOpen={!!selectedBooking}
            onClose={() => setSelectedBooking(null)}
            bookingType={selectedBooking.type}
            referenceId={selectedBooking.name}
            defaultPrice={selectedBooking.price}
          />
        </Suspense>
      )}
    </div>
  );
};

export default Tourism;

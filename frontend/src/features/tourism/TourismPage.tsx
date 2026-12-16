import React, { Suspense, lazy, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { tourismApi } from '../../api/tourism';
import { 
  Mountain, 
  Home, 
  Map, 
  CalendarCheck, 
  ShoppingBag, 
  UserPlus,
  CheckCircle,
  Users
} from 'lucide-react';

const DestinationsTab = lazy(() =>
  import('./components/DestinationsTab').then((m) => ({ default: m.DestinationsTab }))
);
const HotelsTab = lazy(() =>
  import('./components/HotelsTab').then((m) => ({ default: m.HotelsTab }))
);
const PackagesTab = lazy(() =>
  import('./components/PackagesTab').then((m) => ({ default: m.PackagesTab }))
);
const ReservationsTab = lazy(() =>
  import('./components/ReservationsTab').then((m) => ({ default: m.ReservationsTab }))
);
const LocalProductsTab = lazy(() =>
  import('./components/LocalProductsTab').then((m) => ({ default: m.LocalProductsTab }))
);
const TouristLogTab = lazy(() =>
  import('./components/TouristLogTab').then((m) => ({ default: m.TouristLogTab }))
);

export const TourismPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'destinations' | 'hotels' | 'packages' | 'reservations' | 'products' | 'tourists'>('destinations');

  const { data: stats } = useQuery({
    queryKey: ['tourism-stats'],
    queryFn: () => tourismApi.getStats(),
  });

  const toNepali = (num: number | undefined, fallback: string) => {
    if (num === undefined || num === null) return fallback;
    return String(num).replace(/[0-9]/g, d => '०१२३४५६७८९'[parseInt(d)]);
  };

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header Banner */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        padding: '1.5rem',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        color: '#fff',
        borderRadius: '12px',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '2px 8px', borderRadius: '6px', backgroundColor: 'rgba(59, 130, 246, 0.25)', border: '1px solid rgba(59, 130, 246, 0.4)', fontSize: '0.72rem', fontWeight: 700, color: '#93c5fd', marginBottom: '6px' }}>
            <span>LGOA २०७४ अनुसूची ८ • पर्यटन प्रवर्द्धन, पदमार्ग तथा होमस्टे नियमन</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>
            पर्यटन, सम्पदा तथा उद्यमशीलता व्यवस्थापन प्रणाली
          </h1>
          <p style={{ margin: '0.25rem 0 0', opacity: 0.9, fontSize: '0.9rem' }}>
            पाँचपोखरी थाङपालका विश्वप्रसिद्ध तीर्थस्थल, हिमशिखर, होटल/होमस्टे तथा स्थानीय उत्पादनको एकीकृत पोर्टल
          </p>
        </div>
        <button
          onClick={() => window.open('/gis-map?filter=tourism', '_blank')}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.6rem 1.25rem', background: '#3b82f6', border: 'none', borderRadius: '8px', color: '#fff', cursor: 'pointer', fontWeight: 600,
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}
        >
          🗺️ GIS नक्सामा पर्यटकीय गन्तव्यहरू
        </button>
      </div>

      {/* Dynamic KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1rem'
      }}>
        <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>कुल पर्यटकीय गन्तव्य</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#1e293b', marginTop: '0.25rem' }}>
              {toNepali(stats?.totalDestinations, '१५')}
            </div>
          </div>
          <div style={{ background: '#f1f5f9', color: '#475569', padding: '0.75rem', borderRadius: '8px' }}><Mountain size={24} /></div>
        </div>
        <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>होटल तथा होमस्टे</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#0ea5e9', marginTop: '0.25rem' }}>
              {toNepali(stats?.totalHotels, '३२')}
            </div>
          </div>
          <div style={{ background: '#e0f2fe', color: '#0284c7', padding: '0.75rem', borderRadius: '8px' }}><Home size={24} /></div>
        </div>
        <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>बुकिङ तथा आरक्षण</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#10b981', marginTop: '0.25rem' }}>
              {toNepali(stats?.totalReservations, '३')}
            </div>
          </div>
          <div style={{ background: '#dcfce7', color: '#16a34a', padding: '0.75rem', borderRadius: '8px' }}><CheckCircle size={24} /></div>
        </div>
        <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '10px', border: '1.5px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>दर्ता पर्यटक आगमन</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f59e0b', marginTop: '0.25rem' }}>
              {toNepali(stats?.totalTourists, '८५०')}
            </div>
          </div>
          <div style={{ background: '#fef3c7', color: '#d97706', padding: '0.75rem', borderRadius: '8px' }}><Users size={24} /></div>
        </div>
      </div>

      {/* ── Ultra-Premium Segmented Tab Navigation ─────────────────── */}
      {/* Official Nepal Gov Balanced 3×2 Tab Dock */}
      <div className="gov-tab-dock gov-tab-dock--3" role="tablist" aria-label="पर्यटन व्यवस्थापन खण्डहरू">
        {[
          { id: 'destinations', label: '१. गन्तव्य तथा सम्पदा', icon: <Mountain size={16} /> },
          { id: 'hotels', label: '२. होटल तथा होमस्टे', icon: <Home size={16} /> },
          { id: 'packages', label: '३. टुर प्याकेज', icon: <Map size={16} /> },
          { id: 'reservations', label: '४. बुकिङ तथा आरक्षण', icon: <CalendarCheck size={16} /> },
          { id: 'products', label: '५. स्थानीय उत्पादन', icon: <ShoppingBag size={16} /> },
          { id: 'tourists', label: '६. पर्यटक दर्ता लग', icon: <UserPlus size={16} /> },
        ].map((tab) => {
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
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div style={{ marginTop: '0.5rem' }}>
        <Suspense fallback={null}>
          {activeTab === 'destinations' && <DestinationsTab />}
          {activeTab === 'hotels' && <HotelsTab />}
          {activeTab === 'packages' && <PackagesTab />}
          {activeTab === 'reservations' && <ReservationsTab />}
          {activeTab === 'products' && <LocalProductsTab />}
          {activeTab === 'tourists' && <TouristLogTab />}
        </Suspense>
      </div>

    </div>
  );
};

export default TourismPage;

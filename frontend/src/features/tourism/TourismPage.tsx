import React, { Suspense, lazy, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { tourismApi } from '../../api/tourism';
import { useTenant } from '../../context/TenantContext';
import {
  Mountain,
  Home,
  Map,
  CalendarCheck,
  ShoppingBag,
  UserPlus,
  CheckCircle,
  Users,
  Compass,
} from 'lucide-react';
import './tourism.css';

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
  const [activeTab, setActiveTab] = useState<
    'destinations' | 'hotels' | 'packages' | 'reservations' | 'products' | 'tourists'
  >('destinations');

  const { settings } = useTenant();
  const palikaName = settings?.palika_name || 'पाँचपोखरी थाङपाल गाउँपालिका';

  const { data: stats } = useQuery({
    queryKey: ['tourism-stats'],
    queryFn: () => tourismApi.getStats(),
  });

  const toNepali = (num: number | undefined, fallback: string) => {
    if (num === undefined || num === null) return fallback;
    return String(num).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[parseInt(d, 10)]);
  };

  return (
    <div className="gov-tourism-shell">
      {/* Official Nepal Government Header Banner */}
      <div className="gov-tourism-hero">
        <div>
          <div className="gov-tourism-kicker">
            <span className="gov-tourism-kicker-dot" />
            <span>नेपाल सरकार • स्थानीय तह • LGOA २०७४ अनुसूची ८ • पर्यटन प्रवर्द्धन तथा सम्पदा संरक्षण</span>
          </div>
          <h1 className="gov-tourism-title">
            पर्यटन, सम्पदा तथा उद्यमशीलता व्यवस्थापन प्रणाली
          </h1>
          <p className="gov-tourism-subtitle">
            {palikaName} का धार्मिक तथा पर्यटकीय गन्तव्य, हिमशिखर, होटल/होमस्टे तथा स्थानीय उत्पादनको आधिकारिक एकीकृत पोर्टल
          </p>
        </div>

        <div className="gov-tourism-hero-actions">
          <button
            type="button"
            className="gov-tourism-gis-btn"
            onClick={() => window.open('/gis-map?filter=tourism', '_blank')}
          >
            <Compass size={17} color="#DC143C" />
            <span>GIS नक्सामा पर्यटकीय गन्तव्यहरू</span>
          </button>
        </div>
      </div>

      {/* Official Nepal Gov Institutional KPI Strip */}
      <div className="gov-tourism-kpis">
        <div className="gov-tourism-kpi gov-tourism-kpi--blue">
          <div>
            <div className="gov-tourism-kpi-label">कुल धार्मिक तथा पर्यटकीय गन्तव्य</div>
            <div className="gov-tourism-kpi-value" style={{ color: '#003893' }}>
              {toNepali(stats?.totalDestinations, '०')}
            </div>
          </div>
          <div className="gov-tourism-kpi-icon" style={{ background: '#EFF6FF', color: '#003893' }}>
            <Mountain size={22} />
          </div>
        </div>

        <div className="gov-tourism-kpi gov-tourism-kpi--crimson">
          <div>
            <div className="gov-tourism-kpi-label">होटल तथा होमस्टे</div>
            <div className="gov-tourism-kpi-value" style={{ color: '#DC143C' }}>
              {toNepali(stats?.totalHotels, '०')}
            </div>
          </div>
          <div className="gov-tourism-kpi-icon" style={{ background: '#FEF2F2', color: '#DC143C' }}>
            <Home size={22} />
          </div>
        </div>

        <div className="gov-tourism-kpi gov-tourism-kpi--emerald">
          <div>
            <div className="gov-tourism-kpi-label">बुकिङ तथा आरक्षण</div>
            <div className="gov-tourism-kpi-value" style={{ color: '#059669' }}>
              {toNepali(stats?.totalReservations, '०')}
            </div>
          </div>
          <div className="gov-tourism-kpi-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
            <CheckCircle size={22} />
          </div>
        </div>

        <div className="gov-tourism-kpi gov-tourism-kpi--amber">
          <div>
            <div className="gov-tourism-kpi-label">दर्ता पर्यटक आगमन</div>
            <div className="gov-tourism-kpi-value" style={{ color: '#D97706' }}>
              {toNepali(stats?.totalTourists, '०')}
            </div>
          </div>
          <div className="gov-tourism-kpi-icon" style={{ background: '#FFFBEB', color: '#D97706' }}>
            <Users size={22} />
          </div>
        </div>
      </div>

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
      <div style={{ marginTop: '0.25rem' }}>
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

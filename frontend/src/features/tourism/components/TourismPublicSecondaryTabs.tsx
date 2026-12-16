import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Calendar,
  Clock,
  CloudSun,
  DollarSign,
  Eye,
  FileText,
  Gauge,
  Globe,
  Headphones,
  MapPin,
  Mountain,
  Navigation,
  Phone,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Users,
  Utensils,
  Video,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { tourismApi, type Destination, type Hotel, type TourPackage } from '../../../api/tourism';
import { api } from '../../../api/client';
import {
  CULTURAL_HERITAGES,
  FIVE_SACRED_LAKES,
  MOUNTAIN_WEATHER_STATIONS,
  REGISTERED_HOMESTAYS,
  SEASONAL_TREK_CALENDAR,
  type SacredLake,
} from '../../../data/panchpokhariTourismSecondaryData';

export type TourismSecondaryTabId =
  | 'lakes'
  | 'weather'
  | 'hotels'
  | 'heritage'
  | 'visitors'
  | 'destinations'
  | 'packages'
  | 'safety'
  | 'products';

export interface TourismPublicSecondaryTabsProps {
  activeTab: TourismSecondaryTabId;
  isPanchpokhari: boolean;
  palikaName: string;
  searchTerm: string;
  destinations: Destination[];
  loadingDestinations: boolean;
  packages: TourPackage[];
  loadingPackages: boolean;
  hotels: Hotel[];
  setSelectedBooking: React.Dispatch<
    React.SetStateAction<{ type: 'package' | 'hotel'; name: string; price?: string } | null>
  >;
}

const formatNpr = (val: number | undefined) => {
  if (!val) return 'रु ०';
  return `रु ${val.toLocaleString('en-IN')}`;
};

export const TourismPublicSecondaryTabs: React.FC<TourismPublicSecondaryTabsProps> = ({
  activeTab,
  isPanchpokhari,
  palikaName,
  searchTerm,
  destinations,
  loadingDestinations,
  packages,
  loadingPackages,
  hotels,
  setSelectedBooking,
}) => {
  const [selectedLakeForModal, setSelectedLakeForModal] = useState<SacredLake | null>(null);
  const [hotelWardFilter, setHotelWardFilter] = useState<number | 'all'>('all');
  const [hotelTypeFilter, setHotelTypeFilter] = useState<'all' | 'homestay' | 'hotel'>('all');
  const [visitorFyFilter, setVisitorFyFilter] = useState<string>('all');
  const [visitorTypeFilter, setVisitorTypeFilter] = useState<string>('all');

  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['public-products'],
    queryFn: () => tourismApi.getLocalProducts(),
  });

  const { data: culturalRecords = [], isLoading: loadingCultural } = useQuery({
    queryKey: ['cultural-records'],
    queryFn: async () => {
      try {
        const res = await api.get('/heritage/cultural-records');
        return Array.isArray(res) ? res : (res as any)?.data || [];
      } catch {
        return [];
      }
    },
  });

  const { data: visitorRecords = [], isLoading: loadingVisitors } = useQuery({
    queryKey: ['visitor-records', visitorFyFilter],
    queryFn: async () => {
      try {
        const url =
          visitorFyFilter && visitorFyFilter !== 'all'
            ? `/visitors?fiscalYear=${encodeURIComponent(visitorFyFilter)}`
            : '/visitors';
        const res = await api.get(url);
        return Array.isArray(res) ? res : (res as any)?.data || [];
      } catch {
        return [];
      }
    },
  });

  const allHomestays = useMemo(() => {
    const combined = isPanchpokhari ? [...REGISTERED_HOMESTAYS] : [];
    if (hotels && hotels.length > 0) {
      hotels.forEach((h) => {
        if (!combined.some((c) => c.name.toLowerCase() === h.name.toLowerCase())) {
          combined.push({
            id: h.id || `api-${Math.random()}`,
            name: h.name,
            type: (h.type === 'homestay' ? 'homestay' : 'hotel') as any,
            wardNo: h.wardNo || 1,
            village: h.wardNo ? `वडा नं. ${h.wardNo}` : palikaName,
            operatorName: h.ownerName || 'व्यवस्थापक',
            phone: h.contactNumber || '९८५१२१००००',
            roomsCount: 4,
            bedsCount: h.capacity || 10,
            ratePerPerson: h.pricePerNight ? `रु ${h.pricePerNight}` : 'रु १,२००',
            specialDishes: ['स्थानीय अर्गानिक खाना', 'सिस्नोको सुप', 'ढिँडो'],
            amenities: h.amenities || ['तातो पानी', 'WiFi'],
            rating: 4.7,
            imageUrl: h.imageUrl || 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600&q=80',
          });
        }
      });
    }
    return combined;
  }, [hotels, isPanchpokhari, palikaName]);

  const filteredHomestays = useMemo(() => {
    return allHomestays.filter((h) => {
      const matchesSearch =
        !searchTerm ||
        h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        h.village.toLowerCase().includes(searchTerm.toLowerCase()) ||
        h.operatorName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesWard = hotelWardFilter === 'all' || h.wardNo === hotelWardFilter;
      const matchesType = hotelTypeFilter === 'all' || h.type === hotelTypeFilter;
      return matchesSearch && matchesWard && matchesType;
    });
  }, [allHomestays, searchTerm, hotelWardFilter, hotelTypeFilter]);

  const filteredDestinations = destinations.filter(
    (d) =>
      !searchTerm ||
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.nameEn && d.nameEn.toLowerCase().includes(searchTerm.toLowerCase())) ||
      d.description.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const filteredPackages = packages.filter(
    (p) =>
      !searchTerm ||
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.titleEn && p.titleEn.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  const filteredProducts = products.filter(
    (pr) =>
      !searchTerm ||
      pr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pr.vendorName.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <>
      {/* TAB 2: FIVE SACRED LAKES 3D VIRTUAL EXPLORER */}
      {activeTab === 'lakes' && (
        <div>
          <div style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0369a1 100%)',
            color: '#fff',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 10px 25px -5px rgba(3, 105, 161, 0.3)',
          }}>
            <div style={{ maxWidth: '840px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(255,255,255,0.15)', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                <Waves size={15} color="#38bdf8" /> विश्वकै नवौँ उच्च स्थानको हिमताल संगम (४,१०० मिटर)
              </div>
              <h2 style={{ fontSize: '1.95rem', fontWeight: 800, margin: '0 0 0.65rem 0' }}>
                पाँचपोखरीका ५ पवित्र कुण्डहरू (Five Sacred Lakes Virtual Twin)
              </h2>
              <p style={{ fontSize: '0.95rem', lineHeight: 1.6, opacity: 0.92, margin: 0 }}>
                भैरव, सरस्वती, सूर्य, गणेश र तारा कुण्ड गरी ५ वटा प्राकृतिक कुण्डहरूको धार्मिक, ऐतिहासिक, भू-वैज्ञानिक तथा आध्यात्मिक रहस्य। प्रत्येक कुण्डको गहिराई, क्षेत्रफल, जलको रङ्ग र पौराणिक महत्व।
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            {FIVE_SACRED_LAKES.map((lake) => (
              <div
                key={lake.id}
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.04)',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{
                  height: '220px',
                  backgroundImage: `url(${lake.imageUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  position: 'relative',
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    background: 'rgba(15, 23, 42, 0.85)',
                    color: '#fff',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}>
                    🏔️ {lake.altitudeMeters} मी.
                  </div>

                  <div style={{
                    position: 'absolute',
                    bottom: '12px',
                    left: '12px',
                    background: lake.colorHex,
                    color: '#fff',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                  }}>
                    {lake.waterColor}
                  </div>
                </div>

                <div style={{ padding: '1.4rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>
                    {lake.name}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>{lake.nameEn}</div>

                  <div style={{
                    background: '#f8fafc',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.82rem',
                    color: '#1e293b',
                    marginBottom: '0.85rem',
                  }}>
                    <strong>आराध्य देव / प्रतीक:</strong> {lake.deitySignificance}
                  </div>

                  <p style={{ fontSize: '0.86rem', color: '#334155', lineHeight: 1.55, margin: '0 0 1rem', flex: 1 }}>
                    {lake.description}
                  </p>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.5rem',
                    fontSize: '0.78rem',
                    color: '#475569',
                    borderTop: '1px solid #f1f5f9',
                    paddingTop: '0.75rem',
                    marginBottom: '1rem',
                  }}>
                    <div>गहिराई: <strong style={{ color: '#0284c7' }}>{lake.depthMeters} मिटर</strong></div>
                    <div>क्षेत्रफल: <strong style={{ color: '#0f172a' }}>{lake.areaRopani} रोपनी</strong></div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => setSelectedLakeForModal(lake)}
                      style={{
                        flex: 1,
                        background: '#0284c7',
                        color: '#fff',
                        border: 'none',
                        padding: '0.65rem',
                        borderRadius: '8px',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Eye size={15} /> पौराणिक कथा र ३६०° विवरण
                    </button>
                    <button
                      onClick={() => window.open(`/gis-map?filter=viewpoint&lat=${lake.coordinates.lat}&lng=${lake.coordinates.lng}`, '_blank')}
                      style={{
                        background: '#f1f5f9',
                        color: '#0f172a',
                        border: '1px solid #cbd5e1',
                        padding: '0.65rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                      }}
                      title="GIS नक्सामा हेर्नुहोस्"
                    >
                      <Navigation size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: HIGH-ALTITUDE MOUNTAIN WEATHER & 12-MONTH TREK CALENDAR */}
      {activeTab === 'weather' && (
        <div>
          <div style={{ marginBottom: '2.5rem' }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.45rem', color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CloudSun size={24} color="#0284c7" /> प्रत्यक्ष उच्च हिमाली मौसम सेन्सर (Live Mountain Stations)
              </h2>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
                १,२०० मी. उपत्यका देखि ४,१०० मी. पाँचपोखरी बेस क्याम्प सम्मको वास्तविक समय हावापानी तथा अक्सिजन अवस्था।
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {MOUNTAIN_WEATHER_STATIONS.map((st) => (
                <div
                  key={st.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1.5px solid #cbd5e1',
                    padding: '1.5rem',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, background: '#e0f2fe', color: '#0369a1', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
                        🏔️ {st.altitudeMeters} मिटर
                      </span>
                      <h3 style={{ margin: '0.4rem 0 0', fontSize: '1.2rem', color: '#0f172a', fontWeight: 800 }}>
                        {st.name}
                      </h3>
                    </div>

                    <span style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '20px',
                      background: st.amsRiskLevel.includes('उच्च') ? '#fee2e2' : st.amsRiskLevel.includes('मध्यम') ? '#fef3c7' : '#dcfce7',
                      color: st.amsRiskLevel.includes('उच्च') ? '#b91c1c' : st.amsRiskLevel.includes('मध्यम') ? '#b45309' : '#15803d',
                    }}>
                      AMS: {st.amsRiskLevel}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: '#f8fafc', padding: '1rem', borderRadius: '12px', marginBottom: '1.25rem' }}>
                    <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#0284c7' }}>
                      {st.tempCurrent}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>{st.weatherCondition}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>तापक्रम दायरा: {st.tempRange}</div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.82rem', marginBottom: '1.25rem' }}>
                    <div style={{ background: '#f8fafc', padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Wind size={12} /> हावाको गति</div>
                      <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{st.windSpeed}</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Thermometer size={12} /> विन्ड चिल</div>
                      <div style={{ fontWeight: 700, color: '#0284c7', marginTop: '0.2rem' }}>{st.windChill}</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Gauge size={12} /> हावाको चाप</div>
                      <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{st.barometricPressure}</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ color: '#64748b', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Activity size={12} /> अक्सिजन स्तर</div>
                      <div style={{ fontWeight: 700, color: '#16a34a', marginTop: '0.2rem' }}>{st.oxygenLevel}</div>
                    </div>
                  </div>

                  <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '0.75rem', borderRadius: '8px', fontSize: '0.8rem', color: '#92400e', marginTop: 'auto' }}>
                    <strong>💡 पोसाक सिफारिस:</strong> {st.clothingAdvice}
                  </div>

                  <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.75rem', textAlign: 'right' }}>
                    अद्यावधिक: {st.updatedAt}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 10px rgba(0,0,0,0.03)' }}>
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.35rem', color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Calendar size={22} color="#0284c7" /> १२ महिने पदयात्रा उपयुक्तता क्यालेन्डर (Seasonal Trekking Matrix)
              </h2>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                कुन महिनामा पाँचपोखरी वा आमा याङ्ग्री जान सबैभन्दा उत्तम हुन्छ? महिना अनुसार मौसम, हिउँ र सावधानी विवरण।
              </p>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', minWidth: '700px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>महिना</th>
                    <th style={{ padding: '0.75rem 1rem' }}>ऋतु</th>
                    <th style={{ padding: '0.75rem 1rem' }}>उपयुक्तता</th>
                    <th style={{ padding: '0.75rem 1rem' }}>तापक्रम</th>
                    <th style={{ padding: '0.75rem 1rem' }}>मुख्य आकर्षणहरू</th>
                    <th style={{ padding: '0.75rem 1rem' }}>सतर्कता</th>
                  </tr>
                </thead>
                <tbody>
                  {SEASONAL_TREK_CALENDAR.map((m, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#0f172a' }}>
                        {m.nepaliMonth}
                        <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 400 }}>{m.englishMonth}</div>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>{m.seasonName}</td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          background: m.statusBadge.includes('सर्वोत्कृष्ट') ? '#dcfce7' : m.statusBadge.includes('उत्कृष्ट') ? '#e0f2fe' : m.statusBadge.includes('वर्षा') ? '#fee2e2' : '#fef3c7',
                          color: m.statusBadge.includes('सर्वोत्कृष्ट') ? '#15803d' : m.statusBadge.includes('उत्कृष्ट') ? '#0369a1' : m.statusBadge.includes('वर्षा') ? '#b91c1c' : '#b45309',
                        }}>
                          {m.statusBadge}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#0f172a', fontWeight: 600 }}>{m.temperature}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#334155', maxWidth: '280px' }}>{m.highlights}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#64748b', fontSize: '0.8rem' }}>{m.precautions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REGISTERED HOMESTAYS & LODGES DIRECTORY */}
      {activeTab === 'hotels' && (
        <div>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569' }}>वडा अनुसार फिल्टर:</span>
              {[
                { label: 'सबै वडा', val: 'all' as const },
                { label: 'वडा १ (तार्केघ्याङ)', val: 1 },
                { label: 'वडा २ (याङ्ग्री)', val: 2 },
                { label: 'वडा ३ (भोताङ/छिमिटि)', val: 3 },
                { label: 'वडा ४ (मानेखर्क)', val: 4 },
                { label: 'वडा ५ (गुन्सा)', val: 5 },
                { label: 'वडा ६ (तिपेनी)', val: 6 },
              ].map((w) => (
                <button
                  key={String(w.val)}
                  onClick={() => setHotelWardFilter(w.val)}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: hotelWardFilter === w.val ? '#0284c7' : '#cbd5e1',
                    background: hotelWardFilter === w.val ? '#0284c7' : '#f8fafc',
                    color: hotelWardFilter === w.val ? '#fff' : '#475569',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                onClick={() => setHotelTypeFilter('all')}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: hotelTypeFilter === 'all' ? '#0f172a' : '#fff',
                  color: hotelTypeFilter === 'all' ? '#fff' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                सबै प्रकार ({allHomestays.length})
              </button>
              <button
                onClick={() => setHotelTypeFilter('homestay')}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: hotelTypeFilter === 'homestay' ? '#16a34a' : '#fff',
                  color: hotelTypeFilter === 'homestay' ? '#fff' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                सामुदायिक होमस्टे
              </button>
              <button
                onClick={() => setHotelTypeFilter('hotel')}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: hotelTypeFilter === 'hotel' ? '#0284c7' : '#fff',
                  color: hotelTypeFilter === 'hotel' ? '#fff' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                होटल तथा लज
              </button>
            </div>
          </div>

          {filteredHomestays.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>कुनै आवास फेला परेन।</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {filteredHomestays.map((h) => (
                <div key={h.id} style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: '200px', backgroundImage: `url(${h.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
                    <span style={{ position: 'absolute', top: '10px', right: '10px', background: h.type === 'homestay' ? '#16a34a' : '#0284c7', color: '#fff', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                      {h.type === 'homestay' ? '🏡 सामुदायिक होमस्टे' : '🏨 लज / रिसोर्ट'}
                    </span>
                    <span style={{ position: 'absolute', bottom: '10px', left: '10px', background: 'rgba(15, 23, 42, 0.85)', color: '#fff', padding: '0.2rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                      वडा नं. {h.wardNo} • {h.village}
                    </span>
                  </div>

                  <div style={{ padding: '1.35rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                      <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.15rem', fontWeight: 800 }}>{h.name}</h3>
                      <span style={{ color: '#eab308', fontWeight: 800, fontSize: '0.85rem' }}>★ {h.rating}</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: '#64748b', fontSize: '0.84rem', marginBottom: '0.85rem' }}>
                      <div>सञ्चालक: <strong style={{ color: '#0f172a' }}>{h.operatorName}</strong></div>
                      <div>क्षमता: <strong>{h.roomsCount} कोठा / {h.bedsCount} बेड</strong></div>
                      <div style={{ color: '#0284c7', fontWeight: 700 }}>शुल्क: {h.ratePerPerson}</div>
                    </div>

                    {h.specialDishes && (
                      <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #f1f5f9', marginBottom: '0.85rem' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.35rem' }}>
                          <Utensils size={13} color="#16a34a" /> स्थानीय मौलिक परिकारहरू:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                          {h.specialDishes.map((dish, i) => (
                            <span key={i} style={{ fontSize: '0.72rem', background: '#ffffff', border: '1px solid #e2e8f0', padding: '0.15rem 0.45rem', borderRadius: '4px', color: '#334155' }}>
                              {dish}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div style={{ marginTop: 'auto', display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => window.open(`tel:${h.phone}`)}
                        style={{
                          flex: 1,
                          background: '#ecfdf5',
                          color: '#065f46',
                          border: '1px solid #a7f3d0',
                          padding: '0.65rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        <Phone size={14} /> फोन कल ({h.phone})
                      </button>

                      <button
                        onClick={() => setSelectedBooking({ type: 'hotel', name: h.name, price: h.ratePerPerson })}
                        style={{
                          background: '#0284c7',
                          color: '#fff',
                          border: 'none',
                          padding: '0.65rem 1rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                        }}
                      >
                        बुकिङ
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: HYOLMO CULTURE & HERITAGE */}
      {activeTab === 'heritage' && (
        <div>
          <div style={{
            background: 'linear-gradient(135deg, #4c0519 0%, #881337 50%, #9f1239 100%)',
            color: '#fff',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 10px 25px -5px rgba(136, 19, 55, 0.25)',
          }}>
            <div style={{ maxWidth: '800px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(255,255,255,0.15)', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                <Sparkles size={14} color="#fecdd3" /> {isPanchpokhari ? 'पवित्र ह्योल्मो बेयुल (Beyul Hyolmo Heritage)' : `${palikaName} — सांस्कृतिक सम्पदा अभिलेख`}
              </div>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.65rem 0' }}>
                {isPanchpokhari ? 'ह्योल्मो संस्कृति, ऐतिहासिक गुम्बा तथा आध्यात्मिक तीर्थस्थलहरू' : `${palikaName}को स्थानीय संस्कृति, मठ-मन्दिर तथा ऐतिहासिक सम्पदा`}
              </h2>
              <p style={{ fontSize: '0.95rem', lineHeight: 1.6, opacity: 0.92, margin: 0 }}>
                {isPanchpokhari
                  ? 'आठौँ शताब्दीमा गुरु पद्मसंभवले साधना गर्नुभएको पवित्र बेयुल (रहस्यमयी उपत्यका), सयौँ वर्ष पुराना काष्ठकलायुक्त बौद्ध गुम्बा, कुलदेवी आमा याङ्ग्री र पाँचपोखरीको अलौकिक आध्यात्मिक संगम।'
                  : `${palikaName}भित्रका ऐतिहासिक धार्मिक, सांस्कृतिक सम्पदा तथा अमूर्त लोकपरम्पराहरूको डिजिटल अभिलेख।`}
              </p>
            </div>
          </div>

          {isPanchpokhari && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
              {CULTURAL_HERITAGES.map((her) => (
                <div key={her.id} style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                }}>
                  <div style={{
                    height: '210px',
                    backgroundImage: `url(${her.imageUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    position: 'relative',
                  }}>
                    <span style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(15, 23, 42, 0.85)', color: '#fff', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                      🏔️ {her.altitude}
                    </span>
                    <span style={{ position: 'absolute', bottom: '12px', left: '12px', background: '#9f1239', color: '#fff', padding: '0.25rem 0.7rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700 }}>
                      वडा नं. {her.wardNo} • {her.type}
                    </span>
                  </div>

                  <div style={{ padding: '1.35rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.2rem', color: '#0f172a', fontWeight: 800 }}>
                      {her.title}
                    </h3>
                    <p style={{ fontSize: '0.88rem', lineHeight: 1.55, color: '#334155', margin: '0 0 1rem 0', flex: 1 }}>
                      {her.description}
                    </p>

                    <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '8px', padding: '0.65rem 0.85rem', fontSize: '0.82rem', color: '#881337', marginBottom: '1rem' }}>
                      <strong>🎉 मुख्य पर्व/मेला:</strong> {her.festival}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {her.tags.map((tg, i) => (
                        <span key={i} style={{ fontSize: '0.75rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#475569', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                          #{tg}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '2.5rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
                  अमूर्त सांस्कृतिक सम्पदा, मौखिक इतिहास तथा पर्व अभिलेख (Cultural Records Twin)
                </h3>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: '#64748b' }}>
                  पालिकाका रैथाने धामीझाँक्री, लामा गुरु, कलाकार तथा इतिहासकारहरूसँग लिइएका प्रमाणित अन्तर्वार्ता तथा श्रव्य-दृश्य अभिलेख
                </p>
              </div>
              <span style={{ background: '#f1f5f9', color: '#475569', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.82rem', fontWeight: 700 }}>
                कुल अभिलेख: {culturalRecords.length} वटा
              </span>
            </div>

            {loadingCultural ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>सांस्कृतिक अभिलेख लोड हुँदैछ...</div>
            ) : culturalRecords.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', background: '#f8fafc', borderRadius: '12px', color: '#64748b' }}>अभिलेख फेला परेन।</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
                {culturalRecords.map((cr: any) => (
                  <div key={cr.id} style={{
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '1.35rem',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                    transition: 'transform 0.15s ease',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                      <span style={{ fontSize: '0.72rem', background: '#e0e7ff', color: '#3730a3', padding: '0.25rem 0.55rem', borderRadius: '4px', fontWeight: 700 }}>
                        {cr.recordId || 'CUL'}
                      </span>
                      <span style={{
                        fontSize: '0.72rem',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '12px',
                        fontWeight: 700,
                        background: cr.verificationStatus === 'Published' ? '#dcfce7' : cr.verificationStatus === 'Verified' ? '#e0f2fe' : '#fef3c7',
                        color: cr.verificationStatus === 'Published' ? '#166534' : cr.verificationStatus === 'Verified' ? '#0369a1' : '#92400e',
                      }}>
                        {cr.verificationStatus === 'Published' ? '✓ प्रकाशित' : cr.verificationStatus === 'Verified' ? '✓ प्रमाणित' : 'मस्यौदा'}
                      </span>
                    </div>

                    <h4 style={{ margin: '0 0 0.45rem 0', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                      {cr.title}
                    </h4>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>
                      <MapPin size={14} color="#0284c7" />
                      <span>{cr.location || palikaName}</span>
                    </div>

                    <p style={{ fontSize: '0.85rem', lineHeight: 1.55, color: '#334155', margin: '0 0 1rem 0', flex: 1 }}>
                      {cr.description}
                    </p>

                    <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '0.65rem 0.8rem', fontSize: '0.8rem', color: '#475569', marginBottom: '0.85rem' }}>
                      {cr.intervieweeName && (
                        <div style={{ marginBottom: '0.2rem' }}>
                          <strong>अन्तर्वार्तादाता:</strong> {cr.intervieweeName}
                        </div>
                      )}
                      {cr.interviewerName && (
                        <div>
                          <strong>सङ्कलनकर्ता:</strong> {cr.interviewerName}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', alignItems: 'center' }}>
                      {cr.audioUrl && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', background: '#ecfdf5', color: '#065f46', padding: '0.25rem 0.55rem', borderRadius: '6px', fontWeight: 600 }}>
                          <Headphones size={13} /> अडियो
                        </span>
                      )}
                      {cr.videoUrl && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', background: '#eff6ff', color: '#1d4ed8', padding: '0.25rem 0.55rem', borderRadius: '6px', fontWeight: 600 }}>
                          <Video size={13} /> भिडियो
                        </span>
                      )}
                      {cr.transcriptUrl && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', background: '#fdf4ff', color: '#86198f', padding: '0.25rem 0.55rem', borderRadius: '6px', fontWeight: 600 }}>
                          <FileText size={13} /> टिपोट
                        </span>
                      )}
                      <span style={{ marginLeft: 'auto', fontSize: '0.72rem', background: '#f1f5f9', color: '#475569', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                        {cr.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: DESTINATIONS */}
      {activeTab === 'destinations' && (
        <div>
          {loadingDestinations ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>गन्तव्यहरू लोड हुँदैछ...</div>
          ) : filteredDestinations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>कुनै पर्यटकीय गन्तव्य फेला परेन।</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {filteredDestinations.map((dest) => (
                <div key={dest.id} style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                  <div style={{ height: '210px', backgroundImage: `url(${dest.imageUrl || 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=500&q=80'})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: '10px', right: '10px', background: 'rgba(15, 23, 42, 0.85)', color: '#fff', padding: '0.25rem 0.7rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                      ⛰️ {dest.altitudeMeters} मिटर
                    </div>
                    {dest.wardNo && (
                      <div style={{ position: 'absolute', bottom: '10px', left: '10px', background: '#0284c7', color: '#fff', padding: '0.25rem 0.65rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                        वडा नं. {dest.wardNo}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: '1.35rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>{dest.name}</h3>
                    {dest.nameEn && <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>{dest.nameEn}</div>}
                    <p style={{ fontSize: '0.88rem', lineHeight: 1.55, color: '#334155', flex: 1, margin: '0 0 1rem 0' }}>
                      {dest.description}
                    </p>

                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.82rem', color: '#64748b' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Calendar size={13} color="#0284c7" />
                        <span>उत्कृष्ट मौसम: <strong>{dest.bestSeason}</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Clock size={13} color="#0284c7" />
                        <span>समय: <strong>{dest.trekDuration}</strong></span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: TOUR PACKAGES */}
      {activeTab === 'packages' && (
        <div>
          {loadingPackages ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>प्याकेजहरू लोड हुँदैछ...</div>
          ) : filteredPackages.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>कुनै ट्रेकिङ प्याकेज फेला परेन।</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {filteredPackages.map((pkg) => (
                <div key={pkg.id} style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                  <div style={{ height: '200px', backgroundImage: `url(${pkg.imageUrl || 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=500&q=80'})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: '10px', right: '10px', background: '#0284c7', color: '#fff', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
                      ⏱️ {pkg.durationDays} दिन
                    </div>
                  </div>
                  <div style={{ padding: '1.35rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>{pkg.title}</h3>
                    <p style={{ fontSize: '0.88rem', lineHeight: 1.55, color: '#334155', margin: '0 0 1rem 0', flex: 1 }}>{pkg.description}</p>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0284c7', marginBottom: '1rem' }}>रु {pkg.costPerPerson} / व्यक्ति</div>
                    <button
                      onClick={() => setSelectedBooking({ type: 'package', name: pkg.title, price: pkg.costPerPerson })}
                      style={{ width: '100%', background: '#0284c7', color: '#fff', border: 'none', padding: '0.7rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem' }}
                    >
                      प्याकेज बुकिङ गर्नुहोस्
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 8: TREKKER SAFETY & AMS PROTOCOL */}
      {activeTab === 'safety' && (
        <div>
          <div style={{
            background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #4338ca 100%)',
            color: '#fff',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 10px 25px -5px rgba(49, 46, 129, 0.3)',
          }}>
            <div style={{ maxWidth: '820px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(255,255,255,0.15)', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                <ShieldAlert size={15} color="#c7d2fe" /> उच्च उचाइ स्वास्थ्य तथा आपतकालीन सुरक्षा प्रोटोकल
              </div>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.65rem 0' }}>
                लेक लाग्ने (Acute Mountain Sickness) सचेतना तथा उद्धार प्रणाली
              </h2>
              <p style={{ fontSize: '0.95rem', lineHeight: 1.6, opacity: 0.92, margin: 0 }}>
                पाँचपोखरी (४,१०० मी.) तथा आमा याङ्ग्री (३,७७१ मी.) पदयात्रामा ३,००० मिटरभन्दा माथिको उचाइमा शरीरलाई अनुकूलन (Acclimatization) गराउनु अनिवार्य छ। लक्षण देखिएमा तुरुन्त प्राथमिक उपचार र तल झर्ने निर्णय गर्नुहोस्।
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #86efac', padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem', color: '#166534', fontWeight: 700 }}>१. सामान्य लक्षण (Mild AMS)</h4>
              <ul style={{ margin: '0 0 0.75rem', paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#334155' }}>
                <li>हल्का टाउको दुख्ने, थकान महसुस हुने, भोक नलाग्ने।</li>
              </ul>
              <div style={{ background: '#f0fdf4', padding: '0.5rem', borderRadius: '6px', fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>
                ✓ ४ लिटर मनतातो पानी पिउने, थप उकालो नचढ्ने।
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #fde047', padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem', color: '#854d0e', fontWeight: 700 }}>२. मध्यम लक्षण (Moderate AMS)</h4>
              <ul style={{ margin: '0 0 0.75rem', paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#334155' }}>
                <li>कडा टाउको दुखाइ, वाकवाकी, सास फेर्न गाह्रो।</li>
              </ul>
              <div style={{ background: '#fefce8', padding: '0.5rem', borderRadius: '6px', fontSize: '0.8rem', color: '#a16207', fontWeight: 600 }}>
                ⚠️ तुरुन्त ५०० मिटर तल (देउराली वा नोस्यामपाटी) ओर्लिने।
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1.5px solid #fca5a5', padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem', color: '#991b1b', fontWeight: 700 }}>३. गम्भीर जोखिम (Severe HAPE/HACE)</h4>
              <ul style={{ margin: '0 0 0.75rem', paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#334155' }}>
                <li>हिँड्न नसक्ने, बेहोस हुने, ओठ नीलो हुने।</li>
              </ul>
              <div style={{ background: '#fef2f2', padding: '0.5rem', borderRadius: '6px', fontSize: '0.8rem', color: '#b91c1c', fontWeight: 700 }}>
                🚨 तत्काल अक्सिजन दिने, तुरुन्त हेलिकप्टर उद्धार बोलाउने।
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: LOCAL PRODUCTS */}
      {activeTab === 'products' && (
        <div>
          {loadingProducts ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>उत्पादनहरू लोड हुँदैछ...</div>
          ) : filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>कुनै स्थानीय उत्पादन फेला परेन।</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
              {filteredProducts.map((prod) => (
                <div key={prod.id} style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                  <div style={{ height: '180px', backgroundImage: `url(${prod.imageUrl || 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&q=80'})`, backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' }}>
                    <span style={{ position: 'absolute', top: '10px', left: '10px', background: 'rgba(15, 23, 42, 0.85)', color: '#fff', padding: '0.25rem 0.65rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                      {prod.category}
                    </span>
                  </div>
                  <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ margin: '0 0 0.25rem 0', color: '#0f172a', fontSize: '1.15rem', fontWeight: 800 }}>{prod.name}</h3>
                    <div style={{ color: '#0284c7', fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.75rem' }}>रु {prod.price || '—'}</div>
                    <div style={{ fontSize: '0.85rem', color: '#475569', background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', flex: 1 }}>
                      <div>उत्पादक: <strong>{prod.vendorName}</strong></div>
                      {prod.wardNo && <div>वडा नं. {prod.wardNo}</div>}
                    </div>
                    <button
                      onClick={() => (prod.contactNumber ? window.open(`tel:${prod.contactNumber}`) : toast(`सम्पर्क: ${prod.vendorName}`, { icon: '📞' }))}
                      style={{ width: '100%', marginTop: '1rem', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: '0.65rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem' }}
                    >
                      <Phone size={14} style={{ display: 'inline', marginRight: '4px' }} /> अर्डर सोधपुछ ({prod.contactNumber || 'सम्पर्क'})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 10: VISITOR & TOURIST RECORDS DIGITAL TWIN */}
      {activeTab === 'visitors' && (
        <div>
          <div style={{
            background: 'linear-gradient(135deg, #0c4a6e 0%, #0369a1 50%, #0284c7 100%)',
            color: '#fff',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 10px 25px -5px rgba(3, 105, 161, 0.25)',
          }}>
            <div style={{ maxWidth: '850px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', background: 'rgba(255,255,255,0.18)', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                <Users size={14} color="#bae6fd" /> पर्यटक तथा आगन्तुक डिजिटल ट्विन (Visitor Analytics Twin)
              </div>
              <h2 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.65rem 0' }}>
                आगन्तुक तथा पर्यटक अभिलेख व्यवस्थापन प्रणाली
              </h2>
              <p style={{ fontSize: '0.95rem', lineHeight: 1.6, opacity: 0.94, margin: 0 }}>
                पञ्चपोखरी, आमा याङ्ग्री, ड्रयागन फल्स तथा ह्योल्मो सांस्कृतिक मार्गमा भ्रमण गर्ने स्वदेशी तथा विदेशी पर्यटकहरूको मासिक लगत, बसाई अवधि, राजस्व संकलन तथा गन्तव्य विश्लेषण।
              </p>
            </div>
          </div>

          {(() => {
            const filtered = visitorRecords.filter((v: any) => {
              if (visitorTypeFilter !== 'all' && v.visitorType !== visitorTypeFilter) return false;
              if (searchTerm && searchTerm.trim()) {
                const term = searchTerm.toLowerCase();
                const dest = (v.destination || '').toLowerCase();
                const nat = (v.nationality || '').toLowerCase();
                const notes = (v.notes || '').toLowerCase();
                if (!dest.includes(term) && !nat.includes(term) && !notes.includes(term)) return false;
              }
              return true;
            });

            const totalVisitors = filtered.reduce((acc: number, cur: any) => acc + (cur.count || 0), 0);
            const domesticVisitors = filtered.filter((v: any) => v.visitorType === 'domestic').reduce((acc: number, cur: any) => acc + (cur.count || 0), 0);
            const intlVisitors = filtered.filter((v: any) => v.visitorType === 'international').reduce((acc: number, cur: any) => acc + (cur.count || 0), 0);
            const totalRevenue = filtered.reduce((acc: number, cur: any) => acc + (parseFloat(cur.revenueNPR) || 0), 0);

            return (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                  <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.35rem', boxShadow: '0 2px 4px rgba(0,0,0,0.03)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: 600 }}>कुल पर्यटक संख्या</span>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                        <Users size={20} />
                      </div>
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
                      {totalVisitors.toLocaleString()} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#64748b' }}>जना</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                      आर्थिक वर्ष {visitorFyFilter === 'all' ? 'समग्र' : visitorFyFilter} लगत
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.35rem', boxShadow: '0 2px 4px rgba(0,0,0,0.03)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: 600 }}>आन्तरिक पर्यटक (स्वदेशी)</span>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
                        <Mountain size={20} />
                      </div>
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#059669', marginBottom: '0.25rem' }}>
                      {domesticVisitors.toLocaleString()} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#64748b' }}>जना</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      कुल पर्यटकको {totalVisitors > 0 ? Math.round((domesticVisitors / totalVisitors) * 100) : 0}% हिस्सा
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.35rem', boxShadow: '0 2px 4px rgba(0,0,0,0.03)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: 600 }}>अन्तर्राष्ट्रिय पर्यटक (विदेशी)</span>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#faf5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed' }}>
                        <Globe size={20} />
                      </div>
                    </div>
                    <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#7c3aed', marginBottom: '0.25rem' }}>
                      {intlVisitors.toLocaleString()} <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#64748b' }}>जना</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      कुल पर्यटकको {totalVisitors > 0 ? Math.round((intlVisitors / totalVisitors) * 100) : 0}% हिस्सा
                    </div>
                  </div>

                  <div style={{ background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '1.35rem', boxShadow: '0 2px 4px rgba(0,0,0,0.03)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: 600 }}>कुल संकलित पर्यटन राजस्व</span>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706' }}>
                        <DollarSign size={20} />
                      </div>
                    </div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#d97706', marginBottom: '0.25rem' }}>
                      {formatNpr(totalRevenue)}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>
                      प्रवेश शुल्क, गाइड दस्तुर तथा पदमार्ग सेवा शुल्क
                    </div>
                  </div>
                </div>

                <div style={{
                  background: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '1.5rem',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>आर्थिक वर्ष:</label>
                      <select
                        value={visitorFyFilter}
                        onChange={(e) => setVisitorFyFilter(e.target.value)}
                        style={{
                          padding: '0.45rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          color: '#0f172a',
                          background: '#f8fafc',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="all">सबै आर्थिक वर्ष</option>
                        <option value="२०८१/०८२">२०८१/०८२</option>
                        <option value="२०८०/०८१">२०८०/०८१</option>
                      </select>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>पर्यटक प्रकार:</label>
                      <select
                        value={visitorTypeFilter}
                        onChange={(e) => setVisitorTypeFilter(e.target.value)}
                        style={{
                          padding: '0.45rem 0.85rem',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          color: '#0f172a',
                          background: '#f8fafc',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="all">सबै (आन्तरिक र विदेशी)</option>
                        <option value="domestic">आन्तरिक (Domestic)</option>
                        <option value="international">अन्तर्राष्ट्रिय (International)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                    नतिजा: <strong>{filtered.length}</strong> वटा मासिक रेकर्ड
                  </div>
                </div>

                <div style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                }}>
                  <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                      मासिक पर्यटक अभिलेख तथा राजस्व विवरण (Monthly Records Registry)
                    </h3>
                  </div>

                  {loadingVisitors ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>पर्यटक तथ्याङ्क लोड हुँदैछ...</div>
                  ) : filtered.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>कुनै अभिलेख फेला परेन।</div>
                  ) : (
                    <div className="dt-responsive-table-wrapper" style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 700 }}>
                            <th style={{ padding: '0.85rem 1rem' }}>आ.व.</th>
                            <th style={{ padding: '0.85rem 1rem' }}>महिना</th>
                            <th style={{ padding: '0.85rem 1rem' }}>प्रकार</th>
                            <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>आगन्तुक संख्या</th>
                            <th style={{ padding: '0.85rem 1rem' }}>प्रमुख गन्तव्य</th>
                            <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>राजस्व रु.</th>
                            <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>बसाई (दिन)</th>
                            <th style={{ padding: '0.85rem 1rem' }}>राष्ट्रियता</th>
                            <th style={{ padding: '0.85rem 1rem' }}>कैफियत / उद्देश्य</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((item: any) => {
                            const monthNames: Record<number, string> = {
                              1: 'वैशाख', 2: 'जेठ', 3: 'असार', 4: 'साउन',
                              5: 'भाद्र', 6: 'असोज', 7: 'कात्तिक', 8: 'मंसिर',
                              9: 'पुस', 10: 'माघ', 11: 'फागुन', 12: 'चैत',
                            };
                            const isDomestic = item.visitorType === 'domestic';

                            return (
                              <tr
                                key={item.id}
                                style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s ease' }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
                              >
                                <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: '#0f172a' }}>{item.fiscalYear}</td>
                                <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: '#334155' }}>
                                  {monthNames[item.month] || item.month || '-'}
                                </td>
                                <td style={{ padding: '0.85rem 1rem' }}>
                                  <span style={{
                                    display: 'inline-block',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    padding: '0.2rem 0.6rem',
                                    borderRadius: '12px',
                                    background: isDomestic ? '#dcfce7' : '#f3e8ff',
                                    color: isDomestic ? '#166534' : '#6b21a8',
                                  }}>
                                    {isDomestic ? 'नेपाली (आन्तरिक)' : 'विदेशी (पर्यटक)'}
                                  </span>
                                </td>
                                <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                                  {(item.count || 0).toLocaleString()}
                                </td>
                                <td style={{ padding: '0.85rem 1rem', color: '#1e293b', fontWeight: 600 }}>
                                  {item.destination || '-'}
                                </td>
                                <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 700, color: '#059669' }}>
                                  {formatNpr(item.revenueNPR)}
                                </td>
                                <td style={{ padding: '0.85rem 1rem', textAlign: 'center', color: '#64748b' }}>
                                  {item.averageStayDays ? `${item.averageStayDays} दिन` : '-'}
                                </td>
                                <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>
                                  {item.nationality || 'नेपाली'}
                                </td>
                                <td style={{ padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#64748b', maxWidth: '240px' }}>
                                  {item.notes || '-'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* SACRED LAKE DETAIL MODAL */}
      {selectedLakeForModal && (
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
          padding: '1rem',
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '750px',
            maxHeight: '92vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          }}>
            <div style={{
              height: '240px',
              backgroundImage: `url(${selectedLakeForModal.imageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              position: 'relative',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              color: '#fff',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ background: 'rgba(0,0,0,0.6)', padding: '0.3rem 0.75rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
                  🏔️ उचाइ: {selectedLakeForModal.altitudeMeters} मिटर
                </span>
                <button
                  onClick={() => setSelectedLakeForModal(null)}
                  style={{ background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={18} />
                </button>
              </div>

              <div>
                <span style={{ background: selectedLakeForModal.colorHex, padding: '0.25rem 0.65rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700 }}>
                  {selectedLakeForModal.waterColor}
                </span>
                <h2 style={{ margin: '0.4rem 0 0', fontSize: '1.75rem', fontWeight: 800, textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                  {selectedLakeForModal.name}
                </h2>
              </div>
            </div>

            <div style={{ padding: '1.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>गहिराई</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0284c7' }}>{selectedLakeForModal.depthMeters} मी.</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>क्षेत्रफल</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>{selectedLakeForModal.areaRopani} रोपनी</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>धार्मिक महत्व</div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#16a34a', marginTop: '0.2rem' }}>{selectedLakeForModal.deitySignificance.slice(0, 15)}...</div>
                </div>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: '0 0 0.35rem', color: '#0f172a', fontWeight: 800 }}>📖 कुण्डको परिचय तथा स्वरूप:</h4>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155', lineHeight: 1.6 }}>{selectedLakeForModal.description}</p>
              </div>

              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', padding: '1rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
                <h4 style={{ margin: '0 0 0.35rem', color: '#0369a1', fontWeight: 800 }}>✨ पौराणिक किंवदन्ती तथा आध्यात्मिक कथा:</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#1e293b', lineHeight: 1.55 }}>{selectedLakeForModal.mythology}</p>
              </div>

              <div style={{ background: '#fefce8', border: '1px solid #fef08a', padding: '1rem', borderRadius: '10px', marginBottom: '1.5rem' }}>
                <h4 style={{ margin: '0 0 0.35rem', color: '#854d0e', fontWeight: 800 }}>🙏 पूजाअर्चना विधि तथा धार्मिक आचारसंहिता:</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#713f12', lineHeight: 1.55 }}>{selectedLakeForModal.rituals}</p>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => window.open(`/gis-map?filter=viewpoint&lat=${selectedLakeForModal.coordinates.lat}&lng=${selectedLakeForModal.coordinates.lng}`, '_blank')}
                  style={{ flex: 1, background: '#0284c7', color: '#fff', border: 'none', padding: '0.75rem', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                >
                  🌐 GIS डिजिटल नक्सामा हेर्नुहोस्
                </button>
                <button
                  onClick={() => setSelectedLakeForModal(null)}
                  style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '0.75rem 1.5rem', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
                >
                  बन्द गर्नुहोस्
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

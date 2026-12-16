import React, { useState } from 'react';
import { MapPin, Phone, AlertTriangle, Compass, Navigation } from 'lucide-react';
import { PalikaMap } from '../../../components/maps/PalikaMap';
import { SACRED_LAKES_DATA, PANCHPOKHARI_TRAIL_HOTELS, PANCHPOKHARI_WAYPOINTS } from '../../../data/panchpokhariTrailData';
import { AMA_YANGRI_WAYPOINTS, AMA_YANGRI_HOTELS } from '../../../data/amaYangriTrailData';
import { isPanchpokhariTenant } from '../../../api/client';
import { useTenant } from '../../../context/TenantContext';
import { toTelHref } from '../../../utils/nepaliDigits';

export const CitizenPwaTrekkingTab: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const [trekSelectedLocation, setTrekSelectedLocation] = useState<{ lat: number; lng: number; name?: string } | undefined>(undefined);
  const [trekLiveGps, setTrekLiveGps] = useState<{ lat: number; lng: number; altitude?: number } | null>(null);
  const [trekGpsStatus, setTrekGpsStatus] = useState<string>('');
  const [activeTrekRoute, setActiveTrekRoute] = useState<'panchpokhari' | 'ama_yangri'>('panchpokhari');

  const handleTrackLiveLocation = () => {
    if (!navigator.geolocation) {
      setTrekGpsStatus('यो फोनमा GPS सुविधा उपलब्ध छैन।');
      return;
    }
    setTrekGpsStatus('GPS स्थान खोजी हुँदैछ...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          altitude: pos.coords.altitude ? Math.round(pos.coords.altitude) : undefined,
        };
        setTrekLiveGps(coords);
        setTrekSelectedLocation({
          lat: coords.lat,
          lng: coords.lng,
          name: 'मेरो हालको प्रत्यक्ष GPS स्थान',
        });
        setTrekGpsStatus(`📍 GPS प्राप्त भयो (${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E)`);
      },
      (err) => {
        setTrekGpsStatus('GPS प्राप्त हुन सकेन: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Segmented Multi-Route Selector: Panchpokhari vs Ama Yangri */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.4rem',
              backgroundColor: '#ffffff',
              padding: '0.4rem',
              borderRadius: '14px',
              border: '1.5px solid #e2e8f0',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTrekRoute('panchpokhari');
                setTrekSelectedLocation({
                  lat: 28.04185,
                  lng: 85.71747,
                  name: 'पाँचपोखरी ५ पवित्र कुण्डहरू (४,१३५m)',
                });
              }}
              style={{
                padding: '0.65rem 0.5rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: activeTrekRoute === 'panchpokhari' ? '#065f46' : 'transparent',
                color: activeTrekRoute === 'panchpokhari' ? '#ffffff' : '#475569',
                fontWeight: 800,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                boxShadow: activeTrekRoute === 'panchpokhari' ? '0 4px 12px rgba(6,95,70,0.3)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <span>🏔️ १. पाँचपोखरी (४,१३५m)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTrekRoute('ama_yangri');
                setTrekSelectedLocation({
                  lat: 28.01425,
                  lng: 85.56929,
                  name: 'आमायाङ्ग्री पिक चुचुरो तथा कुलदेवी छोर्तेन (३,७७१m)',
                });
              }}
              style={{
                padding: '0.65rem 0.5rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: activeTrekRoute === 'ama_yangri' ? '#6d28d9' : 'transparent',
                color: activeTrekRoute === 'ama_yangri' ? '#ffffff' : '#475569',
                fontWeight: 800,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                boxShadow: activeTrekRoute === 'ama_yangri' ? '0 4px 12px rgba(109,40,217,0.3)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <span>🚩 २. आमायाङ्ग्री पिक (३,७७१m)</span>
            </button>
          </div>

          {/* Route 1: Panchpokhari Banner */}
          {activeTrekRoute === 'panchpokhari' ? (
            <div
              style={{
                background: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #022c22 100%)',
                color: '#ffffff',
                padding: '1.25rem',
                borderRadius: '16px',
                boxShadow: '0 8px 24px -4px rgba(6, 78, 59, 0.4)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div>
                  <span
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.18)',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '20px',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.5px',
                      display: 'inline-block',
                      marginBottom: '0.35rem',
                    }}
                  >
                    🏔️ राष्ट्रिय धार्मिक तथा साहसिक गन्तव्य
                  </span>
                  <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, lineHeight: 1.3 }}>
                    काठमाडौँ - पाँचपोखरी पदमार्ग र ५ पवित्र कुण्डहरू
                  </h2>
                </div>
              </div>

              <p style={{ margin: '0 0 1rem 0', fontSize: '0.78rem', color: '#a7f3d0', lineHeight: 1.45 }}>
                काठमाडौँदेखि सिन्धुपाल्चोकको ४,१३५ मि उचाइमा रहेका ५ वटा पवित्र कुण्ड (भैरव, सरस्वती, सूर्य, गणेश र नाग/तारा) सम्मको आधिकारिक डिजिटल नक्सा र पदमार्ग विवरण।
              </p>

              {/* Quick Metrics Bar */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '0.5rem',
                  backgroundColor: 'rgba(0, 0, 0, 0.25)',
                  padding: '0.75rem 0.5rem',
                  borderRadius: '12px',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#6ee7b7' }}>🚗 कुल दुरी</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>१०३.५ km</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#6ee7b7' }}>🥾 पदयात्रा खण्ड</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>२८.४ km</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#6ee7b7' }}>⛰️ सर्वोच्च उचाइ</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>४,१३५ m</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#6ee7b7' }}>🌊 पवित्र ताल</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>५ कुण्ड</div>
                </div>
              </div>
            </div>
          ) : (
            /* Route 2: Ama Yangri Banner */
            <div
              style={{
                background: 'linear-gradient(135deg, #4c1d95 0%, #6d28d9 50%, #2e1065 100%)',
                color: '#ffffff',
                padding: '1.25rem',
                borderRadius: '16px',
                boxShadow: '0 8px 24px -4px rgba(109, 40, 217, 0.4)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div>
                  <span
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.18)',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '20px',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.5px',
                      display: 'inline-block',
                      marginBottom: '0.35rem',
                    }}
                  >
                    🚩 ह्योल्मो कुलदेवी तथा ३६०° हिम-दर्शन
                  </span>
                  <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, lineHeight: 1.3 }}>
                    काठमाडौँ - तार्केघ्याङ - आमायाङ्ग्री पिक पदमार्ग
                  </h2>
                </div>
              </div>

              <p style={{ margin: '0 0 1rem 0', fontSize: '0.78rem', color: '#ddd6fe', lineHeight: 1.45 }}>
                काठमाडौँदेखि ऐतिहासिक ह्योल्मो बस्ती तार्केघ्याङ हुँदै ३,७७१ मिटर उचाइको पवित्र आमायाङ्ग्री चुचुरो र कुलदेवी छोर्तेनसम्मको डिजिटल नक्सा।
              </p>

              {/* Quick Metrics Bar */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '0.5rem',
                  backgroundColor: 'rgba(0, 0, 0, 0.25)',
                  padding: '0.75rem 0.5rem',
                  borderRadius: '12px',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#c4b5fd' }}>🚗 कुल दुरी</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>९०.९ km</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#c4b5fd' }}>🥾 पदयात्रा खण्ड</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>३.८६ km</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#c4b5fd' }}>⛰️ सर्वोच्च उचाइ</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>३,७७१ m</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.62rem', color: '#c4b5fd' }}>🛕 ह्योल्मो सम्पदा</div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 900 }}>गुम्बा/छोर्तेन</div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Action Navigation Bar */}
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '0.75rem',
              borderRadius: '14px',
              border: '1.5px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '2px' }}>
              {activeTrekRoute === 'panchpokhari' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 28.04185,
                        lng: 85.71747,
                        name: 'पाँचपोखरी ५ पवित्र कुण्डहरू (Sacred Lakes)',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#eff6ff',
                      border: '1.5px solid #3b82f6',
                      borderRadius: '10px',
                      color: '#1d4ed8',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>✨ ५ पवित्र कुण्डहरू</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 27.97949,
                        lng: 85.65647,
                        name: 'भोताङ पदमार्ग प्रस्थान विन्दु (Trailhead)',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#ecfdf5',
                      border: '1.5px solid #10b981',
                      borderRadius: '10px',
                      color: '#047857',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>🥾 पदमार्ग खण्ड</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 27.87,
                        lng: 85.55,
                        name: 'काठमाडौँ - पाँचपोखरी समग्र रुट (Overview)',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#f8fafc',
                      border: '1.5px solid #94a3b8',
                      borderRadius: '10px',
                      color: '#334155',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>🚗 पूर्ण रुट</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 28.01425,
                        lng: 85.56929,
                        name: 'आमायाङ्ग्री पिक चुचुरो तथा कुलदेवी छोर्तेन (३,७७१m)',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#faf5ff',
                      border: '1.5px solid #7c3aed',
                      borderRadius: '10px',
                      color: '#6d28d9',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>🚩 आमायाङ्ग्री चुचुरो (3,771m)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 27.99798,
                        lng: 85.55395,
                        name: 'तार्केघ्याङ ऐतिहासिक गुम्बा तथा ह्योल्मो बस्ती (2,600m)',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#eff6ff',
                      border: '1.5px solid #3b82f6',
                      borderRadius: '10px',
                      color: '#1d4ed8',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>🛕 तार्केघ्याङ गुम्बा</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 28.0006,
                        lng: 85.5670,
                        name: 'झाँक्री डाँडा / चौंरी खर्क (3,100m)',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#ecfdf5',
                      border: '1.5px solid #10b981',
                      borderRadius: '10px',
                      color: '#047857',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>🌲 झाँक्री डाँडा</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTrekSelectedLocation({
                        lat: 27.87,
                        lng: 85.45,
                        name: 'काठमाडौँ - तार्केघ्याङ पूर्ण रुट',
                      });
                    }}
                    style={{
                      flex: '1 0 auto',
                      padding: '0.5rem 0.75rem',
                      backgroundColor: '#f8fafc',
                      border: '1.5px solid #94a3b8',
                      borderRadius: '10px',
                      color: '#334155',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>🚗 पूर्ण रुट</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleTrackLiveLocation}
                style={{
                  flex: '1 0 auto',
                  padding: '0.5rem 0.75rem',
                  backgroundColor: '#fef2f2',
                  border: '1.5px solid #ef4444',
                  borderRadius: '10px',
                  color: '#dc2626',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  whiteSpace: 'nowrap',
                }}
              >
                <Navigation size={13} />
                <span>📍 मेरो Live GPS</span>
              </button>
            </div>

            {trekGpsStatus && (
              <div
                style={{
                  fontSize: '0.72rem',
                  padding: '0.4rem 0.65rem',
                  backgroundColor: trekGpsStatus.includes('प्राप्त भयो') ? '#f0fdf4' : '#fffbeb',
                  color: trekGpsStatus.includes('प्राप्त भयो') ? '#15803d' : '#b45309',
                  borderRadius: '8px',
                  border: '1px solid currentColor',
                  fontWeight: 600,
                }}
              >
                {trekGpsStatus}
              </div>
            )}
          </div>

          {/* Embedded Full Interactive GIS Map */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1.5px solid #cbd5e1',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
            }}
          >
            <div
              style={{
                padding: '0.65rem 1rem',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 800 }}>
                <Compass size={15} color="#38bdf8" />
                <span>
                  {activeTrekRoute === 'panchpokhari'
                    ? 'पाँचपोखरी ५ कुण्ड भू-सूचना प्रणाली (GIS Map)'
                    : 'आमायाङ्ग्री पिक भू-सूचना प्रणाली (GIS Map)'}
                </span>
              </div>
              <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>स्पर्श गरि जुम/सार्नुहोस्</span>
            </div>

            <PalikaMap
              height="480px"
              showTrekkingTrail={true}
              isPublic={true}
              baseLayer="satellite"
              selectedLocation={trekSelectedLocation}
              onSelectLocation={(lat, lng, name) => setTrekSelectedLocation({ lat, lng, name })}
            />
          </div>

          {/* Route Guide Details: Panchpokhari vs Ama Yangri */}
          {activeTrekRoute === 'panchpokhari' ? (
            <>
              {/* 5 Sacred Lakes Guide Cards (५ पवित्र कुण्डहरूको सचित्र विवरण) */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #3b82f6, #06b6d4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    🌊
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#0f172a' }}>
                      ५ पवित्र कुण्डहरू (The 5 Sacred Lakes)
                    </h3>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                      प्रत्येक कुण्डको विशिष्ट रङको घेरा र धार्मिक महिमा
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {SACRED_LAKES_DATA.map((lake) => (
                    <div
                      key={lake.id}
                      style={{
                        border: `1.5px solid ${lake.color}`,
                        borderRadius: '12px',
                        padding: '0.75rem',
                        backgroundColor: `${lake.color}08`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '50%',
                              backgroundColor: lake.color,
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.72rem',
                              fontWeight: 900,
                              boxShadow: `0 0 8px ${lake.glowColor}`,
                            }}
                          >
                            {lake.number}
                          </span>
                          <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                            {lake.name}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>({lake.nameEn})</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setTrekSelectedLocation({
                              lat: lake.center[0],
                              lng: lake.center[1],
                              name: lake.name,
                            });
                            window.scrollTo({ top: 380, behavior: 'smooth' });
                          }}
                          style={{
                            padding: '0.3rem 0.65rem',
                            backgroundColor: lake.color,
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <MapPin size={12} />
                          <span>नक्सामा हेर्नुहोस्</span>
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.72rem' }}>
                        <span
                          style={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            padding: '0.15rem 0.45rem',
                            fontWeight: 700,
                            color: '#0369a1',
                          }}
                        >
                          ⛰️ {lake.altitudeMeters} मिटर
                        </span>
                        <span
                          style={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            padding: '0.15rem 0.45rem',
                            fontWeight: 700,
                            color: '#475569',
                          }}
                        >
                          🚩 {lake.deity}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: '0.74rem', color: '#334155', lineHeight: 1.4 }}>
                        {lake.significance}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hotel & Lodges Directory (पाँचपोखरी होटल, लज र विश्रामस्थल) */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    🏨
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#0f172a' }}>
                      होटल, लज तथा विश्रामस्थल (Lodges & Hotels)
                    </h3>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                      पदमार्गका मुख्य ठाउँहरूमा बसोबास र सम्पर्क फोन
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {PANCHPOKHARI_TRAIL_HOTELS.map((hotel) => (
                    <div
                      key={hotel.id}
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                            {hotel.name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#0f766e', fontWeight: 700 }}>
                            📍 {hotel.locationName} • {hotel.altitudeMeters}m ({hotel.typeNepali})
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                            सञ्चालक: {hotel.ownerName}
                          </div>
                        </div>

                        <a
                          href={`tel:${hotel.phone}`}
                          style={{
                            padding: '0.4rem 0.75rem',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            borderRadius: '8px',
                            textDecoration: 'none',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Phone size={13} />
                          <span>कल गर्नुहोस्</span>
                        </a>
                      </div>

                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', fontSize: '0.68rem', color: '#475569' }}>
                        <span style={{ backgroundColor: '#ffffff', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                          🛏️ {hotel.bedCapacity} बेड
                        </span>
                        <span style={{ backgroundColor: '#ffffff', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                          💰 {hotel.priceRange}
                        </span>
                        {hotel.isOxygenAvailable && (
                          <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #bfdbfe', fontWeight: 700 }}>
                            🫁 अक्सिजन उपलब्ध
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          सम्पर्क: {hotel.phone}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTrekSelectedLocation({
                              lat: hotel.lat,
                              lng: hotel.lng,
                              name: hotel.name,
                            });
                            window.scrollTo({ top: 380, behavior: 'smooth' });
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#0284c7',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          नक्सामा खोज्नुहोस् →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Route 2: Ama Yangri Heritage, Viewpoint & Hotel Cards */
            <>
              {/* Ama Yangri Cultural & Heritage Highlights */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    🚩
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#0f172a' }}>
                      आमायाङ्ग्री सांस्कृतिक तथा प्राकृतिक आकर्षण
                    </h3>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                      ह्योल्मो कुलदेवी, ऐतिहासिक गुम्बा र ३६०° हिम-पानोरामा
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {[
                    {
                      name: 'आमायाङ्ग्री पिक चुचुरो तथा कुलदेवी छोर्तेन',
                      nameEn: 'Ama Yangri Peak Summit & Chhorten',
                      altitude: '३,७७१ मिटर',
                      badge: 'ह्योल्मो कुलदेवी तथा ३६०° हिमदर्शन',
                      color: '#7c3aed',
                      lat: 28.01425,
                      lng: 85.56929,
                      desc: 'ह्योल्मो जातिकी संरक्षक देवीको रूपमा पुजिने पवित्र चुचुरो। यहाँबाट लाङटाङ, जुगल, दोर्जे लाक्पा र गणेश हिमाल आँखै अगाडि देखिन्छन्।',
                    },
                    {
                      name: 'झाँक्री डाँडा / चौंरी खर्क',
                      nameEn: 'Jhankri Danda / Chauri Kharka',
                      altitude: '३,१०० मिटर',
                      badge: 'लालीगुराँस जङ्गल तथा वन्यजन्तु',
                      color: '#059669',
                      lat: 28.0006,
                      lng: 85.5670,
                      desc: 'लालीगुराँस र धुपीको सुगन्धित जङ्गल, कस्तुरी मृग तथा डाँफे विचरण क्षेत्र। वसन्त ऋतुमा राताम्मे गुराँस फुल्छ।',
                    },
                    {
                      name: 'तार्केघ्याङ ऐतिहासिक गुम्बा तथा ह्योल्मो बस्ती',
                      nameEn: 'Tarkeghyang Monastery & Heritage Settlement',
                      altitude: '२,६०० मिटर',
                      badge: 'ह्योल्मो सांस्कृतिक राजधानी',
                      color: '#0284c7',
                      lat: 27.99798,
                      lng: 85.55395,
                      desc: 'सयौँ वर्ष पुरानो ऐतिहासिक तार्केघ्याङ गुम्बा (जिरी गोम्पा), काष्ठकलायुक्त ह्योल्मो घरहरू र पदमार्ग प्रस्थान विन्दु।',
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: `1.5px solid ${item.color}`,
                        borderRadius: '12px',
                        padding: '0.75rem',
                        backgroundColor: `${item.color}08`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{item.nameEn}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setTrekSelectedLocation({
                              lat: item.lat,
                              lng: item.lng,
                              name: item.name,
                            });
                            window.scrollTo({ top: 380, behavior: 'smooth' });
                          }}
                          style={{
                            padding: '0.3rem 0.65rem',
                            backgroundColor: item.color,
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <MapPin size={12} />
                          <span>नक्सामा हेर्नुहोस्</span>
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.72rem' }}>
                        <span
                          style={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            padding: '0.15rem 0.45rem',
                            fontWeight: 700,
                            color: item.color,
                          }}
                        >
                          ⛰️ {item.altitude}
                        </span>
                        <span
                          style={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            padding: '0.15rem 0.45rem',
                            fontWeight: 700,
                            color: '#475569',
                          }}
                        >
                          ✨ {item.badge}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: '0.74rem', color: '#334155', lineHeight: 1.4 }}>
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tarkeghyang & Ama Yangri Hotels & Homestays */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #7c3aed, #4c1d95)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      fontSize: '0.85rem',
                    }}
                  >
                    🏨
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#0f172a' }}>
                      तार्केघ्याङका होटल तथा ह्योल्मो होमस्टेहरू
                    </h3>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                      आमायाङ्ग्री प्रस्थान विन्दु तार्केघ्याङमा बासस्थान र १-ट्याप सम्पर्क
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {AMA_YANGRI_HOTELS.map((hotel) => (
                    <div
                      key={hotel.id}
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1.5px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '0.85rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                            {hotel.name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#6d28d9', fontWeight: 700 }}>
                            📍 {hotel.locationName} • {hotel.altitudeMeters}m ({hotel.typeNepali})
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                            सञ्चालक: {hotel.ownerName}
                          </div>
                        </div>

                        <a
                          href={`tel:${hotel.phone}`}
                          style={{
                            padding: '0.4rem 0.75rem',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            borderRadius: '8px',
                            textDecoration: 'none',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Phone size={13} />
                          <span>कल गर्नुहोस्</span>
                        </a>
                      </div>

                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', fontSize: '0.68rem', color: '#475569' }}>
                        <span style={{ backgroundColor: '#ffffff', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                          🛏️ {hotel.bedCapacity} बेड
                        </span>
                        <span style={{ backgroundColor: '#ffffff', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                          💰 {hotel.priceRange}
                        </span>
                        {hotel.isOxygenAvailable && (
                          <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '0.15rem 0.4rem', borderRadius: '4px', border: '1px solid #bfdbfe', fontWeight: 700 }}>
                            🫁 अक्सिजन क्यान उपलब्ध
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          सम्पर्क: {hotel.phone}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTrekSelectedLocation({
                              lat: hotel.lat,
                              lng: hotel.lng,
                              name: hotel.name,
                            });
                            window.scrollTo({ top: 380, behavior: 'smooth' });
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#7c3aed',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          नक्सामा खोज्नुहोस् →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* High Altitude Safety & Emergency Assistance Card */}
          <div
            style={{
              backgroundColor: '#fffbeb',
              border: '1.5px solid #fde68a',
              borderRadius: '16px',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#92400e', fontWeight: 800, fontSize: '0.88rem' }}>
              <AlertTriangle size={18} color="#d97706" />
              <span>
                {activeTrekRoute === 'panchpokhari'
                  ? 'पाँचपोखरी उचाइ (AMS) र स्वास्थ्य सुरक्षा'
                  : 'आमायाङ्ग्री चुचुरो (३,७७१m) तीव्र हावाहुरी तथा पूर्वतयारी'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.74rem', color: '#78350f', lineHeight: 1.45 }}>
              {activeTrekRoute === 'panchpokhari'
                ? 'पाँचपोखरी ४,१३५ मिटर उचाइमा पर्ने भएकाले टाउको दुख्ने वा सास फेर्न गाह्रो भएमा तत्काल होचो स्थानतर्फ ओर्लनुहोस्। प्रशस्त तातो पानी पिउनुहोस्।'
                : 'आमायाङ्ग्री चुचुरोमा तीव्र चिसो हावा चल्ने र पिउने पानीको स्रोत नभएकाले तार्केघ्याङबाटै पर्याप्त पानी र न्यानो ज्याकेट/टोपी बोक्नु अनिवार्य छ।'}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
              <a
                href={`tel:${toTelHref(settings?.phone, isPanchpokhari ? '9749326606' : '100')}`}
                style={{
                  padding: '0.4rem 0.75rem',
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Phone size={12} />
                <span>गाउँपालिका LEOC आपतकालीन: {settings?.phone || (isPanchpokhari ? '९७४९३२६६०६' : '१००')}</span>
              </a>
              <a
                href="tel:100"
                style={{
                  padding: '0.4rem 0.75rem',
                  backgroundColor: '#1e293b',
                  color: '#ffffff',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Phone size={12} />
                <span>प्रहरी कन्ट्रोल: १००</span>
              </a>
            </div>
          </div>
        </div>

  );
};

export default CitizenPwaTrekkingTab;

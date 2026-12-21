import React, { lazy, Suspense } from 'react';
import { Map, Minimize2 } from 'lucide-react';
import { PalikaMap } from '../../../components/maps/PalikaMap';
import type { SensorItem } from '../../../api/municipality';
import type { BufferResult } from '../gisFacilityBuilder';

const Terrain3DView = lazy(() =>
  import('../../../components/maps/Terrain3DView').then((m) => ({ default: m.Terrain3DView })),
);

interface GisFullscreenViewportProps {
  toggleFullscreen: () => void;
  settings: any;
  viewMode: '2d' | '3d';
  setViewMode: (m: '2d' | '3d') => void;
  currentBaseLayer: 'satellite' | 'streets' | 'topo';
  setCurrentBaseLayer: (l: 'satellite' | 'streets' | 'topo') => void;
  selectedType: string;
  setSelectedType: (t: string) => void;
  selectedWard: number | 'all';
  setSelectedWard: (w: number | 'all') => void;
  totalWards: number;
  filteredFacilities: any[];
  sensors: SensorItem[];
  palikaDefaultCenter: [number, number];
  selectedLocation: { lat: number; lng: number; name?: string };
  setSelectedLocation: (loc: { lat: number; lng: number; name?: string }) => void;
  isPublic: boolean;
  handleUpdateLocation: (id: string, lat: number, lng: number) => void;
  bufferData?: BufferResult;
  setActiveSideTab: (tab: 'facilities' | 'simulation' | 'sensors') => void;
  counts: Record<string, number>;
  businessesCount: number;
  assetsCount: number;
}

export const GisFullscreenViewport: React.FC<GisFullscreenViewportProps> = ({
  toggleFullscreen,
  settings,
  viewMode,
  setViewMode,
  currentBaseLayer,
  setCurrentBaseLayer,
  selectedType,
  setSelectedType,
  selectedWard,
  setSelectedWard,
  totalWards,
  filteredFacilities,
  sensors,
  palikaDefaultCenter,
  selectedLocation,
  setSelectedLocation,
  isPublic,
  handleUpdateLocation,
  bufferData,
  setActiveSideTab,
  counts,
  businessesCount,
  assetsCount,
}) => {
  return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100vh',
            zIndex: 99999,
            backgroundColor: '#0f172a',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Top Floating Glassmorphism Bar */}
          <div
            style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              right: '12px',
              zIndex: 1000,
              background: 'rgba(15, 23, 42, 0.88)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: '12px',
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
              color: '#ffffff',
              flexWrap: 'wrap',
            }}
          >
            {/* Left: Palika Branding */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src="/logo.png" alt="Palika Logo" style={{ height: '32px', width: '32px', objectFit: 'contain' }} onError={(e) => (e.currentTarget.style.display = 'none')} />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{settings?.palika_name || 'डिजिटल ट्विन नगरपालिका'}</span>
                  <span style={{ fontSize: '10px', background: '#0284c7', padding: '1px 7px', borderRadius: '12px', textTransform: 'uppercase', fontWeight: 700 }}>Full Page GIS</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                  डिजिटल ट्विन कमान्ड सेन्टर • २D/३D टोपोग्राफी नक्सा
                </div>
              </div>
            </div>

            {/* Middle: Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.1)', padding: '2px', borderRadius: '6px' }}>
                <button
                  onClick={() => setViewMode('2d')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '5px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: viewMode === '2d' ? '#0284c7' : 'transparent',
                    color: '#ffffff',
                  }}
                >
                  २D नक्सा
                </button>
                <button
                  onClick={() => setViewMode('3d')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '5px',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: viewMode === '3d' ? '#0284c7' : 'transparent',
                    color: '#ffffff',
                  }}
                >
                  ३D ट्विन
                </button>
              </div>

              {/* Base Layer Switcher in Fullscreen */}
              {viewMode === '2d' && (
                <div style={{ display: 'flex', background: 'rgba(255, 255, 255, 0.12)', padding: '2px', borderRadius: '6px', gap: '2px' }}>
                  <button
                    onClick={() => setCurrentBaseLayer('satellite')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '5px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: currentBaseLayer === 'satellite' ? '#10b981' : 'transparent',
                      color: '#ffffff',
                      boxShadow: currentBaseLayer === 'satellite' ? '0 1px 4px rgba(16, 185, 129, 0.4)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                    title="स्याटेलाइट भ्यू सक्रिय गर्नुहोस्"
                  >
                    <span>🛰️ स्याटेलाइट</span>
                  </button>
                  <button
                    onClick={() => setCurrentBaseLayer('streets')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '5px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: currentBaseLayer === 'streets' ? '#0284c7' : 'transparent',
                      color: '#ffffff',
                      transition: 'all 0.15s ease',
                    }}
                    title="सडक नक्सा सक्रिय गर्नुहोस्"
                  >
                    <span>🗺️ सडक</span>
                  </button>
                  <button
                    onClick={() => setCurrentBaseLayer('topo')}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '5px',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: currentBaseLayer === 'topo' ? '#d97706' : 'transparent',
                      color: '#ffffff',
                      transition: 'all 0.15s ease',
                    }}
                    title="टोपो नक्सा सक्रिय गर्नुहोस्"
                  >
                    <span>🏔️ टोपो</span>
                  </button>
                </div>
              )}

              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                style={{
                  background: 'rgba(30, 41, 59, 0.95)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="all">सबै पूर्वाधार ({counts.all})</option>
                <option value="health_post">स्वास्थ्य सेवा ({counts.health})</option>
                <option value="school">शिक्षा प्रणाली ({counts.school})</option>
                <option value="ward_office">वडा/प्रशासकीय ({counts.wardOffice})</option>
                <option value="viewpoint">पर्यटन सम्पदा ({counts.viewpoint})</option>
                <option value="hotel">होटल/होमस्टे ({counts.hotel})</option>
                <option value="shelter">आश्रयस्थल ({counts.shelter})</option>
                <option value="agriculture">कृषि केन्द्र ({counts.agriculture})</option>
                <option value="complaint">जनगुनासो ({counts.complaint})</option>
                <option value="citizen_service">नागरिक सेवा ({counts.citizenService})</option>
                <option value="ambulance">एम्बुलेन्स ({counts.ambulance})</option>
                <option value="social_care">सामाजिक सुरक्षा ({counts.socialCare})</option>
                <option value="project">विकास आयोजना ({counts.project})</option>
                <option value="building_permit">e-BPS नक्सापास ({counts.buildingPermit})</option>
              </select>

              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                style={{
                  background: 'rgba(30, 41, 59, 0.95)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  fontSize: '12px',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="all">सबै वडाहरू (१ - {totalWards})</option>
                {Array.from({ length: totalWards }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    वडा नं. {w}
                  </option>
                ))}
              </select>
            </div>

            {/* Right: Exit Fullscreen Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                onClick={toggleFullscreen}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)',
                  transition: 'all 0.15s ease',
                }}
                title="फुलपेज बन्द गर्नुहोस् (वा किबोर्डमा Esc थिच्नुहोस्)"
              >
                <Minimize2 size={15} />
                <span>सामान्य दृश्य (Esc)</span>
              </button>
            </div>
          </div>

          {/* Fullscreen Map Canvas */}
          <div className="fullscreen-leaflet-container" style={{ width: '100vw', height: '100vh', position: 'relative' }}>
            <style>{`
              .fullscreen-leaflet-container .leaflet-top {
                top: 72px !important;
              }
            `}</style>
            {viewMode === '2d' ? (
              <PalikaMap
                facilities={filteredFacilities}
                sensors={sensors}
                center={palikaDefaultCenter}
                selectedWard={selectedWard}
                selectedLocation={selectedLocation}
                isPublic={isPublic}
                baseLayer={currentBaseLayer}
                onBaseLayerChange={setCurrentBaseLayer}
                onUpdateLocation={isPublic ? undefined : handleUpdateLocation}
                height="100vh"
                bufferData={bufferData}
                onSelectLocation={(lat, lng, name) => {
                  setSelectedLocation({ lat, lng, name });
                  setActiveSideTab('simulation');
                }}
              />
            ) : (
              <Suspense fallback={<div style={{ color: '#fff', padding: '2rem', textAlign: 'center' }}>३D नक्सा लोड हुँदैछ...</div>}>
                <Terrain3DView
                  facilities={filteredFacilities}
                  sensors={sensors}
                  center={palikaDefaultCenter}
                  selectedWard={selectedWard}
                  isPublic={isPublic}
                  height="100vh"
                />
              </Suspense>
            )}

            {/* Bottom Floating Legend */}
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 1000,
                background: 'rgba(15, 23, 42, 0.85)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '20px',
                padding: '6px 18px',
                fontSize: '11.5px',
                color: '#e2e8f0',
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
                pointerEvents: 'none',
              }}
            >
              <span style={{ color: '#ef4444' }}>● स्वास्थ्य</span>
              <span style={{ color: '#10b981' }}>● शिक्षा</span>
              <span style={{ color: '#0284c7' }}>● वडा कार्यालय</span>
              <span style={{ color: '#f59e0b' }}>● पर्यटन</span>
              <span style={{ color: '#a855f7' }}>● होटल ({counts.hotel})</span>
              <span style={{ color: '#6366f1' }}>● व्यवसाय ({businessesCount})</span>
              <span style={{ color: '#059669' }}>● सार्वजनिक जिन्सी ({assetsCount})</span>
            </div>
          </div>
        </div>

  );
};

export default GisFullscreenViewport;

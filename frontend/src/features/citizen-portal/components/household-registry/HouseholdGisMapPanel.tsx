import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CheckCircle, Crosshair, Map as MapIcon } from 'lucide-react';
import { demographicsApi, type HouseholdRecord } from '../../../../api/demographics';

interface RelocatingHouseState {
  id: string;
  matrixHouseNo: string;
  householdName: string;
  lat: number;
  lon: number;
  origLat: number;
  origLon: number;
}

interface HouseholdGisMapPanelProps {
  viewMode: 'split' | 'map' | 'table';
  defaultCenter: [number, number];
  selectedWard: string;
  searchTerm: string;
  isPublicMode: boolean;
  households: HouseholdRecord[];
  mapPoints: any[];
  isMapLoading: boolean;
  isMapError: boolean;
  refetchMapPoints: () => void;
  wardBoundariesGeoJson: any;
  palikaBoundaryGeoJson: any;
  lowRiskCount: number;
  medRiskCount: number;
  highRiskCount: number;
  onSelectWard: (wardNo: string) => void;
  onOpenEditHouse: (house: any) => void;
  onViewHouseProfile: (house: HouseholdRecord) => void;
  relocateRequest?: { id: string; nonce: number } | null;
}

/**
 * Interactive Leaflet GIS panel with 4 base layers, municipal/ward polygons,
 * risk-colored household markers, and admin drag-and-drop GPS relocation.
 */
export const HouseholdGisMapPanel: React.FC<HouseholdGisMapPanelProps> = ({
  viewMode,
  defaultCenter,
  selectedWard,
  searchTerm,
  isPublicMode,
  households,
  mapPoints,
  isMapLoading,
  isMapError,
  refetchMapPoints,
  wardBoundariesGeoJson,
  palikaBoundaryGeoJson,
  lowRiskCount,
  medRiskCount,
  highRiskCount,
  onSelectWard,
  onOpenEditHouse,
  onViewHouseProfile,
  relocateRequest,
}) => {
  const queryClient = useQueryClient();

  const [relocatingHouse, setRelocatingHouse] = useState<RelocatingHouseState | null>(null);
  const [isSavingRelocation, setIsSavingRelocation] = useState(false);
  const relocationMarkerRef = useRef<L.Marker | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const palikaBoundaryLayerRef = useRef<L.GeoJSON | null>(null);
  const wardBoundaryLayerRef = useRef<L.GeoJSON | null>(null);

  const [showPalikaBoundary, setShowPalikaBoundary] = useState(true);
  const [showWardBoundaries, setShowWardBoundaries] = useState(true);
  const [showHouseholdMarkers, setShowHouseholdMarkers] = useState(true);

  const baseLayersRef = useRef<{
    hybrid: L.TileLayer;
    esri: L.TileLayer;
    osm: L.TileLayer;
    topo: L.TileLayer;
  } | null>(null);
  const [activeBaseLayer, setActiveBaseLayer] = useState<'hybrid' | 'esri' | 'osm' | 'topo'>('hybrid');

  const handleSwitchBaseLayer = (layerKey: 'hybrid' | 'esri' | 'osm' | 'topo') => {
    if (!mapInstanceRef.current || !baseLayersRef.current) return;
    const map = mapInstanceRef.current;
    const { hybrid, esri, osm, topo } = baseLayersRef.current;

    [hybrid, esri, osm, topo].forEach((l) => {
      if (map.hasLayer(l)) {
        map.removeLayer(l);
      }
    });

    const targetLayer =
      layerKey === 'hybrid'
        ? hybrid
        : layerKey === 'esri'
        ? esri
        : layerKey === 'osm'
        ? osm
        : topo;

    map.addLayer(targetLayer);
    setActiveBaseLayer(layerKey);
  };

  const startRelocateById = (houseId: string) => {
    if (isPublicMode) return;
    const house =
      households.find((h) => h.id === houseId) ||
      mapPoints.find((p: any) => p.id === houseId);
    if (!house) return;

    const lat = parseFloat(String(house.gpsLat ?? (house as any).lat ?? ''));
    const lon = parseFloat(String(house.gpsLon ?? (house as any).lon ?? ''));
    if (isNaN(lat) || isNaN(lon)) {
      toast.error('यस घरधुरीको मान्य GPS समन्वय भेटिएन।');
      return;
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.closePopup();
    }

    setRelocatingHouse({
      id: house.id,
      matrixHouseNo: house.matrixHouseNo || '',
      householdName: house.householdName || 'निजी घरधुरी',
      lat,
      lon,
      origLat: lat,
      origLon: lon,
    });
  };

  useEffect(() => {
    if (!relocateRequest || viewMode === 'table') return;
    const timer = setTimeout(() => {
      startRelocateById(relocateRequest.id);
    }, 200);
    return () => clearTimeout(timer);
  }, [relocateRequest?.nonce, viewMode]);

  const handleSaveRelocation = async () => {
    if (!relocatingHouse) return;
    setIsSavingRelocation(true);
    try {
      await demographicsApi.updateHousehold(relocatingHouse.id, {
        gpsLat: relocatingHouse.lat,
        gpsLon: relocatingHouse.lon,
      });
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
      toast.success(
        `सफलतापूर्वक GPS स्थान अपडेट भयो! (${relocatingHouse.matrixHouseNo}: ${relocatingHouse.lat}, ${relocatingHouse.lon})`
      );
      if (relocationMarkerRef.current && mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(relocationMarkerRef.current);
        relocationMarkerRef.current = null;
      }
      setRelocatingHouse(null);
    } catch (err: any) {
      toast.error(`GPS स्थान अद्यावधिक असफल भयो: ${err.message || 'त्रुटि'}`);
    } finally {
      setIsSavingRelocation(false);
    }
  };

  const handleCancelRelocation = () => {
    if (relocationMarkerRef.current && mapInstanceRef.current) {
      mapInstanceRef.current.removeLayer(relocationMarkerRef.current);
      relocationMarkerRef.current = null;
    }
    setRelocatingHouse(null);
  };

  const relocationDistance = useMemo(() => {
    if (!relocatingHouse) return 0;
    const dLat = (relocatingHouse.lat - relocatingHouse.origLat) * 111320;
    const dLon =
      (relocatingHouse.lon - relocatingHouse.origLon) *
      111320 *
      Math.cos((relocatingHouse.origLat * Math.PI) / 180);
    return Math.round(Math.hypot(dLat, dLon));
  }, [relocatingHouse?.lat, relocatingHouse?.lon, relocatingHouse?.origLat, relocatingHouse?.origLon]);

  // Initialize and update Leaflet Map
  useEffect(() => {
    if (viewMode === 'table' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const hybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxNativeZoom: 19,
        maxZoom: 22,
        attribution: '&copy; Google Satellite Hybrid | Municipal Digital Twins',
      });

      const esri = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 17,
          maxZoom: 22,
          attribution: '&copy; Esri World Imagery',
        }
      );

      const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxNativeZoom: 19,
        maxZoom: 22,
        attribution: '&copy; OpenStreetMap contributors | Municipal Digital Twins',
      });

      const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxNativeZoom: 17,
        maxZoom: 22,
        attribution: '&copy; OpenTopoMap | SRTM',
      });

      baseLayersRef.current = { hybrid, esri, osm, topo };

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 13,
        maxZoom: 22,
        layers: [hybrid],
      });

      L.control
        .layers(
          {
            '🛰️ स्याटेलाइट (Satellite Hybrid)': hybrid,
            '🌍 Esri Satellite (फोटो स्याटेलाइट)': esri,
            '🗺️ सडक (Streets)': osm,
            '🏔️ टोपो धरातल (Terrain)': topo,
          },
          undefined,
          { position: 'topright', collapsed: true }
        )
        .addTo(map);

      map.on('baselayerchange', (e: any) => {
        const layerName = e.name || '';
        if (layerName.includes('Satellite Hybrid') || layerName.includes('स्याटेलाइट')) {
          setActiveBaseLayer('hybrid');
        } else if (layerName.includes('Esri')) {
          setActiveBaseLayer('esri');
        } else if (layerName.includes('सडक') || layerName.includes('Streets')) {
          setActiveBaseLayer('osm');
        } else if (layerName.includes('टोपो') || layerName.includes('Terrain')) {
          setActiveBaseLayer('topo');
        }
        const layerControl = mapContainerRef.current?.querySelector('.leaflet-control-layers');
        if (layerControl) {
          layerControl.classList.remove('leaflet-control-layers-expanded');
        }
      });

      L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

      const markerLayer = L.layerGroup().addTo(map);
      markerLayerRef.current = markerLayer;
      mapInstanceRef.current = map;
    }

    const timer = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [viewMode]);

  // Window Callbacks for Leaflet Popup Buttons
  useEffect(() => {
    (window as any).__handleStartRelocateGps = (houseId: string) => {
      startRelocateById(houseId);
    };

    (window as any).__handleStartEditHouse = (houseId: string) => {
      if (isPublicMode) return;
      const house =
        households.find((h) => h.id === houseId) ||
        mapPoints.find((p: any) => p.id === houseId);
      if (house) {
        if (mapInstanceRef.current) mapInstanceRef.current.closePopup();
        onOpenEditHouse(house);
      }
    };

    (window as any).__handleViewHouseProfile = (houseId: string) => {
      const house = households.find((h) => h.id === houseId);
      if (house) {
        if (mapInstanceRef.current) mapInstanceRef.current.closePopup();
        onViewHouseProfile(house);
      }
    };

    (window as any).__handleSelectWardFilter = (wardNo: string) => {
      onSelectWard(String(wardNo));
      if (mapInstanceRef.current) mapInstanceRef.current.closePopup();
    };

    return () => {
      delete (window as any).__handleStartRelocateGps;
      delete (window as any).__handleStartEditHouse;
      delete (window as any).__handleViewHouseProfile;
      delete (window as any).__handleSelectWardFilter;
    };
  }, [households, mapPoints, isPublicMode]);

  // Manage Draggable Marker for GPS Relocation
  useEffect(() => {
    if (!mapInstanceRef.current || viewMode === 'table') return;
    const map = mapInstanceRef.current;

    if (!relocatingHouse) {
      if (relocationMarkerRef.current) {
        map.removeLayer(relocationMarkerRef.current);
        relocationMarkerRef.current = null;
      }
      return;
    }

    if (relocationMarkerRef.current) {
      map.removeLayer(relocationMarkerRef.current);
    }

    const dragPinHtml = `
      <div style="position: relative; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; cursor: grab;">
        <span style="position: absolute; width: 100%; height: 100%; border-radius: 50%; background: rgba(14, 165, 233, 0.5); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
        <div style="background: linear-gradient(135deg, #0284c7, #0369a1); border: 2.5px solid #ffffff; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,0.6); font-size: 18px;">
          📍
        </div>
      </div>
    `;

    const dragIcon = L.divIcon({
      className: 'gps-relocate-pin',
      html: dragPinHtml,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });

    const marker = L.marker([relocatingHouse.lat, relocatingHouse.lon], {
      draggable: true,
      icon: dragIcon,
      zIndexOffset: 3000,
    }).addTo(map);

    marker.bindTooltip(
      `<strong>${relocatingHouse.matrixHouseNo}</strong><br/>👉 नयाँ स्थानमा सार्न तान्नुहोस् (Drag to move)`,
      { permanent: true, direction: 'top', offset: [0, -20], className: 'relocate-tooltip' }
    );

    marker.on('drag', (e: any) => {
      const pos = e.target.getLatLng();
      setRelocatingHouse((prev) =>
        prev
          ? {
              ...prev,
              lat: Number(pos.lat.toFixed(6)),
              lon: Number(pos.lng.toFixed(6)),
            }
          : null
      );
    });

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      const newLat = Number(e.latlng.lat.toFixed(6));
      const newLon = Number(e.latlng.lng.toFixed(6));
      marker.setLatLng([newLat, newLon]);
      setRelocatingHouse((prev) => (prev ? { ...prev, lat: newLat, lon: newLon } : null));
    };

    map.on('click', handleMapClick);
    relocationMarkerRef.current = marker;
    map.setView([relocatingHouse.lat, relocatingHouse.lon], Math.max(map.getZoom(), 16), {
      animate: true,
    });

    return () => {
      map.off('click', handleMapClick);
      if (relocationMarkerRef.current) {
        map.removeLayer(relocationMarkerRef.current);
        relocationMarkerRef.current = null;
      }
    };
  }, [relocatingHouse?.id, viewMode]);

  // Plot Map Markers when mapPoints change
  useEffect(() => {
    if (!mapInstanceRef.current || !markerLayerRef.current || viewMode === 'table') return;

    const markerLayer = markerLayerRef.current;
    markerLayer.clearLayers();

    if (!showHouseholdMarkers) return;

    const latLngs: [number, number][] = [];
    const q = searchTerm.trim().toLowerCase();
    const visiblePoints = mapPoints.filter((p: any) => {
      if (!q) return true;
      const mMtx = (p.matrixHouseNo || '').toLowerCase().includes(q);
      const mHead = (p.householdName || '').toLowerCase().includes(q);
      const mTole = (p.tole || '').toLowerCase().includes(q);
      return mMtx || mHead || mTole;
    });

    visiblePoints.forEach((p: any) => {
      const lat = parseFloat(p.gpsLat || p.lat);
      const lon = parseFloat(p.gpsLon || p.lon);
      if (isNaN(lat) || isNaN(lon)) return;

      latLngs.push([lat, lon]);

      let fillColor = '#22c55e';
      let borderColor = '#16a34a';
      let riskLabel = 'न्यून जोखिम (Low)';

      if (p.riskLevel === 'high') {
        fillColor = '#ef4444';
        borderColor = '#b91c1c';
        riskLabel = 'पहिरो उच्च जोखिम';
      } else if (p.riskLevel === 'medium') {
        fillColor = '#f97316';
        borderColor = '#ea580c';
        riskLabel = 'नदी तटीय कटान';
      }

      const circle = L.circleMarker([lat, lon], {
        radius: p.riskLevel === 'high' ? 6.5 : 5,
        fillColor,
        color: borderColor,
        weight: 1.5,
        opacity: 0.95,
        fillOpacity: 0.85,
      });

      const popupHtml = `
        <div style="min-width: 240px; font-family: system-ui, -apple-system, sans-serif; font-size: 12px; color: #0f172a; padding: 2px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
            <strong style="color: #0284c7; font-family: monospace; font-size: 13px; font-weight: 800;">${p.matrixHouseNo || '—'}</strong>
            <span style="font-size: 11px; background: #e0f2fe; color: #0369a1; padding: 2px 7px; border-radius: 9999px; font-weight: 700;">वडा ${p.wardNumber}</span>
          </div>
          <div style="margin-bottom: 4px; color: #1e293b;"><strong>घरमूली:</strong> ${p.householdName || 'निजी घरधुरी'}</div>
          <div style="margin-bottom: 4px; color: #1e293b;"><strong>टोल:</strong> ${p.tole || '—'}</div>
          <div style="margin-bottom: 6px;"><strong>जोखिम:</strong> <span style="font-weight: 700; color: ${fillColor}">${riskLabel}</span></div>
          ${p.meta?.riverName ? `
            <div style="font-size: 11px; color: #0369a1; background: #e0f2fe; padding: 4px 6px; border-radius: 4px; margin-bottom: 6px;">
              🌊 नदी/खोला: <strong>${p.meta.riverName}</strong> (${p.meta.riverDistance === 'lt30' ? '&lt; ३० मिटर' : p.meta.riverDistance === '30_100' ? '३०-१०० मिटर' : p.meta.riverDistance === '100_250' ? '१०१-२५० मिटर' : '&gt; २५० मिटर'})
            </div>` : ''}
          ${p.riskDetails ? `<div style="font-size: 11px; color: #475569; background: #f1f5f9; padding: 4px 6px; border-radius: 4px; margin-bottom: 6px; border-left: 3px solid ${fillColor}">${p.riskDetails}</div>` : ''}
          <div style="font-size: 11px; color: #3B76CC; background: #f8fafc; border: 1px solid #e2e8f0; padding: 4px 6px; border-radius: 4px; margin-bottom: 10px; font-family: monospace; display: flex; align-items: center; justify-content: space-between;">
            <span>📍 GPS:</span> <strong>${lat.toFixed(5)}, ${lon.toFixed(5)}</strong>
          </div>

          <div style="display: flex; flex-direction: column; gap: 5px; border-top: 1px dashed #cbd5e1; padding-top: 8px;">
            ${isPublicMode ? `
              <div style="font-size: 11px; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 4px 6px; border-radius: 5px; text-align: center; font-weight: 600;">
                🔒 प्रमाणित आधिकारिक लगत (केवल अवलोकन)
              </div>
            ` : `
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                <button
                  type="button"
                  onclick="window.__handleStartRelocateGps('${p.id}')"
                  style="background: #0284c7; color: #ffffff; border: none; padding: 6px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 2px 5px rgba(2,132,199,0.35);"
                  title="यो बिन्दुलाई नक्सामा तानेर नयाँ स्थानमा सार्नुहोस्"
                >
                  📍 सार्नुहोस् (Move)
                </button>
                <button
                  type="button"
                  onclick="window.__handleStartEditHouse('${p.id}')"
                  style="background: #10b981; color: #ffffff; border: none; padding: 6px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 2px 5px rgba(16,185,129,0.35);"
                  title="घरधुरीको विवरण तथा GPS सम्पादन गर्नुहोस्"
                >
                  ✏️ सम्पादन (Edit)
                </button>
              </div>
            `}
            <button
              type="button"
              onclick="window.__handleViewHouseProfile('${p.id}')"
              style="width: 100%; background: #ffffff; color: #5B8EE0; border: 1px solid #cbd5e1; padding: 4px; border-radius: 6px; font-size: 10.5px; font-weight: 600; cursor: pointer; text-align: center;"
            >
              👁️ पूर्ण विवरण हेर्नुहोस् (View Profile)
            </button>
          </div>
        </div>
      `;

      circle.bindPopup(popupHtml);
      markerLayer.addLayer(circle);
    });

    if (latLngs.length > 0 && mapInstanceRef.current && selectedWard === 'all') {
      const bounds = L.latLngBounds(latLngs);
      mapInstanceRef.current.fitBounds(bounds, { padding: [25, 25], maxZoom: 15 });
    }
  }, [mapPoints, households, searchTerm, selectedWard, viewMode, showHouseholdMarkers, isPublicMode]);

  // Render Municipality Outer Boundary Layer
  useEffect(() => {
    if (!mapInstanceRef.current || viewMode === 'table') return;
    const map = mapInstanceRef.current;

    if (palikaBoundaryLayerRef.current) {
      map.removeLayer(palikaBoundaryLayerRef.current);
      palikaBoundaryLayerRef.current = null;
    }

    if (!showPalikaBoundary || !palikaBoundaryGeoJson?.features?.length) return;

    try {
      const layer = L.geoJSON(palikaBoundaryGeoJson, {
        style: {
          color: '#f59e0b',
          weight: 3.5,
          dashArray: '8, 6',
          fill: false,
          opacity: 0.95,
        },
        interactive: false,
      });

      layer.addTo(map);
      palikaBoundaryLayerRef.current = layer;
    } catch (e) {
      console.warn('Failed to render palika boundary:', e);
    }
  }, [palikaBoundaryGeoJson, showPalikaBoundary, viewMode]);

  // Render Ward Boundaries Layer with interactive hover & popup
  useEffect(() => {
    if (!mapInstanceRef.current || viewMode === 'table') return;
    const map = mapInstanceRef.current;

    if (wardBoundaryLayerRef.current) {
      map.removeLayer(wardBoundaryLayerRef.current);
      wardBoundaryLayerRef.current = null;
    }

    if (!showWardBoundaries || !wardBoundariesGeoJson?.features?.length) return;

    try {
      const layer = L.geoJSON(wardBoundariesGeoJson, {
        style: (feat: any) => {
          const wNo = Number(
            feat?.properties?.ward_no ?? feat?.properties?.ward_number ?? feat?.properties?.WARD ?? 0
          );
          const isSelected = selectedWard !== 'all' && wNo > 0 && Number(selectedWard) === wNo;
          return {
            color: isSelected ? '#f59e0b' : '#38bdf8',
            weight: isSelected ? 3.5 : 1.8,
            fillColor: isSelected ? '#f59e0b' : '#0284c7',
            fillOpacity: isSelected ? 0.22 : 0.08,
            dashArray: isSelected ? undefined : '3, 3',
          };
        },
        onEachFeature: (feat: any, l: any) => {
          const p = feat.properties || {};
          const wNo = Number(p.ward_no ?? p.ward_number ?? p.WARD ?? 0);
          const wardTitle = p.ward_name || p.name || (wNo > 0 ? `वडा नं. ${wNo}` : 'वडा');
          const hasNationalPark = Boolean(p.includes_national_park && p.national_park_area_sqkm);

          l.bindTooltip(`🏢 <strong>${wardTitle}</strong>${hasNationalPark ? ` • 🏔️ निकुञ्ज सहित (${p.area_sqkm} वर्ग कि.मि.)` : ''}`, {
            direction: 'center',
            permanent: false,
            sticky: true,
          });

          const popupContent = `
            <div style="min-width: 235px; font-family: system-ui, -apple-system, sans-serif; font-size: 12px; color: #0f172a; padding: 2px;">
              <div style="font-size: 13.5px; font-weight: 800; color: #0284c7; border-bottom: 2px solid #38bdf8; padding-bottom: 4px; margin-bottom: 8px;">
                🏛️ ${wardTitle}
              </div>
              ${hasNationalPark ? `<div style="font-size: 11px; font-weight: 700; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 6px; padding: 4px 7px; margin-bottom: 6px;">🏔️ लाङटाङ राष्ट्रिय निकुञ्ज (${p.national_park_area_sqkm} वर्ग कि.मि.) सहित</div>` : ''}
              <div style="display: flex; flex-direction: column; gap: 4px; color: #334155;">
                <div>👤 <strong>वडाध्यक्ष:</strong> ${p.chairperson || '—'}</div>
                <div>📞 <strong>सम्पर्क:</strong> ${p.phone || '—'}</div>
                <div>👥 <strong>जनसंख्या:</strong> ${(p.population || 0).toLocaleString('ne-NP')}</div>
                <div>🏠 <strong>घरधुरी:</strong> ${(p.households || 0).toLocaleString('ne-NP')}</div>
                ${p.area_sqkm ? `<div>📐 <strong>कुल क्षेत्रफल:</strong> ${p.area_sqkm} वर्ग कि.मी.${p.settled_area_sqkm ? ` (बस्ती ${p.settled_area_sqkm} + निकुञ्ज ${p.national_park_area_sqkm})` : ''}</div>` : ''}
              </div>
              <button
                type="button"
                onclick="window.__handleSelectWardFilter('${wNo}')"
                style="margin-top: 10px; width: 100%; padding: 6px 10px; background: #0284c7; color: #ffffff; border: none; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer; box-shadow: 0 2px 6px rgba(2,132,199,0.35);"
              >
                🎯 यस वडाका घरधुरी मात्र फिल्टर गर्नुहोस्
              </button>
            </div>
          `;
          l.bindPopup(popupContent);

          l.on('mouseover', () => {
            const isSelected = selectedWard !== 'all' && wNo > 0 && Number(selectedWard) === wNo;
            l.setStyle({
              weight: 3.5,
              color: isSelected ? '#f59e0b' : '#34d399',
              fillOpacity: 0.28,
            });
          });

          l.on('mouseout', () => {
            const isSelected = selectedWard !== 'all' && wNo > 0 && Number(selectedWard) === wNo;
            l.setStyle({
              color: isSelected ? '#f59e0b' : '#38bdf8',
              weight: isSelected ? 3.5 : 1.8,
              fillColor: isSelected ? '#f59e0b' : '#0284c7',
              fillOpacity: isSelected ? 0.22 : 0.08,
              dashArray: isSelected ? undefined : '3, 3',
            });
          });
        },
      });

      layer.addTo(map);
      wardBoundaryLayerRef.current = layer;
    } catch (e) {
      console.warn('Failed to render ward boundaries:', e);
    }
  }, [wardBoundariesGeoJson, showWardBoundaries, selectedWard, viewMode]);

  // Fit bounds when ward or whole palika is selected
  useEffect(() => {
    if (!mapInstanceRef.current || viewMode === 'table') return;
    const map = mapInstanceRef.current;

    if (selectedWard !== 'all' && wardBoundariesGeoJson?.features?.length) {
      const wardNum = Number(selectedWard);
      const targetFeat = wardBoundariesGeoJson.features.find(
        (f: any) =>
          Number(f?.properties?.ward_no ?? f?.properties?.ward_number ?? f?.properties?.WARD ?? 0) === wardNum
      );
      if (targetFeat) {
        try {
          const wardBounds = L.geoJSON(targetFeat).getBounds();
          if (wardBounds.isValid()) {
            map.fitBounds(wardBounds, { padding: [35, 35], maxZoom: 16 });
            return;
          }
        } catch (e) {
          console.warn('Error fitting ward bounds:', e);
        }
      }
    }

    if (selectedWard === 'all') {
      if (palikaBoundaryGeoJson?.features?.length) {
        try {
          const palikaBounds = L.geoJSON(palikaBoundaryGeoJson).getBounds();
          if (palikaBounds.isValid()) {
            map.fitBounds(palikaBounds, { padding: [30, 30] });
            return;
          }
        } catch (e) {
          map.setView(defaultCenter, 12);
        }
      } else if (mapPoints.length === 0) {
        map.setView(defaultCenter, 12);
      }
    }
  }, [selectedWard, wardBoundariesGeoJson, palikaBoundaryGeoJson, mapPoints.length, viewMode, defaultCenter]);

  if (viewMode === 'table') {
    return null;
  }

  return (
    <div
      style={{
        backgroundColor: '#2460B9',
        border: '1px solid #3B76CC',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <div
        style={{
          padding: '0.75rem 1rem',
          borderBottom: '1px solid #3B76CC',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <MapIcon size={18} color="#10b981" />
          <span style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.9rem' }}>
            आधिकारिक घरधुरी भौगोलिक GPS नक्सा (Interactive GIS Layer)
          </span>
          <span
            style={{
              fontSize: '0.75rem',
              color: '#38bdf8',
              backgroundColor: 'rgba(56, 189, 248, 0.15)',
              padding: '0.15rem 0.5rem',
              borderRadius: '12px',
              fontFamily: 'monospace',
            }}
          >
            {mapPoints.length.toLocaleString('ne-NP')} बिन्दु
          </span>
          {relocatingHouse && (
            <span
              style={{
                fontSize: '0.75rem',
                color: '#fbbf24',
                backgroundColor: 'rgba(251, 191, 36, 0.15)',
                border: '1px solid #fbbf24',
                padding: '0.15rem 0.6rem',
                borderRadius: '12px',
                fontWeight: 700,
              }}
            >
              📍 सार्ने मोड (Drag Mode) सक्रिय
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              padding: '0.25rem 0.35rem',
              borderRadius: '8px',
              border: '1px solid #3B76CC',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)',
            }}
          >
            {[
              { key: 'hybrid' as const, icon: '🛰️', label: 'स्याटेलाइट', title: 'Google Satellite Hybrid with Roads & Labels' },
              { key: 'esri' as const, icon: '🌍', label: 'Esri फोटो', title: 'Esri World Imagery Pure High-Res Photo Satellite' },
              { key: 'osm' as const, icon: '🗺️', label: 'सडक', title: 'OpenStreetMap Standard Streets' },
              { key: 'topo' as const, icon: '🏔️', label: 'टोपो धरातल', title: 'OpenTopoMap Topographic Contours & Elevation' },
            ].map((layerBtn) => (
              <button
                key={layerBtn.key}
                type="button"
                onClick={() => handleSwitchBaseLayer(layerBtn.key)}
                style={{
                  padding: '0.28rem 0.65rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: activeBaseLayer === layerBtn.key ? '#0284c7' : 'transparent',
                  color: activeBaseLayer === layerBtn.key ? '#ffffff' : '#E2E8F0',
                  boxShadow: activeBaseLayer === layerBtn.key ? '0 2px 6px rgba(2,132,199,0.5)' : 'none',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
                title={layerBtn.title}
              >
                <span>{layerBtn.icon}</span> <span>{layerBtn.label}</span>
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              padding: '0.25rem 0.35rem',
              borderRadius: '8px',
              border: '1px solid #3B76CC',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)',
            }}
          >
            <button
              type="button"
              onClick={() => setShowPalikaBoundary(!showPalikaBoundary)}
              style={{
                padding: '0.28rem 0.6rem',
                borderRadius: '6px',
                border: showPalikaBoundary ? '1px solid #f59e0b' : '1px solid #3B76CC',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: showPalikaBoundary ? 'rgba(245, 158, 11, 0.24)' : 'transparent',
                color: showPalikaBoundary ? '#FDE68A' : '#E2E8F0',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
              title="पालिका बाहिरी सिमाना तह देखाउनुहोस् / लुकाउनुहोस्"
            >
              <span style={{ fontSize: '0.8rem' }}>{showPalikaBoundary ? '☑️' : '◻️'}</span>
              <span>पालिका सीमा</span>
            </button>

            <button
              type="button"
              onClick={() => setShowWardBoundaries(!showWardBoundaries)}
              style={{
                padding: '0.28rem 0.6rem',
                borderRadius: '6px',
                border: showWardBoundaries ? '1px solid #38bdf8' : '1px solid #3B76CC',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: showWardBoundaries ? 'rgba(56, 189, 248, 0.24)' : 'transparent',
                color: showWardBoundaries ? '#BAE6FD' : '#E2E8F0',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
              title="वडा सिमाना बहुभुज (Ward Polygons) देखाउनुहोस् / लुकाउनुहोस्"
            >
              <span style={{ fontSize: '0.8rem' }}>{showWardBoundaries ? '☑️' : '◻️'}</span>
              <span>वडा सिमाना</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHouseholdMarkers(!showHouseholdMarkers)}
              style={{
                padding: '0.28rem 0.6rem',
                borderRadius: '6px',
                border: showHouseholdMarkers ? '1px solid #10b981' : '1px solid #3B76CC',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                backgroundColor: showHouseholdMarkers ? 'rgba(16, 185, 129, 0.24)' : 'transparent',
                color: showHouseholdMarkers ? '#A7F3D0' : '#E2E8F0',
                transition: 'all 0.15s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
              title="घरधुरी GPS बिन्दुहरू देखाउनुहोस् / लुकाउनुहोस्"
            >
              <span style={{ fontSize: '0.8rem' }}>{showHouseholdMarkers ? '☑️' : '◻️'}</span>
              <span>घरधुरी बिन्दु</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', fontSize: '0.75rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#fbbf24' }}>
            <span style={{ width: '14px', height: '0px', borderTop: '2.5px dashed #f59e0b', display: 'inline-block' }}></span>
            पालिका सीमा
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38bdf8' }}>
            <span style={{ width: '12px', height: '10px', backgroundColor: 'rgba(2, 132, 199, 0.3)', border: '1.5px solid #38bdf8', borderRadius: '2px', display: 'inline-block' }}></span>
            वडा बहुभुज
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#E2E8F0' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#22c55e', display: 'inline-block' }}></span>
            सुरक्षित ({lowRiskCount.toLocaleString('ne-NP')})
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#E2E8F0' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#f97316', display: 'inline-block' }}></span>
            नदी तटीय ({medRiskCount.toLocaleString('ne-NP')})
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#E2E8F0' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#ef4444', display: 'inline-block' }}></span>
            पहिरो जोखिम ({highRiskCount.toLocaleString('ne-NP')})
          </span>
        </div>
      </div>

      {relocatingHouse && (
        <div
          style={{
            position: 'absolute',
            top: '52px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            border: '2px solid #0284c7',
            borderRadius: '12px',
            padding: '0.85rem 1.25rem',
            boxShadow: '0 20px 30px rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
            color: '#ffffff',
            width: '94%',
            maxWidth: '820px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: '260px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <Crosshair size={18} color="#38bdf8" />
              <strong style={{ fontSize: '0.92rem', color: '#38bdf8' }}>
                GPS बिन्दु स्थानान्तरण (Drag & Drop Mode)
              </strong>
              <span
                style={{
                  fontSize: '0.75rem',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  padding: '1px 8px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontFamily: 'monospace',
                }}
              >
                {relocatingHouse.matrixHouseNo}
              </span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              घरमूली: <strong>{relocatingHouse.householdName}</strong> | नयाँ GPS:{' '}
              <code style={{ color: '#34d399', fontWeight: 700, fontSize: '0.86rem' }}>
                {relocatingHouse.lat.toFixed(6)}, {relocatingHouse.lon.toFixed(6)}
              </code>
              {relocationDistance > 0 && (
                <span style={{ color: '#fbbf24', marginLeft: '8px', fontWeight: 600 }}>
                  ({relocationDistance} मिटर सारियो)
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.73rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
              👉 नक्सामा रहेको निलो 📍 मार्करलाई तानेर नयाँ स्थानमा लैजानुहोस् वा नक्सामा इच्छित ठाउँमा सिधै क्लिक गर्नुहोस्।
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={handleCancelRelocation}
              disabled={isSavingRelocation}
              style={{
                padding: '0.55rem 0.95rem',
                backgroundColor: '#3B76CC',
                color: '#e2e8f0',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              रद्द (Cancel)
            </button>
            <button
              type="button"
              onClick={handleSaveRelocation}
              disabled={isSavingRelocation}
              style={{
                padding: '0.55rem 1.25rem',
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: isSavingRelocation ? 'wait' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.45)',
              }}
            >
              <CheckCircle size={16} />
              <span>{isSavingRelocation ? 'सुरक्षित गरिँदैछ...' : '💾 नयाँ स्थान सुरक्षित गर्नुहोस्'}</span>
            </button>
          </div>
        </div>
      )}

      {(isMapError || (!isMapLoading && mapPoints.length === 0)) && (
        <div
          style={{
            padding: '0.6rem 1rem',
            backgroundColor: isMapError ? 'rgba(127, 29, 29, 0.92)' : 'rgba(15, 23, 42, 0.92)',
            borderBottom: isMapError ? '1px solid #ef4444' : '1px solid #3B76CC',
            color: isMapError ? '#fecaca' : '#cbd5e1',
            fontSize: '0.78rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <span>
            {isMapError
              ? '⚠️ GIS नक्सा बिन्दु सर्भरबाट लोड हुन सकेन। ब्याकएन्ड सर्भर वा नेटवर्क जडान जाँच गर्नुहोस्।'
              : 'ℹ️ हालको छनोटमा GPS निर्देशाङ्क (gps_lat/gps_lon) सहितको प्रमाणित घरधुरी बिन्दु उपलब्ध छैन।'}
          </span>
          {isMapError && (
            <button
              type="button"
              onClick={() => refetchMapPoints()}
              style={{
                backgroundColor: '#ef4444',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                padding: '0.28rem 0.7rem',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              पुनः प्रयास गर्नुहोस्
            </button>
          )}
        </div>
      )}

      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: viewMode === 'map' ? '620px' : '480px',
          backgroundColor: '#19478C',
        }}
      />

      <div
        style={{
          padding: '0.5rem 1rem',
          backgroundColor: '#19478C',
          borderTop: '1px solid #3B76CC',
          fontSize: '0.75rem',
          color: '#E2E8F0',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <span>
          💡{' '}
          {isPublicMode
            ? 'नक्सामा रहेको कुनै पनि बिन्दुमा क्लिक गरेर घरधुरीको आधिकारिक प्रोफाइल तथा जोखिम विवरण हेर्न सकिन्छ।'
            : (
              <>
                नक्सामा रहेको कुनै पनि बिन्दुमा क्लिक गरेर <strong>"📍 सार्नुहोस्"</strong> वा <strong>"✏️ सम्पादन"</strong> गर्न सकिन्छ।
              </>
            )}
        </span>
        <span>GIS घरधुरी सर्वेक्षण लगत</span>
      </div>
    </div>
  );
};

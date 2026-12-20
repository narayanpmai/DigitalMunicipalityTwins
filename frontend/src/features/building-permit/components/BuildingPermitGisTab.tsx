import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { type BuildingPermit } from '../buildingPermitTypes';

interface BuildingPermitGisTabProps {
  permits: BuildingPermit[];
  filteredList: BuildingPermit[];
}

export const BuildingPermitGisTab: React.FC<BuildingPermitGisTabProps> = ({
  permits,
  filteredList,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([27.925, 85.59], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      markerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 250);
    }

    if (mapInstanceRef.current && markerGroupRef.current) {
      markerGroupRef.current.clearLayers();
      filteredList.forEach((p) => {
        const lat = p.gpsLat || 27.925 + p.wardNumber * 0.005;
        const lon = p.gpsLon || 85.59 + p.wardNumber * 0.004;

        const isCompleted = p.status.includes('सम्पन्न');
        const isPlinth = p.status.includes('प्लिन्थ') || p.status.includes('DPC');
        const pinColor = isCompleted ? '#10b981' : isPlinth ? '#3b82f6' : '#f59e0b';

        const customIcon = L.divIcon({
          className: 'ebps-custom-pin',
          html: `<div style="background-color: ${pinColor}; width: 28px; height: 28px; border-radius: 50%; border: 2.5px solid #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 11px;">🏛️</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([lat, lon], { icon: customIcon });
        marker.bindPopup(`
          <div style="font-family: 'Noto Sans Devanagari', sans-serif; min-width: 200px;">
            <strong style="color: #1e3a8a; font-size: 13px;">${p.applicationNo}</strong>
            <div style="font-weight: 700; color: #0f172a; margin-top: 2px;">${p.landOwnerName}</div>
            <div style="font-size: 11px; color: #64748b;">वडा नं. ${p.wardNumber} | कित्ता नं. <strong>${p.kittaNo}</strong></div>
            <div style="font-size: 11px; color: #475569; margin: 4px 0;">${p.usageType} | ${p.totalFloors} तला</div>
            <div style="margin-top: 6px; padding: 3px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #eff6ff; color: #2563eb; display: inline-block;">${p.status}</div>
          </div>
        `);
        markerGroupRef.current?.addLayer(marker);
      });
    }
  }, [filteredList]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerGroupRef.current = null;
      }
    };
  }, []);

  return (
    <div>
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            GIS क्याडास्ट्रल नक्सा तथा भवन अवस्थिति
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.2rem 0 0' }}>
            वडा नं. १ देखि ८ सम्म स्वीकृत तथा निर्माणाधीन घर-नक्साको GPS अवस्थिति र कित्ता विवरण
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.85rem', fontSize: '0.78rem', fontWeight: 700, flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#10b981' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10b981' }} />
            निर्माण सम्पन्न जारी ({permits.filter((p) => p.status.includes('सम्पन्न')).length})
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#3b82f6' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#3b82f6' }} />
            प्लिन्थ (DPC) स्वीकृत ({permits.filter((p) => p.status.includes('प्लिन्थ')).length})
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#f59e0b' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
            प्रक्रियामा रहेका
          </span>
        </div>
      </div>

      <div
        ref={mapContainerRef}
        style={{
          height: '620px',
          width: '100%',
          borderRadius: '16px',
          border: '2px solid #cbd5e1',
          boxShadow: '0 6px 20px rgba(0,0,0,0.06)',
        }}
      />
    </div>
  );
};

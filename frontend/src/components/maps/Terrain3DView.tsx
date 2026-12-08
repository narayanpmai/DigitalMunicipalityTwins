import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { SensorItem } from '../../api/municipality';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Compass,
  Activity,
  Layers,
  MapPin,
} from 'lucide-react';

interface TerrainFacilityItem {
  id: string;
  name: string;
  type?: string;
  categoryNepali?: string;
  lat: number;
  lng: number;
  wardNo?: number;
}

interface EditingPoint3D {
  id: string;
  name: string;
  lat: number;
  lng: number;
  pickOnMap?: boolean;
}

interface Terrain3DViewProps {
  facilities?: TerrainFacilityItem[];
  sensors?: SensorItem[];
  center?: [number, number];
  isPanchpokhari?: boolean;
  isPublic?: boolean;
  editingPoint?: EditingPoint3D | null;
  onSelectLocation?: (lat: number, lng: number, name?: string) => void;
  onStartEditPoint?: (point: { id: string; name: string; categoryNepali?: string; lat: number; lng: number }) => void;
  onPickEditCoordinates?: (lat: number, lng: number) => void;
  height?: string;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface HitMarker {
  id: string;
  rawName: string;
  category?: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  label: string;
  color: string;
}

interface ProjectedGridNode {
  gx: number;
  gz: number;
  x: number;
  y: number;
}

const getPointColor = (type?: string): string => {
  switch (type) {
    case 'health_post':
    case 'hospital':
    case 'ambulance':
    case 'hazard':
      return '#ef4444';
    case 'school':
      return '#10b981';
    case 'ward_office':
    case 'citizen_service':
      return '#0284c7';
    case 'viewpoint':
      return '#f59e0b';
    case 'hotel':
      return '#a855f7';
    case 'business':
    case 'cooperative':
      return '#6366f1';
    case 'shelter':
    case 'asset':
    case 'agriculture':
    case 'natural_resource':
      return '#059669';
    case 'project':
    case 'building_permit':
      return '#0ea5e9';
    default:
      return '#38bdf8';
  }
};

export const Terrain3DView: React.FC<Terrain3DViewProps> = ({
  facilities = [],
  sensors = [],
  center = [27.9736, 85.6425],
  isPanchpokhari = true,
  isPublic = false,
  editingPoint = null,
  onSelectLocation,
  onStartEditPoint,
  onPickEditCoordinates,
  height = '560px',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitMarkersRef = useRef<HitMarker[]>([]);
  const projectedGridRef = useRef<ProjectedGridNode[]>([]);
  const hoveredIdRef = useRef<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [rotationX, setRotationX] = useState<number>(0.55);
  const [rotationY, setRotationY] = useState<number>(0.75);
  const [zoom, setZoom] = useState<number>(1.0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isMovingPin, setIsMovingPin] = useState<boolean>(false);
  const [lastMousePos, setLastMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const downPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasMovedRef = useRef<boolean>(false);
  const draggingPinRef = useRef<boolean>(false);

  const gridSize = 24;
  const gridSpacing = 22;

  const geoBounds = useMemo(() => {
    const lats: number[] = [center[0]];
    const lngs: number[] = [center[1]];
    facilities.forEach((f) => {
      if (Number.isFinite(f.lat) && Number.isFinite(f.lng)) {
        lats.push(f.lat);
        lngs.push(f.lng);
      }
    });
    sensors.forEach((s) => {
      if (Number.isFinite(s.latitude) && Number.isFinite(s.longitude)) {
        lats.push(s.latitude);
        lngs.push(s.longitude);
      }
    });
    if (editingPoint && Number.isFinite(editingPoint.lat) && Number.isFinite(editingPoint.lng)) {
      lats.push(editingPoint.lat);
      lngs.push(editingPoint.lng);
    }

    const rawMinLat = Math.min(...lats);
    const rawMaxLat = Math.max(...lats);
    const rawMinLng = Math.min(...lngs);
    const rawMaxLng = Math.max(...lngs);

    const midLat = (rawMinLat + rawMaxLat) / 2;
    const midLng = (rawMinLng + rawMaxLng) / 2;
    const spanLat = Math.max(0.10, (rawMaxLat - rawMinLat) * 1.18);
    const spanLng = Math.max(0.10, (rawMaxLng - rawMinLng) * 1.18);

    return {
      minLat: midLat - spanLat / 2,
      maxLat: midLat + spanLat / 2,
      minLng: midLng - spanLng / 2,
      maxLng: midLng + spanLng / 2,
    };
  }, [facilities, sensors, center, editingPoint]);

  const latLngToGrid = (lat: number, lng: number) => {
    const normX = (lng - geoBounds.minLng) / Math.max(1e-6, geoBounds.maxLng - geoBounds.minLng);
    const normZ = (lat - geoBounds.minLat) / Math.max(1e-6, geoBounds.maxLat - geoBounds.minLat);
    return {
      gx: Math.min(gridSize - 0.5, Math.max(0.5, normX * gridSize)),
      gz: Math.min(gridSize - 0.5, Math.max(0.5, normZ * gridSize)),
    };
  };

  const gridToLatLng = (gx: number, gz: number) => {
    const clampedX = Math.min(gridSize, Math.max(0, gx));
    const clampedZ = Math.min(gridSize, Math.max(0, gz));
    const lng = geoBounds.minLng + (clampedX / gridSize) * (geoBounds.maxLng - geoBounds.minLng);
    const lat = geoBounds.minLat + (clampedZ / gridSize) * (geoBounds.maxLat - geoBounds.minLat);
    return {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    };
  };

  // Continuous topographic elevation lookup matching mountain-to-valley relief
  const getElevation = (gx: number, gz: number): number => {
    const nx = (gx - gridSize / 2) / (gridSize / 2);
    const nz = (gz - gridSize / 2) / (gridSize / 2);
    const riverValley = Math.exp(-Math.pow(nx * 3.5, 2)) * -45;
    const alpineSlope = (nz * 0.8 + 0.5) * 80 + Math.sin(nx * 3.0) * 20;
    const ridges = Math.cos(nx * 5.0) * Math.sin(nz * 4.0) * 25;
    return Math.max(10, alpineSlope + riverValley + ridges + 50);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 560;
      const width = canvas.width;
      const canvasHeight = canvas.height;

      ctx.clearRect(0, 0, width, canvasHeight);

      // Gradient Sky Background
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(0.65, '#1e293b');
      skyGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, canvasHeight);

      // High-altitude stars/haze
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      for (let i = 0; i < 40; i++) {
        const sx = (Math.sin(i * 99) * 0.5 + 0.5) * width;
        const sy = (Math.cos(i * 33) * 0.5 + 0.5) * (canvasHeight * 0.4);
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      const centerX = width / 2;
      const centerY = canvasHeight / 2 + 50;
      const scale = 1.1 * zoom;

      const project = (p: Point3D): { x: number; y: number; z: number } => {
        const cosY = Math.cos(rotationY);
        const sinY = Math.sin(rotationY);
        const x1 = p.x * cosY + p.z * sinY;
        const z1 = -p.x * sinY + p.z * cosY;

        const cosX = Math.cos(rotationX);
        const sinX = Math.sin(rotationX);
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        const fov = 450;
        const dist = z2 + 600;
        const projScale = (fov / dist) * scale;

        return {
          x: centerX + x1 * projScale,
          y: centerY - y2 * projScale,
          z: z2,
        };
      };

      const halfGrid = (gridSize * gridSpacing) / 2;
      const frameNodes: ProjectedGridNode[] = [];

      // 1. Draw 3D Topographic Terrain Mesh
      for (let gx = 0; gx <= gridSize; gx++) {
        for (let gz = 0; gz <= gridSize; gz++) {
          const x0 = gx * gridSpacing - halfGrid;
          const z0 = gz * gridSpacing - halfGrid;
          const y0 = getElevation(gx, gz);
          const p0 = project({ x: x0, y: y0, z: z0 });
          frameNodes.push({ gx, gz, x: p0.x, y: p0.y });

          if (gx < gridSize && gz < gridSize) {
            const x1 = (gx + 1) * gridSpacing - halfGrid;
            const y1 = getElevation(gx + 1, gz);
            const z2 = (gz + 1) * gridSpacing - halfGrid;
            const y2 = getElevation(gx, gz + 1);

            const p1 = project({ x: x1, y: y1, z: z0 });
            const p2 = project({ x: x0, y: y2, z: z2 });

            const avgElev = (y0 + y1 + y2) / 3;
            let strokeColor = 'rgba(56, 189, 248, 0.25)';
            let fillColor = 'rgba(14, 116, 144, 0.15)';

            if (avgElev > 120) {
              strokeColor = 'rgba(255, 255, 255, 0.6)';
              fillColor = 'rgba(226, 232, 240, 0.25)';
            } else if (avgElev > 80) {
              strokeColor = 'rgba(52, 211, 153, 0.4)';
              fillColor = 'rgba(16, 185, 129, 0.18)';
            } else if (avgElev > 45) {
              strokeColor = 'rgba(245, 158, 11, 0.35)';
              fillColor = 'rgba(217, 119, 6, 0.12)';
            }

            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.closePath();
            ctx.fillStyle = fillColor;
            ctx.fill();
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
      projectedGridRef.current = frameNodes;

      // 2. River flow vector for Panchpokhari
      if (isPanchpokhari) {
        ctx.beginPath();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < gridSize; i++) {
          const rx = Math.sin(i * 0.4) * 15;
          const rz = i * gridSpacing - halfGrid;
          const ry = getElevation(gridSize / 2, i) - 8;
          const rp = project({ x: rx, y: ry, z: rz });
          if (i === 0) ctx.moveTo(rp.x, rp.y);
          else ctx.lineTo(rp.x, rp.y);
        }
        ctx.stroke();
      }

      const drawTeardropPin = (px: number, py: number, color: string, isHighlighted: boolean) => {
        const s = isHighlighted ? 1.25 : 0.95;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(s, s);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = isHighlighted ? 12 : 5;
        ctx.shadowOffsetY = 2;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-9, -9, -10, -18, 0, -24);
        ctx.bezierCurveTo(10, -18, 9, -9, 0, 0);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, -14.5, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.restore();
      };

      const frameHits: HitMarker[] = [];
      const time = Date.now() * 0.003;

      // 3. Render Real GIS Facilities on 3D Terrain
      facilities.forEach((fac) => {
        if (!Number.isFinite(fac.lat) || !Number.isFinite(fac.lng)) return;
        const { gx, gz } = latLngToGrid(fac.lat, fac.lng);
        const x = gx * gridSpacing - halfGrid;
        const z = gz * gridSpacing - halfGrid;
        const groundY = getElevation(gx, gz);
        const y = groundY + 12;
        const groundP = project({ x, y: groundY, z });
        const p = project({ x, y, z });
        const pinColor = getPointColor(fac.type);
        const isEditingThis = editingPoint?.id === fac.id;
        const isHighlighted = hoveredIdRef.current === fac.id || isEditingThis;

        ctx.beginPath();
        ctx.strokeStyle = isEditingThis ? '#fbbf24' : `${pinColor}aa`;
        ctx.lineWidth = isEditingThis ? 2 : 1;
        ctx.setLineDash([2, 2]);
        ctx.moveTo(groundP.x, groundP.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isEditingThis) {
          const pulse = (Math.sin(time * 1.4) * 0.5 + 0.5) * 8 + 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 12, pulse, 0, Math.PI * 2);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        drawTeardropPin(p.x, p.y, isEditingThis ? '#f59e0b' : pinColor, isHighlighted);
        frameHits.push({
          id: fac.id,
          rawName: fac.name,
          category: fac.categoryNepali || fac.type,
          lat: fac.lat,
          lng: fac.lng,
          x: p.x,
          y: p.y - 12,
          label: `${fac.name} (${fac.lat.toFixed(4)}, ${fac.lng.toFixed(4)})`,
          color: isEditingThis ? '#f59e0b' : pinColor,
        });
      });

      // 4. Render Active IoT Sensors
      sensors.forEach((s, idx) => {
        if (!Number.isFinite(s.latitude) || !Number.isFinite(s.longitude)) return;
        const { gx, gz } = latLngToGrid(s.latitude, s.longitude);
        const x = gx * gridSpacing - halfGrid;
        const z = gz * gridSpacing - halfGrid;
        const groundY = getElevation(gx, gz);
        const y = groundY + 18;
        const groundP = project({ x, y: groundY, z });
        const p = project({ x, y, z });

        const isWarning = s.status === 'Warning' || s.status === 'Critical';
        const sensorColor = isWarning ? '#ef4444' : '#10b981';
        const sId = `sensor-${s.sensorId || s.id || idx}`;
        const isEditingThis = editingPoint?.id === sId;

        ctx.beginPath();
        ctx.strokeStyle = isEditingThis ? '#fbbf24' : sensorColor;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([2, 2]);
        ctx.moveTo(groundP.x, groundP.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const pulse = (Math.sin(time + idx) * 0.5 + 0.5) * 8 + 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 12, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = isEditingThis ? '#fbbf24' : sensorColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        drawTeardropPin(p.x, p.y, isEditingThis ? '#f59e0b' : sensorColor, hoveredIdRef.current === sId || isEditingThis);
        frameHits.push({
          id: sId,
          rawName: s.name || s.sensorId,
          category: `IoT सेन्सर (${s.type})`,
          lat: s.latitude,
          lng: s.longitude,
          x: p.x,
          y: p.y - 12,
          label: `📡 ${s.name || s.sensorId} (${s.lastValue} ${s.unit})`,
          color: sensorColor,
        });
      });

      // 5. Render Target Preview Ring when actively moving/editing a point in 3D
      if (editingPoint && Number.isFinite(editingPoint.lat) && Number.isFinite(editingPoint.lng)) {
        const { gx, gz } = latLngToGrid(editingPoint.lat, editingPoint.lng);
        const x = gx * gridSpacing - halfGrid;
        const z = gz * gridSpacing - halfGrid;
        const groundY = getElevation(gx, gz);
        const y = groundY + 16;
        const groundP = project({ x, y: groundY, z });
        const p = project({ x, y, z });

        ctx.beginPath();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.moveTo(groundP.x, groundP.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const ringR = (Math.sin(time * 2) * 0.5 + 0.5) * 6 + 11;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 12, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        drawTeardropPin(p.x, p.y, '#ef4444', true);
      }

      // 6. Hovered Tooltip Pill
      if (hoveredIdRef.current) {
        const hit = frameHits.find((h) => h.id === hoveredIdRef.current);
        if (hit) {
          ctx.save();
          ctx.font = 'bold 11.5px sans-serif';
          const padX = 10;
          const suffix = isPublic ? '' : ' • क्लिक गरी सार्नुहोस्';
          const fullText = `${hit.label}${suffix}`;
          const textW = ctx.measureText(fullText).width;
          const boxW = textW + padX * 2;
          const boxH = 24;
          const bx = Math.min(width - boxW - 8, Math.max(8, hit.x - boxW / 2));
          const by = Math.max(8, hit.y - 42);

          ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
          ctx.strokeStyle = hit.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by, boxW, boxH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.fillText(fullText, bx + padX, by + 16);
          ctx.restore();
        }
      }

      hitMarkersRef.current = frameHits;
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [rotationX, rotationY, zoom, facilities, sensors, geoBounds, isPanchpokhari, isPublic, editingPoint]);

  const pickTerrainCoordsAt = (clientX: number, clientY: number): { lat: number; lng: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas || projectedGridRef.current.length === 0) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    let best: ProjectedGridNode | null = null;
    let bestDist = Infinity;
    for (const node of projectedGridRef.current) {
      const d = Math.hypot(mx - node.x, my - node.y);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    if (!best) return null;
    return gridToLatLng(best.gx, best.gz);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
    hasMovedRef.current = false;
    setLastMousePos({ x: e.clientX, y: e.clientY });

    const canvas = canvasRef.current;
    if (canvas && !isPublic && editingPoint && onPickEditCoordinates) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const activeHit = hitMarkersRef.current.find((h) => h.id === editingPoint.id && Math.hypot(mx - h.x, my - h.y) <= 22);
      if (activeHit) {
        draggingPinRef.current = true;
        setIsMovingPin(true);
        return;
      }
    }

    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y) > 4) {
      hasMovedRef.current = true;
    }

    if (draggingPinRef.current && onPickEditCoordinates) {
      const picked = pickTerrainCoordsAt(e.clientX, e.clientY);
      if (picked) {
        onPickEditCoordinates(picked.lat, picked.lng);
      }
      return;
    }

    if (isDragging) {
      const deltaX = e.clientX - lastMousePos.x;
      const deltaY = e.clientY - lastMousePos.y;
      setRotationY((prev) => prev + deltaX * 0.008);
      setRotationX((prev) => Math.max(0.15, Math.min(1.25, prev - deltaY * 0.008)));
      setLastMousePos({ x: e.clientX, y: e.clientY });
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const found = hitMarkersRef.current.find((h) => Math.hypot(mx - h.x, my - h.y) <= 20);
    const nextId = found ? found.id : null;
    if (nextId !== hoveredIdRef.current) {
      hoveredIdRef.current = nextId;
      setHoveredId(nextId);
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    const wasPinDrag = draggingPinRef.current;
    draggingPinRef.current = false;
    setIsMovingPin(false);
    setIsDragging(false);

    if (wasPinDrag || hasMovedRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Click-to-place when Pick on 3D Terrain mode is enabled
    if (!isPublic && editingPoint?.pickOnMap && onPickEditCoordinates) {
      const picked = pickTerrainCoordsAt(e.clientX, e.clientY);
      if (picked) {
        onPickEditCoordinates(picked.lat, picked.lng);
      }
      return;
    }

    const clickedHit = hitMarkersRef.current.find((h) => Math.hypot(mx - h.x, my - h.y) <= 20);
    if (clickedHit) {
      onSelectLocation?.(clickedHit.lat, clickedHit.lng, clickedHit.rawName);
      if (!isPublic) {
        onStartEditPoint?.({
          id: clickedHit.id,
          name: clickedHit.rawName,
          categoryNepali: clickedHit.category,
          lat: clickedHit.lat,
          lng: clickedHit.lng,
        });
      }
    }
  };

  const handleMouseLeave = () => {
    draggingPinRef.current = false;
    setIsMovingPin(false);
    setIsDragging(false);
    hoveredIdRef.current = null;
    setHoveredId(null);
  };

  const handleResetCamera = () => {
    setRotationX(0.55);
    setRotationY(0.75);
    setZoom(1.0);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: '12px',
        overflow: 'hidden',
        border: editingPoint?.pickOnMap ? '2px solid #f59e0b' : '1px solid var(--border)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
        cursor: isMovingPin
          ? 'move'
          : editingPoint?.pickOnMap
          ? 'crosshair'
          : hoveredId
          ? 'pointer'
          : isDragging
          ? 'grabbing'
          : 'grab',
        userSelect: 'none',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onWheel={(e) => {
        e.preventDefault();
        setZoom((prev) => Math.max(0.6, Math.min(2.0, prev - e.deltaY * 0.001)));
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {/* Top HUD Bar */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '12px',
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '8px',
          padding: '0.5rem 0.85rem',
          color: '#ffffff',
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Layers size={14} color="#38bdf8" />
          <span>३D डिजिटल ट्विन भू-धरातल (3D Terrain)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#94a3b8' }}>
          <Compass size={14} />
          <span>कोण: {Math.round((rotationY * 180) / Math.PI) % 360}° | झुकाव: {Math.round((rotationX * 180) / Math.PI)}°</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38bdf8' }}>
          <MapPin size={14} />
          <span>{facilities.length} बिन्दु</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#10b981' }}>
          <Activity size={14} />
          <span>{sensors.length} IoT स्टेशन</span>
        </div>
      </div>

      {/* Floating Camera Controls */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
        }}
      >
        <button
          onClick={() => setZoom((z) => Math.min(2.0, z + 0.2))}
          title="Zoom In"
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '6px',
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Maximize2 size={16} />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
          title="Zoom Out"
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '6px',
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Minimize2 size={16} />
        </button>
        <button
          onClick={handleResetCamera}
          title="क्यामेरा रिसेट गर्नुहोस्"
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '6px',
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#38bdf8',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <RotateCcw size={16} />
        </button>
      </div>

      {/* Helper instruction tooltip */}
      <div
        style={{
          position: 'absolute',
          bottom: '12px',
          left: '12px',
          backgroundColor: 'rgba(15, 23, 42, 0.82)',
          padding: '0.35rem 0.65rem',
          borderRadius: '6px',
          fontSize: '0.72rem',
          color: editingPoint ? '#fde68a' : '#cbd5e1',
          border: editingPoint ? '1px solid #f59e0b' : 'none',
        }}
      >
        {isPublic
          ? 'माउस तानेर क्यामेरा घुमाउनुहोस्, स्क्रोल गरी Zoom गर्नुहोस्, वा पिनमा क्लिक गर्नुहोस्।'
          : editingPoint
          ? `🎯 '${editingPoint.name}' लाई माउसले ३D भू-धरातलमा तानेर वा क्लिक गरी सार्नुहोस्`
          : '💡 पिनमा क्लिक गरी GPS स्थान सम्पादन/सार्नुहोस् • खाली ठाउँ तानेर ३D क्यामेरा घुमाउनुहोस्'}
      </div>
    </div>
  );
};

export default Terrain3DView;

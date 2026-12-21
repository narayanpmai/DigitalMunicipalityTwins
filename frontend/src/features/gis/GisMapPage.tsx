import React, { lazy, Suspense, useState, useMemo, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSensorsSocket } from '../../api/socket';
import { municipalityApi, type SensorItem } from '../../api/municipality';
import { tourismApi, type Hotel, type Destination } from '../../api/tourism';
import { disasterApi, type Shelter } from '../../api/disaster';
import { complaintsApi } from '../../api/complaints';
import type { Complaint } from '../../types/complaint';
import { citizenServicesApi } from '../../api/citizenServices';
import { sectoralApi } from '../../api/sectoral';
import { api } from '../../api/client';
import { cooperativesApi } from '../../api/cooperatives';
import { useTenant } from '../../context/TenantContext';
import { PalikaMap } from '../../components/maps/PalikaMap';
import { buildAllFacilities, type BufferResult } from './gisFacilityBuilder';
import { GisFacilitiesListPanel } from './components/GisFacilitiesListPanel';
import {
  Layers,
  Building,
  GraduationCap,
  HeartPulse,
  Radio,
  Compass,
  AlertTriangle,
  MapPin,
  Activity,
  Box,
  Map,
  CheckCircle2,
  Tent,
  MessageSquare,
  FileCheck,
  Truck,
  Accessibility,
  HardHat,
  Building2,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Landmark,
} from 'lucide-react';

const Terrain3DView = lazy(() =>
  import('../../components/maps/Terrain3DView').then((m) => ({ default: m.Terrain3DView })),
);
const GisSidePanelSimulationAndSensors = lazy(() =>
  import('./components/GisSidePanelSimulationAndSensors').then((m) => ({
    default: m.GisSidePanelSimulationAndSensors,
  })),
);
const GisFullscreenViewport = lazy(() =>
  import('./components/GisFullscreenViewport').then((m) => ({
    default: m.GisFullscreenViewport,
  })),
);

export const GisMapPage: React.FC<{ isPublic?: boolean }> = ({ isPublic = false }) => {
  const queryClient = useQueryClient();
  const { tenantId, settings } = useTenant();
  const [searchParams] = useSearchParams();
  const isPanchpokhari = useMemo(() => {
    const s = `${tenantId || ''} ${settings?.palika_name || ''}`.toLowerCase();
    return !s.trim() || s.includes('panchpokhari') || s.includes('पाँचपोखरी');
  }, [tenantId, settings?.palika_name]);
  const isRamechhap = useMemo(() => {
    const s = `${tenantId || ''} ${settings?.palika_name || ''}`.toLowerCase();
    return s.includes('ramechhap') || s.includes('रामेछाप');
  }, [tenantId, settings?.palika_name]);
  const { data: wardsData = [] } = useQuery<any[]>({
    queryKey: ['gis-wards-db', tenantId],
    queryFn: () => municipalityApi.getWards().catch(() => []),
    staleTime: 5 * 60 * 1000,
  });

  const wardOptions = useMemo(() => {
    if (Array.isArray(wardsData) && wardsData.length > 0) {
      const seen = new Set<number>();
      const normalized = wardsData
        .map((w: any) => {
          const wardNo = Number(w?.wardNo ?? w?.wardNumber ?? w?.ward_no ?? 0);
          return {
            wardNo,
            name: w?.name || `वडा नं. ${wardNo}`,
            chairperson: w?.wardChairName || w?.chairperson || '',
            secretary: w?.secretary || '',
            phone: w?.phone || '',
            officeLocation: w?.officeLocation || '',
            population: Number(w?.totalPopulation || w?.population || 0),
            households: Number(w?.households || 0),
            areaSqKm: Number(w?.areaSqKm || 0),
          };
        })
        .filter((w) => {
          if (!Number.isInteger(w.wardNo) || w.wardNo <= 0 || seen.has(w.wardNo)) return false;
          seen.add(w.wardNo);
          return true;
        })
        .sort((a, b) => a.wardNo - b.wardNo);
      if (normalized.length > 0) return normalized;
    }
    const fallbackCnt = Number(settings?.total_wards) || (isRamechhap ? 9 : 8);
    return Array.from({ length: fallbackCnt }, (_, i) => ({
      wardNo: i + 1,
      name: `वडा नं. ${i + 1}`,
      chairperson: '',
      secretary: '',
      phone: '',
      officeLocation: '',
      population: 0,
      households: 0,
      areaSqKm: 0,
    }));
  }, [wardsData, settings?.total_wards, isRamechhap]);

  const totalWards = wardOptions.length;
  const palikaDefaultCenter = useMemo<[number, number]>(() => {
    if (isRamechhap) return [27.326, 86.135];
    return [27.9736, 85.6425];
  }, [isRamechhap]);
  const urlFilter = searchParams.get('filter');
  const urlWard = searchParams.get('ward');
  const parseValidWard = (raw: string | null): number | 'all' => {
    if (!raw) return 'all';
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return 'all';
    const parsed = Number(trimmed);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 'all';
  };
  const initialType = (urlFilter === 'health' || urlFilter === 'health_post')
    ? 'health_post'
    : (urlFilter === 'ambulance'
      ? 'ambulance'
      : (urlFilter === 'social_care' || urlFilter === 'disability'
        ? 'social_care'
        : (urlFilter === 'project' || urlFilter === 'infrastructure')
          ? 'project'
          : (urlFilter === 'building_permit' || urlFilter === 'bps')
            ? 'building_permit'
            : (urlFilter === 'tourism' || urlFilter === 'viewpoint')
              ? 'viewpoint'
              : (urlFilter === 'hotel'
                ? 'hotel'
                : (urlFilter === 'shelter'
                  ? 'shelter'
                  : (urlFilter === 'agriculture'
                    ? 'agriculture'
                    : (urlFilter === 'complaint' || urlFilter === 'grievance'
                      ? 'complaint'
                      : (urlFilter === 'citizen_service' || urlFilter === 'sifarish'
                        ? 'citizen_service'
                        : 'all')))))));


  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [selectedWard, setSelectedWard] = useState<number | 'all'>(() => parseValidWard(urlWard));

  useEffect(() => {
    setSelectedWard(parseValidWard(urlWard));
  }, [urlWard]);

  const selectedWardInfo = useMemo(
    () => (selectedWard === 'all' ? null : wardOptions.find((w) => w.wardNo === selectedWard) || null),
    [selectedWard, wardOptions]
  );
  const [selectedType, setSelectedType] = useState<string>(initialType);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSideTab, setActiveSideTab] = useState<'facilities' | 'simulation' | 'sensors'>('facilities');

  // Fullscreen & Layout Expansion States
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [currentBaseLayer, setCurrentBaseLayer] = useState<'satellite' | 'streets' | 'topo'>('satellite');

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
  };

  // Keyboard shortcut: ESC key exits fullscreen mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Selected Location for Buffer / Risk Analysis
  const [selectedLocation, setSelectedLocation] = useState<{
    lat: number;
    lng: number;
    name?: string;
  }>(() =>
    isRamechhap
      ? { lat: 27.320147, lng: 86.081933, name: 'रामेछाप नगरपालिका कार्यालय (रामेछाप बजार)' }
      : { lat: 27.9736, lng: 85.6425, name: 'गाउँपालिका प्रशासकीय भवन (थाङपालधाप)' }
  );

  useEffect(() => {
    setSelectedLocation(
      isRamechhap
        ? { lat: 27.320147, lng: 86.081933, name: 'रामेछाप नगरपालिका कार्यालय (रामेछाप बजार)' }
        : { lat: 27.9736, lng: 85.6425, name: 'गाउँपालिका प्रशासकीय भवन (थाङपालधाप)' }
    );
  }, [isRamechhap]);

  const [bufferData, setBufferData] = useState<BufferResult | undefined>(undefined);

  const { data: facilities = [], isLoading: isLoadingFacilities } = useQuery({
    queryKey: ['gis-facilities'],
    queryFn: () => municipalityApi.getGisFacilities(),
  });

  const { data: businesses = [] } = useQuery<any[]>({
    queryKey: ['gis-businesses'],
    queryFn: () => api.get('/businesses').then((r: any) => r.data || []),
  });

  const { data: assets = [] } = useQuery<any[]>({
    queryKey: ['gis-assets'],
    queryFn: () => api.get('/assets').then((r: any) => r.data || []),
  });

  const { data: hotels = [] } = useQuery<Hotel[]>({
    queryKey: ['tourism-hotels'],
    queryFn: () => tourismApi.getHotels(),
  });

  const { data: destinations = [] } = useQuery<Destination[]>({
    queryKey: ['tourism-destinations'],
    queryFn: () => tourismApi.getDestinations(),
  });

  const { data: shelters = [] } = useQuery<Shelter[]>({
    queryKey: ['gis-shelters'],
    queryFn: () => disasterApi.getShelters(),
  });

  const { data: complaints = [] } = useQuery<Complaint[]>({
    queryKey: ['gis-complaints'],
    queryFn: () => complaintsApi.getAll(),
  });

  const { data: citizenServices = [] } = useQuery<any[]>({
    queryKey: ['gis-citizen-services'],
    queryFn: () => citizenServicesApi.getAll(),
  });

  const { data: ambulances = [] } = useQuery<any[]>({
    queryKey: ['gis-ambulances'],
    queryFn: () => sectoralApi.getAmbulanceContacts(),
  });

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['gis-projects'],
    queryFn: () => sectoralApi.getProjects({}),
  });

  const { data: buildingPermits = [] } = useQuery<any[]>({
    queryKey: ['gis-building-permits'],
    queryFn: () => api.get('/building-permits').then((r: any) => Array.isArray(r) ? r : r.data || []),
  });

  const { data: coops = [] } = useQuery<any[]>({
    queryKey: ['gis-cooperatives'],
    queryFn: () => cooperativesApi.list(),
  });

  const { data: schools = [] } = useQuery<any[]>({
    queryKey: ['gis-schools'],
    queryFn: () => sectoralApi.getSchools(),
  });

  const { data: naturalResources = [] } = useQuery<any[]>({
    queryKey: ['gis-natural-resources'],
    queryFn: () => api.get('/gis/natural-resources').then((r: any) => Array.isArray(r) ? r : r.data || []),
  });

  const { data: envRisks = [] } = useQuery<any[]>({
    queryKey: ['gis-environmental-risks'],
    queryFn: () => api.get('/gis/environmental-risks').then((r: any) => Array.isArray(r) ? r : r.data || []),
  });

  const { data: locationOverrides = {} } = useQuery<Record<string, { lat: number; lng: number }>>({
    queryKey: ['gis-location-overrides', tenantId],
    queryFn: () => api.get('/gis/location-overrides').then((r: any) => (r && typeof r === 'object' ? (r.data || r) : {})).catch(() => ({})),
    staleTime: 60 * 1000,
  });

  const allFacilities = useMemo(
    () =>
      buildAllFacilities({
        facilities,
        businesses,
        assets,
        hotels,
        destinations,
        shelters,
        complaints,
        citizenServices,
        ambulances,
        projects,
        buildingPermits,
        coops,
        schools,
        naturalResources,
        envRisks,
        locationOverrides,
        isPanchpokhari,
        isRamechhap,
        totalWards,
        palikaDefaultCenter,
        settings,
      }),
    [
      facilities,
      businesses,
      assets,
      hotels,
      destinations,
      shelters,
      complaints,
      citizenServices,
      ambulances,
      projects,
      buildingPermits,
      coops,
      schools,
      naturalResources,
      envRisks,
      locationOverrides,
      isPanchpokhari,
      isRamechhap,
      totalWards,
      palikaDefaultCenter,
      settings,
    ],
  );

  // IoT Sensors Query
  const { data: sensors = [], refetch: refetchSensors } = useQuery<SensorItem[]>({
    queryKey: ['iot-sensors'],
    queryFn: () => municipalityApi.getSensors(),
  });

  const effectiveSensors = useMemo(() => {
    const ovMap = locationOverrides || {};
    return sensors.map((s) => {
      const ov = ovMap[`sensor-${s.sensorId || s.id}`] || ovMap[s.id];
      if (ov && Number.isFinite(Number(ov.lat)) && Number.isFinite(Number(ov.lng))) {
        return { ...s, latitude: Number(ov.lat), longitude: Number(ov.lng) };
      }
      return s;
    });
  }, [sensors, locationOverrides]);

  useEffect(() => {
    const socket = getSensorsSocket();
    
    const handleSensorUpdate = (updatedSensor: SensorItem) => {
      queryClient.setQueryData<SensorItem[]>(['iot-sensors'], (oldSensors = []) => {
        const exists = oldSensors.find(s => s.sensorId === updatedSensor.sensorId);
        if (exists) {
          return oldSensors.map(s => s.sensorId === updatedSensor.sensorId ? updatedSensor : s);
        }
        return [...oldSensors, updatedSensor];
      });
    };

    socket.on('sensorUpdate', handleSensorUpdate);

    return () => {
      socket.off('sensorUpdate', handleSensorUpdate);
    };
  }, [queryClient]);

  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [editingPoint, setEditingPoint] = useState<{
    id: string;
    name: string;
    categoryNepali?: string;
    oldLat: number;
    oldLng: number;
    lat: number;
    lng: number;
    pickOnMap: boolean;
  } | null>(null);

  const handleStartEditPoint = (point: { id: string; name: string; categoryNepali?: string; lat: number; lng: number }) => {
    if (isPublic) return;
    setEditingPoint({
      id: point.id,
      name: point.name,
      categoryNepali: point.categoryNepali,
      oldLat: point.lat,
      oldLng: point.lng,
      lat: point.lat,
      lng: point.lng,
      pickOnMap: true,
    });
    setSelectedLocation({ lat: point.lat, lng: point.lng, name: point.name });
  };

  const handlePickEditCoordinates = (lat: number, lng: number) => {
    setEditingPoint((prev) => (prev ? { ...prev, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) } : prev));
    setSelectedLocation((prev) => ({
      ...prev,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    }));
  };

  const updateLocationMutation = useMutation({
    mutationFn: (data: { id: string; lat: number; lng: number }) =>
      api.put(`/gis/facilities/${encodeURIComponent(data.id)}/location`, { lat: data.lat, lng: data.lng }),
    onSuccess: (_, variables) => {
      queryClient.setQueryData<Record<string, { lat: number; lng: number }>>(
        ['gis-location-overrides', tenantId],
        (prev = {}) => ({ ...prev, [variables.id]: { lat: variables.lat, lng: variables.lng } })
      );
      [
        ['gis-facilities'],
        ['gis-location-overrides', tenantId],
        ['iot-sensors'],
        ['gis-wards-db', tenantId],
        ['tourism-destinations'],
        ['gis-shelters'],
        ['gis-schools'],
        ['gis-natural-resources'],
        ['gis-cooperatives'],
        ['gis-projects'],
        ['gis-building-permits'],
        ['gis-complaints'],
      ].forEach((qk) => queryClient.invalidateQueries({ queryKey: qk }));
      setEditingPoint(null);
      setSelectedLocation((prev) => ({
        ...prev,
        lat: variables.lat,
        lng: variables.lng,
      }));
      setSaveSuccessMessage(`✅ GPS स्थान (${variables.lat.toFixed(5)}° N, ${variables.lng.toFixed(5)}° E) डेटाबेसमा स्थायी रूपमा सुरक्षित भयो!`);
      setTimeout(() => setSaveSuccessMessage(null), 6000);
    },
    onError: () => {
      toast.error('स्थान अद्यावधिक गर्दा प्राविधिक त्रुटि भयो।');
    },
  });

  const handleUpdateLocation = (id: string, lat: number, lng: number) => {
    updateLocationMutation.mutate({ id, lat, lng });
  };

  // Facility Counts by Category
  const counts = useMemo(() => {
    const health = allFacilities.filter((f) => f.type === 'health_post' || f.type === 'hospital').length;
    const school = allFacilities.filter((f) => f.type === 'school').length;
    const wardOffice = allFacilities.filter((f) => f.type === 'ward_office').length;
    const viewpoint = allFacilities.filter((f) => f.type === 'viewpoint' || f.type === 'destination').length;
    const hotel = allFacilities.filter((f) => f.type === 'hotel').length;
    const shelter = allFacilities.filter((f) => f.type === 'shelter').length;
    const agriculture = allFacilities.filter((f) => f.type === 'agriculture').length;
    const complaint = allFacilities.filter((f) => f.type === 'complaint').length;
    const citizenService = allFacilities.filter((f) => f.type === 'citizen_service').length;
    const ambulance = allFacilities.filter((f) => f.type === 'ambulance').length;
    const socialCare = allFacilities.filter((f) => f.type === 'social_care').length;
    const project = allFacilities.filter((f) => f.type === 'project').length;
    const buildingPermit = allFacilities.filter((f) => f.type === 'building_permit').length;
    const cooperative = allFacilities.filter((f) => f.type === 'cooperative').length;
    return {
      all: allFacilities.length,
      health,
      school,
      wardOffice,
      viewpoint,
      hotel,
      shelter,
      agriculture,
      complaint,
      citizenService,
      ambulance,
      socialCare,
      project,
      buildingPermit,
      cooperative,
    };
  }, [allFacilities]);


  // Filtered Facilities based on Ward, Type & Search
  const filteredFacilities = useMemo(() => {
    return allFacilities.filter((fac) => {
      const matchesWard = selectedWard === 'all' || fac.wardNo === selectedWard;

      const matchesType =
        selectedType === 'all'
          ? true
          : selectedType === 'health_post'
          ? fac.type === 'health_post' || fac.type === 'hospital'
          : selectedType === 'viewpoint'
          ? fac.type === 'viewpoint' || fac.type === 'destination'
          : selectedType === 'shelter'
          ? fac.type === 'shelter'
          : selectedType === 'agriculture'
          ? fac.type === 'agriculture'
          : selectedType === 'complaint'
          ? fac.type === 'complaint'
          : selectedType === 'citizen_service'
          ? fac.type === 'citizen_service'
          : selectedType === 'ambulance'
          ? fac.type === 'ambulance'
          : selectedType === 'social_care'
          ? fac.type === 'social_care'
          : selectedType === 'project'
          ? fac.type === 'project'
          : selectedType === 'building_permit'
          ? fac.type === 'building_permit'
          : fac.type === selectedType;


      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        fac.name.toLowerCase().includes(query) ||
        (fac.categoryNepali && fac.categoryNepali.toLowerCase().includes(query)) ||
        (fac.contact && fac.contact.includes(query)) ||
        `वडा ${fac.wardNo}`.includes(query) ||
        `ward ${fac.wardNo}`.includes(query);

      return matchesWard && matchesType && matchesSearch;
    });
  }, [allFacilities, selectedWard, selectedType, searchQuery]);

  const activeAlerts = sensors.filter((s) => s.status === 'Warning' || s.status === 'Critical');

  // Select a facility for Map navigation and buffer analysis
  const handleSelectFacility = (fac: { lat: number; lng: number; name: string }) => {
    setSelectedLocation({ lat: fac.lat, lng: fac.lng, name: fac.name });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={28} color="var(--primary)" />
            <span>डिजिटल ट्विन GIS नक्सा तथा ३D भू-धरातल</span>
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            सार्वजनिक पूर्वाधार (स्वास्थ्य सेवा, शिक्षा प्रणाली, वडा कार्यालय) को GPS नक्साङ्कन, Shapely बफर विश्लेषण र प्रत्यक्ष IoT सेन्सर टेलिमेट्री
          </p>
        </div>

        {/* 2D / 3D Mode Switcher & Fullscreen Action */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.4rem', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '8px' }}>
            <button
              onClick={() => setViewMode('2d')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.9rem',
                borderRadius: '6px',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                backgroundColor: viewMode === '2d' ? 'var(--primary)' : 'transparent',
                color: viewMode === '2d' ? '#ffffff' : 'var(--text-muted)',
                transition: 'all 0.15s ease',
              }}
            >
              <Map size={16} />
              <span>२D GIS नक्सा</span>
            </button>
            <button
              onClick={() => setViewMode('3d')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.9rem',
                borderRadius: '6px',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                backgroundColor: viewMode === '3d' ? '#0284c7' : 'transparent',
                color: viewMode === '3d' ? '#ffffff' : 'var(--text-muted)',
                transition: 'all 0.15s ease',
              }}
            >
              <Box size={16} />
              <span>३D डिजिटल ट्विन भू-धरातल</span>
            </button>
          </div>

          {/* Direct Link to Land Classification Twin */}
          <Link
            to={isPublic ? "/land-classification" : "/app/land-classification"}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.85rem',
              backgroundColor: '#10b981',
              color: '#ffffff',
              boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            <Compass size={16} />
            <span>जग्गा वर्गीकरण तथा भू-उपयोग नक्सा</span>
          </Link>

          {/* Quick Base Layer Switcher (Normal View) */}
          {viewMode === '2d' && (
            <div style={{ display: 'flex', gap: '0.3rem', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '8px' }}>
              <button
                onClick={() => setCurrentBaseLayer('satellite')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  backgroundColor: currentBaseLayer === 'satellite' ? '#059669' : 'transparent',
                  color: currentBaseLayer === 'satellite' ? '#ffffff' : 'var(--text-muted)',
                  boxShadow: currentBaseLayer === 'satellite' ? '0 1px 4px rgba(5, 150, 105, 0.3)' : 'none',
                  transition: 'all 0.15s ease',
                }}
                title="स्याटेलाइट भ्यू (Satellite Hybrid Imagery)"
              >
                <span>🛰️ स्याटेलाइट</span>
              </button>
              <button
                onClick={() => setCurrentBaseLayer('streets')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  backgroundColor: currentBaseLayer === 'streets' ? '#0284c7' : 'transparent',
                  color: currentBaseLayer === 'streets' ? '#ffffff' : 'var(--text-muted)',
                  transition: 'all 0.15s ease',
                }}
                title="सडक नक्सा (Street Map)"
              >
                <span>🗺️ सडक</span>
              </button>
              <button
                onClick={() => setCurrentBaseLayer('topo')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  backgroundColor: currentBaseLayer === 'topo' ? '#d97706' : 'transparent',
                  color: currentBaseLayer === 'topo' ? '#ffffff' : 'var(--text-muted)',
                  transition: 'all 0.15s ease',
                }}
                title="टोपोग्राफी धरातल (Topographic Contour)"
              >
                <span>🏔️ टोपो</span>
              </button>
            </div>
          )}

          <button
            onClick={toggleFullscreen}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: '1.5px solid var(--primary, #0284c7)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              backgroundColor: isFullscreen ? 'var(--primary, #0284c7)' : '#eff6ff',
              color: isFullscreen ? '#ffffff' : 'var(--primary, #0284c7)',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.15)',
              transition: 'all 0.15s ease',
            }}
            title="नक्सालाई पुरै स्क्रिनभरि हेर्नुहोस् (Full Page / Fullscreen)"
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{isFullscreen ? 'सामान्य दृश्य (Exit)' : '⛶ फुलपेज नक्सा (Full Page)'}</span>
          </button>
        </div>
      </div>

      {/* Overview Stat Chips */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '0.75rem',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            border: '1px solid #bfdbfe',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: 600 }}>कूल संकलित पूर्वाधार (GPS)</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1e3a8a' }}>{counts.all}</div>
          </div>
          <Layers size={28} color="#3b82f6" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 600 }}>स्वास्थ्य सेवा पूर्वाधार</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#7f1d1d' }}>{counts.health}</div>
          </div>
          <HeartPulse size={28} color="#ef4444" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            border: '1px solid #bbf7d0',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 600 }}>शिक्षा प्रणाली (विद्यालय)</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#14532d' }}>{counts.school}</div>
          </div>
          <GraduationCap size={28} color="#10b981" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
            border: '1px solid #bae6fd',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>वडा तथा प्रशासकीय कार्यालय</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0c4a6e' }}>{counts.wardOffice}</div>
          </div>
          <Building size={28} color="#0284c7" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 600 }}>पर्यटन तथा सम्पदा केन्द्र</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#78350f' }}>{counts.viewpoint}</div>
          </div>
          <Compass size={28} color="#f59e0b" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
            border: '1px solid #a7f3d0',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('shelter')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 600 }}>सुरक्षित आश्रयस्थल (Shelters)</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#064e3b' }}>{counts.shelter}</div>
          </div>
          <Tent size={28} color="#059669" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            border: '1px solid #bbf7d0',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('agriculture')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#166534', fontWeight: 600 }}>कृषि तथा पशुपन्छी केन्द्र</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#14532d' }}>{counts.agriculture}</div>
          </div>
          <span style={{ fontSize: '26px' }}>🌾</span>
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
            border: '1px solid #fed7aa',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('complaint')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#c2410c', fontWeight: 600 }}>दर्ता जनगुनासो (Hello Palika)</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#9a3412' }}>{counts.complaint}</div>
          </div>
          <MessageSquare size={28} color="#ea580c" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
            border: '1px solid #c7d2fe',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('citizen_service')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 600 }}>नागरिक सेवा तथा ई-सिफारिस डेस्क</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#3730a3' }}>{counts.citizenService}</div>
          </div>
          <FileCheck size={28} color="#6366f1" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('ambulance')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 600 }}>सक्रिय एम्बुलेन्स सेवा (२४/७)</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#7f1d1d' }}>{counts.ambulance}</div>
          </div>
          <Truck size={28} color="#dc2626" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)',
            border: '1px solid #e9d5ff',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('social_care')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#6b21a8', fontWeight: 600 }}>अपाङ्गता तथा ज्येष्ठ नागरिक केन्द्र</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#581c87' }}>{counts.socialCare}</div>
          </div>
          <Accessibility size={28} color="#7c3aed" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('project')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600 }}>विकास पूर्वाधार आयोजना</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#92400e' }}>{counts.project}</div>
          </div>
          <HardHat size={28} color="#d97706" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
            border: '1px solid #bae6fd',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('building_permit')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>e-BPS भवन नक्सापास</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0c4a6e' }}>{counts.buildingPermit}</div>
          </div>
          <Building2 size={28} color="#0284c7" />
        </div>

        <div
          style={{
            background: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)',
            border: '1px solid #99f6e4',
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
          }}
          onClick={() => setSelectedType('cooperative')}
        >
          <div>
            <div style={{ fontSize: '0.75rem', color: '#0f766e', fontWeight: 600 }}>सहकारी संस्था (COPOMIS)</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#115e59' }}>{counts.cooperative}</div>
          </div>
          <Landmark size={28} color="#0d9488" />
        </div>
      </div>


      {/* Active Sensor Alert Banner if any */}
      {activeAlerts.length > 0 && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#fee2e2',
            border: '1px solid #fca5a5',
            color: '#991b1b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={20} />
            <span>
              <strong>🚨 विपद् सतर्कता अलर्ट:</strong> {activeAlerts.map((a) => `${a.name} मा खतरा सीमा पार (${a.lastValue} ${a.unit})`).join(', ')}
            </span>
          </div>
          <button
            onClick={() => setActiveSideTab('sensors')}
            style={{
              background: '#b91c1c',
              color: '#ffffff',
              border: 'none',
              padding: '0.25rem 0.65rem',
              borderRadius: '4px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            सेन्सर हेर्नुहोस् &rarr;
          </button>
        </div>
      )}

      {/* Save Location Success Notification Banner */}
      {saveSuccessMessage && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#ecfdf5',
            border: '1.5px solid #10b981',
            color: '#065f46',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.85rem',
            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <CheckCircle2 size={20} color="#10b981" />
            <span>{saveSuccessMessage}</span>
          </div>
          <button
            onClick={() => setSaveSuccessMessage(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#047857',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.9rem',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Filters Bar (Only relevant for 2D Map) */}
      <div
        className="dt-card"
        style={{
          padding: '0.75rem 1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        {/* Modern Layer Toggles (Filter Chips) */}
        <div 
          style={{ 
            display: 'flex', 
            gap: '0.6rem', 
            flexWrap: 'wrap',
            paddingBottom: '0.5rem',
            paddingTop: '0.25rem',
            width: '100%',
          }}
        >
          
          {[
            { id: 'all', label: 'सबै पूर्वाधार', count: counts.all, icon: <Layers size={15} /> },
            { id: 'health_post', label: 'स्वास्थ्य सेवा', count: counts.health, icon: <HeartPulse size={15} /> },
            { id: 'school', label: 'शिक्षा प्रणाली', count: counts.school, icon: <GraduationCap size={15} /> },
            { id: 'ward_office', label: 'वडा/प्रशासकीय कार्यालय', count: counts.wardOffice, icon: <Building size={15} /> },
            { id: 'viewpoint', label: 'पर्यटन तथा सम्पदा', count: counts.viewpoint, icon: <Compass size={15} /> },
            { id: 'hotel', label: 'होटल/होमस्टे', count: counts.hotel, icon: <Tent size={15} /> },
            { id: 'shelter', label: 'सुरक्षित आश्रयस्थल', count: counts.shelter, icon: <Tent size={15} color={selectedType === 'shelter' ? '#fff' : '#059669'} /> },
            { id: 'agriculture', label: 'कृषि तथा पशुपन्छी', count: counts.agriculture, icon: <span style={{ fontSize: '1rem', lineHeight: 1 }}>🌾</span> },
            { id: 'complaint', label: 'जनगुनासो', count: counts.complaint, icon: <MessageSquare size={15} /> },
            { id: 'citizen_service', label: 'नागरिक सेवा डेस्क', count: counts.citizenService, icon: <FileCheck size={15} /> },
            { id: 'ambulance', label: 'एम्बुलेन्स सेवा', count: counts.ambulance, icon: <Truck size={15} /> },
            { id: 'social_care', label: 'सामाजिक सुरक्षा', count: counts.socialCare, icon: <Accessibility size={15} /> },
            { id: 'project', label: 'विकास आयोजना', count: counts.project, icon: <HardHat size={15} /> },
            { id: 'building_permit', label: 'e-BPS नक्सापास', count: counts.buildingPermit, icon: <Building2 size={15} /> },
          ].map((tab) => {
            const isActive = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedType(tab.id)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.4rem',
                  padding: '0.45rem 1.1rem',
                  borderRadius: '9999px',
                  border: isActive ? '1px solid transparent' : '1px solid #e2e8f0',
                  background: isActive ? 'linear-gradient(135deg, var(--primary) 0%, #2563eb 100%)' : '#ffffff',
                  color: isActive ? '#ffffff' : '#475569',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: isActive ? '0 4px 10px rgba(37, 99, 235, 0.25)' : '0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  outline: 'none',
                  flexShrink: 0
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 3px 6px rgba(0,0,0,0.08)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = '#ffffff';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                  }
                }}
              >
                {tab.icon}
                <span>{tab.label} <span style={{ opacity: isActive ? 0.9 : 0.6, fontSize: '0.8rem', marginLeft: '0.1rem' }}>({tab.count})</span></span>
              </button>
            );
          })}
        </div>


        {/* Ward Selector & Layout Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>वडा छान्नुहोस्:</span>
            <select
              className="dt-select"
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              style={{ minWidth: '160px' }}
            >
              <option value="all">सबै वडाहरू (१ - {totalWards})</option>
              {wardOptions.map((w) => (
                <option key={w.wardNo} value={w.wardNo}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Toggle Side Panel Button */}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.8rem',
              borderRadius: '6px',
              border: '1px solid var(--border)',
              backgroundColor: isSidebarCollapsed ? '#f1f5f9' : '#ffffff',
              color: isSidebarCollapsed ? 'var(--primary, #0284c7)' : 'var(--text-muted)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            title={isSidebarCollapsed ? 'दायाँ प्यानल देखाउनुहोस्' : 'दायाँ प्यानल लुकाउनुहोस् (नक्सालाई फराकिलो बनाउनुहोस्)'}
          >
            {isSidebarCollapsed ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}
            <span>{isSidebarCollapsed ? 'प्यानल देखाउनुहोस्' : 'प्यानल लुकाउनुहोस्'}</span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.95rem',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: 'var(--primary, #0284c7)',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
              transition: 'all 0.15s ease',
            }}
            title="नक्सालाई पुरै स्क्रिनभरि फुलपेज बनाउनुहोस्"
          >
            <Maximize2 size={16} />
            <span>फुलपेज (Full Page)</span>
          </button>
        </div>
      </div>

      {/* Selected Ward Office Live Details Banner */}
      {selectedWard !== 'all' && (
        <div
          className="dt-card"
          style={{
            marginBottom: '1rem',
            padding: '0.85rem 1.15rem',
            background: 'linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%)',
            border: '1px solid #bfdbfe',
            borderLeft: '4px solid #0284c7',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building size={17} color="#0284c7" />
              <span>{selectedWardInfo?.name || `वडा नं. ${selectedWard}`} — वडा कार्यालय विवरण</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem', fontSize: '0.8rem', color: '#334155' }}>
              {selectedWardInfo?.chairperson && <span><strong>वडाध्यक्ष:</strong> {selectedWardInfo.chairperson}</span>}
              {selectedWardInfo?.phone && <span><strong>सम्पर्क:</strong> {selectedWardInfo.phone}</span>}
              {selectedWardInfo?.officeLocation && <span><strong>कार्यालय स्थान:</strong> {selectedWardInfo.officeLocation}</span>}
              {selectedWardInfo && selectedWardInfo.population > 0 && (
                <span><strong>जनसंख्या:</strong> {selectedWardInfo.population.toLocaleString()}</span>
              )}
              {selectedWardInfo && selectedWardInfo.households > 0 && (
                <span><strong>घरधुरी:</strong> {selectedWardInfo.households.toLocaleString()}</span>
              )}
              {selectedWardInfo && selectedWardInfo.areaSqKm > 0 && (
                <span><strong>क्षेत्रफल:</strong> {selectedWardInfo.areaSqKm} वर्ग कि.मि.</span>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Link
              to={`/facilities/ward_office/w_${selectedWard}`}
              style={{
                padding: '0.42rem 0.85rem',
                borderRadius: '6px',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              वडा प्रोफाइल पृष्ठ →
            </Link>
            <button
              type="button"
              onClick={() => setSelectedWard('all')}
              style={{
                padding: '0.42rem 0.75rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              सबै वडा देखाउनुहोस्
            </button>
          </div>
        </div>
      )}

      {/* Interactive 2D/3D Point Coordinate & Move Editor Bar */}
      {editingPoint && !isPublic && (
        <div
          className="dt-card"
          style={{
            marginBottom: '0.25rem',
            padding: '0.85rem 1.1rem',
            background: 'linear-gradient(90deg, #fffbeb 0%, #fef3c7 100%)',
            border: '2px solid #f59e0b',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: '220px' }}>
            <div style={{ fontWeight: 800, fontSize: '0.94rem', color: '#78350f', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <MapPin size={16} color="#d97706" />
              <span>{editingPoint.name}</span>
              <span style={{ fontSize: '0.7rem', padding: '1px 7px', borderRadius: '999px', backgroundColor: '#fde68a', color: '#92400e' }}>
                {viewMode === '3d' ? '३D स्थान सम्पादन' : '2D स्थान सम्पादन'}
              </span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#92400e' }}>
              {editingPoint.pickOnMap
                ? `🎯 नक्सा/${viewMode === '3d' ? '३D भू-धरातल' : 'नक्सा'} मा क्लिक गरी वा सिधै अक्षांश/देशान्तर बदलेर सुरक्षित गर्नुहोस्`
                : 'अक्षांश/देशान्तर प्रविष्ट गर्नुहोस् वा "नक्सामा क्लिक गरी सार्नुहोस्" सक्रिय गर्नुहोस्'}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.55rem' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#78350f', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              Lat:
              <input
                type="number"
                step="0.00001"
                value={editingPoint.lat}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val)) handlePickEditCoordinates(val, editingPoint.lng);
                }}
                style={{ width: '112px', padding: '0.36rem 0.5rem', borderRadius: '6px', border: '1px solid #d97706', fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 700 }}
              />
            </label>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#78350f', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              Lng:
              <input
                type="number"
                step="0.00001"
                value={editingPoint.lng}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val)) handlePickEditCoordinates(editingPoint.lat, val);
                }}
                style={{ width: '112px', padding: '0.36rem 0.5rem', borderRadius: '6px', border: '1px solid #d97706', fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 700 }}
              />
            </label>

            <button
              type="button"
              onClick={() => setEditingPoint((prev) => (prev ? { ...prev, pickOnMap: !prev.pickOnMap } : prev))}
              style={{
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                border: '1px solid #d97706',
                backgroundColor: editingPoint.pickOnMap ? '#d97706' : '#ffffff',
                color: editingPoint.pickOnMap ? '#ffffff' : '#92400e',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {editingPoint.pickOnMap ? '🎯 क्लिक/ड्र्याग सक्रिय' : '🎯 नक्सामा क्लिक गरी सार्नुहोस्'}
            </button>

            <button
              type="button"
              disabled={updateLocationMutation.isPending}
              onClick={() => handleUpdateLocation(editingPoint.id, editingPoint.lat, editingPoint.lng)}
              style={{
                padding: '0.42rem 0.9rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#059669',
                color: '#ffffff',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {updateLocationMutation.isPending ? 'सुरक्षित हुँदै...' : '💾 सुरक्षित गर्नुहोस्'}
            </button>

            <button
              type="button"
              onClick={() => setEditingPoint(null)}
              style={{
                padding: '0.42rem 0.7rem',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ✕ रद्द
            </button>
          </div>
        </div>
      )}

      {/* Map + Side Panel Layout */}
      <style>{`
        .gis-main-split {
          display: grid;
          grid-template-columns: ${isSidebarCollapsed ? '1fr' : 'minmax(0, 1.8fr) minmax(340px, 1.2fr)'};
          gap: 1.25rem;
          transition: all 0.25s ease;
        }
        @media (max-width: 960px) {
          .gis-main-split {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div className="gis-main-split">
        {/* Map / 3D Canvas Container */}
        <div className="dt-card" style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', position: 'relative' }}>
          {/* Quick Floating Action Bar on the Map */}
          <div style={{ position: 'absolute', top: '12px', left: '56px', zIndex: 999, display: 'flex', gap: '6px' }}>
            <button
              onClick={toggleFullscreen}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid rgba(0, 0, 0, 0.2)',
                borderRadius: '6px',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)',
                padding: '5px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 700,
                color: '#0284c7',
              }}
              title="नक्सालाई पुरै स्क्रिनभरि फुलपेज बनाउनुहोस् (Full Page)"
            >
              <Maximize2 size={13} color="#0284c7" />
              <span>फुलपेज नक्सा</span>
            </button>
            {isSidebarCollapsed && (
              <button
                onClick={() => setIsSidebarCollapsed(false)}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid rgba(0, 0, 0, 0.2)',
                  borderRadius: '6px',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)',
                  padding: '5px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#334155',
                }}
                title="पूर्वाधार तथा सेन्सर सूची प्यानल देखाउनुहोस्"
              >
                <PanelRightOpen size={13} />
                <span>प्यानल खोल्नुहोस्</span>
              </button>
            )}
          </div>

          {viewMode === '2d' ? (
            <PalikaMap
              facilities={filteredFacilities}
              sensors={effectiveSensors}
              center={palikaDefaultCenter}
              selectedWard={selectedWard}
              selectedLocation={selectedLocation}
              editingPoint={editingPoint}
              isPublic={isPublic}
              baseLayer={currentBaseLayer}
              onBaseLayerChange={setCurrentBaseLayer}
              onUpdateLocation={isPublic ? undefined : handleUpdateLocation}
              onStartEditPoint={isPublic ? undefined : handleStartEditPoint}
              onPickEditCoordinates={isPublic ? undefined : handlePickEditCoordinates}
              height={isSidebarCollapsed ? '780px' : '650px'}
              bufferData={bufferData}
              onSelectLocation={(lat, lng, name) => {
                setSelectedLocation({ lat, lng, name });
                setActiveSideTab('simulation');
                if (isSidebarCollapsed) setIsSidebarCollapsed(false);
              }}
            />
          ) : (
            <Suspense fallback={<div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>३D भू-धरातल लोड हुँदैछ...</div>}>
              <Terrain3DView
                facilities={filteredFacilities}
                sensors={effectiveSensors}
                center={palikaDefaultCenter}
                selectedWard={selectedWard}
                isPanchpokhari={isPanchpokhari}
                isPublic={isPublic}
                editingPoint={editingPoint}
                onStartEditPoint={isPublic ? undefined : handleStartEditPoint}
                onPickEditCoordinates={isPublic ? undefined : handlePickEditCoordinates}
                onSelectLocation={(lat, lng, name) => {
                  setSelectedLocation({ lat, lng, name });
                }}
                height={isSidebarCollapsed ? '780px' : '650px'}
              />
            </Suspense>
          )}

          <div style={{ padding: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Radio size={14} color="#0284c7" />
              <span>
                {viewMode === '2d'
                  ? '💡 सुझाव: नक्सामा कुनै पनि पिनमा क्लिक गर्दा GPS विवरण र Shapely Geodesic बफर विश्लेषण सक्रिय हुन्छ।'
                  : '💡 सुझाव: माउस थिचेर ३D क्यामेरा घुमाउनुहोस्, स्क्रोल गरेर उचाइ (Zoom) हेर्नुहोस्।'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ color: '#ef4444' }}>● स्वास्थ्य</span>
              <span style={{ color: '#10b981' }}>● शिक्षा</span>
              <span style={{ color: '#0284c7' }}>● वडा कार्यालय</span>
              <span style={{ color: '#f59e0b' }}>● पर्यटन</span>
              <span style={{ color: '#a855f7' }}>● होटल ({counts.hotel})</span>
              <span style={{ color: '#6366f1' }}>● व्यवसाय ({businesses.length})</span>
              <span style={{ color: '#059669' }}>● सार्वजनिक जिन्सी ({assets.length})</span>
            </div>
          </div>
        </div>

        {/* Right Side Panel with 3 Tabs */}
        {!isSidebarCollapsed && (
          <div className="dt-card" style={{ display: 'flex', flexDirection: 'column', height: '710px', overflow: 'hidden' }}>
          {/* Tab Navigation */}
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: '0.5rem' }}>
            <button
              onClick={() => setActiveSideTab('facilities')}
              style={{
                flex: 1.2,
                padding: '0.65rem 0.4rem',
                border: 'none',
                background: 'none',
                fontWeight: activeSideTab === 'facilities' ? 700 : 500,
                color: activeSideTab === 'facilities' ? 'var(--primary)' : 'var(--text-muted)',
                borderBottom: activeSideTab === 'facilities' ? '2px solid var(--primary)' : 'none',
                cursor: 'pointer',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
              }}
            >
              <Layers size={14} />
              <span>पूर्वाधार ({filteredFacilities.length})</span>
            </button>

            <button
              onClick={() => setActiveSideTab('simulation')}
              style={{
                flex: 1,
                padding: '0.65rem 0.4rem',
                border: 'none',
                background: 'none',
                fontWeight: activeSideTab === 'simulation' ? 700 : 500,
                color: activeSideTab === 'simulation' ? '#0284c7' : 'var(--text-muted)',
                borderBottom: activeSideTab === 'simulation' ? '2px solid #0284c7' : 'none',
                cursor: 'pointer',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
              }}
            >
              <Compass size={14} />
              <span>AI बफर</span>
            </button>

            <button
              onClick={() => setActiveSideTab('sensors')}
              style={{
                flex: 1.1,
                padding: '0.65rem 0.4rem',
                border: 'none',
                background: 'none',
                fontWeight: activeSideTab === 'sensors' ? 700 : 500,
                color: activeSideTab === 'sensors' ? '#10b981' : 'var(--text-muted)',
                borderBottom: activeSideTab === 'sensors' ? '2px solid #10b981' : 'none',
                cursor: 'pointer',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem',
              }}
            >
              <Activity size={14} />
              <span>IoT स्ट्रिम ({sensors.length})</span>
            </button>
          </div>

          {activeSideTab === 'facilities' && (
            <GisFacilitiesListPanel
              isLoadingFacilities={isLoadingFacilities}
              filteredFacilities={filteredFacilities}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              selectedLocation={selectedLocation}
              isPublic={isPublic}
              handleSelectFacility={handleSelectFacility}
              handleStartEditPoint={handleStartEditPoint}
              setActiveSideTab={setActiveSideTab}
            />
          )}

          {(activeSideTab === 'simulation' || activeSideTab === 'sensors') && (
            <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>लोड हुँदैछ...</div>}>
              <GisSidePanelSimulationAndSensors
                activeSideTab={activeSideTab}
                setActiveSideTab={setActiveSideTab}
                selectedLocation={selectedLocation}
                setSelectedLocation={setSelectedLocation}
                selectedWard={selectedWard}
                sensors={sensors}
                effectiveSensors={effectiveSensors}
                refetchSensors={refetchSensors}
                isPublic={isPublic}
                settings={settings}
                handleStartEditPoint={handleStartEditPoint}
                onBufferDataChange={setBufferData}
              />
            </Suspense>
          )}
        </div>
        )}
      </div>

      {isFullscreen && (
        <Suspense fallback={null}>
          <GisFullscreenViewport
            toggleFullscreen={toggleFullscreen}
            settings={settings}
            viewMode={viewMode}
            setViewMode={setViewMode}
            currentBaseLayer={currentBaseLayer}
            setCurrentBaseLayer={setCurrentBaseLayer}
            selectedType={selectedType}
            setSelectedType={setSelectedType}
            selectedWard={selectedWard}
            setSelectedWard={setSelectedWard}
            totalWards={totalWards}
            filteredFacilities={filteredFacilities}
            sensors={sensors}
            palikaDefaultCenter={palikaDefaultCenter}
            selectedLocation={selectedLocation}
            setSelectedLocation={setSelectedLocation}
            isPublic={isPublic}
            handleUpdateLocation={handleUpdateLocation}
            bufferData={bufferData}
            setActiveSideTab={setActiveSideTab}
            counts={counts}
            businessesCount={businesses.length}
            assetsCount={assets.length}
          />
        </Suspense>
      )}
    </div>
  );
};

export default GisMapPage;

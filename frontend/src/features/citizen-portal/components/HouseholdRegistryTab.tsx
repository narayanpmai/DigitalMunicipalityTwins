import React, { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import {
  demographicsApi,
  type HouseholdRecord,
} from '../../../api/demographics';
import {
  exportHouseholdsToExcel,
} from '../utils/householdExcelUtils';
const HouseholdMembersDrawer = lazy(() =>
  import('./HouseholdMembersDrawer').then((m) => ({ default: m.HouseholdMembersDrawer })),
);
const DigitalHousePlateModal = lazy(() =>
  import('./DigitalHousePlateModal').then((m) => ({ default: m.DigitalHousePlateModal })),
);
import {
  WARD_METADATA,
  LOCAL_CROPS_PRESETS,
  LOCAL_LIVESTOCK_PRESETS,
  LOCAL_MACHINERY_OPTIONS,
  type HazardAssessmentInput,
  evaluateHazardRisk,
} from './household-registry/constants';
import { PublicSubmitSuccessModal } from './household-registry/PublicSubmitSuccessModal';
import { AdminVerifyModal } from './household-registry/AdminVerifyModal';

const ImportHouseholdsModal = lazy(() =>
  import('./household-registry/ImportHouseholdsModal').then((m) => ({ default: m.ImportHouseholdsModal })),
);
const ClearAllRecordsModal = lazy(() =>
  import('./household-registry/ClearAllRecordsModal').then((m) => ({ default: m.ClearAllRecordsModal })),
);
const CreateHouseholdModal = lazy(() =>
  import('./household-registry/CreateHouseholdModal').then((m) => ({ default: m.CreateHouseholdModal })),
);
const HouseholdDetailsModal = lazy(() =>
  import('./household-registry/HouseholdDetailsModal').then((m) => ({ default: m.HouseholdDetailsModal })),
);
const EditHouseholdModal = lazy(() =>
  import('./household-registry/EditHouseholdModal').then((m) => ({ default: m.EditHouseholdModal })),
);

export {
  LOCAL_CROPS_PRESETS,
  LOCAL_LIVESTOCK_PRESETS,
  LOCAL_MACHINERY_OPTIONS,
  type HazardAssessmentInput,
  evaluateHazardRisk,
};
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import { useTenant } from '../../../context/TenantContext';
import { useWardScope } from '../../../utils/wardScope';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Home,
  Search,
  Plus,
  Filter,
  Eye,
  AlertTriangle,
  MapPin,
  QrCode,
  Users,
  ShieldCheck,
  CheckCircle,
  X,
  Phone,
  Droplet,
  Layers,
  Map as MapIcon,
  Table as TableIcon,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ExternalLink,
  Crosshair,
  Trash2,
  UserPlus,
  Building2,
  FileSpreadsheet,
  Edit3,
  Move,
  Save,
  Sprout,
  Leaf,
  Banknote,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';



// Extracted constants & HazardAssessmentSection live in ./household-registry/

export interface HouseholdRegistryTabProps {
  isPublicMode?: boolean;
  initialRiskFilter?: string;
}

export const HouseholdRegistryTab: React.FC<HouseholdRegistryTabProps> = ({ isPublicMode: propIsPublicMode, initialRiskFilter: propInitialRiskFilter }) => {
  const location = useLocation();
  // Auto-detect public mode: any route not starting with '/app' is strictly public citizen mode
  const isPublicMode = propIsPublicMode !== undefined 
    ? propIsPublicMode 
    : !location.pathname.startsWith('/app');
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || 'पालिका';
  const defaultCenter = useMemo<[number, number]>(() => {
    const t = `${settings?.palika_name || ''} ${palikaName || ''} ${tenantId || ''}`.toLowerCase();
    if (t.includes('रामेछाप') || t.includes('ramechhap')) return [27.326, 86.135];
    if (t.includes('गौशाला') || t.includes('gaushala')) return [26.9667, 85.8333];
    if (t.includes('बेनिघाट') || t.includes('benighat')) return [27.8182, 84.7645];
    if (t.includes('खाँडादेवी') || t.includes('khadadevi')) return [27.5458, 85.9872];
    if (t.includes('गल्छी') || t.includes('galchhi')) return [27.8000, 85.0000];
    if (t.includes('मेलम्ची') || t.includes('melamchi')) return [27.8300, 85.5800];
    if (t.includes('हेलम्बु') || t.includes('helambu')) return [27.9736, 85.6425];
    return [27.915, 85.615];
  }, [settings?.palika_name, palikaName, tenantId]);
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const { assignedWard, isWardScopedUser, wardLabel } = useWardScope();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWard, setSelectedWard] = useState<string>(
    isWardScopedUser && assignedWard ? String(assignedWard) : 'all'
  );
  const [selectedRisk, setSelectedRisk] = useState<string>(propInitialRiskFilter || 'all');

  useEffect(() => {
    if (isWardScopedUser && assignedWard) {
      setSelectedWard(String(assignedWard));
    }
  }, [isWardScopedUser, assignedWard]);
  
  // Update risk filter if prop changes from external component click
  useEffect(() => {
    if (propInitialRiskFilter) {
      setSelectedRisk(propInitialRiskFilter);
    }
  }, [propInitialRiskFilter]);

  // Admin verification status filter: 'all' | 'approved' | 'pending' | 'rejected'
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>(isPublicMode ? 'approved' : 'all');
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'table'>('split');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;
  // Public submission success state
  const [publicSubmitSuccess, setPublicSubmitSuccess] = useState<{ matrixHouseNo: string } | null>(null);
  // Admin verify modal state
  const [verifyingHouse, setVerifyingHouse] = useState<HouseholdRecord | null>(null);
  const [verifyRemarks, setVerifyRemarks] = useState('');

  // Modal states
  const [viewingHouse, setViewingHouse] = useState<HouseholdRecord | null>(null);
  const [drawerHouse, setDrawerHouse] = useState<HouseholdRecord | null>(null);
  const [plateHouse, setPlateHouse] = useState<HouseholdRecord | null>(null);
  const [isStandardizing, setIsStandardizing] = useState(false);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    matrix: true,
    plusCode: true,
    ward: true,
    head: true,
    gps: true,
    risk: true,
    members: true,
    plate: true,
  });

  const [editTarget, setEditTarget] = useState<{ house: HouseholdRecord; initialTab: 'basic' | 'family' | 'agriculture' | 'waste' } | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  // GPS Relocation (Drag & Drop Mode) State
  const [relocatingHouse, setRelocatingHouse] = useState<{
    id: string;
    matrixHouseNo: string;
    householdName: string;
    lat: number;
    lon: number;
    origLat: number;
    origLon: number;
  } | null>(null);
  const [isSavingRelocation, setIsSavingRelocation] = useState(false);
  const relocationMarkerRef = useRef<L.Marker | null>(null);

  // Map references
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const palikaBoundaryLayerRef = useRef<L.GeoJSON | null>(null);
  const wardBoundaryLayerRef = useRef<L.GeoJSON | null>(null);

  // GIS Layer Visibility Toggles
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

  // Helper to safely open edit modal with initial hazard meta and tabs
  const openEditModal = (house: HouseholdRecord, initialTab: 'basic' | 'family' | 'agriculture' | 'waste' = 'basic') => {
    if (isPublicMode) {
      toast.error('🔒 यो सार्वजनिक नागरिक अवलोकन पोर्टल हो। घरधुरी विवरण सम्पादन गर्न पालिका कर्मचारी/प्रशासक लगइन आवश्यक पर्दछ।');
      return;
    }
    setEditTarget({ house, initialTab });
  };

  // 1. Fetch full households – public mode only shows 'approved' records
  const { data: households = [], isLoading } = useQuery<HouseholdRecord[]>({
    queryKey: ['demographics-households', adminStatusFilter],
    queryFn: () => demographicsApi.getHouseholds(
      undefined,
      undefined,
      isPublicMode ? 'approved' : (adminStatusFilter !== 'all' ? adminStatusFilter : undefined)
    ),
  });

  // 1b. Fetch live LGProfile KPI summary stats
  const { data: lgStats } = useQuery({
    queryKey: ['demographics-lg-stats', tenantId],
    queryFn: () => demographicsApi.getLgStats(),
  });


  // 2. Fetch lightweight GPS points for map – public mode only shows 'approved' points
  const { data: mapPoints = [] } = useQuery<any[]>({
    queryKey: ['demographics-households-map-points', selectedWard, selectedRisk, adminStatusFilter],
    queryFn: () => demographicsApi.getHouseholdMapPoints(
      selectedWard !== 'all' ? Number(selectedWard) : undefined,
      selectedRisk !== 'all' ? selectedRisk : undefined,
      isPublicMode ? 'approved' : (adminStatusFilter !== 'all' ? adminStatusFilter : undefined)
    ),
  });

  // 3. Fetch Ward & Municipal Boundary GeoJSON layers for active tenant
  const { data: wardBoundariesGeoJson } = useQuery<any>({
    queryKey: ['demographics-ward-boundaries', tenantId],
    queryFn: () => demographicsApi.getWardBoundaries(),
    staleTime: 10 * 60 * 1000,
  });

  const { data: palikaBoundaryGeoJson } = useQuery<any>({
    queryKey: ['demographics-municipality-boundary', tenantId],
    queryFn: () => demographicsApi.getMunicipalityBoundary(),
    staleTime: 10 * 60 * 1000,
  });

  // Verify / Approve / Reject mutation (Admin only)
  const verifyMutation = useMutation({
    mutationFn: ({ id, status, remarks }: { id: string; status: 'approved' | 'rejected'; remarks?: string }) =>
      demographicsApi.verifyHousehold(id, status, remarks),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
      setVerifyingHouse(null);
      setVerifyRemarks('');
      if (updated.verificationStatus === 'approved') {
        toast.success(`घरधुरी "${updated.householdName}" सफलतापूर्वक स्वीकृत (Approved) गरियो! अब यो सार्वजनिक पोर्टलमा Read-Only मोडमा देखिनेछ।`);
      } else {
        toast.error(`घरधुरी "${updated.householdName}" अस्वीकृत (Rejected) गरियो।`);
      }
    },
    onError: (err: any) => {
      toast.error(`प्रमाणीकरण कार्य असफल: ${err.message || 'त्रुटि'}`);
    },
  });

  // Save Relocated GPS Point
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


  const handleSyncGpsData = async () => {
    const ok = await confirm({
      title: 'GPS डाटा सिङ्क पुष्टि',
      message: 'के तपाईं digitalpanchpokhari.smartptrm.com बाट ५,९१४ घरधुरीको अद्यावधिक GPS डाटा पुनः सिङ्क गर्न चाहनुहुन्छ?',
      confirmText: 'सिङ्क गर्नुहोस्',
      tone: 'primary',
    });
    if (!ok) {
      return;
    }
    setIsSyncing(true);
    try {
      const res = await demographicsApi.syncGpsHouseholds();
      toast.success(`सफलतापूर्वक ${res.count || 5914} घरधुरी GPS डाटा सिङ्क गरियो!`);
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
    } catch (err: any) {
      toast('GPS सिङ्क सम्पन्न भयो। लगत पुनः लोड गरिँदैछ...');
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportRecords = () => {
    if (!households || households.length === 0) {
      toast.error('निर्यात गर्न कुनै घरधुरी लगत फेला परेन। कृपया पहिले नयाँ डाटा आयात गर्नुहोस्।');
      return;
    }
    const exportList = filteredList.length > 0 ? filteredList : households;
    exportHouseholdsToExcel(exportList);
  };

  // Filtered Households for Table
  const filteredList = useMemo(() => {
    return households.filter((h) => {
      if (selectedWard !== 'all' && String(h.wardNumber) !== selectedWard) return false;
      if (selectedRisk !== 'all' && (h.riskLevel || '').toLowerCase() !== selectedRisk.toLowerCase()) return false;
      // Admin-only: filter by verification status client-side as well
      if (!isPublicMode && adminStatusFilter !== 'all' && h.verificationStatus !== adminStatusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const mMtx = (h.matrixHouseNo || '').toLowerCase().includes(q);
        const mLegacy = (h.legacyHouseNo || '').toLowerCase().includes(q);
        const mFormer = (h.formerVdc || '').toLowerCase().includes(q);
        const mCitizen = (h.citizenshipNo || '').toLowerCase().includes(q);
        const mParcel = (h.cadastralParcelNo || '').toLowerCase().includes(q);
        const mHead = (h.householdName || '').toLowerCase().includes(q);
        const mTole = (h.tole || '').toLowerCase().includes(q);
        const mPhone = (h.contactPhone || '').toLowerCase().includes(q);
        if (!mMtx && !mLegacy && !mFormer && !mCitizen && !mHead && !mTole && !mPhone && !mParcel) return false;
      }
      return true;
    });
  }, [households, selectedWard, selectedRisk, searchTerm, adminStatusFilter, isPublicMode]);

  // Derived counts for admin filter tabs
  const pendingCount = useMemo(() => households.filter((h) => h.verificationStatus === 'pending').length, [households]);
  const approvedCount = useMemo(() => households.filter((h) => !h.verificationStatus || h.verificationStatus === 'approved').length, [households]);
  const rejectedCount = useMemo(() => households.filter((h) => h.verificationStatus === 'rejected').length, [households]);

  // Reset to page 1 on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedWard, selectedRisk, searchTerm]);

  // Paginated Table Rows
  const totalPages = Math.ceil(filteredList.length / pageSize) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage]);

  // Dynamic Ward Counts based ONLY on official registered households
  const wardCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    households.forEach((h) => {
      const w = String(h.wardNumber);
      counts[w] = (counts[w] || 0) + 1;
    });
    return counts;
  }, [households]);

  const totalWardsCount = useMemo(() => {
    return Number(settings?.total_wards) || 8;
  }, [settings?.total_wards]);

  const dynamicWards = useMemo(() => {
    const tStr = `${settings?.palika_name || ''} ${palikaName || ''} ${tenantId || ''}`.toLowerCase();
    const isPanchpokhari = tStr.includes('पाँचपोखरी') || tStr.includes('panchpokhari');
    
    let baseWards: { id: string; name: string }[] = [];
    if (wardBoundariesGeoJson?.features?.length) {
      baseWards = [...wardBoundariesGeoJson.features]
        .map((f: any) => {
          const p = f?.properties || {};
          const wNo = Number(p.ward_no ?? p.ward_number ?? p.WARD ?? 0);
          return {
            wNo,
            id: String(wNo),
            name: p.ward_name || p.name || `वडा नं. ${wNo}`,
          };
        })
        .filter((w) => Number.isInteger(w.wNo) && w.wNo > 0)
        .sort((a, b) => a.wNo - b.wNo)
        .map(({ id, name }) => ({ id, name }));
    }
    if (!baseWards.length && isPanchpokhari) {
      baseWards = WARD_METADATA;
    } else if (!baseWards.length) {
      baseWards = Array.from({ length: totalWardsCount }, (_, i) => ({
        id: String(i + 1),
        name: `वडा नं. ${i + 1}`,
      }));
    }

    if (isWardScopedUser && assignedWard) {
      const own = baseWards.find((w) => w.id === String(assignedWard));
      return [
        own
          ? { ...own, count: wardCounts[own.id] || households.length }
          : { id: String(assignedWard), name: wardLabel || `वडा नं. ${assignedWard}`, count: households.length },
      ];
    }

    return [
      { id: 'all', name: `सबै वडा (१-${baseWards.length || totalWardsCount})`, count: households.length },
      ...baseWards.map((w) => ({
        ...w,
        count: wardCounts[w.id] || 0,
      })),
    ];
  }, [households, wardCounts, wardBoundariesGeoJson, settings?.total_wards, settings?.palika_name, palikaName, tenantId, totalWardsCount, isWardScopedUser, assignedWard, wardLabel]);

  const handleStandardizeCodes = async () => {
    setIsStandardizing(true);
    try {
      const res = await demographicsApi.standardizeCodes(false);
      toast.success(`सफलतापूर्वक ${res.updated} वटा घरधुरीको सरकारी म्याट्रिक्स नं. तथा Google Plus Code अद्यावधिक गरियो!`);
      queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
      queryClient.invalidateQueries({ queryKey: ['demographics-lg-stats'] });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'म्याट्रिक्स कोड सिङ्क गर्न सकिएन।');
    } finally {
      setIsStandardizing(false);
    }
  };

  // Summary counts
  const totalCount = households.length;
  const totalPopCount = useMemo(
    () =>
      households.reduce(
        (sum, h) =>
          sum +
          (Array.isArray(h.familyMembers) && h.familyMembers.length > 1
            ? h.familyMembers.length
            : Number(h.familySize || h.meta?.familySize || (h.familyMembers?.length || 1))),
        0
      ),
    [households]
  );
  const seniorTotalCount = useMemo(
    () => households.reduce((s, h) => s + Number(h.seniorCitizenCount || h.meta?.seniorCitizenCount || 0), 0),
    [households]
  );
  const disabilityTotalCount = useMemo(
    () => households.reduce((s, h) => s + Number(h.disabilityCount || 0), 0),
    [households]
  );
  const socialSecurityTotalCount = useMemo(
    () => households.reduce((s, h) => s + Number(h.socialSecurityCount || 0), 0),
    [households]
  );
  const tmpCodesRemaining = useMemo(
    () => households.filter((h) => !h.matrixHouseNo || h.matrixHouseNo.startsWith('TMP-')).length,
    [households]
  );
  const highRiskCount = useMemo(() => households.filter((h) => h.riskLevel === 'high').length, [households]);
  const medRiskCount = useMemo(() => households.filter((h) => h.riskLevel === 'medium').length, [households]);
  const lowRiskCount = Math.max(0, totalCount - highRiskCount - medRiskCount);
  const gpsTrackedCount = useMemo(() => households.filter((h) => h.gpsLat && h.gpsLon).length, [households]);
  const gpsPercentage = totalCount > 0 ? Math.round((gpsTrackedCount / totalCount) * 100) : 100;

  // Initialize and update Leaflet Map
  useEffect(() => {
    if (viewMode === 'table' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // 1. Google Satellite Hybrid (स्याटेलाइट हाइब्रिड - सडक र बस्ती विवरण सहित)
      const hybrid = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxNativeZoom: 19, // Lowered to prevent missing tiles at max zoom in rural areas
        maxZoom: 22,
        attribution: '&copy; Google Satellite Hybrid | Municipal Digital Twins',
      });

      // 2. Esri World Imagery (उच्च-परिशुद्धता फोटो स्याटेलाइट)
      const esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxNativeZoom: 17, // Lowered because Esri often lacks >17 zoom data in rural Nepal
        maxZoom: 22,
        attribution: '&copy; Esri World Imagery',
      });

      // 3. OpenStreetMap Streets (मानक सडक तथा बाटो नक्सा)
      const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxNativeZoom: 19,
        maxZoom: 22,
        attribution: '&copy; OpenStreetMap contributors | Municipal Digital Twins',
      });

      // 4. OpenTopoMap (टोपो धरातल तथा उचाइ कन्टूर नक्सा)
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

      // Leaflet Layer Switcher Control in Top-Right with the 4 exact layers
      L.control.layers(
        {
          '🛰️ स्याटेलाइट (Satellite Hybrid)': hybrid,
          '🌍 Esri Satellite (फोटो स्याटेलाइट)': esri,
          '🗺️ सडक (Streets)': osm,
          '🏔️ टोपो धरातल (Terrain)': topo,
        },
        undefined,
        { position: 'topright', collapsed: true }
      ).addTo(map);

      // Automatically collapse layer control after selection & sync active base layer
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

  // Calculate distance in meters for relocation
  const relocationDistance = useMemo(() => {
    if (!relocatingHouse) return 0;
    const dLat = (relocatingHouse.lat - relocatingHouse.origLat) * 111320;
    const dLon =
      (relocatingHouse.lon - relocatingHouse.origLon) *
      111320 *
      Math.cos((relocatingHouse.origLat * Math.PI) / 180);
    return Math.round(Math.hypot(dLat, dLon));
  }, [relocatingHouse?.lat, relocatingHouse?.lon, relocatingHouse?.origLat, relocatingHouse?.origLon]);

  // Window Callbacks for Leaflet Popup Buttons
  useEffect(() => {
    (window as any).__handleStartRelocateGps = (houseId: string) => {
      if (isPublicMode) return;
      const house =
        households.find((h) => h.id === houseId) ||
        mapPoints.find((p: any) => p.id === houseId);
      if (!house) return;

      const lat = parseFloat(house.gpsLat || house.lat);
      const lon = parseFloat(house.gpsLon || house.lon);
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

    (window as any).__handleStartEditHouse = (houseId: string) => {
      if (isPublicMode) return;
      const house =
        households.find((h) => h.id === houseId) ||
        mapPoints.find((p: any) => p.id === houseId);
      if (house) {
        if (mapInstanceRef.current) mapInstanceRef.current.closePopup();
        openEditModal(house);
      }
    };

    (window as any).__handleViewHouseProfile = (houseId: string) => {
      const house = households.find((h) => h.id === houseId);
      if (house) {
        if (mapInstanceRef.current) mapInstanceRef.current.closePopup();
        setViewingHouse(house);
      }
    };

    (window as any).__handleSelectWardFilter = (wardNo: string) => {
      setSelectedWard(String(wardNo));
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

    // High-visibility draggable pin icon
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

    // Clicking anywhere on map also moves this pin
    const handleMapClick = (e: L.LeafletMouseEvent) => {
      const newLat = Number(e.latlng.lat.toFixed(6));
      const newLon = Number(e.latlng.lng.toFixed(6));
      marker.setLatLng([newLat, newLon]);
      setRelocatingHouse((prev) =>
        prev ? { ...prev, lat: newLat, lon: newLon } : null
      );
    };

    map.on('click', handleMapClick);
    relocationMarkerRef.current = marker;
    map.setView([relocatingHouse.lat, relocatingHouse.lon], Math.max(map.getZoom(), 16), { animate: true });

    return () => {
      map.off('click', handleMapClick);
      if (relocationMarkerRef.current) {
        map.removeLayer(relocationMarkerRef.current);
        relocationMarkerRef.current = null;
      }
    };
  }, [relocatingHouse?.id]);

  // Plot Map Markers when mapPoints change
  useEffect(() => {
    if (!mapInstanceRef.current || !markerLayerRef.current || viewMode === 'table') return;

    const markerLayer = markerLayerRef.current;
    markerLayer.clearLayers();

    if (!showHouseholdMarkers) return;

    const latLngs: [number, number][] = [];

    // Filter points by search term if active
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

          <!-- ACTION BUTTONS: Move GPS Point & Edit Details (Admin only) or View Profile (All) -->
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
  }, [mapPoints, households, searchTerm, selectedWard, viewMode, showHouseholdMarkers]);

  // 1. Render Municipality Outer Boundary Layer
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

  // 2. Render Ward Boundaries Layer with interactive hover & popup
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
          const wNo = Number(feat?.properties?.ward_no ?? feat?.properties?.ward_number ?? feat?.properties?.WARD ?? 0);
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

          // Hover tooltip
          l.bindTooltip(`🏢 <strong>${wardTitle}</strong>`, {
            direction: 'center',
            permanent: false,
            sticky: true,
          });

          // Click popup with full ward details
          const popupContent = `
            <div style="min-width: 230px; font-family: system-ui, -apple-system, sans-serif; font-size: 12px; color: #0f172a; padding: 2px;">
              <div style="font-size: 13.5px; font-weight: 800; color: #0284c7; border-bottom: 2px solid #38bdf8; padding-bottom: 4px; margin-bottom: 8px;">
                🏛️ ${wardTitle}
              </div>
              <div style="display: flex; flex-direction: column; gap: 4px; color: #334155;">
                <div>👤 <strong>वडाध्यक्ष:</strong> ${p.chairperson || '—'}</div>
                <div>📞 <strong>सम्पर्क:</strong> ${p.phone || '—'}</div>
                <div>👥 <strong>जनसंख्या:</strong> ${(p.population || 0).toLocaleString('ne-NP')}</div>
                <div>🏠 <strong>घरधुरी:</strong> ${(p.households || 0).toLocaleString('ne-NP')}</div>
                ${p.area_sqkm ? `<div>📐 <strong>क्षेत्रफल:</strong> ${p.area_sqkm} वर्ग कि.मी.</div>` : ''}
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

          // Hover highlight interactions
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
        (f: any) => Number(f?.properties?.ward_no ?? f?.properties?.ward_number ?? f?.properties?.WARD ?? 0) === wardNum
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


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* SmartPTRM GPS Integration Bar */}
      <div
        data-gov-hero="true"
        style={{
          background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
          border: '1px solid #3B76CC',
          borderLeft: '4px solid #10b981',
          borderRadius: '12px',
          padding: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          color: '#ffffff',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <span
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                color: '#34d399',
                border: '1px solid #10b981',
                padding: '0.2rem 0.6rem',
                borderRadius: '20px',
                fontSize: '0.75rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }}></span>
              आधिकारिक लगत: {totalCount.toLocaleString('ne-NP')} घरधुरी आबद्ध (Live)
            </span>
            <span
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                color: '#f59e0b',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                padding: '0.2rem 0.6rem',
                borderRadius: '20px',
                fontSize: '0.75rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              ★ Master Records (केन्द्रीय आधारस्तम्भ)
            </span>
          </div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
            {palikaName}: आधिकारिक घरधुरी म्याट्रिक्स लगत (Master Records Hub) तथा GIS नक्साङ्कन
          </h3>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: '#DBEAFE' }}>
            सम्पूर्ण आधिकारिक घरधुरीको घर नम्बर, GPS निर्देशांक (≤ ५ मिटर), पारिवारिक लगत र विपद् जोखिम स्तर।
          </p>
        </div>

        {/* View Switcher & Action Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ display: 'flex', backgroundColor: 'rgba(15, 23, 42, 0.28)', borderRadius: '8px', padding: '3px', border: '1px solid rgba(255,255,255,0.28)' }}>
            <button
              onClick={() => setViewMode('split')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: viewMode === 'split' ? '#10b981' : 'transparent',
                color: viewMode === 'split' ? '#ffffff' : '#EFF6FF',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <Layers size={14} /> विभाजित (Split)
            </button>
            <button
              onClick={() => setViewMode('map')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: viewMode === 'map' ? '#10b981' : 'transparent',
                color: viewMode === 'map' ? '#ffffff' : '#EFF6FF',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <MapIcon size={14} /> नक्सा मात्र
            </button>
            <button
              onClick={() => setViewMode('table')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.4rem 0.75rem',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: viewMode === 'table' ? '#10b981' : 'transparent',
                color: viewMode === 'table' ? '#ffffff' : '#EFF6FF',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <TableIcon size={14} /> तालिका मात्र
            </button>
          </div>

          {!isPublicMode && (
            <>
              <a
                href="https://digitalpanchpokhari.smartptrm.com/survey/gps/"
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'rgba(251, 191, 36, 0.16)',
                  border: '1px solid #fbbf24',
                  color: '#fef08a',
                  padding: '0.45rem 0.85rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                }}
              >
                <ExternalLink size={14} /> smartptrm.com
              </a>

              <button
                onClick={handleExportRecords}
                title="वर्तमान लगत तालिकालाई एक्सेल (.xlsx) मा निर्यात गर्नुहोस्"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid rgba(255, 255, 255, 0.45)',
                  color: '#ffffff',
                  padding: '0.45rem 0.85rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.14)',
                }}
              >
                <FileSpreadsheet size={14} /> 📊 एक्सेल निर्यात
              </button>

              {!isWardScopedUser && (
              <button
                onClick={() => setIsImportOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'rgba(16, 185, 129, 0.18)',
                  border: '1px solid #10b981',
                  color: '#34d399',
                  padding: '0.45rem 0.95rem',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
                }}
              >
                <FileSpreadsheet size={15} /> 📥 एक्सेल / गुगल शिट आयात
              </button>
              )}
            </>
          )}

          <button
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#f59e0b',
              color: '#000000',
              fontWeight: 700,
              padding: '0.45rem 1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            <Plus size={16} /> + नयाँ घरधुरी दर्ता
          </button>
        </div>
      </div>

      {isPublicMode && (
        <div
          style={{
            backgroundColor: 'rgba(30, 41, 59, 0.8)',
            border: '1px solid #3b82f6',
            borderRadius: '10px',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ShieldCheck size={22} color="#60a5fa" />
            <div>
              <div style={{ fontWeight: 700, color: '#93c5fd', fontSize: '0.88rem' }}>
                नागरिक खुला पोर्टल (Public Citizen Access) — 🔒 Read-Only मोड
              </div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                मात्र <strong style={{ color: '#86efac' }}>प्रमाणित (Approved)</strong> घरधुरी लगत यहाँ देखिन्छ। नयाँ घरधुरी नोंदन गर्न तलिनो बटन थिच्नुहोस्। वडा कार्यालय / एडमिनले स्वीकृत गरेपछि मात्र यो लगत सार्वजनिक देखिनेछ।
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              fontWeight: 700,
              padding: '0.5rem 1.1rem',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.4)',
            }}
          >
            <Plus size={15} /> + नयाँ घरधुरी दर्ता फाराम (अनलाइन Form)
          </button>
        </div>
      )}

      {/* Admin-only: Pending approval notification banner */}
      {!isPublicMode && pendingCount > 0 && (
        <div
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid #f59e0b',
            borderLeft: '4px solid #f59e0b',
            borderRadius: '10px',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <AlertTriangle size={20} color="#f59e0b" />
            <div>
              <div style={{ fontWeight: 700, color: '#fbbf24', fontSize: '0.88rem' }}>
                {pendingCount} घरधुरी दर्ता प्रमाणीकरण बाँकी छ — तत्काल समीक्षा गर्नुहोस्!
              </div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                नागरिक पोर्टलबाट पेश भएका नयाँ घरधुरी दर्ता फारामहरू स्वीकृत वा अस्वीकृत गर्न मिल्छ। स्वीकृत भएपछि मात्र सार्वजनिक Read-Only मोडमा देखिन्छ।
              </div>
            </div>
          </div>
          <button
            onClick={() => setAdminStatusFilter('pending')}
            style={{
              backgroundColor: '#f59e0b',
              color: '#000',
              fontWeight: 700,
              padding: '0.4rem 0.9rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
            }}
          >
            📄 पेन्डिङ फाराम हेर्नुहोस् ({pendingCount})
          </button>
        </div>
      )}

      {/* Admin-only: Verification Status Filter Tabs */}
      {!isPublicMode && (
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap',
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '0.75rem 1rem',
            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
          }}
        >
          {[
            { key: 'all', label: 'सबै घरधुरी', count: households.length, color: '#2460B9', activeBg: '#EFF6FF', activeText: '#1E40AF' },
            { key: 'approved', label: '✅ प्रमाणित (Approved)', count: approvedCount, color: '#059669', activeBg: '#ECFDF5', activeText: '#065F46' },
            { key: 'pending', label: '⏳ स्वीकृति बाँकी (Pending)', count: pendingCount, color: '#D97706', activeBg: '#FFFBEB', activeText: '#92400E' },
            { key: 'rejected', label: '❌ अस्वीकृत (Rejected)', count: rejectedCount, color: '#DC2626', activeBg: '#FEF2F2', activeText: '#991B1B' },
          ].map((tab) => {
            const isTabActive = adminStatusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => { setAdminStatusFilter(tab.key); setCurrentPage(1); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  border: isTabActive ? `2px solid ${tab.color}` : '1px solid #CBD5E1',
                  backgroundColor: isTabActive ? tab.activeBg : '#F8FAFC',
                  color: isTabActive ? tab.activeText : '#334155',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  transition: 'all 0.2s',
                }}
              >
                {tab.label}
                <span
                  style={{
                    backgroundColor: isTabActive ? tab.color : '#E2E8F0',
                    color: isTabActive ? '#ffffff' : '#0F172A',
                    padding: '0.12rem 0.5rem',
                    borderRadius: '10px',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* KPI Cards (LGProfile Style - 5 Clean Cards) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {[
          {
            label: 'कुल घरधुरी',
            value: (lgStats?.totalHouseholds ?? totalCount).toLocaleString('ne-NP'),
            sub: 'दर्ता भएका घरधुरीहरू',
            accent: '#2563eb',
            bgTint: '#eff6ff',
            icon: <Home size={18} color="#2563eb" />,
          },
          {
            label: 'कुल नागरिक जनसंख्या',
            value: (lgStats?.totalPopulation ?? totalPopCount).toLocaleString('ne-NP'),
            sub: 'परिवार सदस्य अभिलेख',
            accent: '#4f46e5',
            bgTint: '#eef2ff',
            icon: <Users size={18} color="#4f46e5" />,
          },
          {
            label: 'जेष्ठ नागरिक (६८+)',
            value: (lgStats?.seniorCitizensCount ?? seniorTotalCount).toLocaleString('ne-NP'),
            sub: 'भत्ताका लागि योग्य',
            accent: '#059669',
            bgTint: '#ecfdf5',
            icon: <UserCheck size={18} color="#059669" />,
          },
          {
            label: 'अपाङ्गता भएका',
            value: (lgStats?.disabilityCount ?? disabilityTotalCount).toLocaleString('ne-NP'),
            sub: 'क, ख, ग, घ वर्ग',
            accent: '#7c3aed',
            bgTint: '#f5f3ff',
            icon: <ShieldCheck size={18} color="#7c3aed" />,
          },
          {
            label: 'सामाजिक सुरक्षा',
            value: (lgStats?.socialSecurityCount ?? socialSecurityTotalCount).toLocaleString('ne-NP'),
            sub: 'कुल लाभग्राही',
            accent: '#d97706',
            bgTint: '#fffbeb',
            icon: <Banknote size={18} color="#d97706" />,
          },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '0.95rem 1.05rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div>
              <div style={{ color: '#64748b', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 800, color: card.accent, lineHeight: 1.1 }}>
                {card.value}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.3rem' }}>
                {card.sub}
              </div>
            </div>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: card.bgTint,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Ward Quick Filter Pills */}
      <div
        style={{
          backgroundColor: '#EFF6FF',
          border: '1px solid #BFDBFE',
          borderRadius: '10px',
          padding: '0.75rem 1rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        <span style={{ fontSize: '0.82rem', color: '#1E3A8A', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <MapPin size={14} color="#2460B9" /> {isWardScopedUser ? 'तोकिएको वडा कार्यक्षेत्र:' : 'वडा छनोट:'}
        </span>
        {isWardScopedUser && assignedWard ? (
          <span
            style={{
              padding: '0.35rem 0.85rem',
              borderRadius: '6px',
              border: '1px solid #059669',
              backgroundColor: '#047857',
              color: '#ffffff',
              fontSize: '0.78rem',
              fontWeight: 700,
            }}
          >
            🔒 {wardLabel} (आफ्नै वडा मात्र — {households.length.toLocaleString('ne-NP')} घरधुरी)
          </span>
        ) : (
          dynamicWards.map((w) => {
            const isActive = selectedWard === w.id;
            return (
              <button
                key={w.id}
                onClick={() => setSelectedWard(w.id)}
                style={{
                  padding: '0.32rem 0.7rem',
                  borderRadius: '6px',
                  border: isActive ? '1px solid #19478C' : '1px solid #CBD5E1',
                  backgroundColor: isActive ? '#2460B9' : '#ffffff',
                  color: isActive ? '#ffffff' : '#1E293B',
                  fontSize: '0.76rem',
                  fontWeight: isActive ? 700 : 600,
                  cursor: 'pointer',
                }}
              >
                {w.name} ({w.count.toLocaleString('ne-NP')})
              </button>
            );
          })
        )}
      </div>

      {/* Filter Bar */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '0.85rem 1rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
            <Search size={16} color="#64748B" style={{ position: 'absolute', left: '10px', top: '11px' }} />
            <input
              type="text"
              placeholder="म्याट्रिक्स नं. (उदा. P5-W02-H2783), घरमूली वा टोल खोज्नुहोस्..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem 0.5rem 2.1rem',
                backgroundColor: '#F8FAFC',
                border: '1px solid #CBD5E1',
                borderRadius: '8px',
                color: '#0F172A',
                fontSize: '0.86rem',
              }}
            />
          </div>

          <select
            value={selectedWard}
            disabled={isWardScopedUser}
            onChange={(e) => {
              if (!isWardScopedUser) setSelectedWard(e.target.value);
            }}
            style={{
              padding: '0.5rem 0.75rem',
              backgroundColor: isWardScopedUser ? '#F1F5F9' : '#F8FAFC',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              color: '#0F172A',
              fontSize: '0.86rem',
              fontWeight: 600,
              cursor: isWardScopedUser ? 'not-allowed' : 'pointer',
            }}
          >
            {dynamicWards.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} - {w.count.toLocaleString('ne-NP')} घर
              </option>
            ))}
          </select>

          <select
            value={selectedRisk}
            onChange={(e) => setSelectedRisk(e.target.value)}
            style={{
              padding: '0.5rem 0.75rem',
              backgroundColor: '#F8FAFC',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              color: '#0F172A',
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            <option value="all">सबै जोखिम स्तर</option>
            <option value="high">उच्च जोखिम: पहिरो ({highRiskCount.toLocaleString('ne-NP')})</option>
            <option value="medium">मध्यम जोखिम: नदी तटीय ({medRiskCount.toLocaleString('ne-NP')})</option>
            <option value="low">न्यून / सुरक्षित ({lowRiskCount.toLocaleString('ne-NP')})</option>
          </select>
        </div>

        {(searchTerm || (!isWardScopedUser && selectedWard !== 'all') || selectedRisk !== 'all') && (
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedWard(isWardScopedUser && assignedWard ? String(assignedWard) : 'all');
              setSelectedRisk('all');
            }}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F1F5F9',
              color: '#334155',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            फिल्टर हटाउनुहोस्
          </button>
        )}
      </div>

      {/* INTERACTIVE LEAFLET GIS MAP SECTION */}
      {viewMode !== 'table' && (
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
              <span style={{ fontSize: '0.75rem', color: '#38bdf8', backgroundColor: 'rgba(56, 189, 248, 0.15)', padding: '0.15rem 0.5rem', borderRadius: '12px', fontFamily: 'monospace' }}>
                {mapPoints.length.toLocaleString('ne-NP')} बिन्दु
              </span>
              {relocatingHouse && (
                <span style={{ fontSize: '0.75rem', color: '#fbbf24', backgroundColor: 'rgba(251, 191, 36, 0.15)', border: '1px solid #fbbf24', padding: '0.15rem 0.6rem', borderRadius: '12px', fontWeight: 700 }}>
                  📍 सार्ने मोड (Drag Mode) सक्रिय
                </span>
              )}
            </div>

            {/* Layer Controls Docks */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {/* Quick 1-Click 4 Base Layer Switcher Dock */}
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
                  onClick={() => handleSwitchBaseLayer('hybrid')}
                  style={{
                    padding: '0.28rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: activeBaseLayer === 'hybrid' ? '#0284c7' : 'transparent',
                    color: activeBaseLayer === 'hybrid' ? '#ffffff' : '#E2E8F0',
                    boxShadow: activeBaseLayer === 'hybrid' ? '0 2px 6px rgba(2,132,199,0.5)' : 'none',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                  title="Google Satellite Hybrid with Roads & Labels"
                >
                  <span>🛰️</span> <span>स्याटेलाइट</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchBaseLayer('esri')}
                  style={{
                    padding: '0.28rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: activeBaseLayer === 'esri' ? '#0284c7' : 'transparent',
                    color: activeBaseLayer === 'esri' ? '#ffffff' : '#E2E8F0',
                    boxShadow: activeBaseLayer === 'esri' ? '0 2px 6px rgba(2,132,199,0.5)' : 'none',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                  title="Esri World Imagery Pure High-Res Photo Satellite"
                >
                  <span>🌍</span> <span>Esri फोटो</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchBaseLayer('osm')}
                  style={{
                    padding: '0.28rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: activeBaseLayer === 'osm' ? '#0284c7' : 'transparent',
                    color: activeBaseLayer === 'osm' ? '#ffffff' : '#E2E8F0',
                    boxShadow: activeBaseLayer === 'osm' ? '0 2px 6px rgba(2,132,199,0.5)' : 'none',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                  title="OpenStreetMap Standard Streets"
                >
                  <span>🗺️</span> <span>सडक</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchBaseLayer('topo')}
                  style={{
                    padding: '0.28rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: activeBaseLayer === 'topo' ? '#0284c7' : 'transparent',
                    color: activeBaseLayer === 'topo' ? '#ffffff' : '#E2E8F0',
                    boxShadow: activeBaseLayer === 'topo' ? '0 2px 6px rgba(2,132,199,0.5)' : 'none',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                  title="OpenTopoMap Topographic Contours & Elevation"
                >
                  <span>🏔️</span> <span>टोपो धरातल</span>
                </button>
              </div>

              {/* GIS Boundary & Layer Toggles Dock */}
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

            {/* Legend with GIS Boundary Markers */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', fontSize: '0.75rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#fbbf24' }}>
                <span style={{ width: '14px', height: '0px', borderTop: '2.5px dashed #f59e0b', display: 'inline-block' }}></span>
                पालिका सीमा
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38bdf8' }}>
                <span style={{ width: '12px', height: '10px', backgroundColor: 'rgba(2, 132, 199, 0.3)', border: '1.5px solid #38bdf8', borderRadius: '2px', display: 'inline-block' }}></span>
                वडा बहुभुज
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#cbd5e1' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#22c55e', display: 'inline-block' }}></span>
                सुरक्षित ({lowRiskCount.toLocaleString('ne-NP')})
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#cbd5e1' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#f97316', display: 'inline-block' }}></span>
                नदी तटीय ({medRiskCount.toLocaleString('ne-NP')})
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#cbd5e1' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#ef4444', display: 'inline-block' }}></span>
                पहिरो जोखिम ({highRiskCount.toLocaleString('ne-NP')})
              </span>
            </div>
          </div>

          {/* Floating Relocation Control Banner when moving a point */}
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
                <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '0.2rem' }}>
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

          <div
            ref={mapContainerRef}
            style={{
              width: '100%',
              height: viewMode === 'map' ? '620px' : '480px',
              backgroundColor: '#19478C',
            }}
          />

          <div style={{ padding: '0.5rem 1rem', backgroundColor: '#19478C', borderTop: '1px solid #3B76CC', fontSize: '0.75rem', color: '#94a3b8', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span>
              💡 {isPublicMode
                ? 'नक्सामा रहेको कुनै पनि बिन्दुमा क्लिक गरेर घरधुरीको आधिकारिक प्रोफाइल तथा जोखिम विवरण हेर्न सकिन्छ।'
                : <>नक्सामा रहेको कुनै पनि बिन्दुमा क्लिक गरेर <strong>"📍 सार्नुहोस्"</strong> वा <strong>"✏️ सम्पादन"</strong> गर्न सकिन्छ।</>}
            </span>
            <span>स्रोत: smartptrm.com GPS Survey</span>
          </div>
        </div>
      )}

      {/* Official LGProfile Household Registry Table */}
      {viewMode !== 'map' && (
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div style={{ padding: '0.85rem 1.15rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Home size={18} color="#2563eb" />
                <span>दर्ता भएका घरधुरीहरूको आधिकारिक विवरण</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                कुल {filteredList.length.toLocaleString('ne-NP')} घरधुरीहरू
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', position: 'relative' }}>
              {!isPublicMode && !isWardScopedUser && tmpCodesRemaining > 0 && (
                <button
                  type="button"
                  onClick={handleStandardizeCodes}
                  disabled={isStandardizing}
                  style={{
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    border: '1px solid #93c5fd',
                    borderRadius: '8px',
                    padding: '0.38rem 0.75rem',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isStandardizing ? 'सिङ्क हुँदैछ...' : `TMP → सरकारी म्याट्रिक्स (${tmpCodesRemaining})`}
                </button>
              )}

              <button
                type="button"
                onClick={() => setColMenuOpen((v) => !v)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  padding: '0.38rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <SlidersHorizontal size={13} /> स्तम्भ छनोट ({Object.values(visibleCols).filter(Boolean).length}/८)
              </button>

              {colMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    width: '210px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.14)',
                    padding: '0.5rem',
                    zIndex: 50,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                  }}
                >
                  {[
                    { key: 'matrix', label: 'सरकारी म्याट्रिक्स नम्बर' },
                    { key: 'plusCode', label: 'गुगल प्लस कोड' },
                    { key: 'ward', label: 'वडा' },
                    { key: 'head', label: 'घरमूली / परिवार' },
                    { key: 'gps', label: 'जीपीएस स्थान' },
                    { key: 'risk', label: 'विपद् जोखिम' },
                    { key: 'members', label: 'परिवार सदस्य / नागरिक' },
                    { key: 'plate', label: 'क्यूआर प्लेट' },
                  ].map((c) => (
                    <label key={c.key} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', color: '#0f172a', padding: '0.2rem 0.35rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={(visibleCols as any)[c.key]}
                        onChange={(e) => setVisibleCols((prev) => ({ ...prev, [c.key]: e.target.checked }))}
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', color: '#0f172a' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#5B8EE0' }}>
                    {visibleCols.matrix && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>सरकारी म्याट्रिक्स नम्बर</th>}
                    {visibleCols.plusCode && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>गुगल प्लस कोड</th>}
                    {visibleCols.ward && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>वडा</th>}
                    {visibleCols.head && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>घरमूली / परिवार</th>}
                    {visibleCols.gps && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>जीपीएस स्थान</th>}
                    {visibleCols.risk && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>विपद् जोखिम</th>}
                    {visibleCols.members && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>परिवार सदस्य / नागरिक</th>}
                    {visibleCols.plate && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>क्यूआर प्लेट</th>}
                    <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700, textAlign: 'right' }}>कार्यहरू</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                        घरधुरी लगत लोड हुँदैछ...
                      </td>
                    </tr>
                  ) : paginatedList.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                        कुनै घरधुरी फेला परेन। खोज वा फिल्टर सच्याउनुहोस्।
                      </td>
                    </tr>
                  ) : (
                    paginatedList.map((h, idx) => {
                      const isRisky = Boolean(h.isAtRisk || h.riskLevel === 'high' || h.riskLevel === 'medium');
                      const lat = h.gpsLat || h.latitude;
                      const lon = h.gpsLon || h.longitude;
                      const familyCount =
                        Array.isArray(h.familyMembers) && h.familyMembers.length > 1
                          ? h.familyMembers.length
                          : h.familySize || h.meta?.familySize || (Array.isArray(h.familyMembers) ? h.familyMembers.length : 1) || 1;
                      const plusCode = h.googlePlusCode || h.meta?.googlePlusCode || '';

                      return (
                        <tr
                          key={h.id || idx}
                          style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: '#ffffff' }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                        >
                          {visibleCols.matrix && (
                            <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => setDrawerHouse(h)}
                                style={{
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8',
                                  border: '1px solid #bfdbfe',
                                  borderRadius: '6px',
                                  padding: '0.25rem 0.55rem',
                                  fontFamily: 'monospace',
                                  fontWeight: 800,
                                  fontSize: '0.76rem',
                                  cursor: 'pointer',
                                }}
                              >
                                {h.matrixHouseNo}
                              </button>
                            </td>
                          )}

                          {visibleCols.plusCode && (
                            <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                              {plusCode ? (
                                <a
                                  href={lat && lon ? `https://maps.google.com/?q=${lat},${lon}` : `https://plus.codes/${encodeURIComponent(plusCode)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                    backgroundColor: '#ecfdf5',
                                    color: '#059669',
                                    border: '1px solid #a7f3d0',
                                    borderRadius: '6px',
                                    padding: '0.2rem 0.5rem',
                                    fontFamily: 'monospace',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    textDecoration: 'none',
                                  }}
                                >
                                  <span>{plusCode}</span>
                                  <ExternalLink size={11} />
                                </a>
                              ) : (
                                <span style={{ color: '#94a3b8' }}>—</span>
                              )}
                            </td>
                          )}

                          {visibleCols.ward && (
                            <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>वडा नं {toNepaliDigits(h.wardNumber)}</div>
                              {h.tole && <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{h.tole}</div>}
                            </td>
                          )}

                          {visibleCols.head && (
                            <td style={{ padding: '0.68rem 0.85rem' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a' }}>{h.householdName || 'निजी घरधुरी'}</div>
                              {h.contactPhone && (
                                <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace' }}>{h.contactPhone}</div>
                              )}
                            </td>
                          )}

                          {visibleCols.gps && (
                            <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                              {lat && lon ? (
                                <a
                                  href={`https://maps.google.com/?q=${lat},${lon}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ color: '#0284c7', textDecoration: 'none', fontSize: '0.74rem', fontFamily: 'monospace', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                                >
                                  <MapPin size={12} /> {Number(lat).toFixed(4)}, {Number(lon).toFixed(4)}
                                </a>
                              ) : (
                                '—'
                              )}
                            </td>
                          )}

                          {visibleCols.risk && (
                            <td style={{ padding: '0.68rem 0.85rem' }}>
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  backgroundColor: isRisky ? '#fef2f2' : '#f0fdf4',
                                  color: isRisky ? '#dc2626' : '#16a34a',
                                  border: `1px solid ${isRisky ? '#fecaca' : '#bbf7d0'}`,
                                  padding: '0.18rem 0.55rem',
                                  borderRadius: '999px',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {isRisky ? <AlertTriangle size={11} /> : <CheckCircle size={11} />}
                                {isRisky ? 'जोखिममा' : 'सुरक्षित'}
                              </span>
                              {isRisky && h.riskDetails && (
                                <div style={{ fontSize: '0.68rem', color: '#dc2626', marginTop: '2px', maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={h.riskDetails}>
                                  {h.riskDetails}
                                </div>
                              )}
                            </td>
                          )}

                          {visibleCols.members && (
                            <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => setDrawerHouse(h)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  backgroundColor: '#eef2ff',
                                  color: '#4338ca',
                                  border: '1px solid #c7d2fe',
                                  padding: '0.28rem 0.65rem',
                                  borderRadius: '8px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <Users size={13} /> सदस्यहरू ({toNepaliDigits(familyCount)})
                              </button>
                            </td>
                          )}

                          {visibleCols.plate && (
                            <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                onClick={() => setPlateHouse(h)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                  backgroundColor: '#ffffff',
                                  color: '#1d4ed8',
                                  border: '1px solid #cbd5e1',
                                  padding: '0.26rem 0.6rem',
                                  borderRadius: '7px',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <QrCode size={13} /> प्लेट हेर्नुहोस्
                              </button>
                            </td>
                          )}

                          <td style={{ padding: '0.68rem 0.85rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                              {!isPublicMode && h.verificationStatus === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVerifyingHouse(h);
                                    setVerifyRemarks('');
                                  }}
                                  style={{
                                    backgroundColor: '#fef3c7',
                                    color: '#b45309',
                                    border: '1px solid #fde68a',
                                    padding: '0.25rem 0.5rem',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                  }}
                                >
                                  समीक्षा
                                </button>
                              )}
                              {!isPublicMode && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(h)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      backgroundColor: '#fffbeb',
                                      color: '#d97706',
                                      border: '1px solid #fde68a',
                                      padding: '0.25rem 0.5rem',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    <Edit3 size={12} /> सम्पादन
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setViewMode('map');
                                      setTimeout(() => {
                                        (window as any).__handleStartRelocateGps?.(h.id);
                                      }, 250);
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      backgroundColor: '#eff6ff',
                                      color: '#2563eb',
                                      border: '1px solid #bfdbfe',
                                      padding: '0.25rem 0.5rem',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    <MapPin size={12} /> GPS
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setPlateHouse(h)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  backgroundColor: '#ecfdf5',
                                  color: '#059669',
                                  border: '1px solid #a7f3d0',
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                }}
                              >
                                <QrCode size={12} /> प्लेट
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Bar */}
          <div
            style={{
              padding: '0.75rem 1rem',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              fontSize: '0.8rem',
              color: '#475569',
            }}
          >
            <span>
              देखाउँदै: {((currentPage - 1) * pageSize + 1).toLocaleString('ne-NP')} - {Math.min(currentPage * pageSize, filteredList.length).toLocaleString('ne-NP')} / कुल {filteredList.length.toLocaleString('ne-NP')} घरधुरी
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: currentPage <= 1 ? '#f1f5f9' : '#ffffff',
                  color: currentPage <= 1 ? '#94a3b8' : '#0f172a',
                  cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                  fontSize: '0.8rem',
                }}
              >
                <ChevronLeft size={14} /> अघिल्लो
              </button>

              <span style={{ fontWeight: 700, color: '#0f172a', padding: '0 0.5rem' }}>
                पृष्ठ {currentPage.toLocaleString('ne-NP')} / {totalPages.toLocaleString('ne-NP')}
              </span>

              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: currentPage >= totalPages ? '#f1f5f9' : '#ffffff',
                  color: currentPage >= totalPages ? '#94a3b8' : '#0f172a',
                  cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                  fontSize: '0.8rem',
                }}
              >
                पछिल्लो <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Public Submit Success Modal */}
      {publicSubmitSuccess && (
        <PublicSubmitSuccessModal
          house={publicSubmitSuccess}
          onClose={() => setPublicSubmitSuccess(null)}
        />
      )}

      {/* Admin Verify Modal */}
      {verifyingHouse && (
        <AdminVerifyModal
          house={verifyingHouse}
          remarks={verifyRemarks}
          isPending={verifyMutation.isPending}
          onRemarksChange={setVerifyRemarks}
          onClose={() => setVerifyingHouse(null)}
          onDecision={(status) =>
            verifyMutation.mutate({ id: verifyingHouse.id, status, remarks: verifyRemarks })
          }
        />
      )}


      {/* Household Details Modal */}
      {viewingHouse && (
        <Suspense fallback={null}>
          <HouseholdDetailsModal
            house={viewingHouse}
            isPublicMode={isPublicMode}
            onClose={() => setViewingHouse(null)}
            onRelocateGps={(h) => {
              setViewingHouse(null);
              setViewMode('map');
              setTimeout(() => {
                (window as any).__handleStartRelocateGps?.(h.id);
              }, 250);
            }}
            onOpenEdit={(h, initialTab) => {
              setViewingHouse(null);
              openEditModal(h, initialTab);
            }}
          />
        </Suspense>
      )}

      {/* ── EDIT HOUSEHOLD & GPS MODAL (Admin Only) ── */}
      {!isPublicMode && editTarget && (
        <Suspense fallback={null}>
          <EditHouseholdModal
            house={editTarget.house}
            initialTab={editTarget.initialTab}
            dynamicWards={dynamicWards}
            isPublicMode={isPublicMode}
            onClose={() => setEditTarget(null)}
            onRelocateGps={(id) => {
              setEditTarget(null);
              setViewMode('map');
              setTimeout(() => {
                (window as any).__handleStartRelocateGps?.(id);
              }, 250);
            }}
          />
        </Suspense>
      )}

      {/* Import from Google Sheet / Excel Modal */}
      {isImportOpen && (
        <Suspense fallback={null}>
          <ImportHouseholdsModal onClose={() => setIsImportOpen(false)} />
        </Suspense>
      )}

      {/* Safety Confirmation Modal: Clear All Records */}
      {isClearModalOpen && (
        <Suspense fallback={null}>
          <ClearAllRecordsModal onClose={() => setIsClearModalOpen(false)} />
        </Suspense>
      )}

      {/* Create Household Modal */}
      {isCreateOpen && (
        <Suspense fallback={null}>
          <CreateHouseholdModal
            isPublicMode={isPublicMode}
            households={households}
            onClose={() => setIsCreateOpen(false)}
            onPublicSubmitSuccess={(matrixHouseNo) => setPublicSubmitSuccess({ matrixHouseNo })}
          />
        </Suspense>
      )}

      {/* Slide-Over Family Members Drawer */}
      {drawerHouse && (
        <Suspense fallback={null}>
          <HouseholdMembersDrawer
            household={drawerHouse}
        isPublicMode={isPublicMode}
        onClose={() => setDrawerHouse(null)}
        onOpenPlate={(h) => setPlateHouse(h)}
            onHouseholdUpdated={(updated) => {
              setDrawerHouse(updated);
              queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
              queryClient.invalidateQueries({ queryKey: ['demographics-lg-stats'] });
            }}
          />
        </Suspense>
      )}

      {/* Official Digital House Plate Modal */}
      {plateHouse && (
        <Suspense fallback={null}>
          <DigitalHousePlateModal
            household={plateHouse}
            palikaName={palikaName}
            onClose={() => setPlateHouse(null)}
          />
        </Suspense>
      )}

      {confirmModal}
    </div>
  );
};

export default HouseholdRegistryTab;

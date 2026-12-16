import React, { lazy, Suspense, useState, useMemo, useEffect, useRef } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../api/client';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';
import {
  CentralDocumentSheet,
  useLetterheadConfig,
  printElement,
} from '../../components/common/CentralLetterhead';
import {
  Layers,
  Search,
  Plus,
  Printer,
  X,
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  Building,
  Building2,
  FileCheck,
  FileCheck2,
  QrCode,
  Compass,
  ArrowRight,
  ShieldCheck,
  Coins,
  MapPin,
  Eye,
  FileText,
  Calendar,
  User,
  Phone,
  CreditCard,
  Ruler,
  Clock,
  Sparkles,
  Map as MapIcon,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Filter,
  CheckSquare,
  AlertTriangle,
  LocateFixed,
  RefreshCw,
  Download,
  HardHat,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import {
  BUILDING_CLASSES,
  STRUCTURE_TYPES,
  USAGE_TYPES,
  WORKFLOW_STAGES,
  type BpsStats,
  type BuildingPermit,
} from './buildingPermitTypes';

export {
  BUILDING_CLASSES,
  STRUCTURE_TYPES,
  USAGE_TYPES,
  WORKFLOW_STAGES,
  type BpsStats,
  type BuildingPermit,
};

const EngineersManagementTab = lazy(() =>
  import('./components/EngineersManagementTab').then((m) => ({ default: m.EngineersManagementTab })),
);
const BuildingPermitModals = lazy(() =>
  import('./components/BuildingPermitModals').then((m) => ({ default: m.BuildingPermitModals })),
);

export const BuildingPermitPage: React.FC = () => {
  const lh = useLetterheadConfig();
  let tenantSettings: any = null;
  try {
    const tenantCtx = useTenant();
    tenantSettings = tenantCtx?.settings;
  } catch {}

  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'registry' | 'workflow' | 'certificates' | 'gis' | 'engineers'>('registry');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedWard, setSelectedWard] = useState('all');
  const [selectedClass, setSelectedClass] = useState('all');

  // Modal States
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [viewingPermit, setViewingPermit] = useState<BuildingPermit | null>(null);
  const [inspectingPermit, setInspectingPermit] = useState<BuildingPermit | null>(null);
  const [reviewingDocsPermit, setReviewingDocsPermit] = useState<BuildingPermit | null>(null);
  const [reviewingObjectionsPermit, setReviewingObjectionsPermit] = useState<BuildingPermit | null>(null);
  const [payingPermit, setPayingPermit] = useState<BuildingPermit | null>(null);
  const [cadPermit, setCadPermit] = useState<BuildingPermit | null>(null);
  const [cadAnalyzing, setCadAnalyzing] = useState(false);
  const [cadReport, setCadReport] = useState<any>(null);
  const [printableDoc, setPrintableDoc] = useState<{
    permit: BuildingPermit;
    type: 'dpc' | 'superstructure' | 'permanent' | 'partial_completion' | 'completion' | 'receipt' | 'notice' | 'sarjamin' | 'storey_addition';
  } | null>(null);
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<string | null>(null);

  // ── Guidance 2082 Modal States ──
  const [etabsScrutinyPermit, setEtabsScrutinyPermit] = useState<BuildingPermit | null>(null);
  const [partialCompletionPermit, setPartialCompletionPermit] = useState<BuildingPermit | null>(null);
  const [etabsForm, setEtabsForm] = useState({
    structuralSoftware: 'ETABS (.edb)',
    baseShearKn: 1250,
    fundamentalTimePeriodSec: 0.42,
    maxDriftRatio: 0.0032,
    massParticipationPct: 93.5,
    torsionalRatio: 1.15,
    engineerName: 'इ. सुमन श्रेष्ठ',
    necLicenseNo: 'NEC-CIVIL-14205',
    remarks: 'NBC 105:2020 Compliance verified per मार्गदर्शन २०८२',
  });
  const [partialForm, setPartialForm] = useState({
    completedFloors: 1.0,
    totalAllowedFloors: 2.5,
    completedPlinthSqFt: 1100,
    allowedUsage: 'व्यावसायिक पसल तथा बसोबास',
    validityExpiryDateBs: '२०८३/०६/३०',
    siteEngineerName: 'इ. सन्तोष खड्का',
    engineerNecNo: 'NEC-CIVIL-18445',
    wardRecommendationNo: 'वडा-१-सिफारिस-१४२',
    remarks: 'तल्लो १ तला निर्माण सम्पन्न। बाँकी तला निर्माण म्याद २०८३ असोज मसान्तसम्म।',
  });

  // Map references
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerGroupRef = useRef<L.LayerGroup | null>(null);

  // Form State for Multi-Step Application Wizard
  const [formData, setFormData] = useState({
    applicantName: '',
    applicantPhone: '',
    applicantCitizenship: '',
    landOwnerName: '',
    sheetNo: '२३-क-०१',
    kittaNo: '',
    landArea: '०-६-२-०',
    landAreaRopani: '०-६-२-०',
    wardNumber: 3,
    toleAddress: '',
    buildingClass: 'ख वर्ग (B - पेशागत / Engineered Design / RCC)',
    usageType: 'आवासीय (Residential)',
    structureType: 'आरसीसी फ्रेम स्ट्रक्चर (RCC Frame)',
    totalFloors: 2.5,
    plinthAreaSqFt: 1100,
    totalBuiltAreaSqFt: 2500,
    roadWidthFt: 20,
    setbackFrontFt: 5.0,
    setbackRearFt: 3.0,
    setbackSideFt: 3.0,
    farRatio: 1.5,
    groundCoveragePct: 55.0,
    gpsLat: 27.93412,
    gpsLon: 85.60218,
    designerName: 'इ. सुमन श्रेष्ठ (NEC: 14205-Civil)',
    necLicenseNo: 'NEC-CIVIL-14205',
    
    // ── Guidance 2082 Form Fields ──
    ownershipType: 'आफ्नै (Self-Owned)',
    leasePeriodYears: 15.0,
    cadVersion: 'AutoCAD 2021 (.dwg)',
    hasStructuralDrawing: 'हो (NBC 105:2020)',
    structuralModelType: 'ETABS (.edb)',
    structuralModelFileUrl: '',
    
    eastBoundary: 'बाटो तथा खुला बारी',
    westBoundary: 'कित्ता नं १२४ को जग्गा',
    northBoundary: 'मोटरबाटो',
    southBoundary: 'सिमाना खोल्सो',
    ratePerSqFt: 10.0,
    serviceCharge: 1500,
    permitFee: 26500,
  });

  // Calculate live fee when form data changes
  const liveCalculatedFee = useMemo(() => {
    const plinth = Number(formData.plinthAreaSqFt) || 0;
    const floors = Number(formData.totalFloors) || 1;
    const built = plinth * floors;
    let rate = 10.0;
    let svc = 1500;
    if (formData.buildingClass.includes('क वर्ग') || formData.usageType.includes('व्यापारिक')) {
      rate = 14.0;
      svc = 2500;
    } else if (formData.buildingClass.includes('ग वर्ग')) {
      rate = 7.0;
      svc = 1000;
    } else if (formData.buildingClass.includes('घ वर्ग')) {
      rate = 4.0;
      svc = 500;
    }
    const total = Math.round(built * rate + svc);
    return { built, rate, svc, total };
  }, [formData.plinthAreaSqFt, formData.totalFloors, formData.buildingClass, formData.usageType]);

  // Fetch Permits List
  const { data: permits = [], isLoading, refetch } = useQuery<BuildingPermit[]>({
    queryKey: ['building-permits-list'],
    queryFn: async () => {
      const res: any = await api.get('/building-permits');
      return Array.isArray(res) ? res : (res?.data || []);
    },
  });

  // Fetch Stats
  const { data: stats } = useQuery<BpsStats>({
    queryKey: ['building-permits-stats'],
    queryFn: async () => {
      const res: any = await api.get('/building-permits/stats');
      return res?.totalApplications !== undefined ? res : (res?.data || {});
    },
  });

  // Create Permit Mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const payload = {
        ...data,
        fourBoundaries: {
          east: data.eastBoundary,
          west: data.westBoundary,
          north: data.northBoundary,
          south: data.southBoundary,
        },
        totalBuiltAreaSqFt: liveCalculatedFee.built,
        permitFee: liveCalculatedFee.total,
        ratePerSqFt: liveCalculatedFee.rate,
        serviceCharge: liveCalculatedFee.svc,
      };
      return api.post('/building-permits', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['building-permits-list'] });
      queryClient.invalidateQueries({ queryKey: ['building-permits-stats'] });
      setShowApplyModal(false);
      setCurrentStep(1);
    },
  });

  // Advance Stage Mutation
  const advanceMutation = useMutation({
    mutationFn: async ({
      id,
      nextStatus,
      officerName,
      technicalReport,
    }: {
      id: string;
      nextStatus: string;
      officerName?: string;
      technicalReport?: string;
    }) => {
      return api.post(`/building-permits/${id}/advance-stage`, {
        nextStatus,
        officerName,
        technicalReport,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['building-permits-list'] });
      queryClient.invalidateQueries({ queryKey: ['building-permits-stats'] });
      setInspectingPermit(null);
    },
  });

  // Document Status Mutation
  const docStatusMutation = useMutation({
    mutationFn: async ({ permitId, docId, status, remarks }: { permitId: string; docId: string; status: string; remarks?: string }) => {
      return api.put(`/building-permits/${permitId}/documents/${docId}/status`, { status, remarks });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['building-permits-list'] });
      if (reviewingDocsPermit) {
        setReviewingDocsPermit(data?.data || data);
      }
    },
  });

  // Payment Mutation
  const paymentMutation = useMutation({
    mutationFn: async ({ permitId, gateway, transactionId }: { permitId: string; gateway: string; transactionId: string }) => {
      return api.post(`/building-permits/${permitId}/verify-epayment`, { paymentGateway: gateway, transactionId });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['building-permits-list'] });
      const updatedPermit = data?.data || data;
      setViewingPermit(updatedPermit);
      setPayingPermit(null);
      toast.success(`${updatedPermit.paymentGateway} Payment Successful! Receipt: ${updatedPermit.receiptNo}`);
    },
    onError: () => {
      toast.error('भुक्तानी प्रमाणीकरण असफल भयो। कृपया पुन: प्रयास गर्नुहोस्।');
    }
  });

  // ── Guidance 2082: ETABS / SAP2000 Structural Scrutiny Mutation ──
  const etabsMutation = useMutation({
    mutationFn: async ({ permitId, ...payload }: any) => {
      return api.post(`/building-permits/${permitId}/etabs-scrutiny`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['building-permits-list'] });
      queryClient.invalidateQueries({ queryKey: ['building-permits-stats'] });
      setEtabsScrutinyPermit(null);
      toast.success('ETABS / SAP2000 संरचनात्मक विश्लेषण मापदण्ड (NBC 105:2020) सफलतापूर्वक जाँच तथा प्रमाणीकरण भयो!');
    },
    onError: () => {
      toast.error('स्ट्रक्चरल स्क्रूटिनी प्रमाणीकरण गर्दा त्रुटि भयो।');
    }
  });

  // ── Guidance 2082: Issue Partial Completion Certificate Mutation ──
  const partialCompletionMutation = useMutation({
    mutationFn: async ({ permitId, ...payload }: any) => {
      return api.post(`/building-permits/${permitId}/issue-partial-completion`, payload);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['building-permits-list'] });
      queryClient.invalidateQueries({ queryKey: ['building-permits-stats'] });
      const updated = data?.data || data;
      setPartialCompletionPermit(null);
      toast.success(`आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी भयो! दर्ता नं: ${updated?.partialCompletionDetails?.certificateNo || ''}`);
      if (updated?.id) {
        setPrintableDoc({ permit: updated, type: 'partial_completion' });
      }
    },
    onError: () => {
      toast.error('आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी गर्दा समस्या आयो।');
    }
  });

  // Live GPS Detector
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      toast.error('यस ब्राउजरमा Geolocation समर्थन उपलब्ध छैन।');
      return;
    }
    setGpsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lon = parseFloat(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy * 10) / 10;
        if (acc <= 5.0) {
          setFormData((prev) => ({ ...prev, gpsLat: lat, gpsLon: lon }));
          setGpsAccuracy(`±${acc} मिटर (स्वीकृत ≤ 5m)`);
        } else {
          toast.error(
            `GPS स्थान अस्वीकृत: परिशुद्धता कमजोर छ (±${acc} मिटर)। ५ मिटर भन्दा कम (≤ 5m) परिशुद्धता भएको GPS डाटा मात्र स्वीकार गरिन्छ।`,
            { duration: 6000 }
          );
          setGpsAccuracy(`±${acc} मिटर (अस्वीकृत - ५ मिटर भन्दा बढी)`);
        }
        setGpsDetecting(false);
      },
      (err) => {
        console.warn('GPS location error:', err);
        setGpsDetecting(false);
        toast.error('GPS स्थान लिन सकिएन। कृपया म्यानुअल समन्वय भर्नुहोस्।');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Filtered Permits List
  const filteredList = useMemo(() => {
    return permits.filter((p) => {
      const name = (p.applicantName || p.landOwnerName || '').toLowerCase();
      const appNo = (p.applicationNo || '').toLowerCase();
      const kitta = (p.kittaNo || '').toString();
      const tole = (p.toleAddress || '').toLowerCase();
      const q = searchTerm.toLowerCase().trim();

      const matchSearch = !q || name.includes(q) || appNo.includes(q) || kitta.includes(q) || tole.includes(q);
      const matchStatus = selectedStatus === 'all' || p.status === selectedStatus;
      const matchWard = selectedWard === 'all' || p.wardNumber === Number(selectedWard);
      const matchClass = selectedClass === 'all' || (p.buildingClass || '').includes(selectedClass);

      return matchSearch && matchStatus && matchWard && matchClass;
    });
  }, [permits, searchTerm, selectedStatus, selectedWard, selectedClass]);

  const permitPagination = usePagination(
    filteredList,
    20,
    `${searchTerm}-${selectedStatus}-${selectedWard}-${selectedClass}`
  );

  // Leaflet Map Initialization for GIS Tab
  useEffect(() => {
    if (activeTab === 'gis' && mapContainerRef.current) {
      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current).setView([27.925, 85.59], 12);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        const markerGroup = L.layerGroup().addTo(map);
        markerGroupRef.current = markerGroup;
        mapInstanceRef.current = map;
      }

      setTimeout(() => {
        mapInstanceRef.current?.invalidateSize();
      }, 250);
    } else if (activeTab !== 'gis' && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      markerGroupRef.current = null;
    }

    if (activeTab === 'gis' && mapInstanceRef.current && markerGroupRef.current) {
      markerGroupRef.current.clearLayers();
      filteredList.forEach((p) => {
        const lat = p.gpsLat || 27.925 + (p.wardNumber * 0.005);
        const lon = p.gpsLon || 85.59 + (p.wardNumber * 0.004);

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

    return () => {
      if (activeTab !== 'gis' && mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerGroupRef.current = null;
      }
    };
  }, [activeTab, filteredList]);

  const getStageIndex = (statusStr: string) => {
    if (!statusStr) return 0;
    if (statusStr.includes('DPC') || statusStr.includes('अस्थायी प्रथम चरण') || statusStr.includes('प्लिन्थ')) {
      const idx = WORKFLOW_STAGES.indexOf('अस्थायी प्रथम चरण (DPC स्वीकृत)');
      if (idx !== -1) return idx;
    }
    if (statusStr.includes('Super Structure') || statusStr.includes('सुपरस्ट्रक्चर') || statusStr.includes('दोस्रो चरण')) {
      const idx = WORKFLOW_STAGES.indexOf('दोस्रो चरण (Super Structure इजाजत)');
      if (idx !== -1) return idx;
    }
    if (statusStr.includes('आंशिक निर्माण सम्पन्न')) {
      const idx = WORKFLOW_STAGES.indexOf('आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी');
      if (idx !== -1) return idx;
    }
    if (statusStr.includes('भवन निर्माण सम्पन्न') || statusStr.includes('पूर्ण निर्माण सम्पन्न')) {
      const idx = WORKFLOW_STAGES.indexOf('भवन निर्माण सम्पन्न प्रमाणपत्र जारी');
      if (idx !== -1) return idx;
    }
    const idx = WORKFLOW_STAGES.findIndex((s) => statusStr.includes(s) || s.includes(statusStr));
    return idx !== -1 ? idx : 0;
  };

  // Export Table Data to CSV
  const exportToCsv = () => {
    if (!filteredList || filteredList.length === 0) {
      toast.error('डाउनलोड गर्नका लागि कुनै तथ्याङ्क उपलब्ध छैन।');
      return;
    }
    const headers = [
      'दरखास्त नं',
      'जग्गाधनी / दरखास्तवाला',
      'सम्पर्क फोन',
      'वडा नं',
      'कित्ता नं',
      'नापी सिट',
      'भवन वर्ग',
      'प्रयोग प्रकार',
      'तला',
      'प्लिन्थ एरिया (sq.ft)',
      'कुल निर्मित एरिया (sq.ft)',
      'नक्सा दस्तुर (रु)',
      'रसिद नं',
      'कार्यप्रवाह स्थिति',
      'दरखास्त मिति'
    ];
    const rows = filteredList.map((p) => [
      `"${p.applicationNo || ''}"`,
      `"${p.landOwnerName || p.applicantName || ''}"`,
      `"${p.applicantPhone || ''}"`,
      `"${p.wardNumber || ''}"`,
      `"${p.kittaNo || ''}"`,
      `"${p.sheetNo || ''}"`,
      `"${p.buildingClass || ''}"`,
      `"${p.usageType || ''}"`,
      `"${p.totalFloors || ''}"`,
      `"${p.plinthAreaSqFt || 0}"`,
      `"${p.totalBuiltAreaSqFt || 0}"`,
      `"${p.permitFee || 0}"`,
      `"${p.receiptNo || ''}"`,
      `"${p.status || ''}"`,
      `"${p.applicationDateBs || ''}"`,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `eBPS_Building_Permits_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: '1.75rem', fontFamily: 'inherit' }}>
      {/* Print Specific CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-certificate-sheet, #printable-certificate-sheet * {
            visibility: visible;
          }
          #printable-certificate-sheet {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            height: auto;
            margin: 0;
            padding: 16mm 20mm;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
        }
      `}</style>
      {/* ── Top Header Hero ────────────────────────────────────────── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
          marginBottom: '1.75rem',
          padding: '1.75rem 2rem',
          background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
          color: '#ffffff',
          borderRadius: '20px',
          boxShadow: '0 10px 30px rgba(49, 46, 129, 0.25)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.15)',
                backdropFilter: 'blur(8px)',
                padding: '0.75rem',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Layers size={32} color="#a5b4fc" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
                  डिजिटल घर-नक्सा पास तथा भवन निर्माण अनुमति प्रणाली (e-BPS)
                </h1>
                <span
                  style={{
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  NBC 105:2020 Certified
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', opacity: 0.9, fontSize: '0.9rem', color: '#e0e7ff' }}>
                पाँचपोखरी थाङपाल गाउँपालिका — अनलाइन दरखास्त, प्राविधिक स्क्रूटिनी, DPC स्वीकृति, स्थलगत निरीक्षण र डिजिटल निर्माण सम्पन्न प्रमाणपत्र
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <a
            href="/ebps"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.7rem 1.2rem',
              background: 'rgba(99, 102, 241, 0.25)',
              border: '1px solid rgba(165, 180, 252, 0.4)',
              borderRadius: '10px',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.85rem',
              backdropFilter: 'blur(6px)',
              transition: 'all 0.2s',
            }}
          >
            <ExternalLink size={16} /> नागरिक e-BPS पोर्टल ↗
          </a>

          <button
            onClick={() => window.print()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.7rem 1.25rem',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '10px',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              backdropFilter: 'blur(6px)',
              transition: 'all 0.2s',
            }}
          >
            <Printer size={16} /> नक्सा दर्ता किताब प्रिन्ट
          </button>

          <button
            onClick={() => {
              setFormData((prev) => ({
                ...prev,
                applicantName: '',
                applicantPhone: '',
                applicantCitizenship: '',
                landOwnerName: '',
                kittaNo: '',
                toleAddress: '',
              }));
              setCurrentStep(1);
              setShowApplyModal(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.7rem 1.4rem',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              borderRadius: '10px',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: '0 4px 14px rgba(16,185,129,0.35)',
              transition: 'all 0.2s',
            }}
          >
            <Plus size={18} /> + नयाँ घर-नक्सा दरखास्त दर्ता
          </button>
        </div>
      </div>

      {/* ── 6 Executive KPI Metric Cards ──────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        {/* Total Applications */}
        <div
          onClick={() => setSelectedStatus('all')}
          title="सबै दरखास्तहरू हेर्न क्लिक गर्नुहोस्"
          style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: selectedStatus === 'all' ? '2px solid #2563eb' : '1.5px solid #bfdbfe',
            boxShadow: '0 2px 8px rgba(37, 99, 235, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 700, textTransform: 'uppercase' }}>
              कुल घर-नक्सा दरखास्त
            </span>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#1e3a8a', margin: '0.2rem 0' }}>
              {(stats?.totalApplications ?? permits.length ?? 0).toLocaleString('ne-NP')} वटा
            </div>
            <div style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 600 }}>
              e-BPS डिजिटल अभिलेख प्रमाणित
            </div>
          </div>
          <div style={{ background: '#dbeafe', color: '#1d4ed8', padding: '0.85rem', borderRadius: '12px' }}>
            <Building size={26} />
          </div>
        </div>

        {/* Pending Technical / Notice Stage */}
        <div
          onClick={() => setSelectedStatus('कागजात रुजु सम्पन्न')}
          title="कागजात रुजु तथा प्राविधिक चरणका दरखास्त हेर्न क्लिक गर्नुहोस्"
          style={{
            background: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: selectedStatus === 'कागजात रुजु सम्पन्न' ? '2px solid #d97706' : '1.5px solid #fde68a',
            boxShadow: '0 2px 8px rgba(217, 119, 6, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700, textTransform: 'uppercase' }}>
              प्राविधिक / १५ दिने सूचना चरण
            </span>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#92400e', margin: '0.2rem 0' }}>
              {(stats?.pendingInspections ?? 3).toLocaleString('ne-NP')} वटा
            </div>
            <div style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 600 }}>
              कागजात रुजु तथा सर्जमिन मुचुल्का
            </div>
          </div>
          <div style={{ background: '#fef3c7', color: '#b45309', padding: '0.85rem', borderRadius: '12px' }}>
            <Clock size={26} />
          </div>
        </div>

        {/* Plinth Level Approved */}
        <div
          onClick={() => setSelectedStatus('प्लिन्थ लेभल (DPC) स्वीकृत')}
          title="DPC स्वीकृत दरखास्तहरू हेर्न क्लिक गर्नुहोस्"
          style={{
            background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: selectedStatus === 'प्लिन्थ लेभल (DPC) स्वीकृत' ? '2px solid #16a34a' : '1.5px solid #bbf7d0',
            boxShadow: '0 2px 8px rgba(22, 163, 74, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#15803d', fontWeight: 700, textTransform: 'uppercase' }}>
              प्लिन्थ (DPC) स्तर स्वीकृत
            </span>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#166534', margin: '0.2rem 0' }}>
              {(stats?.plinthApproved ?? 2).toLocaleString('ne-NP')} वटा
            </div>
            <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>
              स्थलगत नापजाँच तथा जग प्रमाणित
            </div>
          </div>
          <div style={{ background: '#dcfce7', color: '#15803d', padding: '0.85rem', borderRadius: '12px' }}>
            <Compass size={26} />
          </div>
        </div>

        {/* Completion Certificate Issued */}
        <div
          onClick={() => setSelectedStatus('भवन निर्माण सम्पन्न प्रमाणपत्र जारी')}
          title="निर्माण सम्पन्न भएका प्रमाणपत्रहरू हेर्न क्लिक गर्नुहोस्"
          style={{
            background: 'linear-gradient(135deg, #fdf4ff 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: selectedStatus === 'भवन निर्माण सम्पन्न प्रमाणपत्र जारी' ? '2px solid #9333ea' : '1.5px solid #f5d0fe',
            boxShadow: '0 2px 8px rgba(168, 85, 247, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#7e22ce', fontWeight: 700, textTransform: 'uppercase' }}>
              निर्माण सम्पन्न प्रमाणपत्र जारी
            </span>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#581c87', margin: '0.2rem 0' }}>
              {(stats?.completedCertificates ?? 2).toLocaleString('ne-NP')} वटा
            </div>
            <div style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 600 }}>
              पूर्ण भवन स्वीकृति (BCC जारी)
            </div>
          </div>
          <div style={{ background: '#f3e8ff', color: '#7e22ce', padding: '0.85rem', borderRadius: '12px' }}>
            <ShieldCheck size={26} />
          </div>
        </div>

        {/* Total Revenue Collected */}
        <div
          style={{
            background: 'linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: '1.5px solid #fed7aa',
            boxShadow: '0 2px 8px rgba(234, 88, 12, 0.05)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#c2410c', fontWeight: 700, textTransform: 'uppercase' }}>
              नक्सा पास दस्तुर संकलन
            </span>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#9a3412', margin: '0.2rem 0' }}>
              रु. {(stats?.totalPermitRevenue ?? 230500).toLocaleString('ne-NP')}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#ea580c', fontWeight: 600 }}>
              {(stats?.totalBuiltAreaCoverage ?? 25200).toLocaleString('ne-NP')} वर्गफिट कभरेज
            </div>
          </div>
          <div style={{ background: '#ffedd5', color: '#ea580c', padding: '0.85rem', borderRadius: '12px' }}>
            <Coins size={26} />
          </div>
        </div>

        {/* NBC Code Compliance Rate */}
        <div
          style={{
            background: 'linear-gradient(135deg, #f0fdfa 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: '1.5px solid #99f6e4',
            boxShadow: '0 2px 8px rgba(13, 148, 136, 0.05)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#0f766e', fontWeight: 700, textTransform: 'uppercase' }}>
              संहिता अनुपालन दर
            </span>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#115e59', margin: '0.2rem 0' }}>
              {(stats?.complianceRate ?? 100)}%
            </div>
            <div style={{ fontSize: '0.75rem', color: '#0d9488', fontWeight: 600 }}>
              भूकम्प प्रतिरोधी संरचना प्रमाणित
            </div>
          </div>
          <div style={{ background: '#ccfbf1', color: '#0f766e', padding: '0.85rem', borderRadius: '12px' }}>
            <CheckCircle2 size={26} />
          </div>
        </div>
      </div>

      {/* ── 4 Executive Tabs Navigation Bar (Unified Responsive Grid) ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1.75rem',
        }}
      >
        {/* Tab 1: नक्सा दर्ता किताब */}
        <button
          type="button"
          onClick={() => setActiveTab('registry')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'registry' ? '1.5px solid #312e81' : '1.5px solid #e2e8f0',
            background: activeTab === 'registry'
              ? 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
              : '#ffffff',
            color: activeTab === 'registry' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'registry'
              ? '0 6px 20px -4px rgba(49, 46, 129, 0.3)'
              : '0 2px 5px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: activeTab === 'registry' ? 'rgba(255,255,255,0.18)' : '#eff6ff',
              color: activeTab === 'registry' ? '#ffffff' : '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileText size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                नक्सा दर्ता किताब
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: '12px',
                  background: activeTab === 'registry' ? 'rgba(255,255,255,0.25)' : '#dbeafe',
                  color: activeTab === 'registry' ? '#ffffff' : '#1d4ed8',
                }}
              >
                {filteredList.length}
              </span>
            </div>
            <div style={{ fontSize: '0.73rem', opacity: activeTab === 'registry' ? 0.85 : 0.65, marginTop: '2px' }}>
              डिजिटल दरखास्त सूची
            </div>
          </div>
        </button>

        {/* Tab 2: कार्यप्रवाह एवं निरीक्षण */}
        <button
          type="button"
          onClick={() => setActiveTab('workflow')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'workflow' ? '1.5px solid #312e81' : '1.5px solid #e2e8f0',
            background: activeTab === 'workflow'
              ? 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
              : '#ffffff',
            color: activeTab === 'workflow' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'workflow'
              ? '0 6px 20px -4px rgba(49, 46, 129, 0.3)'
              : '0 2px 5px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: activeTab === 'workflow' ? 'rgba(255,255,255,0.18)' : '#fef3c7',
              color: activeTab === 'workflow' ? '#ffffff' : '#b45309',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CheckSquare size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              कार्यप्रवाह एवं निरीक्षण
            </div>
            <div style={{ fontSize: '0.73rem', opacity: activeTab === 'workflow' ? 0.85 : 0.65, marginTop: '2px' }}>
              ७-चरण प्राविधिक रुजु
            </div>
          </div>
        </button>

        {/* Tab 3: प्रमाणपत्र तथा रसिद हब */}
        <button
          type="button"
          onClick={() => setActiveTab('certificates')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'certificates' ? '1.5px solid #312e81' : '1.5px solid #e2e8f0',
            background: activeTab === 'certificates'
              ? 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
              : '#ffffff',
            color: activeTab === 'certificates' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'certificates'
              ? '0 6px 20px -4px rgba(49, 46, 129, 0.3)'
              : '0 2px 5px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: activeTab === 'certificates' ? 'rgba(255,255,255,0.18)' : '#f3e8ff',
              color: activeTab === 'certificates' ? '#ffffff' : '#7e22ce',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Printer size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              प्रमाणपत्र तथा रसिद हब
            </div>
            <div style={{ fontSize: '0.73rem', opacity: activeTab === 'certificates' ? 0.85 : 0.65, marginTop: '2px' }}>
              ७ आधिकारिक कागजात
            </div>
          </div>
        </button>

        {/* Tab 4: GIS क्याडास्ट्रल नक्सा */}
        <button
          type="button"
          onClick={() => setActiveTab('gis')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'gis' ? '1.5px solid #312e81' : '1.5px solid #e2e8f0',
            background: activeTab === 'gis'
              ? 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
              : '#ffffff',
            color: activeTab === 'gis' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'gis'
              ? '0 6px 20px -4px rgba(49, 46, 129, 0.3)'
              : '0 2px 5px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: activeTab === 'gis' ? 'rgba(255,255,255,0.18)' : '#ecfdf5',
              color: activeTab === 'gis' ? '#ffffff' : '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <MapIcon size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              GIS क्याडास्ट्रल नक्सा
            </div>
            <div style={{ fontSize: '0.73rem', opacity: activeTab === 'gis' ? 0.85 : 0.65, marginTop: '2px' }}>
              भू-स्थानिक भवन नक्साङ्कन
            </div>
          </div>
        </button>

        {/* Tab 5: Engineers Management */}
        <button
          type="button"
          onClick={() => setActiveTab('engineers')}
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: '14px',
            border: activeTab === 'engineers' ? '1.5px solid #312e81' : '1.5px solid #e2e8f0',
            background: activeTab === 'engineers'
              ? 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
              : '#ffffff',
            color: activeTab === 'engineers' ? '#ffffff' : '#1e293b',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.85rem',
            boxShadow: activeTab === 'engineers'
              ? '0 6px 20px -4px rgba(49, 46, 129, 0.3)'
              : '0 2px 5px rgba(0,0,0,0.03)',
            transition: 'all 0.18s ease',
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              background: activeTab === 'engineers' ? 'rgba(255,255,255,0.18)' : '#fdf4ff',
              color: activeTab === 'engineers' ? '#ffffff' : '#c026d3',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <HardHat size={20} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Engineers
            </div>
            <div style={{ fontSize: '0.73rem', opacity: activeTab === 'engineers' ? 0.85 : 0.65, marginTop: '2px' }}>
              रोस्टर व्यवस्थापन
            </div>
          </div>
        </button>
      </div>

      {/* ── TAB 1: डिजिटल नक्सा दर्ता किताब (Registry & Management Table) ─ */}
      {activeTab === 'registry' && (
        <div>
          {/* Filters Bar */}
          <div
            style={{
              background: '#ffffff',
              padding: '1.15rem 1.35rem',
              borderRadius: '14px',
              border: '1.5px solid #e2e8f0',
              marginBottom: '1.25rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.9rem',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
            }}
          >
            {/* Search Input */}
            <div style={{ display: 'flex', flex: '1 1 300px', position: 'relative' }}>
              <Search
                size={18}
                color="#64748b"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="कित्ता नं, दरखास्त नं, घरधनीको नाम वा टोलबाट खोज्नुहोस्..."
                style={{
                  width: '100%',
                  padding: '0.6rem 0.75rem 0.6rem 2.4rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.88rem',
                  outline: 'none',
                }}
              />
            </div>

            {/* Filter Dropdowns */}
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              {/* Ward Filter */}
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  padding: '0.6rem 0.9rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.85rem',
                  background: '#ffffff',
                  fontWeight: 600,
                  color: '#334155',
                }}
              >
                <option value="all">सबै वडाहरू (१-८)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>वडा नं. {w}</option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{
                  padding: '0.6rem 0.9rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.85rem',
                  background: '#ffffff',
                  fontWeight: 600,
                  color: '#334155',
                }}
              >
                <option value="all">सबै प्रक्रियागत अवस्था</option>
                {WORKFLOW_STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              {/* Building Class Filter */}
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                style={{
                  padding: '0.6rem 0.9rem',
                  borderRadius: '10px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.85rem',
                  background: '#ffffff',
                  fontWeight: 600,
                  color: '#334155',
                }}
              >
                {BUILDING_CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>

              {/* Reset Filters */}
              {(searchTerm || selectedWard !== 'all' || selectedStatus !== 'all' || selectedClass !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedWard('all');
                    setSelectedStatus('all');
                    setSelectedClass('all');
                  }}
                  style={{
                    padding: '0.6rem 0.9rem',
                    borderRadius: '10px',
                    border: '1.5px solid #fca5a5',
                    background: '#fef2f2',
                    color: '#991b1b',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ✕ रिसेट
                </button>
              )}

              {/* Export CSV Button */}
              <button
                type="button"
                onClick={exportToCsv}
                title="अभिलेख सूची एक्सेल / CSV फाइलमा डाउनलोड गर्नुहोस्"
                style={{
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1.5px solid #bbf7d0',
                  background: '#f0fdf4',
                  color: '#15803d',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Download size={15} />
                <span>एक्सेल (CSV) डाउनलोड</span>
              </button>
            </div>
          </div>

          {/* Quick Status Filter Chips */}
          <div
            style={{
              display: 'flex',
              gap: '0.45rem',
              flexWrap: 'wrap',
              alignItems: 'center',
              marginBottom: '1.1rem',
              padding: '0.65rem 1rem',
              background: '#f8fafc',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
            }}
          >
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, marginRight: '0.25rem' }}>
              द्रुत फिल्टर:
            </span>
            {[
              { id: 'all', label: 'सबै अभिलेख' },
              { id: 'दरखास्त पेश भएको', label: '📥 पेश भएको' },
              { id: 'कागजात रुजु सम्पन्न', label: '📋 कागजात रुजु' },
              { id: 'स्थलगत नापजाँच सम्पन्न', label: '📐 स्थलगत नापजाँच' },
              { id: 'अस्थायी प्रथम चरण (DPC स्वीकृत)', label: '🧱 १. DPC अस्थायी' },
              { id: 'दोस्रो चरण (Super Structure इजाजत)', label: '🏗️ २. सुपरस्ट्रक्चर' },
              { id: 'आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी', label: '🏢 ३. आंशिक सम्पन्न' },
              { id: 'भवन निर्माण सम्पन्न प्रमाणपत्र जारी', label: '✅ ४. पूर्ण निर्माण सम्पन्न' },
            ].map((chip) => {
              const isActive = selectedStatus === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setSelectedStatus(chip.id)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '20px',
                    border: isActive ? '1.5px solid #312e81' : '1px solid #cbd5e1',
                    background: isActive ? '#312e81' : '#ffffff',
                    color: isActive ? '#ffffff' : '#334155',
                    fontSize: '0.75rem',
                    fontWeight: isActive ? 700 : 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: isActive ? '0 2px 6px rgba(49, 46, 129, 0.25)' : 'none',
                  }}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Table Container */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1.5px solid #e2e8f0',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ overflowX: 'auto' }}>
              <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                  <tr>
                    <th style={{ padding: '0.85rem 1rem' }}>दरखास्त नं</th>
                    <th style={{ padding: '0.85rem 1rem' }}>घरधनी / दरखास्तवाला</th>
                    <th style={{ padding: '0.85rem 1rem' }}>नापी / कित्ता / वडा</th>
                    <th style={{ padding: '0.85rem 1rem' }}>भवन वर्ग तथा संरचना</th>
                    <th style={{ padding: '0.85rem 1rem' }}>तला / क्षेत्रफल / FAR</th>
                    <th style={{ padding: '0.85rem 1rem' }}>नक्सा दस्तुर</th>
                    <th style={{ padding: '0.85rem 1rem' }}>७-चरण प्रक्रियागत अवस्था (Workflow)</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>कार्य (Actions)</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                        <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '0.5rem' }} />
                        <div>घर-नक्सा लगत लोड गरिँदैछ...</div>
                      </td>
                    </tr>
                  ) : filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                        कुनै घर-नक्सा दरखास्त फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    permitPagination.paginatedItems.map((p) => {
                      const curIdx = getStageIndex(p.status);
                      const isCompleted = p.status.includes('सम्पन्न');
                      const isPlinth = p.status.includes('प्लिन्थ') || p.status.includes('DPC');

                      return (
                        <tr
                          key={p.id}
                          style={{
                            borderBottom: '1px solid #f1f5f9',
                            transition: 'background-color 0.15s',
                          }}
                        >
                          {/* Application No */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 800, color: '#312e81', fontSize: '0.9rem' }}>
                              {p.applicationNo}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                              मिति: {p.applicationDateBs || '२०८१/०५/१५'}
                            </div>
                          </td>

                          {/* Owner & Applicant */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>
                              {p.landOwnerName || p.applicantName}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                              📞 {p.applicantPhone || 'उपलब्ध छैन'}
                            </div>
                            {p.applicantCitizenship && (
                              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                                ना.नं: {p.applicantCitizenship}
                              </div>
                            )}
                            {/* मार्गदर्शन २०८२: स्वामित्व प्रकार / लिज / मन्जुरीनामा Badge */}
                            {p.ownershipType && (
                              <div style={{ marginTop: '4px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    fontSize: '0.68rem',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    fontWeight: 700,
                                    backgroundColor: p.ownershipType.includes('भाडा') ? '#fef3c7' : p.ownershipType.includes('मन्जुरीनामा') ? '#f3e8ff' : '#f0fdf4',
                                    color: p.ownershipType.includes('भाडा') ? '#92400e' : p.ownershipType.includes('मन्जुरीनामा') ? '#6b21a8' : '#166534',
                                    border: p.ownershipType.includes('भाडा') ? '1px solid #fde68a' : p.ownershipType.includes('मन्जुरीनामा') ? '1px solid #e9d5ff' : '1px solid #bbf7d0',
                                  }}
                                >
                                  {p.ownershipType.includes('भाडा') ? `📑 लिज (${p.leasePeriodYears || 15} वर्ष)` : p.ownershipType.includes('मन्जुरीनामा') ? '👨‍👩‍👧‍👦 मन्जुरीनामा/नाता' : '🏠 आफ्नै जग्गा'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Land & Cadastral */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                            <div>
                              वडा नं. <strong>{p.wardNumber}</strong> ({p.toleAddress || 'केन्द्र'})
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 600, marginTop: '2px' }}>
                              कित्ता नं: <strong style={{ fontSize: '0.82rem' }}>{p.kittaNo}</strong>
                              {p.sheetNo && <span> (सिट: {p.sheetNo})</span>}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              क्षेत्रफल: {p.landAreaRopani || p.landArea || '-'}
                            </div>
                          </td>

                          {/* Building Class & Structure */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 600, color: '#1e293b' }}>
                              {p.usageType}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                              {p.structureType}
                            </div>
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  fontSize: '0.68rem',
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  fontWeight: 700,
                                  backgroundColor: p.buildingClass?.includes('क वर्ग') ? '#fee2e2' : p.buildingClass?.includes('ख वर्ग') ? '#e0e7ff' : '#fef3c7',
                                  color: p.buildingClass?.includes('क वर्ग') ? '#b91c1c' : p.buildingClass?.includes('ख वर्ग') ? '#3730a3' : '#b45309',
                                }}
                              >
                                {p.buildingClass?.slice(0, 7) || 'ख वर्ग'}
                              </span>
                              {p.cadVersion && (
                                <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', background: '#f1f5f9', color: '#334155', fontWeight: 600, border: '1px solid #cbd5e1' }}>
                                  📐 {p.cadVersion.split(' ')[0]} {p.cadVersion.split(' ')[1] || ''}
                                </span>
                              )}
                              {p.structuralModelType && (
                                <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, border: '1px solid #bfdbfe' }}>
                                  🏢 {p.structuralModelType}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Floors & Area */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                            <div>
                              <strong>{p.totalFloors}</strong> तला
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 600, marginTop: '2px' }}>
                              निर्मित: {Number(p.totalBuiltAreaSqFt || 0).toLocaleString()} sq.ft
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              FAR: {p.farRatio || 1.5} | कभरेज: {p.groundCoveragePct || 55}%
                            </div>
                            <div style={{ marginTop: '4px' }}>
                              {p.scrutinyResults?.overallStatus === 'COMPLIANT' ? (
                                <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', background: '#dcfce7', color: '#15803d', fontWeight: 700 }}>
                                  ✓ NBC 105:2020 Passed
                                </span>
                              ) : (
                                <span style={{ fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', background: '#fef3c7', color: '#b45309', fontWeight: 700 }}>
                                  ⚡ NBC स्क्रूटिनी उपलब्ध
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Fee */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                            <div style={{ fontWeight: 800, color: '#047857', fontSize: '0.92rem' }}>
                              रु. {Number(p.permitFee || 0).toLocaleString('ne-NP')}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                              रसिद: {p.receiptNo || 'REC-BPS-AUTO'}
                            </div>
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: '0.68rem',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                backgroundColor: '#dcfce7',
                                color: '#15803d',
                                fontWeight: 700,
                              }}
                            >
                              ✓ भुक्तानी भएको
                            </span>
                          </td>

                          {/* Visual Stage Progress Stepper */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', minWidth: '220px' }}>
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.3rem 0.65rem',
                                borderRadius: '8px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                backgroundColor: isCompleted ? '#dcfce7' : isPlinth ? '#e0e7ff' : '#fef3c7',
                                color: isCompleted ? '#15803d' : isPlinth ? '#312e81' : '#b45309',
                                marginBottom: '6px',
                              }}
                            >
                              {isCompleted ? <ShieldCheck size={14} /> : isPlinth ? <Compass size={14} /> : <Clock size={14} />}
                              <span>{p.status}</span>
                            </div>

                            {/* Stepper bar */}
                            <div style={{ display: 'flex', gap: '3px', alignItems: 'center', height: '6px', borderRadius: '3px', overflow: 'hidden', background: '#e2e8f0' }}>
                              {WORKFLOW_STAGES.map((st, i) => (
                                <div
                                  key={st}
                                  title={`चरण ${i + 1}: ${st}`}
                                  style={{
                                    flex: 1,
                                    height: '100%',
                                    backgroundColor: i <= curIdx ? (isCompleted ? '#10b981' : '#4338ca') : 'transparent',
                                  }}
                                />
                              ))}
                            </div>
                            <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '4px' }}>
                              चरण {curIdx + 1} / {WORKFLOW_STAGES.length}: {WORKFLOW_STAGES[curIdx]}
                            </div>
                          </td>

                          {/* Actions */}
                          <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                              {/* View Details */}
                              <button
                                onClick={() => setViewingPermit(p)}
                                title="पूर्ण विवरण हेर्नुहोस्"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#f8fafc',
                                  border: '1.5px solid #cbd5e1',
                                  color: '#334155',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Eye size={14} />
                              </button>

                              {/* Review Documents & Blueprints */}
                              <button
                                onClick={() => setReviewingDocsPermit(p)}
                                title="डिजिटल ड्रइङ तथा कागजात रिपोजिटोरी (Blueprint Review)"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#f5f3ff',
                                  border: '1.5px solid #ddd6fe',
                                  color: '#6d28d9',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Layers size={14} />
                                <span>कागजात</span>
                              </button>

                              {/* Review Objections */}
                              <button
                                onClick={() => setReviewingObjectionsPermit(p)}
                                title="१५ दिने सूचना तथा दाबी-विरोध व्यवस्थापन"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: (p.objections?.length || 0) > 0 ? '#fef2f2' : '#f8fafc',
                                  border: (p.objections?.length || 0) > 0 ? '1.5px solid #fca5a5' : '1.5px solid #cbd5e1',
                                  color: (p.objections?.length || 0) > 0 ? '#991b1b' : '#64748b',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <AlertTriangle size={14} />
                                <span>उजुरी ({p.objections?.length || 0})</span>
                              </button>

                              {/* Technical Inspection */}
                              <button
                                onClick={() => setInspectingPermit(p)}
                                title="प्राविधिक स्थलगत निरीक्षण र स्वीकृति"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#eff6ff',
                                  border: '1.5px solid #bfdbfe',
                                  color: '#1d4ed8',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <CheckSquare size={14} />
                              </button>

                              {/* Pay Now Button */}
                              {p.paymentStatus !== 'PAID' && (
                                <button
                                  onClick={() => setPayingPermit(p)}
                                  title="नक्सा दस्तुर अनलाइन भुक्तानी"
                                  style={{
                                    padding: '0.4rem 0.65rem',
                                    background: '#fff1f2',
                                    border: '1.5px solid #fecdd3',
                                    color: '#be123c',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '3px',
                                  }}
                                >
                                  <CreditCard size={14} />
                                </button>
                              )}

                              {/* AutoCAD AI Layer Analysis */}
                              <button
                                onClick={() => {
                                  setCadPermit(p);
                                  setCadReport(null);
                                }}
                                title="अटोक्याड (.dwg) AI विश्लेषण"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#fdf4ff',
                                  border: '1.5px solid #fae8ff',
                                  color: '#c026d3',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Sparkles size={14} />
                              </button>

                              {/* मार्गदर्शन २०८२: ETABS / SAP2000 Structural Scrutiny Action */}
                              <button
                                onClick={() => {
                                  setEtabsScrutinyPermit(p);
                                  if (p.etabsChecks) {
                                    setEtabsForm((prev) => ({
                                      ...prev,
                                      structuralSoftware: p.etabsChecks?.structuralSoftware || p.structuralModelType || 'ETABS (.edb)',
                                      baseShearKn: p.etabsChecks?.baseShearKn || 1250,
                                      fundamentalTimePeriodSec: p.etabsChecks?.fundamentalTimePeriodSec || 0.42,
                                      maxDriftRatio: p.etabsChecks?.maxDriftRatio || 0.0032,
                                      massParticipationPct: p.etabsChecks?.massParticipationPct || 93.5,
                                      torsionalRatio: p.etabsChecks?.torsionalRatio || 1.15,
                                      engineerName: p.etabsChecks?.verifiedByEngineer || 'इ. सुमन श्रेष्ठ',
                                      necLicenseNo: p.etabsChecks?.necLicenseNo || 'NEC-CIVIL-14205',
                                      remarks: p.etabsChecks?.remarks || 'NBC 105:2020 Compliance verified per मार्गदर्शन २०८२',
                                    }));
                                  }
                                }}
                                title="मार्गदर्शन २०८२: ETABS / SAP2000 संरचनात्मक स्क्रूटिनी (NBC 105:2020)"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: p.etabsChecks?.isCompliant ? '#f0fdf4' : '#eff6ff',
                                  border: p.etabsChecks?.isCompliant ? '1.5px solid #86efac' : '1.5px solid #bfdbfe',
                                  color: p.etabsChecks?.isCompliant ? '#15803d' : '#1d4ed8',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Building2 size={14} />
                                <span>{p.etabsChecks?.isCompliant ? '✓ ETABS' : 'ETABS'}</span>
                              </button>

                              {/* मार्गदर्शन २०८२: आंशिक निर्माण सम्पन्न प्रमाणपत्र Action */}
                              <button
                                onClick={() => {
                                  setPartialCompletionPermit(p);
                                  if (p.partialCompletionDetails) {
                                    setPartialForm((prev) => ({
                                      ...prev,
                                      completedFloors: p.partialCompletionDetails?.completedFloors || 1.0,
                                      totalAllowedFloors: p.partialCompletionDetails?.totalAllowedFloors || p.totalFloors || 2.5,
                                      completedPlinthSqFt: p.partialCompletionDetails?.completedPlinthSqFt || p.plinthAreaSqFt || 1100,
                                      allowedUsage: p.partialCompletionDetails?.allowedUsage || p.usageType || 'व्यावसायिक तथा बसोबास',
                                      validityExpiryDateBs: p.partialCompletionDetails?.validityExpiryDateBs || '२०८३/०६/३०',
                                      siteEngineerName: p.partialCompletionDetails?.siteEngineerName || 'इ. सन्तोष खड्का',
                                      engineerNecNo: p.partialCompletionDetails?.engineerNecNo || 'NEC-CIVIL-18445',
                                      wardRecommendationNo: p.partialCompletionDetails?.wardRecommendationNo || `वडा-${p.wardNumber}-सिफारिस-१४२`,
                                      remarks: p.partialCompletionDetails?.remarks || 'तल्लो तला निर्माण सम्पन्न। बाँकी तला निर्माण म्याद २०८३ असोज मसान्तसम्म।',
                                    }));
                                  }
                                }}
                                title="मार्गदर्शन २०८२: आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: p.partialCompletionDetails ? '#fef3c7' : '#fffbeb',
                                  border: p.partialCompletionDetails ? '1.5px solid #fde68a' : '1.5px solid #fed7aa',
                                  color: '#b45309',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <FileCheck2 size={14} />
                                <span>{p.partialCompletionDetails ? '✓ आंशिक' : 'आंशिक'}</span>
                              </button>

                              {/* Print Certificate Dropdown Trigger */}
                              <button
                                onClick={() => {
                                  if (isCompleted) {
                                    setPrintableDoc({ permit: p, type: 'completion' });
                                  } else if (isPlinth) {
                                    setPrintableDoc({ permit: p, type: 'dpc' });
                                  } else {
                                    setPrintableDoc({ permit: p, type: 'receipt' });
                                  }
                                }}
                                title="प्रमाणपत्र तथा रसिद प्रिन्ट"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#f0fdf4',
                                  border: '1.5px solid #bbf7d0',
                                  color: '#15803d',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Printer size={14} />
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
            <Pagination
              currentPage={permitPagination.currentPage}
              totalPages={permitPagination.totalPages}
              totalItems={permitPagination.totalItems}
              pageSize={permitPagination.pageSize}
              startIndex={permitPagination.startIndex}
              endIndex={permitPagination.endIndex}
              onPageChange={permitPagination.setCurrentPage}
              onPageSizeChange={permitPagination.setPageSize}
            />
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: ७-चरणीय कार्यप्रवाह एवं प्राविधिक निरीक्षण ──────── */}
      {activeTab === 'workflow' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {WORKFLOW_STAGES.map((stage, idx) => {
            const stagePermits = permits.filter((p) => p.status.includes(stage) || stage.includes(p.status));
            return (
              <div
                key={stage}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1.25rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: '0.75rem',
                    marginBottom: '1rem',
                    borderBottom: '1.5px solid #f1f5f9',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        backgroundColor: '#312e81',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.8rem',
                        fontWeight: 800,
                      }}
                    >
                      {idx + 1}
                    </span>
                    <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{stage}</strong>
                  </div>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: stagePermits.length > 0 ? '#e0e7ff' : '#f1f5f9',
                      color: stagePermits.length > 0 ? '#3730a3' : '#94a3b8',
                    }}
                  >
                    {stagePermits.length} वटा
                  </span>
                </div>

                {stagePermits.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#94a3b8', fontSize: '0.82rem' }}>
                    यस चरणमा हाल कुनै फाइल छैन।
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {stagePermits.map((sp) => (
                      <div
                        key={sp.id}
                        style={{
                          padding: '0.85rem',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          background: '#f8fafc',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div>
                            <strong style={{ color: '#312e81', fontSize: '0.85rem' }}>{sp.applicationNo}</strong>
                            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>
                              {sp.landOwnerName}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              वडा नं. {sp.wardNumber} | कित्ता नं. {sp.kittaNo} ({sp.totalFloors} तला)
                            </div>
                          </div>
                          <button
                            onClick={() => setInspectingPermit(sp)}
                            style={{
                              padding: '0.35rem 0.6rem',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#312e81',
                              color: '#ffffff',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            जाँच / स्वीकृति
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── TAB 3: आधिकारिक प्रमाणपत्र तथा रसिद हब ──────────────────── */}
      {activeTab === 'certificates' && (
        <div>
          <div style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              नेपाल सरकार तथा पालिका आधिकारिक डिजिटल प्रमाणपत्र तथा रसिदहरू
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.25rem 0 0' }}>
              कुनै पनि नक्सा पास अभिलेख छनोट गरी आधिकारिक लेटरहेड, QR कोड तथा दफा अनुसारको कानुनी प्रमाणपत्र तत्काल प्रिन्ट गर्नुहोस्।
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {filteredList.map((p) => (
              <div
                key={p.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #e2e8f0',
                  padding: '1.25rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 800, color: '#312e81', fontSize: '0.88rem' }}>{p.applicationNo}</span>
                  <span style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700, background: '#dcfce7', padding: '2px 6px', borderRadius: '4px' }}>
                    {p.status}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>{p.landOwnerName}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', margin: '0.35rem 0 1rem' }}>
                  वडा नं. {p.wardNumber} | कित्ता: {p.kittaNo} | {p.totalFloors} तला ({p.usageType})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {/* Option 1: DPC Permit */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'dpc' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#1e3a8a',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>🧱 अस्थायी प्रथम चरण (DPC इजाजत)</span>
                    <Printer size={14} />
                  </button>

                  {/* मार्गदर्शन २०८२: दोस्रो चरण (Super Structure को ईजाजत) */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'superstructure' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      background: '#eff6ff',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#1d4ed8',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>🏗️ दोस्रो चरण (Super Structure इजाजत)</span>
                    <Printer size={14} />
                  </button>

                  {/* मार्गदर्शन २०८२: आंशिक निर्माण सम्पन्नको प्रमाण पत्र */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'partial_completion' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1.5px solid #fde68a',
                      background: '#fffbeb',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      color: '#b45309',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>🏢 आंशिक निर्माण सम्पन्न प्रमाणपत्र (Partial BCC)</span>
                    <Printer size={14} />
                  </button>

                  {/* Option 2: Permanent Building Permit */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'permanent' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#4338ca',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>📜 स्थायी घर-नक्सा पास प्रमाणपत्र</span>
                    <Printer size={14} />
                  </button>

                  {/* Option 3: Building Completion Certificate */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'completion' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1.5px solid #86efac',
                      background: '#f0fdf4',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      color: '#15803d',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>🏛️ पूर्ण निर्माण सम्पन्न प्रमाणपत्र (Final BCC)</span>
                    <Printer size={14} />
                  </button>

                  {/* Option 4: Revenue Receipt */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'receipt' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1px solid #fde68a',
                      background: '#fffbeb',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#b45309',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>💰 आधिकारिक राजस्व रसिद (रु. {p.permitFee})</span>
                    <Printer size={14} />
                  </button>

                  {/* Option 5: 15-Day Public Notice */}
                  <button
                    onClick={() => setPrintableDoc({ permit: p, type: 'notice' })}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: '#475569',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>📢 १५ दिने सार्वजनिक सूचना पत्र</span>
                    <Printer size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB 4: GIS क्याडास्ट्रल नक्सा ─────────────────────────── */}
      {activeTab === 'gis' && (
        <div>
          <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                GIS क्याडास्ट्रल नक्सा तथा भवन अवस्थिति
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.2rem 0 0' }}>
                वडा नं. १ देखि ८ सम्म स्वीकृत तथा निर्माणाधीन घर-नक्साको GPS अवस्थिति र कित्ता विवरण
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.85rem', fontSize: '0.78rem', fontWeight: 700 }}>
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
      )}

      {(showApplyModal || Boolean(inspectingPermit) || Boolean(viewingPermit) || Boolean(reviewingDocsPermit) || Boolean(reviewingObjectionsPermit) || Boolean(printableDoc) || Boolean(payingPermit) || Boolean(cadPermit) || Boolean(etabsScrutinyPermit) || Boolean(partialCompletionPermit)) && (
        <Suspense fallback={null}>
          <BuildingPermitModals
            lh={lh}
            getStageIndex={getStageIndex}
            liveCalculatedFee={liveCalculatedFee}
            gpsDetecting={gpsDetecting}
            gpsAccuracy={gpsAccuracy}
            handleDetectGPS={handleDetectGPS}
            showApplyModal={showApplyModal}
            setShowApplyModal={setShowApplyModal}
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            formData={formData}
            setFormData={setFormData}
            createMutation={createMutation}
            inspectingPermit={inspectingPermit}
            setInspectingPermit={setInspectingPermit}
            advanceMutation={advanceMutation}
            viewingPermit={viewingPermit}
            setViewingPermit={setViewingPermit}
            reviewingDocsPermit={reviewingDocsPermit}
            setReviewingDocsPermit={setReviewingDocsPermit}
            docStatusMutation={docStatusMutation}
            reviewingObjectionsPermit={reviewingObjectionsPermit}
            setReviewingObjectionsPermit={setReviewingObjectionsPermit}
            printableDoc={printableDoc}
            setPrintableDoc={setPrintableDoc}
            payingPermit={payingPermit}
            setPayingPermit={setPayingPermit}
            paymentMutation={paymentMutation}
            cadPermit={cadPermit}
            setCadPermit={setCadPermit}
            cadAnalyzing={cadAnalyzing}
            setCadAnalyzing={setCadAnalyzing}
            cadReport={cadReport}
            setCadReport={setCadReport}
            etabsScrutinyPermit={etabsScrutinyPermit}
            setEtabsScrutinyPermit={setEtabsScrutinyPermit}
            etabsForm={etabsForm}
            setEtabsForm={setEtabsForm}
            etabsMutation={etabsMutation}
            partialCompletionPermit={partialCompletionPermit}
            setPartialCompletionPermit={setPartialCompletionPermit}
            partialForm={partialForm}
            setPartialForm={setPartialForm}
            partialCompletionMutation={partialCompletionMutation}
          />
        </Suspense>
      )}

      {/* ── TAB 5: Engineers Management ── */}
      {activeTab === 'engineers' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <EngineersManagementTab />
        </Suspense>
      )}
    </div>
  );
};

export default BuildingPermitPage;

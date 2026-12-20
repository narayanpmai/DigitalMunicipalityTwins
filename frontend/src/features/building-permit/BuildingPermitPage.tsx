import React, { lazy, Suspense, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../api/client';
import { usePagination } from '../../hooks/usePagination';
import { useLetterheadConfig } from '../../components/common/CentralLetterhead';
import {
  Layers,
  Plus,
  Printer,
  Building,
  CheckCircle2,
  Compass,
  ShieldCheck,
  Coins,
  FileText,
  Clock,
  Map as MapIcon,
  ExternalLink,
  CheckSquare,
  HardHat,
} from 'lucide-react';
import {
  BUILDING_CLASSES,
  STRUCTURE_TYPES,
  USAGE_TYPES,
  WORKFLOW_STAGES,
  type BpsStats,
  type BuildingPermit,
} from './buildingPermitTypes';
import { BuildingPermitRegistryTab } from './components/BuildingPermitRegistryTab';
import { BuildingPermitWorkflowTab } from './components/BuildingPermitWorkflowTab';
import {
  BuildingPermitCertificatesTab,
  type PrintablePermitDocType,
} from './components/BuildingPermitCertificatesTab';
import { BuildingPermitGisTab } from './components/BuildingPermitGisTab';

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
    type: PrintablePermitDocType;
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
  const { data: permits = [], isLoading } = useQuery<BuildingPermit[]>({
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
      {/* ── Top Header Hero (Official Nepal Gov Banner) ────────────── */}
      <div
        className="gov-hero-banner gov-hero-banner--navy"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.25rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.16)',
                padding: '0.75rem',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Layers size={30} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '1.55rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em', color: '#ffffff' }}>
                  डिजिटल घर-नक्सा पास तथा भवन निर्माण अनुमति प्रणाली (e-BPS)
                </h1>
                <span
                  style={{
                    backgroundColor: '#15803D',
                    color: '#ffffff',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  NBC 105:2020 Certified
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', opacity: 0.92, fontSize: '0.88rem', color: '#DBEAFE' }}>
                अनलाइन दरखास्त, प्राविधिक स्क्रूटिनी, DPC स्वीकृति, स्थलगत निरीक्षण र डिजिटल निर्माण सम्पन्न प्रमाणपत्र
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <a
            href="/ebps"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.1rem',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '8px',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '0.85rem',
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
              padding: '0.65rem 1.1rem',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.28)',
              borderRadius: '8px',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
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
              padding: '0.65rem 1.25rem',
              background: '#DC143C',
              border: '1px solid #B91C1C',
              borderRadius: '8px',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.88rem',
              transition: 'all 0.2s',
            }}
          >
            <Plus size={17} /> नयाँ घर-नक्सा दरखास्त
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
            background: 'linear-gradient(135deg, #EBF3FE 0%, #ffffff 100%)',
            padding: '1.25rem',
            borderRadius: '16px',
            border: selectedStatus === 'भवन निर्माण सम्पन्न प्रमाणपत्र जारी' ? '2px solid #19478C' : '1.5px solid #BFDBFE',
            boxShadow: '0 2px 8px rgba(25, 71, 140, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <div>
            <span style={{ fontSize: '0.78rem', color: '#19478C', fontWeight: 700, textTransform: 'uppercase' }}>
              निर्माण सम्पन्न प्रमाणपत्र जारी
            </span>
            <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0F172A', margin: '0.2rem 0' }}>
              {(stats?.completedCertificates ?? 2).toLocaleString('ne-NP')} वटा
            </div>
            <div style={{ fontSize: '0.75rem', color: '#2460B9', fontWeight: 600 }}>
              पूर्ण भवन स्वीकृति (BCC जारी)
            </div>
          </div>
          <div style={{ background: '#DBEAFE', color: '#19478C', padding: '0.85rem', borderRadius: '12px' }}>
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

      {/* ── Official Nepal Gov 5-Column Tabs Navigation Bar ── */}
      <div className="gov-tab-dock gov-tab-dock--5" role="tablist" aria-label="e-BPS कार्यक्षेत्र खण्डहरू" style={{ marginBottom: '1.5rem' }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'registry'}
          onClick={() => setActiveTab('registry')}
          className={`gov-tab-btn${activeTab === 'registry' ? ' active' : ''}`}
        >
          <FileText size={16} />
          <span>नक्सा दर्ता किताब ({filteredList.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'workflow'}
          onClick={() => setActiveTab('workflow')}
          className={`gov-tab-btn${activeTab === 'workflow' ? ' active' : ''}`}
        >
          <CheckSquare size={16} />
          <span>कार्यप्रवाह एवं निरीक्षण</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'certificates'}
          onClick={() => setActiveTab('certificates')}
          className={`gov-tab-btn${activeTab === 'certificates' ? ' active' : ''}`}
        >
          <Printer size={16} />
          <span>प्रमाणपत्र तथा रसिद</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'gis'}
          onClick={() => setActiveTab('gis')}
          className={`gov-tab-btn${activeTab === 'gis' ? ' active' : ''}`}
        >
          <MapIcon size={16} />
          <span>GIS क्याडास्ट्रल नक्सा</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'engineers'}
          onClick={() => setActiveTab('engineers')}
          className={`gov-tab-btn${activeTab === 'engineers' ? ' active' : ''}`}
        >
          <HardHat size={16} />
          <span>इन्जिनियर रोस्टर</span>
        </button>
      </div>

      {/* ── TAB 1: डिजिटल नक्सा दर्ता किताब ──────────────────────────── */}
      {activeTab === 'registry' && (
        <BuildingPermitRegistryTab
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          selectedWard={selectedWard}
          setSelectedWard={setSelectedWard}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          selectedClass={selectedClass}
          setSelectedClass={setSelectedClass}
          exportToCsv={exportToCsv}
          isLoading={isLoading}
          filteredList={filteredList}
          permitPagination={permitPagination}
          getStageIndex={getStageIndex}
          onViewPermit={setViewingPermit}
          onReviewDocs={setReviewingDocsPermit}
          onReviewObjections={setReviewingObjectionsPermit}
          onInspectPermit={setInspectingPermit}
          onPayPermit={setPayingPermit}
          onOpenCad={(p) => {
            setCadPermit(p);
            setCadReport(null);
          }}
          onOpenEtabs={(p) => {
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
          onOpenPartialCompletion={(p) => {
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
          onPrintPermit={setPrintableDoc}
        />
      )}

      {/* ── TAB 2: ७-चरणीय कार्यप्रवाह एवं प्राविधिक निरीक्षण ──────── */}
      {activeTab === 'workflow' && (
        <BuildingPermitWorkflowTab permits={permits} onInspectPermit={setInspectingPermit} />
      )}

      {/* ── TAB 3: आधिकारिक प्रमाणपत्र तथा रसिद हब ──────────────────── */}
      {activeTab === 'certificates' && (
        <BuildingPermitCertificatesTab filteredList={filteredList} onPrintDoc={setPrintableDoc} />
      )}

      {/* ── TAB 4: GIS क्याडास्ट्रल नक्सा ─────────────────────────── */}
      {activeTab === 'gis' && (
        <BuildingPermitGisTab permits={permits} filteredList={filteredList} />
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

import React, { lazy, Suspense, useState, useMemo, useEffect } from 'react';
import { useTenantWards } from '@/hooks/useTenantWards';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useLetterheadConfig } from '../../components/common/CentralLetterhead';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import {
  agricultureApi,
  VetMedicine,
  VetDistribution,
  VetAiRecord,
  VetVaccinationRecord,
  VetDiagnosisRecord
} from '../../api/agriculture';
import {
  vetHospitalApi,
  VetAnimalFullHistory,
  VetAnimalRecord,
  VetBillRecord,
  VetOpdVisit,
} from '../../api/vetHospital';
import {
  getTodayBsNepali,
  getVetHospitalBranding,
  VET_SPECIES_OPTIONS,
} from './vet/vetConstants';

const VetRegistrationTab = lazy(() =>
  import('./vet/VetRegistrationTab').then((m) => ({ default: m.VetRegistrationTab })),
);
const VetOpdQueueTab = lazy(() =>
  import('./vet/VetOpdQueueTab').then((m) => ({ default: m.VetOpdQueueTab })),
);
const VetEhrTab = lazy(() =>
  import('./vet/VetEhrTab').then((m) => ({ default: m.VetEhrTab })),
);
const VetBillingPharmacyTab = lazy(() =>
  import('./vet/VetBillingPharmacyTab').then((m) => ({ default: m.VetBillingPharmacyTab })),
);
const VetAnimalEhrPrintModal = lazy(() =>
  import('./vet/VetHospitalPrintModals').then((m) => ({ default: m.VetAnimalEhrPrintModal })),
);
const VetBillReceiptModal = lazy(() =>
  import('./vet/VetHospitalPrintModals').then((m) => ({ default: m.VetBillReceiptModal })),
);
const VetOpdSlipModal = lazy(() =>
  import('./vet/VetHospitalPrintModals').then((m) => ({ default: m.VetOpdSlipModal })),
);
const VetMedicineModals = lazy(() =>
  import('./vet/VetMedicineModals').then((m) => ({ default: m.VetMedicineModals })),
);
import {
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Pill,
  UserCheck,
  Package,
  Calendar,
  Layers,
  Printer,
  X,
  FileText,
  Clock,
  ShieldCheck,
  TrendingDown,
  Activity,
  HeartPulse,
  Filter,
  ShieldAlert,
  Syringe,
  Stethoscope,
  BadgeCheck,
  Sparkles,
  Eye,
  Receipt,
  ClipboardList,
} from 'lucide-react';
import './agriculture-pro.css';

const ANIMAL_TYPES = VET_SPECIES_OPTIONS;

export interface VetMedicinePageProps {
  isPublic?: boolean;
}

export const VetMedicinePage: React.FC<VetMedicinePageProps> = ({ isPublic }) => {
  const location = useLocation();
  const { tenantId, settings } = useTenant();
  const { activeFiscalYear } = useFiscalYear();
  const { wardNumbers, wardRangeLabelNp } = useTenantWards();
  const lh = useLetterheadConfig();
  const branding = useMemo(() => getVetHospitalBranding(settings, tenantId), [settings, tenantId]);
  const isPublicView = isPublic !== undefined ? isPublic : !location.pathname.startsWith('/app');
  const queryClient = useQueryClient();
  type VetTab = 'registration' | 'opd' | 'ehr' | 'billing' | 'stock' | 'distribution' | 'ai' | 'vaccination' | 'diagnosis';
  const [activeTab, setActiveTab] = useState<VetTab>(isPublicView ? 'stock' : 'opd');
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'adequate' | 'expired'>('all');
  const [wardFilter, setWardFilter] = useState<number>(0);

  // Vet Hospital Print & Cross-Tab Flow State
  const [preselectOpdAnimal, setPreselectOpdAnimal] = useState<VetAnimalRecord | null>(null);
  const [openOpdCreateSignal, setOpenOpdCreateSignal] = useState(0);
  const [selectedEhrAnimalId, setSelectedEhrAnimalId] = useState<string>('');
  const [prefillEhrVisit, setPrefillEhrVisit] = useState<VetOpdVisit | null>(null);
  const [openEhrRecordSignal, setOpenEhrRecordSignal] = useState(0);
  const [prefillBillTarget, setPrefillBillTarget] = useState<{ animalId?: string; visitId?: string }>({});
  const [openBillSignal, setOpenBillSignal] = useState(0);

  const [printOpdSlip, setPrintOpdSlip] = useState<VetOpdVisit | null>(null);
  const [printEhrCard, setPrintEhrCard] = useState<VetAnimalFullHistory | null>(null);
  const [printBillReceipt, setPrintBillReceipt] = useState<VetBillRecord | null>(null);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDistributeModal, setShowDistributeModal] = useState(false);
  const [showStockAdjustModal, setShowStockAdjustModal] = useState<VetMedicine | null>(null);
  const [selectedSlipDist, setSelectedSlipDist] = useState<VetDistribution | null>(null);

  // New Modals for Phase-1
  const [showAiModal, setShowAiModal] = useState(false);
  const [showVaccineModal, setShowVaccineModal] = useState(false);
  const [showDiagnosisModal, setShowDiagnosisModal] = useState(false);
  const [selectedDiagnosisSlip, setSelectedDiagnosisSlip] = useState<VetDiagnosisRecord | null>(null);

  useEffect(() => {
    if (isPublicView && activeTab !== 'stock') {
      setActiveTab('stock');
    }
  }, [isPublicView, activeTab]);

  // Toast
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const notifyToast = (type: 'success' | 'error', text: string) => setToastMessage({ type, text });

  // States for Stock
  const [newMedicine, setNewMedicine] = useState<Partial<VetMedicine>>({
    stockQuantity: 50,
    unit: 'भाइल (Vials)',
  });

  // States for Distribution
  const [distributionData, setDistributionData] = useState<Partial<VetDistribution>>({
    animalType: 'गाई (Cow)',
    quantityGiven: 1,
    distributedDate: new Date().toISOString().slice(0, 10),
  });

  // Form state for AI
  const [newAi, setNewAi] = useState<Partial<VetAiRecord>>({
    farmerName: '',
    contactPhone: '',
    wardNumber: 1,
    animalType: 'गाई (Cow)',
    breed: 'होलिस्टिन फ्रिजियन',
    strawNumber: 'NLDB-',
    aiDateBs: getTodayBsNepali(),
    expectedCalvingDateBs: '',
    technicianName: 'पशु प्राविधिक',
    status: 'निरीक्षण बाँकी (Pending)',
    remarks: ''
  });

  // Form state for Vaccine
  const [newVaccine, setNewVaccine] = useState<Partial<VetVaccinationRecord>>({
    vaccineName: 'पीपीआर (PPR) विरुद्धको खोप',
    earTagNumber: branding.tagPrefix,
    animalType: 'बाख्रा (Goat)',
    farmerName: '',
    wardNumber: 1,
    vaccinatedDateBs: getTodayBsNepali(),
    boosterDueDateBs: '',
    batchNumber: 'VAC-',
    technicianName: 'भेटेरिनरी जेटीए',
    status: 'सम्पन्न (Completed)'
  });

  // Form state for Diagnosis
  const [newDiagnosis, setNewDiagnosis] = useState<Partial<VetDiagnosisRecord>>({
    farmerName: '',
    wardNumber: 1,
    animalType: 'गाई (Cow)',
    symptoms: '',
    suspectedDisease: '',
    prescribedMedicine: '',
    dosageInstructions: '',
    doctorTechnician: 'पशु चिकित्सक',
    dateBs: getTodayBsNepali(),
    status: 'उपचार जारी (Under Treatment)'
  });

  // States for Quick Stock Adjust
  const [adjustAmount, setAdjustAmount] = useState<number>(10);
  const [adjustType, setAdjustType] = useState<'add' | 'reduce'>('add');

  React.useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const { data: publicSummary } = useQuery({
    queryKey: ['vet-hospital-public-summary', tenantId],
    queryFn: vetHospitalApi.getPublicSummary,
  });

  const { data: medicines = [], isLoading: loadingMedicines } = useQuery({
    queryKey: ['vet-medicines', tenantId],
    queryFn: agricultureApi.getMedicines,
  });

  const { data: distributions = [], isLoading: loadingDistributions } = useQuery({
    queryKey: ['vet-distributions', tenantId],
    queryFn: agricultureApi.getDistributions,
    enabled: !isPublicView,
  });

  const { data: registeredAnimals = [], isLoading: loadingAnimals } = useQuery({
    queryKey: ['vet-hospital-animals', tenantId],
    queryFn: () => vetHospitalApi.listAnimals(),
    enabled: !isPublicView,
  });

  const { data: opdVisits = [], isLoading: loadingOpd } = useQuery({
    queryKey: ['vet-hospital-opd', tenantId],
    queryFn: () => vetHospitalApi.listOpdVisits(),
    enabled: !isPublicView,
  });

  const addMedicineMutation = useMutation({
    mutationFn: agricultureApi.createMedicine,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-medicines'] });
      queryClient.invalidateQueries({ queryKey: ['vet-pharmacy-catalog'] });
      setShowAddModal(false);
      setNewMedicine({ stockQuantity: 50, unit: 'भाइल (Vials)' });
      setToastMessage({ type: 'success', text: 'नयाँ भेटेरिनरी औषधि सफलतापूर्वक दर्ता गरियो!' });
    },
    onError: (err: any) => {
      setToastMessage({ type: 'error', text: 'त्रुटि: ' + (err.message || 'औषधि थप्न सकिएन') });
    }
  });

  const distributeMutation = useMutation({
    mutationFn: agricultureApi.distributeMedicine,
    onSuccess: (newDist) => {
      queryClient.invalidateQueries({ queryKey: ['vet-medicines'] });
      queryClient.invalidateQueries({ queryKey: ['vet-distributions'] });
      queryClient.invalidateQueries({ queryKey: ['vet-pharmacy-catalog'] });
      setShowDistributeModal(false);
      setToastMessage({ type: 'success', text: 'कृषकलाई औषधि वितरण रेकर्ड सम्पन्न भयो!' });
      if (newDist) {
        setSelectedSlipDist(newDist);
      }
      setDistributionData({
        animalType: 'गाई (Cow)',
        quantityGiven: 1,
        distributedDate: new Date().toISOString().slice(0, 10),
      });
    },
    onError: (err: any) => {
      setToastMessage({ type: 'error', text: 'त्रुटि: ' + (err.response?.data?.message || err.message) });
    }
  });

  const adjustStockMutation = useMutation({
    mutationFn: ({ id, amount, type }: { id: string; amount: number; type: 'add' | 'reduce' }) =>
      agricultureApi.updateStock(id, amount, type),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-medicines'] });
      queryClient.invalidateQueries({ queryKey: ['vet-pharmacy-catalog'] });
      setShowStockAdjustModal(null);
      setToastMessage({ type: 'success', text: 'स्टक मौज्दात सफलतापूर्वक समायोजन गरियो!' });
    },
    onError: (err: any) => {
      setToastMessage({ type: 'error', text: 'त्रुटि: ' + (err.message || 'स्टक समायोजन गर्न सकिएन') });
    }
  });

  const { data: aiRecords = [] } = useQuery({
    queryKey: ['vet-ai-records', tenantId],
    queryFn: () => agricultureApi.getAiRecords(),
    enabled: !isPublicView,
  });

  const { data: vaccineRecords = [] } = useQuery({
    queryKey: ['vet-vaccine-records', tenantId],
    queryFn: () => agricultureApi.getVaccineRecords(),
    enabled: !isPublicView,
  });

  const { data: diagnosisRecords = [] } = useQuery({
    queryKey: ['vet-diagnosis-records', tenantId],
    queryFn: () => agricultureApi.getDiagnosisRecords(),
    enabled: !isPublicView,
  });

  const addAiMutation = useMutation({
    mutationFn: agricultureApi.createAiRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-ai-records'] });
    },
    onError: (err: any) => notifyToast('error', err?.response?.data?.detail || err?.message || 'AI दर्ता गर्न सकिएन'),
  });

  const updateAiMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<VetAiRecord> }) =>
      agricultureApi.updateAiRecord(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-ai-records'] });
    },
    onError: (err: any) => notifyToast('error', err?.response?.data?.detail || err?.message || 'AI अवस्था अद्यावधिक गर्न सकिएन'),
  });

  const addVaccineMutation = useMutation({
    mutationFn: agricultureApi.createVaccineRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-vaccine-records'] });
    },
    onError: (err: any) => notifyToast('error', err?.response?.data?.detail || err?.message || 'खोप दर्ता गर्न सकिएन'),
  });

  const addDiagnosisMutation = useMutation({
    mutationFn: agricultureApi.createDiagnosisRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-diagnosis-records'] });
    },
    onError: (err: any) => notifyToast('error', err?.response?.data?.detail || err?.message || 'पुर्जी दर्ता गर्न सकिएन'),
  });

  // KPIs
  const totalSkus = medicines.length;
  const lowStockCount = useMemo(() => {
    return medicines.filter(m => m.stockQuantity < 10).length;
  }, [medicines]);

  const expiringSoonCount = useMemo(() => {
    const now = new Date();
    const thirtyDaysAhead = new Date();
    thirtyDaysAhead.setDate(now.getDate() + 45);
    return medicines.filter(m => {
      if (!m.expiryDate) return false;
      const exp = new Date(m.expiryDate);
      return exp <= thirtyDaysAhead;
    }).length;
  }, [medicines]);

  const totalBeneficiaries = distributions.length;

  // Filtered Medicines
  const filteredMedicines = useMemo(() => {
    return medicines.filter(m => {
      const matchSearch = !searchTerm ||
        m.medicineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.batchNumber && m.batchNumber.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchSearch) return false;

      if (stockFilter === 'low') return m.stockQuantity < 10;
      if (stockFilter === 'adequate') return m.stockQuantity >= 10;
      if (stockFilter === 'expired') {
        if (!m.expiryDate) return false;
        return new Date(m.expiryDate) <= new Date();
      }
      return true;
    });
  }, [medicines, searchTerm, stockFilter]);

  // Filtered Distributions
  const filteredDistributions = useMemo(() => {
    return distributions.filter(d => {
      if (!searchTerm) return true;
      return (
        d.farmerId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.medicine?.medicineName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.animalType?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    });
  }, [distributions, searchTerm]);

  // Filtered AI Records
  const filteredAiRecords = useMemo(() => {
    return aiRecords.filter(r => {
      const matchWard = !wardFilter || r.wardNumber === wardFilter;
      const matchSearch = !searchTerm ||
        r.farmerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.strawNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.breed.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.animalType.toLowerCase().includes(searchTerm.toLowerCase());
      return matchWard && matchSearch;
    });
  }, [aiRecords, searchTerm, wardFilter]);

  // Filtered Vaccine Records
  const filteredVaccineRecords = useMemo(() => {
    return vaccineRecords.filter(r => {
      const matchWard = !wardFilter || r.wardNumber === wardFilter;
      const matchSearch = !searchTerm ||
        r.earTagNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.vaccineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.farmerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.animalType.toLowerCase().includes(searchTerm.toLowerCase());
      return matchWard && matchSearch;
    });
  }, [vaccineRecords, searchTerm, wardFilter]);

  // Filtered Diagnosis Records
  const filteredDiagnosisRecords = useMemo(() => {
    return diagnosisRecords.filter(r => {
      const matchWard = !wardFilter || r.wardNumber === wardFilter;
      const matchSearch = !searchTerm ||
        r.farmerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.suspectedDisease.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.symptoms.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.prescribedMedicine.toLowerCase().includes(searchTerm.toLowerCase());
      return matchWard && matchSearch;
    });
  }, [diagnosisRecords, searchTerm, wardFilter]);

  return (
    <div className="agri-gov-shell" style={{ padding: '0.25rem 0' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 9999,
            backgroundColor: toastMessage.type === 'success' ? '#064e3b' : '#991b1b',
            color: '#ffffff',
            padding: '0.9rem 1.35rem',
            borderRadius: '12px',
            boxShadow: '0 15px 35px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem',
            fontWeight: 700,
            fontSize: '0.9rem',
            border: '1px solid rgba(255,255,255,0.2)',
          }}
        >
          {toastMessage.type === 'success' ? <CheckCircle2 size={20} style={{ color: '#34d399' }} /> : <AlertTriangle size={20} style={{ color: '#fca5a5' }} />}
          <span>{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', marginLeft: '0.5rem' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* OFFICIAL GOVERNMENT OF NEPAL HEADER BANNER */}
      <div className="agri-gov-header">
        <div className="agri-gov-crimson-bar" />
        <div className="agri-gov-header-body">
          <div className="agri-gov-brand-row">
            <img
              src={lh.emblemUrl || '/emblem-of-nepal.png'}
              alt="नेपाल सरकारको निशान छाप"
              className="agri-gov-emblem"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div>
              <div className="agri-gov-meta-line">
                <span style={{ color: '#DC143C' }}>{branding.province || lh.provinceCountry || 'नेपाल सरकार'}</span>
                <span style={{ color: '#cbd5e1' }}>•</span>
                <span style={{ color: '#003893' }}>{branding.municipalityName || lh.palikaName}</span>
                <span style={{ color: '#cbd5e1' }}>•</span>
                <span style={{ color: '#334155' }}>{branding.vetCenterName}</span>
                <span className="agri-gov-chip">आ.व. {activeFiscalYear}</span>
                <span className="agri-gov-chip agri-gov-chip-blue">वडा {wardRangeLabelNp}</span>
              </div>
              <h1 className="agri-gov-title">भेटेरिनरी अस्पताल, खोप अभियान तथा पशु स्वास्थ्य प्रणाली</h1>
              <p className="agri-gov-subtitle">
                पशु र पशुधनी दर्ता, दैनिक OPD र टिकट पालो, पशु इलेक्ट्रोनिक हेल्थ रेकर्ड (EHR), उपचार/पुर्जी, औषधि भण्डार, खोप अभियान र कृत्रिम गर्भाधान प्रणाली
              </p>
            </div>
          </div>

          {isPublicView && (
            <div className="agri-gov-chip agri-gov-chip-blue" style={{ padding: '0.45rem 0.85rem' }}>
              <Eye size={15} /> <span>सार्वजनिक खुला दृश्य (Public View)</span>
            </div>
          )}
        </div>
      </div>

      {/* OFFICIAL 4-KPI STRIP */}
      <div className="agri-gov-kpi-grid">
        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#003893' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">कुल औषधि प्रकार (SKUs)</div>
              <div className="agri-gov-kpi-val" style={{ color: '#003893' }}>{toNepaliDigits(totalSkus)}</div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#eff6ff', color: '#003893' }}>
              <Package size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            <span className="agri-gov-chip agri-gov-chip-blue">केन्द्रीय भण्डार</span>
            <span>औषधि भण्डारण सूची</span>
          </div>
        </div>

        <div className="agri-gov-kpi-card" style={{ borderLeftColor: lowStockCount > 0 ? '#DC143C' : '#059669' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">न्यून स्टक चेतावनी (&lt; १०)</div>
              <div className="agri-gov-kpi-val" style={{ color: lowStockCount > 0 ? '#DC143C' : '#065f46' }}>
                {toNepaliDigits(lowStockCount)}
              </div>
            </div>
            <div
              className="agri-gov-kpi-icon"
              style={{
                background: lowStockCount > 0 ? '#fef2f2' : '#ecfdf5',
                color: lowStockCount > 0 ? '#DC143C' : '#059669',
              }}
            >
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            {lowStockCount > 0 ? 'तत्काल खरिद / थप मौज्दात आवश्यक' : 'पर्याप्त मौज्दात स्थिति'}
          </div>
        </div>

        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#d97706' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">म्याद सकिन लागेका औषधि</div>
              <div className="agri-gov-kpi-val" style={{ color: expiringSoonCount > 0 ? '#b45309' : '#0f172a' }}>
                {toNepaliDigits(expiringSoonCount)}
              </div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <Clock size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">आगामी ४५ दिनभित्र म्याद सकिने</div>
        </div>

        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#059669' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">
                {isPublicView ? 'आजको ओपीडी र दर्ता पशु' : 'उपचार तथा वितरण संख्या'}
              </div>
              <div className="agri-gov-kpi-val" style={{ color: '#065f46' }}>
                {toNepaliDigits(isPublicView ? (publicSummary?.registeredAnimals ?? 0) : totalBeneficiaries)}
              </div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <HeartPulse size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            <span className="agri-gov-chip agri-gov-chip-green">भेटेरिनरी सेवा</span>
            <span>वडा {wardRangeLabelNp} का कृषक</span>
          </div>
        </div>
      </div>

      {/* RECRUITMENT-STYLE CARD TAB NAVIGATION & SEARCH TOOLBAR */}
      <div className="agri-gov-panel" style={{ padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#eff6ff',
                color: '#003893',
                border: '1px solid #bfdbfe',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Layers size={18} />
            </span>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0f172a' }}>
                भेटेरिनरी अस्पताल तथा पशु स्वास्थ्य कार्यक्षेत्र (Modules &amp; Navigation)
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                क्लिनिकल सेवा, औषधि भण्डार, खोप तथा प्रजनन अभिलेख — सम्बन्धित ट्याबभित्रै नयाँ दर्ता बटन उपलब्ध छन्
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="खोज्नुहोस् (नाम, ट्याग, बिल)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="agri-gov-input"
                style={{ paddingLeft: '2rem', width: '215px' }}
              />
            </div>

            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(parseInt(e.target.value) || 0)}
              className="agri-gov-select"
            >
              <option value={0}>सबै वडा</option>
              {wardNumbers.map((w) => (
                <option key={w} value={w}>
                  वडा नं. {toNepaliDigits(w)}
                </option>
              ))}
            </select>

            {activeTab === 'stock' && (
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as any)}
                className="agri-gov-select"
              >
                <option value="all">सबै अवस्था</option>
                <option value="adequate">पर्याप्त स्टक</option>
                <option value="low">न्यून स्टक (&lt; १०)</option>
                <option value="expired">म्याद सकिएको</option>
              </select>
            )}
          </div>
        </div>

        {/* GROUP 1: CLINICAL & HOSPITAL SERVICES (RECRUITMENT CARD TABS) */}
        {!isPublicView && (
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#003893', marginBottom: '0.5rem' }}>
              १. क्लिनिकल तथा अस्पताल सेवा
            </div>
            <div className="agri-rec-tabs-grid">
              {[
                {
                  id: 'opd' as VetTab,
                  title: 'OPD र टिकट व्यवस्थापन',
                  subtitle: 'दैनिक बिरामी पालो, टोकन र जाँच',
                  badge: `${toNepaliDigits(opdVisits.length)} टिकट`,
                  icon: <Clock size={20} />,
                  iconBg: '#e0f2fe',
                  iconColor: '#0284c7',
                },
                {
                  id: 'registration' as VetTab,
                  title: 'पशु र पशुधनी दर्ता',
                  subtitle: 'किसान र पशु ट्याग प्रोफाइल दर्ता',
                  badge: `${toNepaliDigits(registeredAnimals.length)} दर्ता`,
                  icon: <ClipboardList size={20} />,
                  iconBg: '#ecfdf5',
                  iconColor: '#059669',
                },
                {
                  id: 'ehr' as VetTab,
                  title: 'इलेक्ट्रोनिक हेल्थ रेकर्ड (EHR)',
                  subtitle: 'पशुको पूर्ण स्वास्थ्य इतिहास तथा उपचार',
                  badge: 'EHR कार्ड',
                  icon: <HeartPulse size={20} />,
                  iconBg: '#f0fdfa',
                  iconColor: '#0d9488',
                },
                {
                  id: 'diagnosis' as VetTab,
                  title: 'उपचार तथा डिजिटल पुर्जी',
                  subtitle: 'लक्षण, रोग निदान र औषधि सिफारिस',
                  badge: `${toNepaliDigits(diagnosisRecords.length)} पुर्जी`,
                  icon: <Stethoscope size={20} />,
                  iconBg: '#eff6ff',
                  iconColor: '#003893',
                },
                {
                  id: 'billing' as VetTab,
                  title: 'बिलिङ र औषधि पसल',
                  subtitle: 'औषधि बिक्री बिल तथा रसिद प्रिन्ट',
                  badge: 'बिलिङ',
                  icon: <Receipt size={20} />,
                  iconBg: '#f5f3ff',
                  iconColor: '#7c3aed',
                },
              ].map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`agri-rec-tab-card ${isActive ? 'is-active' : ''}`}
                  >
                    <div className="agri-rec-tab-left">
                      <div className="agri-rec-tab-icon" style={{ background: t.iconBg, color: t.iconColor }}>
                        {t.icon}
                      </div>
                      <div className="agri-rec-tab-text">
                        <div className="agri-rec-tab-title">{t.title}</div>
                        <div className="agri-rec-tab-subtitle">{t.subtitle}</div>
                      </div>
                    </div>
                    <span className="agri-rec-tab-badge">{t.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* GROUP 2: INVENTORY, DISTRIBUTION, VACCINATION & AI BREEDING */}
        <div>
          {!isPublicView && (
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#DC143C', marginBottom: '0.5rem' }}>
              २. औषधि भण्डार, वितरण, खोप तथा नश्ल सुधार
            </div>
          )}
          <div className="agri-rec-tabs-grid cols-4">
            <button
              type="button"
              onClick={() => setActiveTab('stock')}
              className={`agri-rec-tab-card ${activeTab === 'stock' ? 'is-active' : ''}`}
            >
              <div className="agri-rec-tab-left">
                <div className="agri-rec-tab-icon" style={{ background: '#eff6ff', color: '#003893' }}>
                  <Package size={20} />
                </div>
                <div className="agri-rec-tab-text">
                  <div className="agri-rec-tab-title">औषधि मौज्दात (Stock)</div>
                  <div className="agri-rec-tab-subtitle">भण्डारण, ब्याच र म्याद निगरानी</div>
                </div>
              </div>
              <span className="agri-rec-tab-badge">{toNepaliDigits(medicines.length)} SKU</span>
            </button>

            {!isPublicView && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('distribution')}
                  className={`agri-rec-tab-card ${activeTab === 'distribution' ? 'is-active' : ''}`}
                >
                  <div className="agri-rec-tab-left">
                    <div className="agri-rec-tab-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                      <FileText size={20} />
                    </div>
                    <div className="agri-rec-tab-text">
                      <div className="agri-rec-tab-title">औषधि वितरण अभिलेख</div>
                      <div className="agri-rec-tab-subtitle">निःशुल्क वितरण र रसिद लग</div>
                    </div>
                  </div>
                  <span className="agri-rec-tab-badge">{toNepaliDigits(distributions.length)} लग</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('vaccination')}
                  className={`agri-rec-tab-card ${activeTab === 'vaccination' ? 'is-active-crimson' : ''}`}
                >
                  <div className="agri-rec-tab-left">
                    <div className="agri-rec-tab-icon" style={{ background: '#fef2f2', color: '#DC143C' }}>
                      <Syringe size={20} />
                    </div>
                    <div className="agri-rec-tab-text">
                      <div className="agri-rec-tab-title">खोप अभियान</div>
                      <div className="agri-rec-tab-subtitle">PPR, FMD, रेबिज र बुस्टर तालिका</div>
                    </div>
                  </div>
                  <span className="agri-rec-tab-badge">{toNepaliDigits(vaccineRecords.length)} खोप</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ai')}
                  className={`agri-rec-tab-card ${activeTab === 'ai' ? 'is-active' : ''}`}
                >
                  <div className="agri-rec-tab-left">
                    <div className="agri-rec-tab-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                      <Sparkles size={20} />
                    </div>
                    <div className="agri-rec-tab-text">
                      <div className="agri-rec-tab-title">कृत्रिम गर्भाधान (AI)</div>
                      <div className="agri-rec-tab-subtitle">नश्ल सुधार र सिमेन स्ट्र ट्र्याकिङ</div>
                    </div>
                  </div>
                  <span className="agri-rec-tab-badge">{toNepaliDigits(aiRecords.length)} रेकर्ड</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        {/* VET HOSPITAL MODULE 1: ANIMAL & OWNER REGISTRATION */}
        {!isPublicView && activeTab === 'registration' && (
          <VetRegistrationTab
            animals={registeredAnimals}
            loading={loadingAnimals}
            searchTerm={searchTerm}
            wardFilter={wardFilter}
            wardCount={branding.wardCount}
            tagPrefix={branding.tagPrefix}
            onSendToOpd={(animal) => {
              setPreselectOpdAnimal(animal);
              setOpenOpdCreateSignal((n) => n + 1);
              setActiveTab('opd');
            }}
            onOpenEhr={(animal) => {
              setSelectedEhrAnimalId(animal.id);
              setActiveTab('ehr');
            }}
            onOpenBilling={(animal) => {
              setPrefillBillTarget({ animalId: animal.id });
              setOpenBillSignal((n) => n + 1);
              setActiveTab('billing');
            }}
            onToast={notifyToast}
          />
        )}

        {/* VET HOSPITAL MODULE 2: OPD & TOKEN QUEUE */}
        {!isPublicView && activeTab === 'opd' && (
          <VetOpdQueueTab
            visits={opdVisits}
            animals={registeredAnimals}
            loading={loadingOpd}
            searchTerm={searchTerm}
            wardFilter={wardFilter}
            wardCount={branding.wardCount}
            preselectedAnimal={preselectOpdAnimal}
            openCreateSignal={openOpdCreateSignal}
            onClearPreselected={() => setPreselectOpdAnimal(null)}
            onPrintSlip={(v) => setPrintOpdSlip(v)}
            onWriteEhr={(v) => {
              setPrefillEhrVisit(v);
              if (v.animalId) setSelectedEhrAnimalId(v.animalId);
              setOpenEhrRecordSignal((n) => n + 1);
              setActiveTab('ehr');
            }}
            onOpenBillingForVisit={(v) => {
              setPrefillBillTarget({ animalId: v.animalId, visitId: v.id });
              setOpenBillSignal((n) => n + 1);
              setActiveTab('billing');
            }}
            onToast={notifyToast}
          />
        )}

        {/* VET HOSPITAL MODULE 3: ELECTRONIC HEALTH RECORD (EHR) */}
        {!isPublicView && activeTab === 'ehr' && (
          <VetEhrTab
            animals={registeredAnimals}
            medicines={medicines}
            selectedAnimalId={selectedEhrAnimalId}
            onSelectAnimalId={setSelectedEhrAnimalId}
            prefillVisit={prefillEhrVisit}
            openRecordSignal={openEhrRecordSignal}
            onClearPrefillVisit={() => setPrefillEhrVisit(null)}
            onPrintEhrCard={(hist) => setPrintEhrCard(hist)}
            onOpenBillingForAnimal={(animalId, visitId) => {
              setPrefillBillTarget({ animalId, visitId });
              setOpenBillSignal((n) => n + 1);
              setActiveTab('billing');
            }}
            onToast={notifyToast}
          />
        )}

        {/* VET HOSPITAL MODULE 4: BILLING & PHARMACY */}
        {!isPublicView && activeTab === 'billing' && (
          <VetBillingPharmacyTab
            animals={registeredAnimals}
            searchTerm={searchTerm}
            wardFilter={wardFilter}
            wardCount={branding.wardCount}
            preselectedAnimalId={prefillBillTarget.animalId}
            preselectedVisitId={prefillBillTarget.visitId}
            openBillSignal={openBillSignal}
            onClearPrefill={() => setPrefillBillTarget({})}
            onPrintBill={(bill) => setPrintBillReceipt(bill)}
            onToast={notifyToast}
          />
        )}
      </Suspense>

      {/* TAB 1: MEDICINE STOCK TABLE */}
      {activeTab === 'stock' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <Package size={17} style={{ color: '#DC143C' }} />
                भेटेरिनरी औषधि भण्डार तथा मौज्दात सूची
              </h3>
              <p className="agri-gov-panel-desc">
                केन्द्रीय भण्डारमा उपलब्ध पशु औषधि, भ्याक्सिन, ब्याच नं. तथा म्याद गुज्रने मिति विवरण
              </p>
            </div>
            {!isPublicView && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowDistributeModal(true)}
                  className="agri-gov-btn"
                >
                  <UserCheck size={14} style={{ color: '#003893' }} /> <span>औषधि वितरण गर्नुहोस्</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="agri-gov-btn agri-gov-btn-primary"
                >
                  <Plus size={14} /> <span>नयाँ औषधि थप्नुहोस्</span>
                </button>
              </div>
            )}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>औषधिको नाम</th>
                  <th>ब्याच नं.</th>
                  <th>मौज्दात थर्मोमिटर</th>
                  <th>संख्या / इकाई</th>
                  <th>म्याद सकिने मिति</th>
                  <th>अवस्था</th>
                  <th style={{ textAlign: 'center' }}>{isPublicView ? 'उपलब्धता स्थिति' : 'कार्य (Actions)'}</th>
                </tr>
              </thead>
              <tbody>
                {loadingMedicines ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      औषधि लोड हुँदैछ...
                    </td>
                  </tr>
                ) : filteredMedicines.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      कुनै औषधि फेला परेन।
                    </td>
                  </tr>
                ) : (
                  filteredMedicines.map((med) => {
                    const isLowStock = med.stockQuantity < 10;
                    const isExpired = med.expiryDate && new Date(med.expiryDate) <= new Date();
                    const meterPct = Math.min(100, Math.max(8, (med.stockQuantity / 100) * 100));
                    const meterColor = isExpired ? '#ef4444' : isLowStock ? '#f59e0b' : '#10b981';

                    return (
                      <tr key={med.id}>
                        <td style={{ fontWeight: 800, color: '#0f172a' }}>{med.medicineName}</td>
                        <td style={{ color: '#475569', fontFamily: 'monospace' }}>{med.batchNumber || '-'}</td>
                        <td style={{ width: '160px' }}>
                          <div style={{ width: '100%', height: '8px', borderRadius: '999px', background: '#e2e8f0', overflow: 'hidden' }}>
                            <div style={{ width: `${meterPct}%`, height: '100%', backgroundColor: meterColor, borderRadius: '999px', transition: 'width 0.4s' }} />
                          </div>
                        </td>
                        <td style={{ fontWeight: 900, fontSize: '0.95rem', color: isLowStock ? '#dc2626' : '#059669' }}>
                          {med.stockQuantity} {med.unit}
                        </td>
                        <td style={{ color: '#475569' }}>
                          {med.expiryDate ? new Date(med.expiryDate).toLocaleDateString('ne-NP') : '-'}
                        </td>
                        <td>
                          {isExpired ? (
                            <span className="agri-badge agri-badge-danger">म्याद सकिएको</span>
                          ) : isLowStock ? (
                            <span className="agri-badge agri-badge-warning">⚠️ न्यून स्टक</span>
                          ) : (
                            <span className="agri-badge agri-badge-success">✓ पर्याप्त</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {isPublicView ? (
                            <span className="agri-badge agri-badge-info" style={{ fontSize: '0.78rem' }}>
                              {med.stockQuantity > 0 ? '✓ उपलब्ध' : 'हाल अपर्याप्त'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setShowStockAdjustModal(med)}
                              style={{
                                padding: '4px 11px',
                                borderRadius: '6px',
                                border: '1.5px solid #cbd5e1',
                                background: '#ffffff',
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                color: '#1e40af'
                              }}
                            >
                              स्टक समायोजन (+/-)
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DISTRIBUTION LOG TABLE */}
      {activeTab === 'distribution' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <FileText size={17} style={{ color: '#DC143C' }} />
                कृषकलाई भेटेरिनरी औषधि वितरण अभिलेख
              </h3>
              <p className="agri-gov-panel-desc">
                औषधि वितरण रसिद, लक्षित पशुको प्रकार तथा वितरण मितिको विस्तृत लग
              </p>
            </div>
            {!isPublicView && (
              <button
                type="button"
                onClick={() => setShowDistributeModal(true)}
                className="agri-gov-btn agri-gov-btn-primary"
              >
                <Plus size={14} /> <span>नयाँ औषधि वितरण</span>
              </button>
            )}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>वितरण मिति</th>
                  <th>कृषक संकेत / नाम</th>
                  <th>औषधिको नाम</th>
                  <th>मात्रा</th>
                  <th>पशुको प्रकार</th>
                  <th>कैफियत / लक्षण</th>
                  <th style={{ textAlign: 'center' }}>पुर्जी (Slip)</th>
                </tr>
              </thead>
              <tbody>
                {loadingDistributions ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      वितरण लग लोड हुँदैछ...
                    </td>
                  </tr>
                ) : filteredDistributions.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      कुनै वितरण रेकर्ड फेला परेन।
                    </td>
                  </tr>
                ) : (
                  filteredDistributions.map((dist) => (
                    <tr key={dist.id}>
                      <td style={{ color: '#475569' }}>
                        {dist.distributedDate ? new Date(dist.distributedDate).toLocaleDateString('ne-NP') : '-'}
                      </td>
                      <td style={{ fontWeight: 800, color: '#1e40af' }}>{dist.farmerId}</td>
                      <td style={{ fontWeight: 800, color: '#0f172a' }}>{dist.medicine?.medicineName}</td>
                      <td style={{ fontWeight: 900, color: '#047857' }}>
                        {dist.quantityGiven} {dist.medicine?.unit}
                      </td>
                      <td>
                        <span style={{ padding: '3px 8px', borderRadius: '6px', backgroundColor: '#f1f5f9', fontSize: '0.78rem', fontWeight: 700 }}>
                          {dist.animalType}
                        </span>
                      </td>
                      <td style={{ color: '#64748b', fontSize: '0.82rem' }}>{dist.remarks || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedSlipDist(dist)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1.5px solid #bfdbfe',
                            background: '#eff6ff',
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            color: '#1d4ed8',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Printer size={14} /> पुर्जी प्रिन्ट
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ARTIFICIAL INSEMINATION (AI) RECORDS */}
      {activeTab === 'ai' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <Sparkles size={17} style={{ color: '#DC143C' }} />
                पशु नश्ल सुधार तथा कृत्रिम गर्भाधान (AI) अभिलेख
              </h3>
              <p className="agri-gov-panel-desc">
                गाई, भैंसी तथा चौँरीको उन्नत नश्ल विकास, सिमेन स्ट्र ट्र्याकिङ र अनुमानित ब्याउने मिति निगरानी
              </p>
            </div>

            {!isPublicView && (
              <button
                type="button"
                onClick={() => setShowAiModal(true)}
                className="agri-gov-btn agri-gov-btn-primary"
              >
                <Plus size={14} /> <span>नयाँ कृत्रिम गर्भाधान (AI) दर्ता</span>
              </button>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>सिमेन स्ट्र नं.</th>
                  <th>कृषकको नाम / वडा</th>
                  <th>पशुको प्रकार र नश्ल</th>
                  <th>गर्भाधान मिति</th>
                  <th>अनुमानित ब्याउने मिति</th>
                  <th>प्राविधिक / JTA</th>
                  <th style={{ textAlign: 'center' }}>नतिजा / स्थिति</th>
                  <th style={{ textAlign: 'center' }}>{isPublicView ? 'प्रमाणीकरण' : 'कार्य'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAiRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      कुनै कृत्रिम गर्भाधान रेकर्ड भेटिएन।
                    </td>
                  </tr>
                ) : (
                  filteredAiRecords.map((ai) => (
                    <tr key={ai.id}>
                      <td style={{ fontWeight: 800, color: '#7c3aed' }}>
                        <code>{ai.strawNumber}</code>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{ai.farmerName}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          वडा नं. {ai.wardNumber} {ai.contactPhone ? `• ${ai.contactPhone}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#334155' }}>{ai.animalType}</div>
                        <div style={{ fontSize: '0.74rem', color: '#0369a1', fontWeight: 600 }}>{ai.breed}</div>
                      </td>
                      <td style={{ fontWeight: 600, color: '#475569' }}>{ai.aiDateBs}</td>
                      <td style={{ fontWeight: 700, color: '#b45309' }}>
                        {ai.expectedCalvingDateBs || '-'}
                      </td>
                      <td style={{ color: '#475569', fontSize: '0.84rem' }}>{ai.technicianName}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span 
                          className={`agri-badge ${
                            ai.status.includes('Confirmed') ? 'agri-badge-success' : 
                            ai.status.includes('Repeat') ? 'agri-badge-warning' : 'agri-badge-info'
                          }`}
                        >
                          {ai.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {isPublicView ? (
                          <span style={{ fontSize: '0.76rem', color: '#059669', fontWeight: 700 }}>
                            ✓ दर्ता प्रमाणित
                          </span>
                        ) : (
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button
                              type="button"
                              title="गर्भधारण सफल प्रमाणित"
                              onClick={() => {
                                updateAiMutation.mutate({ id: ai.id, data: { status: 'सफल (Confirmed)' } });
                                setToastMessage({ type: 'success', text: `${ai.farmerName}को पशुको गर्भधारण सफल प्रमाणित गरियो!` });
                              }}
                              style={{ padding: '3px 8px', borderRadius: '5px', border: '1px solid #86efac', background: '#f0fdf4', color: '#166534', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                            >
                              ✓ सफल
                            </button>
                            <button
                              type="button"
                              title="पुनः गर्भाधान आवश्यक"
                              onClick={() => {
                                updateAiMutation.mutate({ id: ai.id, data: { status: 'पुनः गर्भाधान आवश्यक (Repeat)' } });
                                setToastMessage({ type: 'success', text: `${ai.farmerName}को पशुको दोस्रो गर्भाधान आवश्यकमा सारियो` });
                              }}
                              style={{ padding: '3px 8px', borderRadius: '5px', border: '1px solid #fed7aa', background: '#fff7ed', color: '#9a3412', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                            >
                              रिपिट
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: VACCINATION CAMPAIGN TRACKER */}
      {activeTab === 'vaccination' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <Syringe size={17} style={{ color: '#DC143C' }} />
                पशुपन्छी खोप अभियान तथा संक्रामक रोग नियन्त्रण ट्र्याकर
              </h3>
              <p className="agri-gov-panel-desc">
                पीपीआर, खोरेत (FMD), रेबिज तथा लम्पि स्किन (LSD) विरुद्धको खोप वितरण, इयर ट्याग र बुस्टर तालिका
              </p>
            </div>

            {!isPublicView && (
              <button
                type="button"
                onClick={() => setShowVaccineModal(true)}
                className="agri-gov-btn agri-gov-btn-primary"
              >
                <Plus size={14} /> <span>नयाँ खोप दर्ता</span>
              </button>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>खोपको नाम</th>
                  <th>कर्ण नम्बर (Ear Tag)</th>
                  <th>पशुको प्रकार</th>
                  <th>कृषक / वडा</th>
                  <th>खोप मिति</th>
                  <th>बुस्टर खोप मिति</th>
                  <th>ब्याच नं.</th>
                  <th>खोप प्राविधिक</th>
                  <th style={{ textAlign: 'center' }}>स्थिति</th>
                </tr>
              </thead>
              <tbody>
                {filteredVaccineRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      कुनै खोप रेकर्ड भेटिएन।
                    </td>
                  </tr>
                ) : (
                  filteredVaccineRecords.map((vac) => (
                    <tr key={vac.id}>
                      <td style={{ fontWeight: 800, color: '#0284c7' }}>{vac.vaccineName}</td>
                      <td>
                        <span style={{ padding: '3px 8px', borderRadius: '6px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontWeight: 800, fontSize: '0.82rem', color: '#0f172a' }}>
                          {vac.earTagNumber}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#334155' }}>{vac.animalType}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{vac.farmerName}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>वडा नं. {vac.wardNumber}</div>
                      </td>
                      <td style={{ color: '#475569' }}>{vac.vaccinatedDateBs}</td>
                      <td style={{ fontWeight: 700, color: vac.status.includes('Due') ? '#dc2626' : '#059669' }}>
                        {vac.boosterDueDateBs || '-'}
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#64748b' }}>{vac.batchNumber || '-'}</td>
                      <td style={{ color: '#475569', fontSize: '0.82rem' }}>{vac.technicianName}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`agri-badge ${vac.status.includes('Completed') ? 'agri-badge-success' : 'agri-badge-warning'}`}>
                          {vac.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CLINICAL DIAGNOSIS & PRESCRIPTION */}
      {activeTab === 'diagnosis' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <Stethoscope size={17} style={{ color: '#DC143C' }} />
                पशु स्वास्थ्य परीक्षण, रोग निदान तथा डिजिटल पुर्जी
              </h3>
              <p className="agri-gov-panel-desc">
                लक्षण पहिचान, सम्भावित रोग निदान, सिफारिस औषधि तथा कृषकलाई आधिकारिक डिजिटल पुर्जी जारी
              </p>
            </div>

            {!isPublicView && (
              <button
                type="button"
                onClick={() => setShowDiagnosisModal(true)}
                className="agri-gov-btn agri-gov-btn-primary"
              >
                <Plus size={14} /> <span>नयाँ परीक्षण तथा पुर्जी</span>
              </button>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>मिति</th>
                  <th>कृषक / वडा</th>
                  <th>पशुको प्रकार</th>
                  <th>लक्षण (Symptoms)</th>
                  <th>सम्भावित रोग (Diagnosis)</th>
                  <th>सिफारिस औषधि र मात्रा</th>
                  <th>परीक्षण गर्ने प्राविधिक/चिकित्सक</th>
                  <th style={{ textAlign: 'center' }}>स्थिति</th>
                  <th style={{ textAlign: 'center' }}>पुर्जी प्रिन्ट</th>
                </tr>
              </thead>
              <tbody>
                {filteredDiagnosisRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      कुनै उपचार रेकर्ड भेटिएन।
                    </td>
                  </tr>
                ) : (
                  filteredDiagnosisRecords.map((dx) => (
                    <tr key={dx.id}>
                      <td style={{ color: '#475569' }}>{dx.dateBs}</td>
                      <td>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{dx.farmerName}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>वडा नं. {dx.wardNumber}</div>
                      </td>
                      <td style={{ fontWeight: 700, color: '#334155' }}>{dx.animalType}</td>
                      <td style={{ fontSize: '0.82rem', color: '#dc2626', maxWidth: '200px' }}>
                        {dx.symptoms}
                      </td>
                      <td style={{ fontWeight: 800, color: '#b45309' }}>{dx.suspectedDisease}</td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#047857' }}>{dx.prescribedMedicine}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{dx.dosageInstructions}</div>
                      </td>
                      <td style={{ color: '#475569', fontSize: '0.82rem' }}>{dx.doctorTechnician}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`agri-badge ${dx.status.includes('Recovered') ? 'agri-badge-success' : 'agri-badge-info'}`}>
                          {dx.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedDiagnosisSlip(dx)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1.5px solid #a7f3d0',
                            background: '#ecfdf5',
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            color: '#065f46',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Printer size={14} /> पुर्जी
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(showAddModal || showDistributeModal || Boolean(showStockAdjustModal) || Boolean(selectedSlipDist) || showAiModal || showVaccineModal || showDiagnosisModal || Boolean(selectedDiagnosisSlip)) && (
        <Suspense fallback={null}>
          <VetMedicineModals
            branding={branding}
            medicines={medicines}
            setToastMessage={setToastMessage}
            showAddModal={showAddModal}
            setShowAddModal={setShowAddModal}
            newMedicine={newMedicine}
            setNewMedicine={setNewMedicine}
            addMedicineMutation={addMedicineMutation}
            showDistributeModal={showDistributeModal}
            setShowDistributeModal={setShowDistributeModal}
            distributionData={distributionData}
            setDistributionData={setDistributionData}
            distributeMutation={distributeMutation}
            showStockAdjustModal={showStockAdjustModal}
            setShowStockAdjustModal={setShowStockAdjustModal}
            adjustType={adjustType}
            setAdjustType={setAdjustType}
            adjustAmount={adjustAmount}
            setAdjustAmount={setAdjustAmount}
            adjustStockMutation={adjustStockMutation}
            selectedSlipDist={selectedSlipDist}
            setSelectedSlipDist={setSelectedSlipDist}
            showAiModal={showAiModal}
            setShowAiModal={setShowAiModal}
            newAi={newAi}
            setNewAi={setNewAi}
            addAiMutation={addAiMutation}
            showVaccineModal={showVaccineModal}
            setShowVaccineModal={setShowVaccineModal}
            newVaccine={newVaccine}
            setNewVaccine={setNewVaccine}
            addVaccineMutation={addVaccineMutation}
            showDiagnosisModal={showDiagnosisModal}
            setShowDiagnosisModal={setShowDiagnosisModal}
            newDiagnosis={newDiagnosis}
            setNewDiagnosis={setNewDiagnosis}
            addDiagnosisMutation={addDiagnosisMutation}
            selectedDiagnosisSlip={selectedDiagnosisSlip}
            setSelectedDiagnosisSlip={setSelectedDiagnosisSlip}
          />
        </Suspense>
      )}
      {/* VET HOSPITAL PRINTABLE MODALS */}
      {printOpdSlip && (
        <Suspense fallback={null}>
          <VetOpdSlipModal visit={printOpdSlip} branding={branding} onClose={() => setPrintOpdSlip(null)} />
        </Suspense>
      )}
      {printEhrCard && (
        <Suspense fallback={null}>
          <VetAnimalEhrPrintModal history={printEhrCard} branding={branding} onClose={() => setPrintEhrCard(null)} />
        </Suspense>
      )}
      {printBillReceipt && (
        <Suspense fallback={null}>
          <VetBillReceiptModal bill={printBillReceipt} branding={branding} onClose={() => setPrintBillReceipt(null)} />
        </Suspense>
      )}
    </div>
  );
};

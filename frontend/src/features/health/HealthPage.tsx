import React, { useState, useEffect, useMemo } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sectoralApi } from '../../api/sectoral';
import type {
  HealthFacility,
  AmbulanceContact,
  BloodStockItem,
  ImmunizationSchedule,
  HealthDhis2Report,
  MedicineStockItem,
  PatientRecord,
  IpdAdmission,
  LabTestRecord,
  HealthPrescription,
  HealthDischargeSummary,
  AutoCalculatedDhis2Metrics,
  HealthInsuranceClaim,
  HealthSupplier,
  HealthPurchase,
  MedicineBatch,
  HealthPosSale,
  HealthStockTransfer,
} from '../../types/health';
import { OpdPatientModal } from './components/OpdPatientModal';
import { OpdTicketSlipModal } from './components/OpdTicketSlipModal';
import { IpdAdmissionModal, IpdDischargeModal } from './components/IpdAdmissionModal';
import { LabOrderModal, LabResultModal } from './components/LabModal';
import { HealthExcelImportModal } from './components/HealthExcelImportModal';
import { HealthFacilityModal } from './components/HealthFacilityModal';
import { AmbulanceModal } from './components/AmbulanceModal';
import { PrescriptionModal } from './components/PrescriptionModal';
import { DischargeSummaryModal } from './components/DischargeSummaryModal';
import { PatientEhrTimelineModal } from './components/PatientEhrTimelineModal';
import { PatientStickerModal } from './components/PatientStickerModal';
import { PharmacyPosModal } from './components/PharmacyPosModal';
import { PurchaseGrnModal } from './components/PurchaseGrnModal';
import { InsuranceClaimModal } from './components/InsuranceClaimModal';
import { StockTransferModal } from './components/StockTransferModal';
import { HealthSettingsTab } from './components/HealthSettingsTab';
import { ClinicalEhrTab } from './tabs/ClinicalEhrTab';
import { PharmacyStoreTab } from './tabs/PharmacyStoreTab';
import { InsuranceHibTab } from './tabs/InsuranceHibTab';
import { PublicHealthHmisTab } from './tabs/PublicHealthHmisTab';
import { HealthKpiSummary } from './HealthKpiSummary';
import { Dhis2ReportDetailModal } from './components/Dhis2ReportDetailModal';
import { ReturnBillModal } from './components/ReturnBillModal';
import { getHealthMedCategories, getHealthUnits, getHealthDepartments, loadHealthSettings } from './healthSettingsStorage';
import { MONTHS_NEPALI, toNepaliNumber } from './healthDisplay';
import { useHealthTenant } from './healthTenant';
import './health.css';
import {
  RotateCcw,
  UserCheck,
  TestTube2,
  DollarSign,
  HeartPulse,
  Truck,
  Droplet,
  CalendarCheck,
  Phone,
  Search,
  MapPin,
  Building2,
  FileCheck2,
  Pill,
  Activity,
  Plus,
  RefreshCw,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Baby,
  Stethoscope,
  X,
  ExternalLink,
  Printer,
  Users,
  ShieldCheck,
  Eye,
  FileText,
  FileSpreadsheet,
  Repeat,
  Edit3,
  Trash2,
  Sparkles,
  Tag,
  TestTube,
  ShoppingBag,
  ShoppingCart,
  Boxes,
  ArrowRightLeft,
  CreditCard,
  Layers,
  Settings,
  Zap,
  Check,
  ChevronRight,
  Shield,
} from 'lucide-react';


export const HealthPage: React.FC = () => {
  const queryClient = useQueryClient();
  const tenant = useHealthTenant();

  // Navigation Tabs
  type HealthTab =
    | 'facilities'
    | 'opd'
    | 'ipd'
    | 'lab'
    | 'dhis2'
    | 'medicines'
    | 'pos'
    | 'purchase'
    | 'insurance'
    | 'transfers'
    | 'ambulances'
    | 'blood'
    | 'immunization'
    | 'settings';

  type EhrModality = 'clinical' | 'pharmacy_store' | 'insurance' | 'public_health' | 'settings';

  const getModalityFromTab = (tab: HealthTab): EhrModality => {
    if (['opd', 'ipd', 'lab'].includes(tab)) return 'clinical';
    if (['pos', 'purchase', 'medicines', 'transfers'].includes(tab)) return 'pharmacy_store';
    if (tab === 'insurance') return 'insurance';
    if (['facilities', 'dhis2', 'ambulances', 'blood', 'immunization'].includes(tab)) return 'public_health';
    return 'settings';
  };

  const [activeTab, setActiveTab] = useState<HealthTab>('opd');
  const [activeModality, setActiveModality] = useState<EhrModality>('clinical');
  const [selectedWard, setSelectedWard] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');

  const handleModalityChange = (mod: EhrModality) => {
    setActiveModality(mod);
    if (mod === 'clinical' && !['opd', 'ipd', 'lab'].includes(activeTab)) {
      setActiveTab('opd');
    } else if (mod === 'pharmacy_store' && !['pos', 'purchase', 'medicines', 'transfers'].includes(activeTab)) {
      setActiveTab('pos');
    } else if (mod === 'insurance') {
      setActiveTab('insurance');
    } else if (mod === 'public_health' && !['facilities', 'dhis2', 'ambulances', 'blood', 'immunization'].includes(activeTab)) {
      setActiveTab('facilities');
    } else if (mod === 'settings') {
      setActiveTab('settings');
    }
  };

  // Hospital Modals & States
  const [showPatientStickerModal, setShowPatientStickerModal] = useState(false);
  const [selectedStickerPatient, setSelectedStickerPatient] = useState<PatientRecord | null>(null);
  const [selectedStickerLabTest, setSelectedStickerLabTest] = useState<LabTestRecord | null>(null);
  const [showPosModal, setShowPosModal] = useState(false);
  const [showReturnBillModal, setShowReturnBillModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showInsuranceModal, setShowInsuranceModal] = useState(false);
  const [selectedInsuranceClaim, setSelectedInsuranceClaim] = useState<HealthInsuranceClaim | null>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);


  // Hospital Modals & States
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [patientModalMode, setPatientModalMode] = useState<'new' | 'existing'>('new');
  const [selectedTicketPatient, setSelectedTicketPatient] = useState<PatientRecord | null>(null);
  const [showIpdModal, setShowIpdModal] = useState(false);
  const [selectedIpdBed, setSelectedIpdBed] = useState<string>('Bed-01');
  const [dischargeAdmission, setDischargeAdmission] = useState<IpdAdmission | null>(null);
  const [showLabOrderModal, setShowLabOrderModal] = useState(false);
  const [selectedLabForResults, setSelectedLabForResults] = useState<LabTestRecord | null>(null);
  const [opdDepartmentFilter, setOpdDepartmentFilter] = useState('all');
  const [ipdStatusFilter, setIpdStatusFilter] = useState('all');
  const [labStatusFilter, setLabStatusFilter] = useState('all');

  // EHR, E-Prescriptions & Clinical Discharge Summary States
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [selectedRxPatient, setSelectedRxPatient] = useState<PatientRecord | null>(null);
  const [showDischargeSummaryModal, setShowDischargeSummaryModal] = useState(false);
  const [selectedDischargeAdmission, setSelectedDischargeAdmission] = useState<IpdAdmission | null>(null);
  const [showEhrModal, setShowEhrModal] = useState(false);
  const [selectedEhrPatientNo, setSelectedEhrPatientNo] = useState<string>('');
  const [rxStatusFilter, setRxStatusFilter] = useState<'all' | 'pending' | 'dispensed'>('all');
  const [transferTypeFilter, setTransferTypeFilter] = useState('all');
  const [transferStatusFilter, setTransferStatusFilter] = useState('all');
  const [isAutoCalculatingDhis2, setIsAutoCalculatingDhis2] = useState(false);

  // Modals
  const [showFacilityModal, setShowFacilityModal] = useState(false);
  const [facilityToEdit, setFacilityToEdit] = useState<HealthFacility | null>(null);
  const [showDhis2Modal, setShowDhis2Modal] = useState(false);
  const [showDhis2DetailModal, setShowDhis2DetailModal] = useState(false);
  const [selectedDhis2Report, setSelectedDhis2Report] = useState<HealthDhis2Report | null>(null);
  const [dhis2MonthFilter, setDhis2MonthFilter] = useState('all');
  const [dhis2SyncFilter, setDhis2SyncFilter] = useState('all');
  const [departmentsList, setDepartmentsList] = useState(() => getHealthDepartments());

  useEffect(() => {
    const handleSettingsChange = () => setDepartmentsList(getHealthDepartments());
    window.addEventListener('p5-health-settings-changed', handleSettingsChange);
    void loadHealthSettings();
    return () => window.removeEventListener('p5-health-settings-changed', handleSettingsChange);
  }, []);

  useEffect(() => {
    setActiveModality(getModalityFromTab(activeTab));
  }, [activeTab]);

  const [showMedicineModal, setShowMedicineModal] = useState(false);
  const [showHealthExcelModal, setShowHealthExcelModal] = useState(false);
  const [healthExcelInitialTab, setHealthExcelInitialTab] = useState<'facilities' | 'dhis2' | 'opd' | 'medicines'>('facilities');
  const [showAmbulanceModal, setShowAmbulanceModal] = useState(false);
  const [ambulanceToEdit, setAmbulanceToEdit] = useState<AmbulanceContact | null>(null);

  // Form State for DHIS2 Report
  const initialDhis2Form = {
    fiscalYear: tenant.activeFiscalYear || '',
    monthNepali: MONTHS_NEPALI[new Date().getMonth() % 12] || '',
    healthFacilityName: tenant.hospitalName,
    wardNumber: 0,
    dhis2OrgUnitId: tenant.dhis2OrgUnitId,
    totalOpdVisits: 0,
    maleOpdVisits: 0,
    femaleOpdVisits: 0,
    emergencyVisits: 0,
    firstAncVisits: 0,
    fourAncProtocolVisits: 0,
    institutionalDeliveries: 0,
    pncVisits: 0,
    fullyImmunizedChildren: 0,
    growthMonitoredChildren: 0,
    diarrheaCases: 0,
    ariPneumoniaCases: 0,
    hypertensionDiabetesCases: 0,
    mentalHealthCases: 0,
    reportedBy: '',
    syncStatus: 'pending',
  };
  const [dhis2FormData, setDhis2FormData] = useState(initialDhis2Form);

  // Form State for Medicine
  const initialMedicineForm = {
    medicineName: '',
    genericName: '',
    category: 'essential',
    healthFacilityName: tenant.hospitalName,
    wardNumber: 0,
    batchNo: '',
    unit: 'ट्याब्लेट',
    stockQuantity: 0,
    minimumRequiredStock: 0,
    expiryDate: '',
    status: 'sufficient',
  };
  const [medicineFormData, setMedicineFormData] = useState(initialMedicineForm);

  // Queries
  const { data: facilities = [], isLoading: isFacilitiesLoading } = useQuery({
    queryKey: ['health-facilities', selectedWard],
    queryFn: () => sectoralApi.getHealthFacilities(selectedWard),
  });

  const { data: ambulances = [] } = useQuery({
    queryKey: ['ambulance-contacts'],
    queryFn: () => sectoralApi.getAmbulanceContacts(),
  });

  const { data: bloodStock = [] } = useQuery({
    queryKey: ['blood-stock'],
    queryFn: () => sectoralApi.getBloodStock(),
  });

  const { data: immunization = [] } = useQuery({
    queryKey: ['immunization-schedule'],
    queryFn: () => sectoralApi.getImmunizationSchedule(),
  });

  const { data: dhis2Reports = [], isLoading: isDhis2Loading } = useQuery({
    queryKey: ['health-dhis2-reports'],
    queryFn: () => sectoralApi.getDhis2Reports(),
  });

  const { data: dhis2Summary } = useQuery({
    queryKey: ['health-dhis2-summary'],
    queryFn: () => sectoralApi.getDhis2Summary(),
  });

  const { data: medicines = [], isLoading: isMedicinesLoading } = useQuery({
    queryKey: ['health-medicines'],
    queryFn: () => sectoralApi.getMedicineStock(),
  });

  // Primary Hospital: Patient Registration (OPD)
  const { data: patients = [], isLoading: isPatientsLoading } = useQuery({
    queryKey: ['health-patients', selectedWard, opdDepartmentFilter],
    queryFn: () => sectoralApi.getPatients({ ward: selectedWard || undefined, department: opdDepartmentFilter }),
  });

  // Primary Hospital: IPD Admissions (15 Beds)
  const { data: ipdAdmissions = [], isLoading: isIpdLoading } = useQuery({
    queryKey: ['health-ipd-admissions', ipdStatusFilter],
    queryFn: () => sectoralApi.getIpdAdmissions(ipdStatusFilter),
  });

  // Primary Hospital: Laboratory Tests
  const { data: labTests = [], isLoading: isLabLoading } = useQuery({
    queryKey: ['health-lab-tests', labStatusFilter],
    queryFn: () => sectoralApi.getLabTests({ status: labStatusFilter }),
  });

  // Primary Hospital: E-Prescriptions
  const { data: prescriptions = [], isLoading: isPrescriptionsLoading } = useQuery({
    queryKey: ['health-prescriptions'],
    queryFn: () => sectoralApi.getPrescriptions(),
  });

  const createPrescriptionMutation = useMutation({
    mutationFn: (data: Partial<HealthPrescription>) => sectoralApi.createPrescription(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-prescriptions'] });
      setShowPrescriptionModal(false);
      setSelectedRxPatient(null);
    },
  });

  const dispensePrescriptionMutation = useMutation({
    mutationFn: ({ id, pharmacistName }: { id: string; pharmacistName?: string }) =>
      sectoralApi.dispensePrescription(id, pharmacistName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-prescriptions'] });
      queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
    },
  });

  const createDischargeSummaryMutation = useMutation({
    mutationFn: (data: Partial<HealthDischargeSummary>) => sectoralApi.createDischargeSummary(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-ipd-admissions'] });
      setShowDischargeSummaryModal(false);
      setSelectedDischargeAdmission(null);
    },
  });

  // Mutations
  const createDhis2Mutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createDhis2Report(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-reports'] });
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-summary'] });
      setShowDhis2Modal(false);
      setDhis2FormData(initialDhis2Form);
    },
  });

  const syncDhis2Mutation = useMutation({
    mutationFn: (id: string) => sectoralApi.syncDhis2Report(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-reports'] });
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-summary'] });
    },
  });

  const deleteDhis2Mutation = useMutation({
    mutationFn: (id: string) => sectoralApi.deleteDhis2Report(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-reports'] });
      queryClient.invalidateQueries({ queryKey: ['health-dhis2-summary'] });
    },
  });

  const createMedicineMutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createMedicine(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
      setShowMedicineModal(false);
      setMedicineFormData(initialMedicineForm);
    },
  });

  // Primary Hospital Mutations
  const createPatientMutation = useMutation({
    mutationFn: (data: Partial<PatientRecord>) => sectoralApi.createPatient(data),
    onSuccess: (savedPatient) => {
      queryClient.invalidateQueries({ queryKey: ['health-patients'] });
      setShowPatientModal(false);
      if (savedPatient) {
        setSelectedTicketPatient(savedPatient);
      }
    },
  });

  const updatePatientMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<PatientRecord> }) =>
      sectoralApi.updatePatient(id, data),
    onSuccess: (updatedPatient) => {
      queryClient.invalidateQueries({ queryKey: ['health-patients'] });
      setShowPatientModal(false);
      if (updatedPatient) {
        setSelectedTicketPatient(updatedPatient);
      }
    },
  });

  const admitPatientMutation = useMutation({
    mutationFn: (data: Partial<IpdAdmission>) => sectoralApi.admitPatient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-ipd-admissions'] });
      setShowIpdModal(false);
    },
  });

  const dischargePatientMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { dischargeDate?: string; treatmentSummary?: string } }) =>
      sectoralApi.dischargePatient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-ipd-admissions'] });
      setDischargeAdmission(null);
    },
  });

  const createLabTestMutation = useMutation({
    mutationFn: (data: Partial<LabTestRecord>) => sectoralApi.createLabTest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-lab-tests'] });
      setShowLabOrderModal(false);
    },
  });

  const updateLabTestMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<LabTestRecord> }) =>
      sectoralApi.updateLabTest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-lab-tests'] });
      setSelectedLabForResults(null);
    },
  });

  // Health Facilities Mutations
  const saveFacilityMutation = useMutation({
    mutationFn: (data: Partial<HealthFacility>) => {
      if (facilityToEdit?.id) {
        return sectoralApi.updateHealthFacility(facilityToEdit.id, data);
      }
      return sectoralApi.createHealthFacility(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-facilities'] });
      setShowFacilityModal(false);
      setFacilityToEdit(null);
      alert('स्वास्थ्य संस्थाको विवरण सफलतापूर्वक सुरक्षित भयो!');
    },
    onError: (err: any) => {
      console.error('Failed to save health facility:', err);
      alert('स्वास्थ्य संस्था सुरक्षित गर्न सकिएन: ' + (err?.response?.data?.message || err.message));
    },
  });

  const deleteFacilityMutation = useMutation({
    mutationFn: (id: string) => sectoralApi.deleteHealthFacility(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-facilities'] });
    },
  });

  // ── Hospital ERP Queries: POS, Purchases, Batches, Claims, Transfers ──
  const { data: posSales = [] } = useQuery({
    queryKey: ['health-pos-sales'],
    queryFn: () => sectoralApi.getPosSales(),
  });

  const { data: purchases = [] } = useQuery({
    queryKey: ['health-purchases'],
    queryFn: () => sectoralApi.getPurchases(),
  });

  const { data: batches = [] } = useQuery({
    queryKey: ['health-batches'],
    queryFn: () => sectoralApi.getMedicineBatches(),
  });

  const { data: insuranceClaims = [] } = useQuery({
    queryKey: ['health-insurance-claims'],
    queryFn: () => sectoralApi.getInsuranceClaims(),
  });

  const { data: insuranceSummary } = useQuery({
    queryKey: ['health-insurance-summary'],
    queryFn: () => sectoralApi.getInsuranceSummary(),
  });

  const { data: stockTransfers = [] } = useQuery({
    queryKey: ['health-stock-transfers'],
    queryFn: () => sectoralApi.getStockTransfers(),
  });

  // ── Hospital ERP Mutations ──
  const createPosSaleMutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createPosSale(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-pos-sales'] });
      queryClient.invalidateQueries({ queryKey: ['health-batches'] });
      queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
      queryClient.invalidateQueries({ queryKey: ['health-insurance-claims'] });
      queryClient.invalidateQueries({ queryKey: ['health-insurance-summary'] });
      queryClient.invalidateQueries({ queryKey: ['health-prescriptions'] });
      setShowPosModal(false);
      alert('फार्मेसी काउन्टर बिक्री बिल सफलतापूर्वक जारी भयो!');
    },
  });

  const createPurchaseMutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createPurchase(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-purchases'] });
      queryClient.invalidateQueries({ queryKey: ['health-batches'] });
      queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
      setShowPurchaseModal(false);
      alert('खरिद दाखिला प्रतिवेदन (GRN) सफलतापूर्वक सुरक्षित भयो!');
    },
  });

  const updateInsuranceClaimMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => sectoralApi.updateInsuranceClaim(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-insurance-claims'] });
      queryClient.invalidateQueries({ queryKey: ['health-insurance-summary'] });
      setShowInsuranceModal(false);
      alert('बीमा दावी स्थिति सफलतापूर्वक अद्यावधिक भयो!');
    },
  });

  const createStockTransferMutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createStockTransfer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health-stock-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['health-batches'] });
      queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
      setShowTransferModal(false);
      alert('स्टोर निकासा/मिन्हा सफलतापूर्वक सम्पन्न भयो!');
    },
  });

  // Filtered lists
  const safeFacilities = Array.isArray(facilities) ? facilities : [];
  const filteredFacilities = safeFacilities
    .filter((f) => {
      if (selectedWard && f.wardNumber !== selectedWard) return false;
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        (f.nameNepali || '').toLowerCase().includes(term) ||
        (f.name || '').toLowerCase().includes(term) ||
        (f.location || '').toLowerCase().includes(term) ||
        (f.chiefName || '').toLowerCase().includes(term) ||
        (f.inChargeName || '').toLowerCase().includes(term) ||
        (f.phone || '').toLowerCase().includes(term) ||
        (f.contactNumber || '').toLowerCase().includes(term) ||
        (f.address || '').toLowerCase().includes(term)
      );
    })
    .sort((a, b) => (a.orderNo || 999) - (b.orderNo || 999) || (a.wardNumber || 0) - (b.wardNumber || 0));

  const safeAmbulances = Array.isArray(ambulances) ? ambulances : [];
  const filteredAmbulances = safeAmbulances.filter((a) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (a.driverName || '').toLowerCase().includes(term) ||
      (a.stationLocation || '').toLowerCase().includes(term) ||
      (a.vehicleNumber || '').toLowerCase().includes(term)
    );
  });

  const safeDhis2Reports: HealthDhis2Report[] = Array.isArray(dhis2Reports) ? dhis2Reports : [];
  const filteredDhis2Reports = safeDhis2Reports.filter((r) => {
    if (selectedWard && r.wardNumber !== selectedWard) return false;
    if (dhis2MonthFilter !== 'all' && r.monthNepali !== dhis2MonthFilter) return false;
    if (dhis2SyncFilter === 'synced' && r.syncStatus !== 'synced') return false;
    if (dhis2SyncFilter === 'pending' && r.syncStatus === 'synced') return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (r.healthFacilityName || '').toLowerCase().includes(term) ||
      (r.monthNepali || '').toLowerCase().includes(term) ||
      (r.fiscalYear || '').toLowerCase().includes(term) ||
      (r.reportedBy || '').toLowerCase().includes(term)
    );
  });

  const dhis2TotalCount = filteredDhis2Reports.length;
  const dhis2SyncedCount = filteredDhis2Reports.filter(r => r.syncStatus === 'synced').length;
  const dhis2PendingCount = dhis2TotalCount - dhis2SyncedCount;
  const dhis2TotalOpdSum = filteredDhis2Reports.reduce((acc, r) => acc + (Number(r.totalOpdVisits) || 0), 0);
  const dhis2TotalDeliveriesSum = filteredDhis2Reports.reduce((acc, r) => acc + (Number(r.institutionalDeliveries) || 0), 0);
  const dhis2TotalImmunizedSum = filteredDhis2Reports.reduce((acc, r) => acc + (Number(r.fullyImmunizedChildren) || 0), 0);

  const safeMedicines: MedicineStockItem[] = Array.isArray(medicines) ? medicines : [];
  const filteredMedicines = safeMedicines.filter((m) => {
    if (selectedWard && m.wardNumber !== selectedWard) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (m.medicineName || (m as any).medicine_name || '').toLowerCase().includes(term) ||
      (m.genericName || (m as any).generic_name || '').toLowerCase().includes(term) ||
      (m.healthFacilityName || (m as any).health_facility_name || '').toLowerCase().includes(term)
    );
  });

  const safePrescriptions: HealthPrescription[] = Array.isArray(prescriptions) ? prescriptions : [];
  const filteredPrescriptions = safePrescriptions.filter((rx) => {
    if (selectedWard && rx.wardNumber !== selectedWard) return false;
    if (rxStatusFilter !== 'all' && rx.dispenseStatus !== rxStatusFilter) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (rx.patientName || '').toLowerCase().includes(term) ||
      (rx.patientNo || '').toLowerCase().includes(term) ||
      (rx.rxNumber || '').toLowerCase().includes(term) ||
      (rx.doctorName || '').toLowerCase().includes(term) ||
      (rx.insuranceNumber || '').toLowerCase().includes(term)
    );
  });

  const safePatients: PatientRecord[] = Array.isArray(patients) ? patients : [];
  const filteredPatients = safePatients.filter((p) => {
    if (selectedWard && p.wardNumber !== selectedWard) return false;
    if (opdDepartmentFilter !== 'all' && p.department !== opdDepartmentFilter) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (p.fullName || '').toLowerCase().includes(term) ||
      (p.patientNo || '').toLowerCase().includes(term) ||
      (p.phone || '').toLowerCase().includes(term) ||
      (p.insuranceNumber || '').toLowerCase().includes(term) ||
      (p.department || '').toLowerCase().includes(term)
    );
  });

  const safeIpdAdmissions: IpdAdmission[] = Array.isArray(ipdAdmissions) ? ipdAdmissions : [];
  const filteredIpdAdmissions = safeIpdAdmissions.filter((a) => {
    if (ipdStatusFilter !== 'all' && a.status !== ipdStatusFilter) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (a.patientName || '').toLowerCase().includes(term) ||
      (a.admissionNo || '').toLowerCase().includes(term) ||
      (a.bedNumber || '').toLowerCase().includes(term) ||
      (a.diagnosis || '').toLowerCase().includes(term) ||
      (a.admittingDoctor || '').toLowerCase().includes(term)
    );
  });

  const safeLabTests: LabTestRecord[] = Array.isArray(labTests) ? labTests : [];
  const filteredLabTests = safeLabTests.filter((l) => {
    if (labStatusFilter !== 'all' && l.status !== labStatusFilter) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (l.patientName || '').toLowerCase().includes(term) ||
      (l.testOrderNo || '').toLowerCase().includes(term) ||
      (l.testName || '').toLowerCase().includes(term) ||
      (l.testCategory || '').toLowerCase().includes(term)
    );
  });

  const safeStockTransfers: HealthStockTransfer[] = Array.isArray(stockTransfers) ? stockTransfers : [];
  const filteredStockTransfers = safeStockTransfers.filter((t: any) => {
    const type = t.transferType || t.transfer_type;
    if (transferTypeFilter !== 'all' && type !== transferTypeFilter) return false;
    if (transferStatusFilter !== 'all' && t.status !== transferStatusFilter) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (t.transferNo || t.transfer_no || '').toLowerCase().includes(term) ||
      (t.medicineName || t.medicine_name || '').toLowerCase().includes(term) ||
      (t.batchNo || t.batch_no || '').toLowerCase().includes(term) ||
      (t.fromLocation || t.from_location || t.fromFacility || '').toLowerCase().includes(term) ||
      (t.toLocation || t.to_location || t.toFacility || '').toLowerCase().includes(term) ||
      (t.requestedBy || t.requested_by || '').toLowerCase().includes(term) ||
      (t.issuedBy || t.issued_by || t.transferredBy || '').toLowerCase().includes(term) ||
      (t.remarks || '').toLowerCase().includes(term)
    );
  });

  // Export JSON for DHIS2 format
  const exportDhis2Json = (report: HealthDhis2Report) => {
    const dhis2Payload = {
      orgUnit: report.dhis2OrgUnitId || tenant.dhis2OrgUnitId || '',
      period: `2024${String(MONTHS_NEPALI.indexOf(report.monthNepali) + 1).padStart(2, '0')}`,
      dataValues: [
        { dataElement: 'DE_OPD_TOTAL', value: report.totalOpdVisits },
        { dataElement: 'DE_OPD_MALE', value: report.maleOpdVisits },
        { dataElement: 'DE_OPD_FEMALE', value: report.femaleOpdVisits },
        { dataElement: 'DE_EMERGENCY', value: report.emergencyVisits },
        { dataElement: 'DE_ANC_1ST', value: report.firstAncVisits },
        { dataElement: 'DE_ANC_4TH_PROTOCOL', value: report.fourAncProtocolVisits },
        { dataElement: 'DE_INSTITUTIONAL_DELIVERY', value: report.institutionalDeliveries },
        { dataElement: 'DE_EPI_FULLY_IMMUNIZED', value: report.fullyImmunizedChildren },
        { dataElement: 'DE_NUTRITION_GROWTH_MONITORED', value: report.growthMonitoredChildren },
        { dataElement: 'DE_DISEASE_DIARRHEA', value: report.diarrheaCases },
        { dataElement: 'DE_DISEASE_PNEUMONIA', value: report.ariPneumoniaCases },
      ],
    };

    const blob = new Blob([JSON.stringify(dhis2Payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DHIS2_${report.monthNepali}_${report.healthFacilityName.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Flat view-model shared with the extracted EHR tab groups.
  const tabProps: Record<string, any> = {
    activeModality,
    activeTab,
    admitPatientMutation,
    ambulanceToEdit,
    ambulances,
    batches,
    bloodStock,
    createDhis2Mutation,
    createDischargeSummaryMutation,
    createLabTestMutation,
    createMedicineMutation,
    createPatientMutation,
    createPosSaleMutation,
    createPrescriptionMutation,
    createPurchaseMutation,
    createStockTransferMutation,
    deleteDhis2Mutation,
    deleteFacilityMutation,
    departmentsList,
    dhis2FormData,
    dhis2MonthFilter,
    dhis2PendingCount,
    dhis2Reports,
    dhis2Summary,
    dhis2SyncFilter,
    dhis2SyncedCount,
    dhis2TotalCount,
    dhis2TotalDeliveriesSum,
    dhis2TotalImmunizedSum,
    dhis2TotalOpdSum,
    dischargeAdmission,
    dischargePatientMutation,
    dispensePrescriptionMutation,
    exportDhis2Json,
    facilities,
    facilityToEdit,
    filteredAmbulances,
    filteredDhis2Reports,
    filteredFacilities,
    filteredIpdAdmissions,
    filteredLabTests,
    filteredMedicines,
    filteredPatients,
    filteredPrescriptions,
    filteredStockTransfers,
    getModalityFromTab,
    handleModalityChange,
    healthExcelInitialTab,
    immunization,
    initialDhis2Form,
    initialMedicineForm,
    insuranceClaims,
    insuranceSummary,
    ipdAdmissions,
    ipdStatusFilter,
    isAutoCalculatingDhis2,
    isDhis2Loading,
    isFacilitiesLoading,
    isIpdLoading,
    isLabLoading,
    isMedicinesLoading,
    isPatientsLoading,
    isPrescriptionsLoading,
    labStatusFilter,
    labTests,
    medicineFormData,
    medicines,
    opdDepartmentFilter,
    patientModalMode,
    patients,
    posSales,
    prescriptions,
    purchases,
    queryClient,
    rxStatusFilter,
    safeAmbulances,
    safeDhis2Reports,
    safeFacilities,
    safeIpdAdmissions,
    safeLabTests,
    safeMedicines,
    safePatients,
    safePrescriptions,
    safeStockTransfers,
    saveFacilityMutation,
    searchTerm,
    selectedDhis2Report,
    selectedDischargeAdmission,
    selectedEhrPatientNo,
    selectedInsuranceClaim,
    selectedIpdBed,
    selectedLabForResults,
    selectedRxPatient,
    selectedStickerLabTest,
    selectedStickerPatient,
    selectedTicketPatient,
    selectedWard,
    setActiveModality,
    setActiveTab,
    setAmbulanceToEdit,
    setDepartmentsList,
    setDhis2FormData,
    setDhis2MonthFilter,
    setDhis2SyncFilter,
    setDischargeAdmission,
    setFacilityToEdit,
    setHealthExcelInitialTab,
    setIpdStatusFilter,
    setIsAutoCalculatingDhis2,
    setLabStatusFilter,
    setMedicineFormData,
    setOpdDepartmentFilter,
    setPatientModalMode,
    setRxStatusFilter,
    setSearchTerm,
    setSelectedDhis2Report,
    setSelectedDischargeAdmission,
    setSelectedEhrPatientNo,
    setSelectedInsuranceClaim,
    setSelectedIpdBed,
    setSelectedLabForResults,
    setSelectedRxPatient,
    setSelectedStickerLabTest,
    setSelectedStickerPatient,
    setSelectedTicketPatient,
    setSelectedWard,
    setShowAmbulanceModal,
    setShowDhis2DetailModal,
    setShowDhis2Modal,
    setShowDischargeSummaryModal,
    setShowEhrModal,
    setShowFacilityModal,
    setShowHealthExcelModal,
    setShowInsuranceModal,
    setShowIpdModal,
    setShowLabOrderModal,
    setShowMedicineModal,
    setShowPatientModal,
    setShowPatientStickerModal,
    setShowPosModal,
    setShowPrescriptionModal,
    setShowPurchaseModal,
    setShowReturnBillModal,
    setShowTransferModal,
    setTransferStatusFilter,
    setTransferTypeFilter,
    showAmbulanceModal,
    showDhis2DetailModal,
    showDhis2Modal,
    showDischargeSummaryModal,
    showEhrModal,
    showFacilityModal,
    showHealthExcelModal,
    showInsuranceModal,
    showIpdModal,
    showLabOrderModal,
    showMedicineModal,
    showPatientModal,
    showPatientStickerModal,
    showPosModal,
    showPrescriptionModal,
    showPurchaseModal,
    showReturnBillModal,
    showTransferModal,
    stockTransfers,
    syncDhis2Mutation,
    transferStatusFilter,
    transferTypeFilter,
    updateInsuranceClaimMutation,
    updateLabTestMutation,
    updatePatientMutation,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>
      {/* ── HEADER ── */}
      {/* ── HEALTH MODULE HERO HEADER & QUICK ACTIONS ── */}
      <div
        className="dt-card"
        style={{
          padding: '1.25rem 1.5rem',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 12px -2px rgba(0,0,0,0.05)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
        }}
      >
        {/* Top Header Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.15)',
              }}
            >
              <HeartPulse size={30} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  स्वास्थ्य सेवा तथा DHIS2 / HMIS व्यवस्थापन प्रणाली
                </h1>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px', backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }}>
                  ● अस्पताल ERP & e-LMIS
                </span>
              </div>
              <p style={{ fontSize: '0.84rem', color: '#475569', margin: '3px 0 0 0' }}>
                {tenant.palikaName}: नेपाल सरकार DHIS2 मासिक रिपोर्टिङ, {tenant.facilityLabel || tenant.hospitalName}, ई-फार्मेसी, ल्याब र स्वास्थ्य चौकीहरू
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#64748b' }}>
              <div style={{ fontWeight: 800, color: '#0f172a' }}>वि.सं. {tenant.activeFiscalYear || '—'}</div>
              <div style={{ color: '#0284c7', fontWeight: 600 }}>HMIS v2.1 • PostgreSQL + PostGIS</div>
            </div>
            <a
              href="/app/admin"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '9999px',
                backgroundColor: '#f8fafc',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
                border: '1.5px solid #cbd5e1',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'all 0.18s ease',
              }}
              title="प्रयोगकर्ता तथा कर्मचारी भूमिका व्यवस्थापन गर्न Admin Console मा जानुहोस्"
            >
              <Shield size={14} color="#0284c7" />
              <span>प्रयोगकर्ता तथा भूमिका (Admin)</span>
            </a>
          </div>
        </div>
      </div>


      <HealthKpiSummary
        totalOpd={dhis2Summary?.totalOpd || 0}
        totalDeliveries={dhis2Summary?.totalDeliveries || 0}
        totalImmunized={dhis2Summary?.totalImmunized || 0}
        medicineTypes={safeMedicines.length}
      />

            {/* ── MODERN EHR MODALITY PILL NAVIGATION SYSTEM ── */}
      <div className="ehr-nav-card">
        {/* Top Header Row with Title and System Status */}
        <div className="ehr-modality-header">
          <div className="ehr-title-box">
            <div className="ehr-title-icon">
              <Layers size={22} />
            </div>
            <div className="ehr-title-text">
              <h2>
                <span>अस्पताल कार्यक्षेत्र तथा EHR मोडालिटी (Hospital EHR Modules)</span>
                <span style={{ fontSize: '0.72rem', backgroundColor: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                  ५ मुख्य मोडालिटीहरू
                </span>
              </h2>
              <p>
                आधुनिक अस्पताल सूचना प्रणाली (EHR) अनुसार मोडालिटी चयन गरी सम्बन्धित सेवा, अभिलेख तथा प्रतिवेदन व्यवस्थापन गर्नुहोस्
              </p>
            </div>
          </div>

          {/* Quick Active Status Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
              सक्रिय कार्यक्षेत्र:
            </span>
            <span className={`ehr-status-chip mod-${activeModality}`}>
              <span className="ehr-pulse-dot" />
              {activeModality === 'clinical' && 'क्लिनिकल सेवा (Clinical EHR)'}
              {activeModality === 'pharmacy_store' && 'फार्मेसी तथा स्टोर (Pharmacy)'}
              {activeModality === 'insurance' && 'स्वास्थ्य बीमा (Insurance HIB)'}
              {activeModality === 'public_health' && 'जनस्वास्थ्य तथा HMIS (Public)'}
              {activeModality === 'settings' && 'मास्टर सेटिङ्स (EHR Setup)'}
            </span>
          </div>
        </div>

        {/* ── TWO-ROW SEGMENTED EXECUTIVE MODALITY SWITCHER ── */}
        <div className="ehr-pill-switcher-container">
          <div className="ehr-pill-switcher">
            <button
              type="button"
              onClick={() => handleModalityChange('clinical')}
              className={`ehr-pill-btn ehr-mod-clinical ${activeModality === 'clinical' ? 'active' : ''}`}
            >
              <div className="ehr-pill-main">
                <span className="ehr-pill-icon-box"><Stethoscope size={17} /></span>
                <span className="ehr-pill-labels">
                  <span className="ehr-pill-title">क्लिनिकल सेवा</span>
                  <span className="ehr-pill-sub">OPD • IPD • प्रयोगशाला</span>
                </span>
              </div>
              <span className="ehr-pill-badge">३</span>
            </button>

            <button
              type="button"
              onClick={() => handleModalityChange('pharmacy_store')}
              className={`ehr-pill-btn ehr-mod-pharmacy ${activeModality === 'pharmacy_store' ? 'active' : ''}`}
            >
              <div className="ehr-pill-main">
                <span className="ehr-pill-icon-box"><Boxes size={17} /></span>
                <span className="ehr-pill-labels">
                  <span className="ehr-pill-title">फार्मेसी र स्टोर</span>
                  <span className="ehr-pill-sub">POS • e-LMIS • GRN</span>
                </span>
              </div>
              <span className="ehr-pill-badge">४</span>
            </button>

            <button
              type="button"
              onClick={() => handleModalityChange('insurance')}
              className={`ehr-pill-btn ehr-mod-insurance ${activeModality === 'insurance' ? 'active' : ''}`}
            >
              <div className="ehr-pill-main">
                <span className="ehr-pill-icon-box"><ShieldCheck size={17} /></span>
                <span className="ehr-pill-labels">
                  <span className="ehr-pill-title">स्वास्थ्य बीमा (HIB)</span>
                  <span className="ehr-pill-sub">दाबी र सह-भुक्तानी</span>
                </span>
              </div>
              <span className="ehr-pill-badge">१</span>
            </button>

            <button
              type="button"
              onClick={() => handleModalityChange('public_health')}
              className={`ehr-pill-btn ehr-mod-public ${activeModality === 'public_health' ? 'active' : ''}`}
            >
              <div className="ehr-pill-main">
                <span className="ehr-pill-icon-box"><Building2 size={17} /></span>
                <span className="ehr-pill-labels">
                  <span className="ehr-pill-title">जनस्वास्थ्य तथा HMIS</span>
                  <span className="ehr-pill-sub">DHIS2 • रक्त • खोप • एम्बुलेन्स</span>
                </span>
              </div>
              <span className="ehr-pill-badge">५</span>
            </button>

            <button
              type="button"
              onClick={() => handleModalityChange('settings')}
              className={`ehr-pill-btn ehr-mod-settings ${activeModality === 'settings' ? 'active' : ''}`}
            >
              <div className="ehr-pill-main">
                <span className="ehr-pill-icon-box"><Settings size={17} /></span>
                <span className="ehr-pill-labels">
                  <span className="ehr-pill-title">मास्टर सेटिङ्स</span>
                  <span className="ehr-pill-sub">विभाग • शुल्क • शैया क्याटलग</span>
                </span>
              </div>
              <span className="ehr-pill-badge">⚙</span>
            </button>
          </div>
        </div>

        {/* ── SECONDARY SUB-NAVIGATION TOOLBAR ── */}
        <div className="ehr-subpill-toolbar">
          {/* Sub-Pills Group */}
          <div className="ehr-subpills-group">
            {/* SUB-PILLS: Clinical */}
            {activeModality === 'clinical' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('opd')}
                  className={`ehr-subpill-btn ${activeTab === 'opd' ? 'active' : ''}`}
                >
                  <Users size={14} />
                  <span>बिरामी दर्ता / ओपिडी (OPD)</span>
                  <span className="ehr-subpill-tag">{safePatients.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ipd')}
                  className={`ehr-subpill-btn ${activeTab === 'ipd' ? 'active' : ''}`}
                >
                  <Building2 size={14} />
                  <span>{tenant.bedLabel ? `${tenant.bedLabel} ` : ''}अन्तरङ्ग (IPD)</span>
                  <span className="ehr-subpill-tag">
                    {safeIpdAdmissions.filter((a: any) => a.status === 'admitted').length} भर्ना
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('lab')}
                  className={`ehr-subpill-btn ${activeTab === 'lab' ? 'active' : ''}`}
                >
                  <Activity size={14} />
                  <span>प्रयोगशाला (Lab Tests)</span>
                  <span className="ehr-subpill-tag">{safeLabTests.length}</span>
                </button>
              </>
            )}

            {/* SUB-PILLS: Pharmacy & Store */}
            {activeModality === 'pharmacy_store' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('pos')}
                  className={`ehr-subpill-btn ${activeTab === 'pos' ? 'active' : ''}`}
                >
                  <ShoppingCart size={14} />
                  <span>फार्मेसी बिलिङ (POS)</span>
                  <span className="ehr-subpill-tag">{posSales.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('medicines')}
                  className={`ehr-subpill-btn ${activeTab === 'medicines' ? 'active' : ''}`}
                >
                  <Pill size={14} />
                  <span>औषधि मौज्दात (e-LMIS)</span>
                  <span className="ehr-subpill-tag">{safeMedicines.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('purchase')}
                  className={`ehr-subpill-btn ${activeTab === 'purchase' ? 'active' : ''}`}
                >
                  <Boxes size={14} />
                  <span>खरिद दाखिला (GRN ४०३)</span>
                  <span className="ehr-subpill-tag">{purchases.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('transfers')}
                  className={`ehr-subpill-btn ${activeTab === 'transfers' ? 'active' : ''}`}
                >
                  <ArrowRightLeft size={14} />
                  <span>औषधि स्थानान्तरण</span>
                  <span className="ehr-subpill-tag">{safeStockTransfers.length}</span>
                </button>
              </>
            )}

            {/* SUB-PILLS: Insurance */}
            {activeModality === 'insurance' && (
              <button
                type="button"
                onClick={() => setActiveTab('insurance')}
                className={`ehr-subpill-btn ${activeTab === 'insurance' ? 'active' : ''}`}
              >
                <ShieldCheck size={14} />
                <span>राष्ट्रिय स्वास्थ्य बीमा बोर्ड दाबी (HIB Claims)</span>
                <span className="ehr-subpill-tag">{insuranceClaims.length} दाबी</span>
              </button>
            )}

            {/* SUB-PILLS: Public Health & HMIS */}
            {activeModality === 'public_health' && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('facilities')}
                  className={`ehr-subpill-btn ${activeTab === 'facilities' ? 'active' : ''}`}
                >
                  <Building2 size={14} />
                  <span>स्वास्थ्य संस्थाहरू</span>
                  <span className="ehr-subpill-tag">{facilities.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('dhis2')}
                  className={`ehr-subpill-btn ${activeTab === 'dhis2' ? 'active' : ''}`}
                >
                  <FileCheck2 size={14} />
                  <span>DHIS2 मासिक प्रतिवेदन</span>
                  <span className="ehr-subpill-tag">{safeDhis2Reports.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ambulances')}
                  className={`ehr-subpill-btn ${activeTab === 'ambulances' ? 'active' : ''}`}
                >
                  <Truck size={14} />
                  <span>एम्बुलेन्स सेवा</span>
                  <span className="ehr-subpill-tag">{safeAmbulances.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('blood')}
                  className={`ehr-subpill-btn ${activeTab === 'blood' ? 'active' : ''}`}
                >
                  <Droplet size={14} />
                  <span>रक्त सञ्चार केन्द्र</span>
                  <span className="ehr-subpill-tag">{bloodStock?.length ?? 0}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('immunization')}
                  className={`ehr-subpill-btn ${activeTab === 'immunization' ? 'active' : ''}`}
                >
                  <CalendarCheck size={14} />
                  <span>खोप क्यालेन्डर (EPI)</span>
                </button>
              </>
            )}

            {/* SUB-PILLS: Settings */}
            {activeModality === 'settings' && (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`ehr-subpill-btn ${activeTab === 'settings' ? 'active' : ''}`}
              >
                <Settings size={14} />
                <span>अस्पताल मास्टर सेटिङ्स (Catalogs & Setup)</span>
              </button>
            )}
          </div>

          {/* Filter Actions: Ward Selector & Global Search */}
          <div className="ehr-filter-actions">
            <div className="ehr-ward-wrapper">
              <MapPin size={13} className="ehr-ward-icon" />
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(Number(e.target.value))}
                className="ehr-ward-select"
              >
                <option value={0}>सबै वडाहरू (All Wards)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>
                    वडा नं. {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="ehr-search-box">
              <Search
                size={14}
                className="ehr-search-icon"
              />
              <input
                type="text"
                placeholder="खोज्नुहोस् (बिरामी, बिल, औषधि)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ehr-search-input"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="ehr-search-clear"
                  title="खोजी हटाउनुहोस्"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── SLEEK MINIMAL CONTEXT BREADCRUMB STRIP ── */}
        <div className="ehr-context-bar">
          <div className="ehr-context-left">
            <span className="ehr-context-dot" />
            <span className="ehr-context-modality">
              {activeModality === 'clinical' && 'क्लिनिकल तथा अन्तरङ्ग सेवा'}
              {activeModality === 'pharmacy_store' && 'फार्मेसी, स्टोर र आपूर्ति लजिस्टिक्स'}
              {activeModality === 'insurance' && 'स्वास्थ्य बीमा बोर्ड (HIB) कार्यक्रम'}
              {activeModality === 'public_health' && 'जनस्वास्थ्य तथा DHIS2 प्रतिवेदन'}
              {activeModality === 'settings' && 'अस्पताल मास्टर कन्फिगरेसन'}
            </span>
            <ChevronRight size={13} className="ehr-context-arrow" />
            <span className="ehr-context-title">
              {activeTab === 'opd' && 'ओपिडी दर्ता नामावली, टिकट प्रिन्ट र कन्सल्टेशन'}
              {activeTab === 'ipd' && `${tenant.bedLabel ? `${tenant.bedLabel} ` : ''}अन्तरङ्ग भर्ना, राउन्ड नोट्स र डिस्चार्ज सारांश`}
              {activeTab === 'lab' && 'प्रयोगशाला जाँच अर्डर, बारकोड र नतिजा रेकर्ड'}
              {activeTab === 'pos' && 'फार्मेसी काउन्टर बिक्री बिल (POS Billing) र रसिद'}
              {activeTab === 'purchase' && 'खरिद दाखिला प्रतिवेदन (GRN म.ले.प. फाराम नं. ४०३)'}
              {activeTab === 'medicines' && 'औषधि मौज्दात सूची, म्याद (FEFO) र ब्याच नियन्त्रण'}
              {activeTab === 'insurance' && 'राष्ट्रिय स्वास्थ्य बीमा बोर्ड (HIB) दाबी व्यवस्थापन'}
              {activeTab === 'transfers' && 'औषधि मौज्दात ट्रान्सफर, अन्तर-शाखा स्थानान्तरण तथा म्याद मिन्हा'}
              {activeTab === 'facilities' && 'गाउँपालिका अन्तर्गतका स्वास्थ्य संस्थाहरूको आधिकारिक लगत'}
              {activeTab === 'dhis2' && 'DHIS2 / HMIS मासिक एकीकृत स्वास्थ्य प्रतिवेदन'}
              {activeTab === 'ambulances' && '२४/७ आपतकालीन एम्बुलेन्स सेवा र चालक सम्पर्क'}
              {activeTab === 'blood' && 'रक्त सञ्चार केन्द्र र आकस्मिक दाता समन्वय'}
              {activeTab === 'immunization' && 'राष्ट्रिय बाल खोप क्यालेन्डर र केन्द्र तालिका'}
              {activeTab === 'settings' && 'अस्पताल मास्टर सेटिङ्स (चिकित्सक, ल्याब, औषधि वर्ग र एकाइ)'}
            </span>
          </div>

          <div className="ehr-context-badge">
            {activeTab === 'opd' && `दर्ता रेकर्ड: ${safePatients.length} जना`}
            {activeTab === 'ipd' && `भर्ना बिरामी: ${safeIpdAdmissions.filter((a: any) => a.status === 'admitted').length} जना`}
            {activeTab === 'lab' && `ल्याब अर्डर: ${safeLabTests.length} वटा`}
            {activeTab === 'pos' && `बिक्री बिल: ${posSales.length} वटा`}
            {activeTab === 'purchase' && `GRN दाखिला: ${purchases.length} वटा`}
            {activeTab === 'medicines' && `औषधि प्रकार: ${safeMedicines.length} प्रकार`}
            {activeTab === 'insurance' && `बीमा दाबी: ${insuranceClaims.length} वटा`}
            {activeTab === 'transfers' && `औषधि स्थानान्तरण: ${safeStockTransfers.length} वटा`}
            {activeTab === 'facilities' && `स्वास्थ्य संस्था: ${facilities.length} वटा`}
            {activeTab === 'dhis2' && `DHIS2 प्रतिवेदन: ${safeDhis2Reports.length} वटा`}
            {activeTab === 'ambulances' && `एम्बुलेन्स: ${safeAmbulances.length} वटा`}
            {activeTab === 'blood' && `रक्त बैंक: समन्वय सक्रिय`}
            {activeTab === 'immunization' && `खोप तालिका: राष्ट्रिय क्यालेन्डर`}
            {activeTab === 'settings' && `मास्टर क्याटलग: सक्रिय`}
          </div>
        </div>
      </div>



{/* ── TAB: OPD PATIENT REGISTRATION & TICKETING ── */}
      <ClinicalEhrTab {...tabProps} />
      <PharmacyStoreTab {...tabProps} />
      <InsuranceHibTab {...tabProps} />
      <PublicHealthHmisTab {...tabProps} />

      {/* ── MODAL: DHIS2 MONTHLY REPORT ENTRY ── */}
      {showDhis2Modal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '800px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.2rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#fef2f2',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ backgroundColor: '#fee2e2', color: '#dc2626', padding: '8px', borderRadius: '8px' }}>
                  <FileCheck2 size={22} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    नेपाल सरकार DHIS2 / HMIS मासिक स्वास्थ्य प्रतिवेदन प्रविष्टि
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: '#475569', margin: '2px 0 0 0' }}>
                    स्वास्थ्य चौकी तथा प्राथमिक अस्पतालको मासिक सेवा प्रवाह तथ्याङ्क
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDhis2Modal(false)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#475569' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createDhis2Mutation.mutate(dhis2FormData);
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}
            >
              {/* SECTION 1: FACILITY & PERIOD */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#dc2626', marginBottom: '0.75rem' }}>
                  १. स्वास्थ्य संस्था र प्रतिवेदन अवधि
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                      स्वास्थ्य संस्थाको नाम
                    </label>
                    <select
                      className="dt-input"
                      value={dhis2FormData.healthFacilityName}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, healthFacilityName: e.target.value })}
                    >
                      {safeFacilities.map((f) => (
                        <option key={f.id} value={f.nameNepali}>
                          {f.nameNepali} (वडा {f.wardNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                      महिना (Month)
                    </label>
                    <select
                      className="dt-input"
                      value={dhis2FormData.monthNepali}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, monthNepali: e.target.value })}
                    >
                      {MONTHS_NEPALI.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                      आर्थिक वर्ष
                    </label>
                    <input
                      type="text"
                      className="dt-input"
                      value={dhis2FormData.fiscalYear}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, fiscalYear: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* 1-CLICK DHIS2 INDICATORS AUTO CALCULATOR */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  backgroundColor: '#ecfdf5',
                  borderRadius: '8px',
                  border: '1.5px solid #a7f3d0',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#065f46', fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Sparkles size={16} color="#059669" />
                    <span>अस्पतालको EHR तथ्याङ्कबाट स्वचालित हिसाब (1-Click Auto Calculate)</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '2px' }}>
                    वास्तविक बिरामी दर्ता, प्रसूति, खोप र ल्याब रेकर्डबाट DHIS2 सूचकहरू स्वतः भर्नुहोस्
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isAutoCalculatingDhis2}
                  onClick={async () => {
                    setIsAutoCalculatingDhis2(true);
                    try {
                      const calculated = await sectoralApi.autoCalculateDhis2Metrics({
                        fiscalYear: dhis2FormData.fiscalYear,
                        month: dhis2FormData.monthNepali,
                        ward: selectedWard,
                      });
                      setDhis2FormData((prev) => ({
                        ...prev,
                        totalOpdVisits: calculated.totalOpdVisits,
                        maleOpdVisits: calculated.maleOpdVisits,
                        femaleOpdVisits: calculated.femaleOpdVisits,
                        emergencyVisits: calculated.emergencyVisits,
                        firstAncVisits: calculated.firstAncVisits,
                        fourAncProtocolVisits: calculated.fourAncProtocolVisits,
                        institutionalDeliveries: calculated.institutionalDeliveries,
                        pncVisits: calculated.pncVisits,
                        fullyImmunizedChildren: calculated.fullyImmunizedChildren,
                        growthMonitoredChildren: calculated.growthMonitoredChildren,
                      }));
                      alert('अस्पतालको वास्तविक EHR तथ्याङ्कबाट DHIS2 सूचकहरू सफलतापूर्वक हिसाब गरी भरियो !');
                    } catch (err) {
                      alert('स्वचालित हिसाब गर्न सकिएन।');
                    } finally {
                      setIsAutoCalculatingDhis2(false);
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: isAutoCalculatingDhis2 ? 'not-allowed' : 'pointer',
                    opacity: isAutoCalculatingDhis2 ? 0.7 : 1,
                  }}
                >
                  <Sparkles size={14} />
                  <span>{isAutoCalculatingDhis2 ? 'हिसाब गर्दै...' : 'स्वचालित हिसाब भर्नुहोस्'}</span>
                </button>
              </div>

              {/* SECTION 2: OPD SERVICES */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.75rem' }}>
                  २. बहिरङ्ग (OPD) तथा आकस्मिक सेवा
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      कुल OPD बिरामी
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.totalOpdVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, totalOpdVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      पुरुष (Male)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.maleOpdVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, maleOpdVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      महिला (Female)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.femaleOpdVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, femaleOpdVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      आकस्मिक (Emergency)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.emergencyVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, emergencyVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: MCH & SAFE MOTHERHOOD */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#15803d', marginBottom: '0.75rem' }}>
                  ३. सुरक्षित मातृत्व तथा प्रजनन स्वास्थ्य (MCH)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      १ पटक गर्भजाँच (1st ANC)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.firstAncVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, firstAncVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      ४ पटक प्रोटोकल जाँच
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.fourAncProtocolVisits}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, fourAncProtocolVisits: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      संस्थागत सुत्केरी
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.institutionalDeliveries}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, institutionalDeliveries: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      पूर्ण खोप बालबालिका
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.fullyImmunizedChildren}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, fullyImmunizedChildren: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: DISEASE SURVEILLANCE */}
              <div style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#b45309', marginBottom: '0.75rem' }}>
                  ४. महामारी तथा सर्भिलेन्स रोगहरू (Disease Surveillance)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      झाडापखाला (Diarrhea)
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.diarrheaCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, diarrheaCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      निमोनिया / ARI
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.ariPneumoniaCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, ariPneumoniaCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      उच्च रक्तचाप / मधुमेह
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.hypertensionDiabetesCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, hypertensionDiabetesCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      मानसिक स्वास्थ्य समस्या
                    </label>
                    <input
                      type="number"
                      className="dt-input"
                      value={dhis2FormData.mentalHealthCases}
                      onChange={(e) => setDhis2FormData({ ...dhis2FormData, mentalHealthCases: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowDhis2Modal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createDhis2Mutation.isPending}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {createDhis2Mutation.isPending ? 'बचत हुँदैछ...' : '✓ प्रतिवेदन प्रविष्टि गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: MEDICINE STOCK ENTRY ── */}
      {showMedicineModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.2rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#f0f9ff',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '8px', borderRadius: '8px' }}>
                  <Pill size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    नयाँ औषधि मौज्दात थप्नुहोस् (e-LMIS)
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: '#475569', margin: '2px 0 0 0' }}>
                    स्वास्थ्य चौकीका लागि निःशुल्क औषधि प्रविष्टि
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMedicineModal(false)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#475569' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMedicineMutation.mutate(medicineFormData);
              }}
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                  औषधिको ब्रान्ड / नाम *
                </label>
                <input
                  type="text"
                  required
                  placeholder="उदा: Paracetamol 500mg, Amoxicillin 500mg"
                  className="dt-input"
                  value={medicineFormData.medicineName}
                  onChange={(e) => setMedicineFormData({ ...medicineFormData, medicineName: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    जेनेरिक नाम
                  </label>
                  <input
                    type="text"
                    placeholder="उदा: Paracetamol"
                    className="dt-input"
                    value={medicineFormData.genericName}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, genericName: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    वर्ग (Category)
                  </label>
                  <select
                    className="dt-input"
                    value={medicineFormData.category}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, category: e.target.value })}
                  >
                    {getHealthMedCategories().map((cat) => (
                      <option key={cat.id} value={(cat.name || cat.id || '').toLowerCase()}>
                        {cat.nameNepali}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    स्वास्थ्य संस्था
                  </label>
                  <select
                    className="dt-input"
                    value={medicineFormData.healthFacilityName}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, healthFacilityName: e.target.value })}
                  >
                    {safeFacilities.map((f) => (
                      <option key={f.id} value={f.nameNepali}>
                        {f.nameNepali} (वडा {f.wardNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    एकाइ (Unit)
                  </label>
                  <select
                    className="dt-input"
                    value={medicineFormData.unit}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, unit: e.target.value })}
                  >
                    {getHealthUnits().map((u) => (
                      <option key={u.id} value={u.nameNepali}>
                        {u.nameNepali} ({u.name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    मौज्दात संख्या (Quantity)
                  </label>
                  <input
                    type="number"
                    className="dt-input"
                    value={medicineFormData.stockQuantity}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, stockQuantity: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                    म्याद सकिने मिति (Expiry)
                  </label>
                  <input
                    type="text"
                    className="dt-input"
                    placeholder="२०८३/०४/१५"
                    value={medicineFormData.expiryDate}
                    onChange={(e) => setMedicineFormData({ ...medicineFormData, expiryDate: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setShowMedicineModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={createMedicineMutation.isPending}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {createMedicineMutation.isPending ? 'बचत हुँदैछ...' : '✓ मौज्दात सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── TAB: HOSPITAL MASTER SETTINGS (ONE-TIME SETTINGS) ── */}
      {activeTab === 'settings' && <HealthSettingsTab />}

      {/* ── HOSPITAL MODALS ── */}
      {/* 1. New Patient Registration & OPD Ticketing Modal */}
      <OpdPatientModal
        isOpen={showPatientModal}
        onClose={() => setShowPatientModal(false)}
        onSubmit={(data) => createPatientMutation.mutateAsync(data)}
        onUpdatePatient={(id, data) => updatePatientMutation.mutateAsync({ id, data })}
        existingPatients={safePatients}
        initialMode={patientModalMode}
      />

      {/* 2. Official Printable OPD Ticket Slip Modal */}
      <OpdTicketSlipModal
        patient={selectedTicketPatient}
        onClose={() => setSelectedTicketPatient(null)}
      />

      {/* 3. 15-Bed IPD Ward Admission Modal */}
      <IpdAdmissionModal
        isOpen={showIpdModal}
        onClose={() => setShowIpdModal(false)}
        preSelectedBed={selectedIpdBed}
        admissions={safeIpdAdmissions}
        onSubmit={(data) => admitPatientMutation.mutateAsync(data)}
      />

      {/* 4. IPD Discharge Modal */}
      <IpdDischargeModal
        admission={dischargeAdmission}
        onClose={() => setDischargeAdmission(null)}
        onSubmit={(id, data) => dischargePatientMutation.mutateAsync({ id, data })}
      />

      {/* 5. Laboratory Test Order Modal */}
      <LabOrderModal
        isOpen={showLabOrderModal}
        onClose={() => setShowLabOrderModal(false)}
        onSubmit={(data) => createLabTestMutation.mutateAsync(data)}
      />

      {/* 6. Laboratory Test Results Entry Modal */}
      <LabResultModal
        test={selectedLabForResults}
        onClose={() => setSelectedLabForResults(null)}
        onSubmit={(id, data) => updateLabTestMutation.mutateAsync({ id, data })}
      />

      {/* 7. Health Excel Bulk Import Modal (DHIS2, OPD, Medicines, Facilities) */}
      <HealthExcelImportModal
        isOpen={showHealthExcelModal}
        onClose={() => setShowHealthExcelModal(false)}
        initialTab={healthExcelInitialTab}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['health-facilities'] });
          queryClient.invalidateQueries({ queryKey: ['health-dhis2-reports'] });
          queryClient.invalidateQueries({ queryKey: ['health-dhis2-summary'] });
          queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
          queryClient.invalidateQueries({ queryKey: ['health-patients'] });
        }}
      />

      {/* 8. Health Facility Add / Edit Modal */}
      <HealthFacilityModal
        isOpen={showFacilityModal}
        onClose={() => {
          setShowFacilityModal(false);
          setFacilityToEdit(null);
        }}
        facilityToEdit={facilityToEdit}
        onSave={(data) => saveFacilityMutation.mutateAsync(data)}
        isSubmitting={saveFacilityMutation.isPending}
      />

      {/* 9. Ambulance Add / Edit Modal */}
      <AmbulanceModal
        isOpen={showAmbulanceModal}
        onClose={() => {
          setShowAmbulanceModal(false);
          setAmbulanceToEdit(null);
        }}
        ambulanceToEdit={ambulanceToEdit}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['ambulance-contacts'] });
        }}
      />

      {/* 10. Doctor E-Prescription Modal */}
      <PrescriptionModal
        isOpen={showPrescriptionModal}
        onClose={() => {
          setShowPrescriptionModal(false);
          setSelectedRxPatient(null);
        }}
        patient={selectedRxPatient}
        availableMedicines={safeMedicines}
        onSubmit={(data) => createPrescriptionMutation.mutateAsync(data)}
      />

      {/* 11. 15-Bed IPD Clinical Discharge Summary Slip Modal */}
      <DischargeSummaryModal
        isOpen={showDischargeSummaryModal}
        onClose={() => {
          setShowDischargeSummaryModal(false);
          setSelectedDischargeAdmission(null);
        }}
        admission={selectedDischargeAdmission}
        onSubmit={(data) => createDischargeSummaryMutation.mutateAsync(data)}
      />

      {/* 12. Patient Unified EHR History Timeline Modal */}
      <PatientEhrTimelineModal
        isOpen={showEhrModal}
        onClose={() => {
          setShowEhrModal(false);
          setSelectedEhrPatientNo('');
        }}
        patientNo={selectedEhrPatientNo}
      />

      {/* 13. Patient Registration & Lab Tube Thermal Barcode/QR Sticker Modal */}
      {showPatientStickerModal && (
        <PatientStickerModal
          patient={selectedStickerPatient}
          labTest={selectedStickerLabTest}
          initialSize={selectedStickerLabTest ? '30x20' : '50x30'}
          onClose={() => {
            setShowPatientStickerModal(false);
            setSelectedStickerPatient(null);
            setSelectedStickerLabTest(null);
          }}
        />
      )}

      {/* 14. Pharmacy Point-of-Sale (POS) Billing Modal */}
      {showPosModal && (
        <PharmacyPosModal
          onClose={() => setShowPosModal(false)}
          onSuccess={(saleData) => createPosSaleMutation.mutate(saleData)}
        />
      )}

      {/* 14b. Pharmacy Returns Bill / Sales Refund Modal */}
      <ReturnBillModal
        isOpen={showReturnBillModal}
        onClose={() => setShowReturnBillModal(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['health-pos-sales'] });
          queryClient.invalidateQueries({ queryKey: ['health-medicines'] });
          queryClient.invalidateQueries({ queryKey: ['health-batches'] });
          queryClient.invalidateQueries({ queryKey: ['health-pos-returns'] });
        }}
      />

      {/* 15. Purchase Management & Goods Receipt Note (GRN) Modal */}
      {showPurchaseModal && (
        <PurchaseGrnModal
          onClose={() => setShowPurchaseModal(false)}
          onSuccess={(data) => createPurchaseMutation.mutate(data)}
        />
      )}

      {/* 16. Health Insurance Board (HIB) Claim & Referral Slip Modal */}
      <InsuranceClaimModal
        claim={selectedInsuranceClaim}
        onClose={() => {
          setShowInsuranceModal(false);
          setSelectedInsuranceClaim(null);
        }}
        onUpdateStatus={(claimId, status, reimbursedAmt) =>
          updateInsuranceClaimMutation.mutate({
            id: claimId,
            data: { claimStatus: status, reimbursedAmount: reimbursedAmt },
          })
        }
      />

      {/* 17. Hospital Store Internal Issue & Expired Stock Disposal Modal */}
      {showTransferModal && (
        <StockTransferModal
          onClose={() => setShowTransferModal(false)}
          onSuccess={(data) => createStockTransferMutation.mutate(data)}
        />
      )}

      {/* 18. Nepal MoHP HMIS 9.3 Monthly Health Reporting Sheet Modal */}
      <Dhis2ReportDetailModal
        isOpen={showDhis2DetailModal}
        onClose={() => {
          setShowDhis2DetailModal(false);
          setSelectedDhis2Report(null);
        }}
        report={selectedDhis2Report}
        onSync={(id) => syncDhis2Mutation.mutate(id)}
        isSyncing={syncDhis2Mutation.isPending}
      />
    </div>
  );
};

export default HealthPage;

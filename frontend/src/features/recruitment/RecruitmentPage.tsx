import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../api/client';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { useTenant } from '../../context/TenantContext';
import { usePagination } from '../../hooks/usePagination';
import { useOfficialBranches } from '../../hooks/useOfficialBranches';
import { isVacancyOpen, isBsDateExpired } from '../../utils/nepaliCalendar';
import QRCode from 'qrcode';
import './recruitment.css';
import {
  Search,
  Plus,
  CheckCircle,
  Users,
  QrCode,
  Briefcase,
  FileSpreadsheet,
  Download,
  Filter,
  Eye,
  Award,
  ArrowRight,
  FileText,
  UserCheck,
  FileSignature,
  Clock,
  BadgeCheck,
  Loader2,
  Pencil,
  Globe,
  DollarSign,
  Receipt,
  Landmark,
  History,
} from 'lucide-react';
import { getDynamicDocDates } from './components/recruitmentDocHelpers';
import type { Vacancy, Application, RecruitmentSummary, OfficialReceipt } from './types';

const SelectionAndContractTab = lazy(() =>
  import('./SelectionAndContractTab').then((m) => ({ default: m.SelectionAndContractTab })),
);
const PublicResultsTab = lazy(() =>
  import('./SelectionAndContractTab').then((m) => ({ default: m.PublicResultsTab })),
);
const ServiceContractModal = lazy(() =>
  import('./SelectionAndContractTab').then((m) => ({ default: m.ServiceContractModal })),
);
const RemoveFromHrmsModal = lazy(() =>
  import('./SelectionAndContractTab').then((m) => ({ default: m.RemoveFromHrmsModal })),
);
const RecruitmentPrintModals = lazy(() =>
  import('./components/RecruitmentPrintModals').then((m) => ({ default: m.RecruitmentPrintModals })),
);
const RecruitmentAdminModals = lazy(() =>
  import('./components/RecruitmentAdminModals').then((m) => ({ default: m.RecruitmentAdminModals })),
);
const ApplyWizardTab = lazy(() =>
  import('./components/ApplyWizardTab').then((m) => ({ default: m.ApplyWizardTab })),
);
const AdmitCardTab = lazy(() =>
  import('./components/AdmitCardTab').then((m) => ({ default: m.AdmitCardTab })),
);
const ApplicationsReviewTab = lazy(() =>
  import('./components/ApplicationsFinanceAuditTabs').then((m) => ({ default: m.ApplicationsReviewTab })),
);
const FinanceReconciliationTab = lazy(() =>
  import('./components/ApplicationsFinanceAuditTabs').then((m) => ({ default: m.FinanceReconciliationTab })),
);
const AuditTrailTab = lazy(() =>
  import('./components/ApplicationsFinanceAuditTabs').then((m) => ({ default: m.AuditTrailTab })),
);

export const RecruitmentPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();
  const location = useLocation();
  const navigate = useNavigate();

  // Municipal Tenant Settings & Dynamic Branding (from Palika Setup / TenantContext)
  let tenantSettings: any = null;
  let activeTenantId = 'panchpokhari';
  try {
    const tenantCtx = useTenant();
    tenantSettings = tenantCtx?.settings;
    if (tenantCtx?.tenantId) {
      activeTenantId = tenantCtx.tenantId;
    }
  } catch {
    activeTenantId = localStorage.getItem('tenant_id') || 'panchpokhari';
  }

  const [palikaSync, setPalikaSync] = useState(0);
  useEffect(() => {
    const handleSettingsUpdate = () => setPalikaSync((prev) => prev + 1);
    window.addEventListener('storage', handleSettingsUpdate);
    window.addEventListener('palika-settings-updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('storage', handleSettingsUpdate);
      window.removeEventListener('palika-settings-updated', handleSettingsUpdate);
    };
  }, []);

  const localOverride = React.useMemo(() => {
    try {
      const raw = localStorage.getItem(`palika_settings_${activeTenantId}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, [activeTenantId, palikaSync]);

  const isPanchpokhari = !activeTenantId || activeTenantId === 'panchpokhari';

  const dynamicPalikaName =
    tenantSettings?.palika_name?.trim() ||
    localOverride.palika_name?.trim() ||
    (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : `${activeTenantId} पालिका`);

  const dynamicPalikaNameEn =
    tenantSettings?.palika_name_en?.trim() ||
    localOverride.palika_name_en?.trim() ||
    (isPanchpokhari ? 'PANCHPOKHARI THANGPAL RURAL MUNICIPALITY' : `${(activeTenantId || '').toUpperCase()} MUNICIPALITY`);

  const dynamicOfficeTitle =
    tenantSettings?.office_title?.trim() ||
    localOverride.office_title?.trim() ||
    (tenantSettings?.local_gov_type?.includes('नगरपालिका') ? 'नगर कार्यपालिकाको कार्यालय' : 'गाउँ कार्यपालिकाको कार्यालय');

  const dynamicLocalGovType =
    tenantSettings?.local_gov_type?.trim() ||
    localOverride.local_gov_type?.trim() ||
    'स्थानीय सरकार';

  const dynamicEstablishedYear =
    tenantSettings?.established_year?.trim() ||
    localOverride.established_year?.trim() ||
    '';

  const dynamicActiveFiscalYear =
    tenantSettings?.active_fiscal_year?.trim() ||
    localOverride.active_fiscal_year?.trim() ||
    '२०८३/०८४';

  const dynamicAddress =
    tenantSettings?.location?.trim() ||
    tenantSettings?.headquarters?.trim() ||
    tenantSettings?.address?.trim() ||
    localOverride.location?.trim() ||
    localOverride.headquarters?.trim() ||
    localOverride.address?.trim() ||
    (isPanchpokhari ? 'थाङपालधाप, सिन्धुपाल्चोक' : '');

  const dynamicProvince =
    tenantSettings?.province?.trim() ||
    localOverride.province?.trim() ||
    (isPanchpokhari ? 'बागमती प्रदेश' : '');

  const dynamicProvinceCountry =
    tenantSettings?.province_country?.trim() ||
    localOverride.province_country?.trim() ||
    (dynamicProvince ? (dynamicProvince.includes('नेपाल') ? dynamicProvince : `${dynamicProvince}, नेपाल`) : 'नेपाल');

  const dynamicPalikaLogo =
    tenantSettings?.logo_url?.trim() ||
    localOverride.logo_url?.trim() ||
    (isPanchpokhari ? '/panchpokhari-logo.png' : '/emblem-of-nepal.png');

  const dynamicEmblemUrl =
    tenantSettings?.emblem_url?.trim() ||
    localOverride.emblem_url?.trim() ||
    '/emblem-of-nepal.png';

  const dynamicSlogan =
    tenantSettings?.slogan?.trim() ||
    localOverride.slogan?.trim() ||
    (isPanchpokhari ? '“शिक्षा, स्वास्थ्य, कृषि र पर्यटन: समृद्ध पाँचपोखरीको मूलधन”' : '');

  const dynamicWebsite =
    tenantSettings?.website?.trim() ||
    localOverride.website?.trim() ||
    (isPanchpokhari ? 'http://panchpokharithangpalmun.gov.np/' : '');

  const dynamicEmail =
    tenantSettings?.email?.trim() ||
    localOverride.email?.trim() ||
    (isPanchpokhari ? 'ito.panchpokharithangpalmun@gmail.com' : '');

  const dynamicPhone =
    tenantSettings?.phone?.trim() ||
    localOverride.phone?.trim() ||
    (isPanchpokhari ? '+9779851109808' : '');

  // Detect whether page is public or admin
  const isPublicView = location.pathname === '/recruitment';

  // Active Tab: 'vacancies' | 'applications' | 'selection' | 'results' | 'apply' | 'admitCard' | 'finance' | 'audit'
  const initialUrlTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState<'vacancies' | 'applications' | 'selection' | 'results' | 'apply' | 'admitCard' | 'finance' | 'audit'>(
    initialUrlTab === 'results' ? 'results' : 'vacancies'
  );

  const { data: publicResultsList = [] } = useQuery<any[]>({
    queryKey: ['recruitment-public-results'],
    queryFn: async () => {
      try {
        const res: any = await api.get('/recruitment/public/results');
        const d = res?.data ?? res;
        return Array.isArray(d) ? d : [];
      } catch {
        return [];
      }
    },
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (isPublicView && (activeTab === 'applications' || activeTab === 'selection' || activeTab === 'finance' || activeTab === 'audit')) {
      setActiveTab('vacancies');
    }
  }, [isPublicView, activeTab]);

  // Selection / Service Contract / Remove HRMS Modals
  const [removeHrmsApp, setRemoveHrmsApp] = useState<any | null>(null);
  const [serviceContractApp, setServiceContractApp] = useState<any | null>(null);

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selectedVacancyFilter, setSelectedVacancyFilter] = useState('all');

  // Modals
  const [showAddVacancyModal, setShowAddVacancyModal] = useState(false);
  const [showEditVacancyModal, setShowEditVacancyModal] = useState(false);
  const [editingVacancy, setEditingVacancy] = useState<Vacancy | null>(null);

  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const [showEditAppModal, setShowEditAppModal] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);

  // Official Receipt Modal
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<OfficialReceipt | null>(null);
  const [receiptQrDataUrl, setReceiptQrDataUrl] = useState<string>('');

  // Refund Modal
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundForm, setRefundForm] = useState({
    applicationNo: '',
    refundAmount: 0,
    reason: 'विज्ञापन रद्द वा दोहोरो भुक्तानी फिर्ता',
    bankInfo: ''
  });

  // Admit Card & Application Search
  const [admitSearchQuery, setAdmitSearchQuery] = useState('');
  const [admitCardResult, setAdmitCardResult] = useState<any>(null);
  const [isAdmitSearching, setIsAdmitSearching] = useState(false);
  const [admitSearchError, setAdmitSearchError] = useState('');

  // Centralized Official Documents Preview & Print Modals
  const [showAdmitCardPreviewModal, setShowAdmitCardPreviewModal] = useState(false);
  const [showApprovalLetterModal, setShowApprovalLetterModal] = useState(false);
  const [selectedApprovalApp, setSelectedApprovalApp] = useState<any>(null);
  const [showExamNoticeModal, setShowExamNoticeModal] = useState(false);
  const [showStandeeModal, setShowStandeeModal] = useState(false);
  const [selectedNoticeVacancy, setSelectedNoticeVacancy] = useState<any>(null);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [selectedAppointmentApp, setSelectedAppointmentApp] = useState<any>(null);
  const [showAttendanceSheetModal, setShowAttendanceSheetModal] = useState(false);
  const [selectedAttendanceVacancy, setSelectedAttendanceVacancy] = useState<any>(null);

  // Document Preview & Admin Download State
  const [previewDoc, setPreviewDoc] = useState<{ url: string; label: string; isImg?: boolean } | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const [downloadingDocKey, setDownloadingDocKey] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const getAppDocuments = (app: Application | null) => {
    if (!app) return [];
    return [
      { key: 'photo', label: 'पासपोर्ट साइजको फोटो', fileTag: 'फोटो_Photo', url: app.photoUrl || app.photo_url, isImg: true },
      { key: 'signature', label: 'उम्मेदवारको दस्तखत', fileTag: 'दस्तखत_Signature', url: app.signatureUrl || app.signature_url, isImg: true },
      { key: 'applicationLetter', label: 'निवेदन (Application Letter)', fileTag: 'निवेदन_Nivedan', url: app.applicationLetterDocUrl || app.application_letter_doc_url },
      { key: 'citizenship', label: 'नेपाली नागरिकता प्रमाणपत्र', fileTag: 'नागरिकता_Citizenship', url: app.citizenshipDocUrl || app.citizenship_doc_url },
      { key: 'qualification', label: 'शैक्षिक प्रमाणपत्र / लब्धाङ्क', fileTag: 'शैक्षिक_योग्यता_Qualification', url: app.qualificationDocUrl || app.qualification_doc_url },
      { key: 'teachingLicense', label: 'अध्यापन अनुमति पत्र', fileTag: 'अध्यापन_अनुमति_पत्र_TeachingLicense', url: app.teachingLicenseDocUrl || app.teaching_license_doc_url },
      { key: 'council', label: 'काउन्सिल दर्ता प्रमाणपत्र', fileTag: 'काउन्सिल_दर्ता_Council', url: app.councilDocUrl || app.council_doc_url },
      { key: 'experience', label: 'कार्य अनुभव तथा तालिम', fileTag: 'कार्य_अनुभव_Experience', url: app.experienceDocUrl || app.experience_doc_url },
      { key: 'voucher', label: 'राजस्व भौचर / बैंक रसिद', fileTag: 'राजस्व_भौचर_Voucher', url: app.paymentVoucherDocUrl || app.payment_voucher_doc_url },
    ].filter(d => Boolean(d.url));
  };

  const handleDownloadSingleDoc = async (url: string, fileTag: string, app: Application) => {
    try {
      setDownloadingDocKey(fileTag);
      const appNo = (app.applicationNo || app.application_no || 'PTRM-APP').replace(/[^a-zA-Z0-9_-]/g, '_');
      const candidateName = (app.fullNameNp || app.full_name_np || app.fullNameEn || 'Applicant').replace(/[\s/\\:*?"<>|]/g, '_');
      
      const cleanUrl = url.split('?')[0];
      let ext = 'jpg';
      if (cleanUrl.includes('.')) {
        ext = cleanUrl.split('.').pop()?.toLowerCase() || 'jpg';
      }
      const filename = `${appNo}_${fileTag}_${candidateName}.${ext}`;

      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.warn('Direct download fallback to window.open', err);
      window.open(url, '_blank');
    } finally {
      setDownloadingDocKey(null);
    }
  };

  const handleDownloadAllDocsAsZip = async (app: Application) => {
    const docs = getAppDocuments(app);
    if (docs.length === 0) {
      toast.error('कुनै कागजात संलग्न गरिएको छैन।');
      return;
    }
    try {
      setIsZipping(true);
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const appNo = (app.applicationNo || app.application_no || 'PTRM-APP').replace(/[^a-zA-Z0-9_-]/g, '_');
      const candidateName = (app.fullNameNp || app.full_name_np || 'Applicant').replace(/[\s/\\:*?"<>|]/g, '_');

      const folder = zip.folder(`${appNo}_${candidateName}_कागजातहरू`);
      const targetFolder = folder || zip;

      await Promise.all(
        docs.map(async (doc, idx) => {
          try {
            const res = await fetch(doc.url!);
            if (!res.ok) return;
            const blob = await res.blob();
            const cleanUrl = doc.url!.split('?')[0];
            let ext = 'jpg';
            if (cleanUrl.includes('.')) {
              ext = cleanUrl.split('.').pop()?.toLowerCase() || 'jpg';
            }
            const filename = `${idx + 1}_${doc.fileTag}.${ext}`;
            targetFolder.file(filename, blob);
          } catch (e) {
            console.error(`Failed to download ${doc.label}`, e);
          }
        })
      );

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipUrl = window.URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = zipUrl;
      a.download = `${appNo}_${candidateName}_सम्पूर्ण_कागजातहरू.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(zipUrl);
    } catch (err) {
      console.error('ZIP generation failed:', err);
      toast.error('कागजातहरू जिप गर्दा समस्या आयो। कृपया व्यक्तिगत कागजात डाउनलोड गर्नुहोस्।');
    } finally {
      setIsZipping(false);
    }
  };

  // Full-featured Excel Report Export (with Backend JWT + Client-side SheetJS Fallback)
  const handleExportExcel = async () => {
    try {
      setIsExportingExcel(true);
      // 1. Try backend authenticated download with JWT token via api client
      const response: any = await api.get('/recruitment/export-excel', { responseType: 'blob' });
      const rawData = response?.data !== undefined ? response.data : response;
      const blob = rawData instanceof Blob ? rawData : new Blob([rawData], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `PTRM_Recruitment_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.warn('Backend excel export failed, falling back to client-side SheetJS XLSX:', err);
      // 2. Client-side SheetJS export using applications
      try {
        const appsToExport = applications && applications.length > 0 ? applications : [];
        if (!appsToExport || appsToExport.length === 0) {
          toast.error('डाउनलोड गर्नका लागि कुनै दरखास्त फेला परेन।');
          return;
        }
        const excelRows = appsToExport.map((a, idx) => ({
          'क्र.सं.': idx + 1,
          'दरखास्त नं': a.applicationNo || a.application_no || '-',
          'विज्ञापन नं': a.vacancyNo || a.vacancy_no || '-',
          'पद': a.postTitle || a.post_title || '-',
          'उम्मेदवारको नाम': a.fullNameNp || a.full_name_np || '-',
          'अंग्रेजी नाम': a.fullNameEn || a.full_name_en || '-',
          'लिङ्ग': a.gender || 'पुरुष',
          'सम्पर्क फोन': a.contactPhone || a.contact_phone || '-',
          'इमेल': a.email || '-',
          'नागरिकता नं': a.citizenshipNo || a.citizenship_no || '-',
          'जारी जिल्ला': a.citizenshipDistrict || a.citizenship_district || '-',
          'स्थायी ठेगाना': a.permanentAddress || a.permanent_address || '-',
          'शैक्षिक योग्यता': a.qualificationTitle || a.qualification_title || '-',
          'शिक्षण संस्था / बोर्ड': a.boardUniversity || a.board_university || '-',
          'उत्तीर्ण साल (वि.सं.)': a.passedYearBs || a.passed_year_bs || '-',
          'श्रेणी / GPA': a.divisionGpa || a.division_gpa || '-',
          'अध्यापन अनुमति पत्र नं': a.teachingLicenseNo || a.teaching_license_no || '-',
          'काउन्सिल दर्ता नं': a.councilRegNo || a.council_reg_no || '-',
          'कार्य अनुभव (वर्ष)': a.experienceYears || a.experience_years || 0,
          'समावेशी समूह': a.inclusiveCategories || a.inclusive_categories || 'खुला',
          'भुक्तानी अवस्था': a.paymentStatus || a.payment_status || 'UNPAID',
          'दाखिला रकम (रु.)': a.paidAmount || (a as any).paid_amount || 0,
          'रसिद नं': a.receiptNo || a.receipt_no || '-',
          'कारोबार / भौचर नं': a.paymentVoucherNo || a.payment_voucher_no || '-',
          'दरखास्त निर्णय स्थिति': a.status || 'विचाराधीन (Pending)',
          'रोल नम्बर': a.admitCardRollNo || a.admit_card_roll_no || '-',
          'परीक्षा केन्द्र': a.examCenter || a.exam_center || '-'
        }));

        const XLSX = await import('xlsx');
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelRows);
        XLSX.utils.book_append_sheet(wb, ws, 'दरखास्त_फारम_विवरण');
        XLSX.writeFile(wb, `PTRM_Recruitment_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
      } catch (clientErr: any) {
        toast.error('Excel फाइल डाउनलोड गर्न सकिएन: ' + (clientErr.message || err.message));
      }
    } finally {
      setIsExportingExcel(false);
    }
  };


  // -------------------------------------------------------------
  // 5-STEP WIZARD STATE
  // -------------------------------------------------------------
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Apply Form
  const [applyForm, setApplyForm] = useState({
    vacancyId: '',
    vacancyNo: '',
    postTitle: '',
    baseFee: 500,
    inclusiveGroupFee: 0,
    selectedInclusive: ['खुला'] as string[],
    fullNameNp: '',
    fullNameEn: '',
    dobBs: '२०५८-०२-१५',
    gender: 'पुरुष',
    citizenshipNo: '',
    citizenshipDistrict: 'सिन्धुपाल्चोक',
    contactPhone: '',
    email: '',
    permanentAddress: 'पाँचपोखरी थाङपाल गाउँपालिका, वडा नं ',
    temporaryAddress: '',
    qualificationTitle: '',
    boardUniversity: '',
    passedYearBs: '२०७८',
    divisionGpa: 'प्रथम (First)',
    councilRegNo: '',
    teachingLicenseNo: '',
    experienceYears: 1,
    photoUrl: '',
    signatureUrl: '',
    citizenshipDocUrl: '',
    qualificationDocUrl: '',
    applicationLetterDocUrl: '',
    teachingLicenseDocUrl: '',
    councilDocUrl: '',
    experienceDocUrl: '',
    paymentVoucherNo: '',
    paymentVoucherDocUrl: '',
    agreeTerms: false,
  });

  // Saved Application and Payment State
  const [savedDraftApp, setSavedDraftApp] = useState<Application | null>(null);
  const [selectedGateway, setSelectedGateway] = useState<'FONEPAY' | 'CONNECTIPS' | 'ESEWA' | 'KHALTI' | 'BANK_VOUCHER'>('FONEPAY');
  const [activePaymentTxn, setActivePaymentTxn] = useState<any>(null);
  const [dynamicQrUrl, setDynamicQrUrl] = useState<string>('');
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentTimerSeconds, setPaymentTimerSeconds] = useState(900); // 15 mins

  // File Upload State & Handlers
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // New Vacancy Form
  const [vacancyForm, setVacancyForm] = useState({
    vacancyNo: '',
    title: '',
    serviceGroup: 'प्रशासन / प्राविधिक',
    level: 'सहायक पाँचौं (5th Level)',
    openingsCount: 1,
    employmentType: 'करार सेवा (Contract)',
    applicationFee: 500,
    inclusiveGroupFee: 0,
    minQualification: '',
    publishDateBs: '२०८३-०५-०१',
    deadlineDateBs: '२०८३-०५-२५',
    examDateBs: '',
    examCenter: '',
    status: 'खुला (Active)',
    description: '',
  });

  // Edit Vacancy Form State
  const [editVacancyForm, setEditVacancyForm] = useState({
    id: '',
    vacancyNo: '',
    title: '',
    serviceGroup: 'प्रशासन / प्राविधिक',
    level: 'सहायक पाँचौं (5th Level)',
    openingsCount: 1,
    employmentType: 'करार सेवा (Contract)',
    applicationFee: 500,
    inclusiveGroupFee: 0,
    minQualification: '',
    publishDateBs: '२०८३-०५-०१',
    deadlineDateBs: '२०८३-०५-२५',
    examDateBs: '',
    examCenter: '',
    status: 'खुला (Active)',
    description: '',
  });

  const openEditVacancyModal = (vac: any) => {
    setEditingVacancy(vac);
    setEditVacancyForm({
      id: vac.id,
      vacancyNo: vac.vacancyNo || vac.vacancy_no || '',
      title: vac.title || '',
      serviceGroup: vac.serviceGroup || vac.service_group || 'प्रशासन / प्राविधिक',
      level: vac.level || 'सहायक पाँचौं (5th Level)',
      openingsCount: Number(vac.openingsCount || vac.openings_count || 1),
      employmentType: vac.employmentType || vac.employment_type || 'करार सेवा (Contract)',
      applicationFee: Number(vac.applicationFee || (vac as any).application_fee || 500),
      inclusiveGroupFee: Number(vac.inclusiveGroupFee || (vac as any).inclusive_group_fee || 0),
      minQualification: vac.minQualification || vac.min_qualification || '',
      publishDateBs: vac.publishDateBs || vac.publish_date_bs || '',
      deadlineDateBs: vac.deadlineDateBs || vac.deadline_date_bs || '',
      examDateBs: vac.examDateBs !== undefined && vac.examDateBs !== null ? vac.examDateBs : (vac.exam_date_bs || ''),
      examCenter: vac.examCenter !== undefined && vac.examCenter !== null ? vac.examCenter : (vac.exam_center || ''),
      status: vac.status || 'खुला (Active)',
      description: vac.description || '',
    });
    setShowEditVacancyModal(true);
  };

  // Verify Form
  const [verifyForm, setVerifyForm] = useState({
    status: 'स्वीकृत (Approved)',
    rejectionReason: '',
    admitCardRollNo: '',
    examCenter: '',
    examDateTime: '',
    confirmPayment: true,
  });

  // HRMS Onboarding State
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [onboardingApp, setOnboardingApp] = useState<Application | null>(null);
  const [isOnboardingLoading, setIsOnboardingLoading] = useState(false);
  const [onboardSuccessData, setOnboardSuccessData] = useState<any>(null);

  const { defaultBranchName, findBranchByKeyword, withCurrentOption } = useOfficialBranches();

  const [onboardForm, setOnboardForm] = useState({
    employeeId: '',
    department: '',
    designation: '',
    levelGrade: 'सहायक पाँचौं (Assistant 5th)',
    serviceGroup: 'नेपाल प्रशासन सेवा',
    employmentType: 'करार सेवा (Contract)',
    appointmentDateBs: '२०८१-०८-०१',
    joinDateBs: '२०८१-०८-०१',
    remarks: '',
  });

  const openOnboardModal = (app: Application) => {
    setOnboardingApp(app);
    setOnboardSuccessData(null);
    const postTitle = app.postTitle || app.post_title || 'सहायक पाँचौं';
    const isTechnical = postTitle.includes('इन्जिनियर') || postTitle.includes('अमिन') || postTitle.includes('प्राविधिक');
    
    // Auto-suggest next employee ID format: EMP-2081-XXXX
    const randomDigits = String(Math.floor(1000 + Math.random() * 9000));
    const suggestedEmpId = app.onboardedEmployeeId || app.onboarded_employee_id || `EMP-2081-${randomDigits}`;

    setOnboardForm({
      employeeId: suggestedEmpId,
      department: isTechnical ? findBranchByKeyword(['पूर्वाधार', 'inf']) : defaultBranchName,
      designation: postTitle,
      levelGrade: postTitle.includes('अधिकृत') ? 'अधिकृत छैटौं (Officer 6th)' : 'सहायक पाँचौं (Assistant 5th)',
      serviceGroup: isTechnical ? 'नेपाल इन्जिनियरिङ्ग सेवा' : 'नेपाल प्रशासन सेवा',
      employmentType: 'करार सेवा (Contract)',
      appointmentDateBs: '२०८१-०८-०१',
      joinDateBs: '२०८१-०८-०१',
      remarks: `विज्ञापन नं: ${app.vacancyNo || app.vacancy_no || ''} (आवेदन नं: ${app.applicationNo || app.application_no || ''}) बाट छनोट भई पदस्थापन`,
    });
    setShowOnboardModal(true);
  };

  const handleConfirmOnboard = async () => {
    if (!onboardingApp) return;
    setIsOnboardingLoading(true);
    try {
      const res: any = await api.post(`/recruitment/applications/${onboardingApp.id}/onboard-to-hrms`, onboardForm);
      const data = res.data || res;
      if (data.success) {
        setOnboardSuccessData(data);
        queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
        queryClient.invalidateQueries({ queryKey: ['recruitment-summary'] });
      }
    } catch (err: any) {
      toast.error('HRMS मा दर्ता गर्न सकिएन: ' + (err?.response?.data?.detail || err.message));
    } finally {
      setIsOnboardingLoading(false);
    }
  };

  // Document Upload Handler
const handleFileUpload = async (field: string, e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 15 * 1024 * 1024) {
    toast.error('फाइलको आकार १५ MB भन्दा बढी हुन सक्दैन।');
    return;
  }
  setUploadingField(field);
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res: any = await api.post('/recruitment/upload-document', formData);
    const data = res.data || res;
    if (data && data.url) {
      setApplyForm(prev => ({
        ...prev,
        [field]: data.url
      }));
    }
  } catch (err: any) {
    toast.error('फाइल अपलोड हुन सकेन: ' + (err?.response?.data?.detail || err.message));
  } finally {
    setUploadingField(null);
  }
};

const handleRemoveFile = (field: string) => {
  setApplyForm(prev => ({
    ...prev,
    [field]: ''
  }));
};

const toggleInclusiveCategory = (cat: string) => {
  setApplyForm(prev => {
    const exists = prev.selectedInclusive.includes(cat);
    let updated: string[];
    if (exists) {
      updated = prev.selectedInclusive.filter(c => c !== cat);
      if (updated.length === 0) updated = ['खुला'];
    } else {
      updated = [...prev.selectedInclusive, cat];
    }
    return { ...prev, selectedInclusive: updated };
  });
};

// -------------------------------------------------------------
// REACT QUERY FETCH HOOKS
// -------------------------------------------------------------
// 1. Summary
const { data: summary, refetch: refetchSummary } = useQuery<RecruitmentSummary>({
  queryKey: ['recruitment-summary'],
  queryFn: async () => {
    const res: any = await api.get('/recruitment/summary');
    return res.data || res;
  },
});

// 2. Vacancies
const { data: vacancies = [], isLoading: isVacanciesLoading, refetch: refetchVacancies } = useQuery<Vacancy[]>({
  queryKey: ['recruitment-vacancies'],
  queryFn: async () => {
    const res: any = await api.get('/recruitment/vacancies');
    return res.data || res || [];
  },
});

// Selected active vacancy for application form
const selectedVacancy = useMemo(
  () => vacancies.find(v => v.id === applyForm.vacancyId),
  [vacancies, applyForm.vacancyId]
);
const isTeacherPost = useMemo(
  () => Boolean(
    (selectedVacancy?.level || '').includes('शिक्षक') ||
    (applyForm.postTitle || '').includes('शिक्षक')
  ),
  [selectedVacancy, applyForm.postTitle]
);

// Calculate live application fee (always priorities active vacancy fee if edited)
const calculatedFee = useMemo(() => {
  const base = Number(selectedVacancy?.applicationFee || (selectedVacancy as any)?.application_fee || applyForm.baseFee || 500);
  return base;
}, [selectedVacancy, applyForm.baseFee]);

// Actual payable amount (always prioritizes server payment transaction or saved draft app amount)
const payableAmount = useMemo(() => {
  return Number(
    activePaymentTxn?.amount ??
    savedDraftApp?.paidAmount ??
    (savedDraftApp as any)?.paid_amount ??
    (savedDraftApp as any)?.amount ??
    (selectedVacancy ? calculatedFee : (applyForm.baseFee || 500))
  );
}, [activePaymentTxn, savedDraftApp, selectedVacancy, calculatedFee, applyForm.baseFee]);

// Keep applyForm base fee automatically in sync with the selected vacancy
useEffect(() => {
  if (selectedVacancy) {
    const vFee = Number(selectedVacancy.applicationFee || (selectedVacancy as any).application_fee || 500);
    setApplyForm(prev => {
      if (prev.baseFee !== vFee || prev.inclusiveGroupFee !== 0) {
        return { ...prev, baseFee: vFee, inclusiveGroupFee: 0 };
      }
      return prev;
    });
  }
}, [selectedVacancy]);

// QR Code Generator Effect for NIMB Account 18301400000109 with Official Fonepay EMVCo Standee Payload
useEffect(() => {
  const rawQr = activePaymentTxn?.qr_data || activePaymentTxn?.qrData || activePaymentTxn?.parameters?.qrData;
  // Official Fonepay EMVCo static QR payload extracted from the official NIMB standee PDF:
  // Merchant: GA 1.1 PANCHPOKHARI THANGPAL GA. PA. AANTARIK RAJASHO KHATA, A/C: 18301400000109, TID: 2222440022188201
  const officialFonepayPayload = '0002010102110216122230002218820926400011fonepay.com07162222440022188201110115204939953035245802NP5959GA 1.1 PANCHPOKHARI THANGPAL GA. PA. AANTARIK RAJASHO KHATA6013PANCH POKHARI6211070722810926304df2a';
  const finalQrString = (rawQr && rawQr.startsWith('00020101')) ? rawQr : officialFonepayPayload;

  QRCode.toDataURL(finalQrString, {
    width: 280,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' }
  })
    .then(url => {
      setDynamicQrUrl(url);
    })
    .catch(err => {
      console.error('QR generation error:', err);
    });
}, [activePaymentTxn, savedDraftApp, calculatedFee, wizardStep]);

// Payment Countdown Timer
useEffect(() => {
  let interval: any = null;
  if (wizardStep === 4 && activePaymentTxn && paymentTimerSeconds > 0) {
    interval = setInterval(() => {
      setPaymentTimerSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
  }
  return () => clearInterval(interval);
}, [wizardStep, activePaymentTxn, paymentTimerSeconds]);

// 3. Applications
const { data: applications = [], isLoading: isAppsLoading, refetch: refetchApps } = useQuery<Application[]>({
  queryKey: ['recruitment-applications'],
  queryFn: async () => {
    const res: any = await api.get('/recruitment/applications');
    return res.data || res || [];
  },
});

// 4. Reconciliation
const { data: reconciliation, refetch: refetchRecon } = useQuery<any>({
  queryKey: ['recruitment-reconciliation'],
  queryFn: async () => {
    const res: any = await api.get('/recruitment/admin/reconciliation');
    return res.data || res;
  },
  enabled: !isPublicView
});

// 5. Admin Payments
const { data: adminPayments = [], refetch: refetchPayments } = useQuery<any[]>({
  queryKey: ['recruitment-admin-payments'],
  queryFn: async () => {
    const res: any = await api.get('/recruitment/admin/payments');
    return res.data || res || [];
  },
  enabled: !isPublicView
});

// 6. Audit Logs
const { data: auditLogs = [], refetch: refetchAuditLogs } = useQuery<any[]>({
  queryKey: ['recruitment-audit-logs'],
  queryFn: async () => {
    const res: any = await api.get('/recruitment/admin/audit-logs');
    return res.data || res || [];
  },
  enabled: !isPublicView
});

// -------------------------------------------------------------
// WIZARD STEP NAVIGATION & SUBMISSION
// -------------------------------------------------------------
const handleProceedToStep2 = () => {
  if (!applyForm.vacancyId) {
    toast.error('कृपया विज्ञापन तथा पद छनोट गर्नुहोस्।');
    return;
  }
  setWizardStep(2);
};

const handleProceedToStep3 = () => {
  if (!applyForm.fullNameNp || !applyForm.contactPhone || !applyForm.citizenshipNo) {
    toast.error('कृपया उम्मेदवारको नाम (नेपालीमा), सम्पर्क मोबाइल नम्बर र नागरिकता नम्बर अनिवार्य भर्नुहोस्।');
    return;
  }
  setWizardStep(3);
};

// Submit Draft and proceed to Step 4 (Payment)
const handleProceedToPayment = async () => {
  if (!applyForm.agreeTerms) {
    toast.error('कृपया सर्त तथा स्वघोषणा मन्जुर गर्नुहोस्।');
    return;
  }
  if (!applyForm.photoUrl || !applyForm.signatureUrl || !applyForm.citizenshipDocUrl || !applyForm.qualificationDocUrl) {
    toast.error('कृपया अनिवार्य कागजातहरू (फोटो, दस्तखत, नागरिकता, न्यूनतम योग्यता प्रमाणपत्र) अपलोड गर्नुहोस्।');
    return;
  }

  if (isTeacherPost && !applyForm.teachingLicenseDocUrl) {
    toast.error('शिक्षक पदको लागि अध्यापन अनुमति पत्र (Teaching License) अनिवार्य छ। कृपया अध्यापन अनुमति पत्रको प्रतिलिपि अपलोड गर्नुहोस्।');
    return;
  }

  try {
    const payload = {
      vacancyId: applyForm.vacancyId,
      vacancyNo: applyForm.vacancyNo,
      postTitle: applyForm.postTitle,
      fullNameNp: applyForm.fullNameNp,
      fullNameEn: applyForm.fullNameEn,
      dobBs: applyForm.dobBs,
      gender: applyForm.gender,
      citizenshipNo: applyForm.citizenshipNo,
      citizenshipDistrict: applyForm.citizenshipDistrict,
      contactPhone: applyForm.contactPhone,
      email: applyForm.email,
      permanentAddress: applyForm.permanentAddress,
      temporaryAddress: applyForm.temporaryAddress,
      qualificationTitle: applyForm.qualificationTitle,
      boardUniversity: applyForm.boardUniversity,
      passedYearBs: applyForm.passedYearBs,
      divisionGpa: applyForm.divisionGpa,
      councilRegNo: applyForm.councilRegNo,
      teachingLicenseNo: applyForm.teachingLicenseNo,
      experienceYears: applyForm.experienceYears,
      inclusiveCategories: applyForm.selectedInclusive.join(', '),
      paymentMethod: selectedGateway,
      photoUrl: applyForm.photoUrl,
      signatureUrl: applyForm.signatureUrl,
      citizenshipDocUrl: applyForm.citizenshipDocUrl,
      qualificationDocUrl: applyForm.qualificationDocUrl,
      applicationLetterDocUrl: applyForm.applicationLetterDocUrl,
      teachingLicenseDocUrl: applyForm.teachingLicenseDocUrl,
      councilDocUrl: applyForm.councilDocUrl,
      experienceDocUrl: applyForm.experienceDocUrl,
      paymentVoucherDocUrl: applyForm.paymentVoucherDocUrl,
    };

    const res: any = await api.post('/recruitment/apply-draft', payload);
    const saved = res.data || res;
    setSavedDraftApp(saved);

    // Now immediately initiate payment for default gateway
    await handleInitiatePaymentForApp(saved.applicationNo || saved.application_no, selectedGateway);
    setWizardStep(4);
  } catch (err: any) {
    toast.error('दरखास्त ड्राफ्ट सेभ गर्न सकिएन: ' + (err?.response?.data?.detail || err.message));
  }
};

// Payment Initiation
const handleInitiatePaymentForApp = async (appNo: string, gateway: string) => {
  setIsInitiatingPayment(true);
  try {
    const res: any = await api.post('/recruitment/payment/initiate', {
      applicationNo: appNo,
      gateway: gateway
    });
    const data = res.data || res;
    setActivePaymentTxn(data);
    setPaymentTimerSeconds(900);
  } catch (err: any) {
    toast.error('भुक्तानी प्रारम्भ गर्न सकिएन: ' + (err?.response?.data?.detail || err.message));
  } finally {
    setIsInitiatingPayment(false);
  }
};

// Payment Verification
const handleVerifyPayment = async () => {
  if (!activePaymentTxn?.transaction_uuid && !activePaymentTxn?.transactionUuid) {
    toast.error('कुनै सक्रिय कारोबार फेला परेन।');
    return;
  }
  setIsVerifyingPayment(true);
  const txnId = activePaymentTxn.transaction_uuid || activePaymentTxn.transactionUuid;
  try {
    const res: any = await api.post('/recruitment/payment/verify', {
      transactionUuid: txnId,
      gateway: selectedGateway,
      gatewayRefId: applyForm.paymentVoucherNo ? applyForm.paymentVoucherNo.trim() : undefined,
      voucherDocUrl: applyForm.paymentVoucherDocUrl ? applyForm.paymentVoucherDocUrl.trim() : undefined,
      mockAutoApprove: true
    });
    const data = res.data || res;
    if (data.success) {
      queryClient.invalidateQueries({ queryKey: ['recruitment-summary'] });
      queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });

      // Fetch Official Receipt
      const appNo = data.applicationNo || data.application_no;
      await handleFetchReceipt(appNo);
      setWizardStep(5);
    }
  } catch (err: any) {
    toast.error('भुक्तानी प्रमाणीकरण असफल भयो: ' + (err?.response?.data?.detail || err.message));
  } finally {
    setIsVerifyingPayment(false);
  }
};

// Fetch Official Receipt
const handleFetchReceipt = async (appNo: string) => {
  try {
    const res: any = await api.get(`/recruitment/receipt/${encodeURIComponent(appNo)}`);
    const rcpt: OfficialReceipt = res.data || res;
    setActiveReceipt(rcpt);
    if (rcpt.verificationQr) {
      QRCode.toDataURL(rcpt.verificationQr, { width: 140, margin: 1 }).then(setReceiptQrDataUrl);
    }
    setShowReceiptModal(true);
  } catch (err: any) {
    toast.error('रसिद लोड गर्न सकिएन: ' + (err?.response?.data?.detail || err.message));
  }
};

// Pay Pending / Retry Lookup
const handlePayPendingLookup = async (appNo: string) => {
  try {
    const res: any = await api.post(`/recruitment/payment/retry?applicationNo=${encodeURIComponent(appNo)}`);
    const data = res.data || res;
    if (data.already_paid) {
      await handleFetchReceipt(appNo);
    } else {
      const matchVac = vacancies.find(v => v.vacancyNo === data.vacancy_no || (v as any).vacancy_no === data.vacancy_no);
      setSavedDraftApp({
        ...data,
        applicationNo: data.application_no,
        fullNameNp: data.full_name,
        postTitle: data.post_title,
        vacancyNo: data.vacancy_no,
        paidAmount: data.amount,
      } as any);
      setApplyForm(prev => ({
        ...prev,
        vacancyId: matchVac?.id || prev.vacancyId,
        vacancyNo: data.vacancy_no || prev.vacancyNo,
        postTitle: data.post_title || prev.postTitle,
        baseFee: Number(data.amount || matchVac?.applicationFee || (matchVac as any)?.application_fee || 500),
        inclusiveGroupFee: 0,
        fullNameNp: data.full_name || prev.fullNameNp
      }));
      await handleInitiatePaymentForApp(data.application_no, 'FONEPAY');
      setActiveTab('apply');
      setWizardStep(4);
    }
  } catch (err: any) {
    toast.error('पुनः भुक्तानी प्रक्रिया सुरु गर्न सकिएन: ' + (err?.response?.data?.detail || err.message));
  }
};

// Vacancy Creation Mutation
const createVacancyMutation = useMutation({
  mutationFn: async (data: any) => {
    return await api.post('/recruitment/vacancies', data);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['recruitment-vacancies'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-summary'] });
    setShowAddVacancyModal(false);
    toast.success('नयाँ पदपूर्ति विज्ञापन आह्वान सफलतापूर्वक सम्पन्न भयो!');
  },
  onError: (err: any) => {
    toast.error('विज्ञापन प्रकाशन असफल: ' + (err?.response?.data?.detail || err.message));
  }
});

// Vacancy Update Mutation
const updateVacancyMutation = useMutation({
  mutationFn: async ({ id, data }: { id: string; data: any }) => {
    return await api.put(`/recruitment/vacancies/${encodeURIComponent(id)}`, data);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['recruitment-vacancies'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-summary'] });
    setShowEditVacancyModal(false);
    setEditingVacancy(null);
    toast.success('विज्ञापन विवरण सफलतापूर्वक संशोधन (Update) गरियो!');
  },
  onError: (err: any) => {
    toast.error('विज्ञापन संशोधन असफल भयो: ' + (err?.response?.data?.detail || err.message));
  }
});

// Verify Application Mutation
const verifyMutation = useMutation({
  mutationFn: async ({ appId, payload }: { appId: string; payload: any }) => {
    return await api.put(`/recruitment/applications/${appId}/verify`, payload);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-summary'] });
    setShowVerifyModal(false);
    setSelectedApp(null);
    toast.success('दरखास्त प्रमाणीकरण सफलतापूर्वक सम्पन्न भयो!');
  },
  onError: (err: any) => {
    toast.error('प्रमाणीकरण असफल भयो: ' + (err?.response?.data?.detail || err.message));
  }
});

// Refund Mutation
const refundMutation = useMutation({
  mutationFn: async (payload: any) => {
    return await api.post('/recruitment/admin/refund', payload);
  },
  onSuccess: (res: any) => {
    queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-admin-payments'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-reconciliation'] });
    setShowRefundModal(false);
    toast.success(res.data?.message || 'रकम फिर्ता सफलतापूर्वक दर्ता भयो!');
  },
  onError: (err: any) => {
    toast.error('रकम फिर्ता असफल: ' + (err?.response?.data?.detail || err.message));
  }
});

// Admin Confirm / Verify Payment Action
const handleConfirmPayment = async (appNo: string) => {
  const ok = await confirm({
    title: 'भुक्तानी प्रमाणीकरण पुष्टि',
    message: `दरखास्त नं ${appNo} को दस्तुर रकम बैंक/क्यूआरमा प्राप्त भएको यकिन गरी 'PAID' प्रमाणित गर्न चाहनुहुन्छ?`,
    confirmText: 'प्रमाणित गर्नुहोस्',
    tone: 'primary',
  });
  if (!ok) return;
  try {
    const res: any = await api.post(`/recruitment/applications/${encodeURIComponent(appNo)}/confirm-payment`);
    toast.success(res.message || 'भुक्तानी सफलतापूर्वक प्रमाणित भयो!');
    queryClient.invalidateQueries({ queryKey: ['recruitment-applications'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-summary'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-admin-payments'] });
    queryClient.invalidateQueries({ queryKey: ['recruitment-reconciliation'] });
  } catch (err: any) {
    toast.error('भुक्तानी प्रमाणित गर्न सकिएन: ' + (err?.response?.data?.detail || err.message));
  }
};

// Search Admit Card
const handleSearchAdmitCard = async (e?: React.FormEvent) => {
  if (e) e.preventDefault();
  if (!admitSearchQuery.trim()) {
    setAdmitSearchError('कृपया दरखास्त नं वा नागरिकता/मोबाइल नम्बर प्रविष्ट गर्नुहोस्।');
    return;
  }
  setIsAdmitSearching(true);
  setAdmitSearchError('');
  setAdmitCardResult(null);

  try {
    const res: any = await api.get(`/recruitment/admit-card?phone_or_citizenship=${encodeURIComponent(admitSearchQuery.trim())}`);
    const data = res.data || res;
    setAdmitCardResult(data);
  } catch (err: any) {
    setAdmitSearchError(err?.response?.data?.detail || 'उल्लेखित विवरण अनुसार कुनै दरखास्त फेला परेन। कृपया विवरण रुजु गर्नुहोस्।');
  } finally {
    setIsAdmitSearching(false);
  }
};

// Switch to Apply tab with vacancy pre-selected
const handleApplyToVacancy = (vac: Vacancy) => {
  if (!isVacancyOpen(vac)) {
    toast.error(`माफ गर्नुहोस्, '${vac.title}' को दरखास्त दिने अन्तिम मिति (${vac.deadlineDateBs || vac.deadline_date_bs || ''}) समाप्त भइसकेकोले अनलाइन आवेदन बन्द गरिएको छ।`);
    return;
  }
  setApplyForm(prev => ({
    ...prev,
    vacancyId: vac.id,
    vacancyNo: vac.vacancyNo || vac.vacancy_no || '',
    postTitle: vac.title || '',
    baseFee: Number(vac.applicationFee || (vac as any).application_fee || 500),
    inclusiveGroupFee: 0,
    selectedInclusive: ['खुला']
  }));
  setWizardStep(1);
  setActiveTab('apply');
};

// Filtered Applications for Desk
const filteredApplications = applications.filter(a => {
  const q = searchTerm.toLowerCase();
  const fullName = (a.fullNameNp || a.full_name_np || '').toLowerCase();
  const appNo = (a.applicationNo || a.application_no || '').toLowerCase();
  const phone = a.contactPhone || a.contact_phone || '';
  const post = (a.postTitle || a.post_title || '').toLowerCase();
  const rcpt = (a.receiptNo || a.receipt_no || '').toLowerCase();

  const matchesSearch = !searchTerm || fullName.includes(q) || appNo.includes(q) || phone.includes(q) || post.includes(q) || rcpt.includes(q);

  const matchesStatus =
    statusFilter === 'all' ||
    (statusFilter === 'pending' && a.status.includes('विचाराधीन')) ||
    (statusFilter === 'approved' && a.status.includes('स्वीकृत')) ||
    (statusFilter === 'rejected' && a.status.includes('अस्वीकृत'));

  const matchesPayment =
    paymentFilter === 'all' ||
    (paymentFilter === 'paid' && (a.paymentStatus === 'PAID' || a.payment_status === 'PAID')) ||
    (paymentFilter === 'unpaid' && (a.paymentStatus === 'UNPAID' || a.payment_status === 'UNPAID' || !a.paymentStatus));

  const matchesVacancy =
    selectedVacancyFilter === 'all' ||
    a.vacancyId === selectedVacancyFilter ||
    a.vacancy_id === selectedVacancyFilter ||
    a.vacancyNo === selectedVacancyFilter ||
    a.vacancy_no === selectedVacancyFilter;

  return matchesSearch && matchesStatus && matchesPayment && matchesVacancy;
});

const appPagination = usePagination(filteredApplications, 20, selectedVacancyFilter);

  return (
    <div className="rec-page">
      {/* 1. TOP HERO BANNER (Official Nepal Government Navy Standard) */}
      <div className="gov-hero-banner gov-hero-banner--navy rec-hero-gon">
        <div className="rec-hero-content">
          <div>
            <div className="rec-hero-badge-group">
              <span className="rec-hero-badge">
                <BadgeCheck size={14} color="#fde047" />
                {isPublicView ? 'नागरिक सेवा तथा सार्वजनिक पदपूर्ति पोर्टल' : 'नेपाल सरकार • अनलाइन पदपूर्ति प्रणाली'}
              </span>
              <span className="rec-hero-badge rec-hero-badge-year">
                आ.व. {dynamicActiveFiscalYear}
              </span>
            </div>
            <h1 className="rec-hero-title">
              <img
                src="/e-recruit-emblem.svg"
                alt="अनलाइन दरखास्त तथा पदपूर्ति पोर्टल"
                style={{
                  width: '46px',
                  height: '46px',
                  objectFit: 'contain',
                  flexShrink: 0,
                  borderRadius: '50%',
                  background: '#ffffff',
                  padding: '2px',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.22)',
                }}
              />
              <span>
                {isPublicView
                  ? `${dynamicPalikaName} — खुला अनलाइन दरखास्त तथा पदपूर्ति पोर्टल`
                  : 'अनलाइन दरखास्त तथा कर्मचारी पदपूर्ति व्यवस्थापन'}
              </span>
            </h1>
            <p className="rec-hero-desc">
              {isPublicView
                ? 'खुला विज्ञापन तथा पदहरू हेर्नुहोस्, ५-चरणको अनलाइन आवेदन फारम भर्नुहोस् र डिजिटल रसिद तथा प्रवेशपत्र प्राप्त गर्नुहोस्।'
                : `${dynamicPalikaName} — विज्ञापन प्रकाशन, डिजिटल राजस्व रुजु, दरखास्त छनोट, सेवा करार तथा प्रवेशपत्र व्यवस्थापन।`}
            </p>
          </div>

          {/* Quick Action Buttons (Deduplicated Single Action Bar) */}
          {isPublicView ? (
            <div className="rec-hero-actions">
              <a
                href="/HOW_TO_APPLY.html"
                target="_blank"
                rel="noopener noreferrer"
                className="rec-btn rec-btn-hero-guide"
              >
                <BadgeCheck size={16} />
                <span>दरखास्त कसरी दिने ? (सचित्र गाइड)</span>
              </a>
            </div>
          ) : (
            <div className="rec-hero-actions">
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={isExportingExcel}
                className="rec-btn rec-btn-success"
                title="सम्पूर्ण दरखास्त तथा पदपूर्ति विवरण Excel मा डाउनलोड गर्नुहोस्"
              >
                {isExportingExcel ? <Loader2 size={15} className="animate-spin" /> : <FileSpreadsheet size={15} />}
                <span>{isExportingExcel ? 'तयार हुँदैछ...' : 'Excel रिपोर्ट'}</span>
              </button>
              <a
                href="/recruitment"
                target="_blank"
                rel="noopener noreferrer"
                className="rec-btn rec-btn-hero-login"
              >
                <Globe size={15} />
                <span>सार्वजनिक पोर्टल</span>
              </a>
              <button onClick={() => setShowAddVacancyModal(true)} className="rec-btn rec-btn-primary">
                <Plus size={15} />
                नयाँ विज्ञापन आह्वान
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Real-time Summary KPI Strip - Official Nepal Gov Light Metric Cards */}
      {!isPublicView && (
        <div className="gov-hero-metrics rec-kpi-strip">
          <div className="gov-hero-metric">
            <div className="gov-hero-metric__val">
              {summary?.total_vacancies ?? vacancies.length}
            </div>
            <div className="gov-hero-metric__label">
              कुल विज्ञापन (खुला: {vacancies.filter(isVacancyOpen).length} पद)
            </div>
          </div>

          <div className="gov-hero-metric gov-hero-metric--amber">
            <div className="gov-hero-metric__val">
              {summary?.total_applications ?? applications.length}
            </div>
            <div className="gov-hero-metric__label">कुल दरखास्त दर्ता</div>
          </div>

          <div className="gov-hero-metric gov-hero-metric--green">
            <div className="gov-hero-metric__val">
              {summary?.paid_applications ?? 0}
            </div>
            <div className="gov-hero-metric__label">शुल्क भुक्तानी सम्पन्न</div>
          </div>

          <div className="gov-hero-metric">
            <div className="gov-hero-metric__val">
              रु. {Number(summary?.total_revenue || 0).toLocaleString('ne-NP')}
            </div>
            <div className="gov-hero-metric__label">
              राजस्व १४२२९{Number(summary?.pending_revenue || 0) > 0 ? ` (रोक्का: रु. ${Number(summary?.pending_revenue).toLocaleString('ne-NP')})` : ''}
            </div>
          </div>

          <div className="gov-hero-metric gov-hero-metric--crimson">
            <div className="gov-hero-metric__val">
              {summary?.approved_applications ?? applications.filter(a => a.status.includes('स्वीकृत')).length}
            </div>
            <div className="gov-hero-metric__label">प्रवेशपत्र जारी (स्वीकृत)</div>
          </div>
        </div>
      )}

      {/* 2. OFFICIAL NEPAL GOV NAVIGATION TABS */}
      {!isPublicView ? (
        /* ADMIN BALANCED 3x2 TABS (6 CARDS TOTAL — NO ORPHAN ROW) */
        <div className="gov-tab-dock gov-tab-dock--3" role="tablist" aria-label="पदपूर्ति व्यवस्थापन खण्डहरू">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'vacancies'}
            onClick={() => setActiveTab('vacancies')}
            className={`gov-tab-btn${activeTab === 'vacancies' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><Briefcase size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">खुला विज्ञापन तथा पदहरू</span>
              <span className="gov-tab-sub">{vacancies.filter(isVacancyOpen).length} पदहरूमा दरखास्त खुला</span>
            </span>
            <span className="gov-tab-badge">{vacancies.length} पद</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'applications'}
            onClick={() => setActiveTab('applications')}
            className={`gov-tab-btn${activeTab === 'applications' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><UserCheck size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">दरखास्त रुजु तथा पदपूर्ति</span>
              <span className="gov-tab-sub">छानबिन, स्वीकृत तथा HRMS दर्ता</span>
            </span>
            <span className="gov-tab-badge">{applications.length} उम्मेदवार</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'selection'}
            onClick={() => setActiveTab('selection')}
            className={`gov-tab-btn${activeTab === 'selection' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><FileSignature size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">छनौट निर्णय र सेवा करार</span>
              <span className="gov-tab-sub">योग्यताक्रम, वैकल्पिक र करार पत्र</span>
            </span>
            <span className="gov-tab-badge">निर्णय / करार</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'finance'}
            onClick={() => setActiveTab('finance')}
            className={`gov-tab-btn${activeTab === 'finance' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><Landmark size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">वित्तीय तथा राजस्व मेलमिलाप</span>
              <span className="gov-tab-sub">Fonepay QR, eSewa, ConnectIPS</span>
            </span>
            <span className="gov-tab-badge">राजस्व</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'admitCard'}
            onClick={() => setActiveTab('admitCard')}
            className={`gov-tab-btn${activeTab === 'admitCard' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><QrCode size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">प्रवेशपत्र तथा आवेदन स्थिति</span>
              <span className="gov-tab-sub">रसिद, प्रवेशपत्र र बाँकी शुल्क रुजु</span>
            </span>
            <span className="gov-tab-badge">Admit Card</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            onClick={() => setActiveTab('audit')}
            className={`gov-tab-btn${activeTab === 'audit' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><History size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">सुरक्षा तथा अडिट लग</span>
              <span className="gov-tab-sub">कारोबार तथा कर्मचारी कार्य लग</span>
            </span>
            <span className="gov-tab-badge">Audit</span>
          </button>
        </div>
      ) : (
        /* CITIZEN PUBLIC 2x2 OFFICIAL TABS */
        <div className="gov-tab-dock gov-tab-dock--2" role="tablist" aria-label="सार्वजनिक दरखास्त पोर्टल खण्डहरू">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'vacancies'}
            onClick={() => setActiveTab('vacancies')}
            className={`gov-tab-btn${activeTab === 'vacancies' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><Briefcase size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">खुला विज्ञापन तथा पदहरू</span>
              <span className="gov-tab-sub">{vacancies.filter(isVacancyOpen).length} पदहरूमा दरखास्त आह्वान</span>
            </span>
            <span className="gov-tab-badge">{vacancies.length} पद</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'apply'}
            onClick={() => {
              setWizardStep(1);
              setActiveTab('apply');
            }}
            className={`gov-tab-btn${activeTab === 'apply' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><FileText size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">अनलाइन दरखास्त फारम</span>
              <span className="gov-tab-sub">५-चरणको डिजिटल आवेदन र भुक्तानी</span>
            </span>
            <span className="gov-tab-badge">Apply Now</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'admitCard'}
            onClick={() => setActiveTab('admitCard')}
            className={`gov-tab-btn${activeTab === 'admitCard' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><QrCode size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">प्रवेशपत्र तथा आवेदन स्थिति</span>
              <span className="gov-tab-sub">रसिद, प्रवेशपत्र र बाँकी शुल्क भुक्तानी</span>
            </span>
            <span className="gov-tab-badge">Admit Card</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'results'}
            onClick={() => setActiveTab('results')}
            className={`gov-tab-btn${activeTab === 'results' ? ' active' : ''}`}
          >
            <span className="gov-tab-icon"><Award size={18} /></span>
            <span className="gov-tab-text">
              <span className="gov-tab-title">अन्तिम नतिजा तथा छनौट निर्णय</span>
              <span className="gov-tab-sub">मुख्य र वैकल्पिक उम्मेदवार सूची</span>
            </span>
            <span className="gov-tab-badge">{publicResultsList.length} नतिजा</span>
          </button>
        </div>
      )}

    {/* ============================================================== */}
    {/* 3. TAB 1: VACANCIES (खुला विज्ञापन तथा पदहरू) */}
    {/* ============================================================== */}
    {activeTab === 'vacancies' && (
      <div>
        <div className="rec-toolbar">
          <div className="rec-toolbar-group">
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>विज्ञापन अवस्था:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rec-select"
            >
              <option value="all">सबै विज्ञापनहरू (All)</option>
              <option value="खुला (Active)">सक्रिय/खुला (Active)</option>
              <option value="म्याद सकिएको (Closed)">म्याद सकिएको (Closed)</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#64748b' }}>
              <Landmark size={15} color="#0284c7" />
              <span>डिजिटल भुक्तानी: Fonepay QR, ConnectIPS, eSewa, Khalti स्वीकृत</span>
            </div>
          </div>
        </div>

        <div className="rec-vacancies-grid">
          {vacancies
            .filter((v) => {
              const open = isVacancyOpen(v);
              if (statusFilter === 'all') return true;
              if (statusFilter.includes('खुला')) return open;
              return !open;
            })
            .map((vac) => {
              const isDeadlinePassed = isBsDateExpired(vac.deadlineDateBs || vac.deadline_date_bs);
              const isActive = isVacancyOpen(vac);
              const displayStatus = isDeadlinePassed && (vac.status || '').includes('खुला')
                ? 'म्याद सकिएको (Closed)'
                : vac.status;
              const openings = vac.openingsCount || vac.openings_count || 1;
              const fee = vac.applicationFee || vac.application_fee || 500;
              const incFee = vac.inclusiveGroupFee || (vac as any).inclusive_group_fee || 200;

              return (
                <div key={vac.id} className="rec-vacancy-card">
                  <div className="rec-vacancy-card-body">
                    <div className="rec-vacancy-header">
                      <span className="rec-vacancy-no">
                        विज्ञापन नं: {vac.vacancyNo || vac.vacancy_no}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span className={isActive ? 'rec-badge-active' : 'rec-badge-closed'}>
                          <span className="rec-pulse-dot" />
                          {displayStatus}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="rec-vacancy-title">{vac.title}</h3>
                      <div className="rec-vacancy-meta" style={{ marginTop: '0.45rem' }}>
                        <span className="rec-meta-pill rec-meta-group">
                          {vac.serviceGroup || vac.service_group}
                        </span>
                        <span className="rec-meta-pill rec-meta-level">
                          {vac.level}
                        </span>
                        <span className="rec-meta-pill rec-meta-type">
                          {vac.employmentType || vac.employment_type}
                        </span>
                      </div>
                    </div>

                    <div className="rec-vacancy-matrix">
                      <div className="rec-matrix-item">
                        <span className="rec-matrix-label">माग पद संख्या:</span>
                        <span className="rec-matrix-val rec-val-highlight">{openings} जना</span>
                      </div>
                      <div className="rec-matrix-item">
                        <span className="rec-matrix-label">आधार दरखास्त शुल्क:</span>
                        <span className="rec-matrix-val">रु. {fee} /-</span>
                      </div>
                      <div className="rec-matrix-item">
                        <span className="rec-matrix-label">अन्तिम मिति:</span>
                        <span className="rec-matrix-val rec-val-deadline">{vac.deadlineDateBs || vac.deadline_date_bs}</span>
                      </div>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '0.25rem' }}>
                        न्यूनतम योग्यता:
                      </span>
                      <div className="rec-qual-box">
                        {vac.minQualification || vac.min_qualification}
                      </div>
                    </div>

                    {(vac.examDateBs || vac.exam_date_bs) && (
                      <div className="rec-exam-alert">
                        <Clock size={15} />
                        <span>परीक्षा मिति: {vac.examDateBs || vac.exam_date_bs}</span>
                      </div>
                    )}
                  </div>

                  <div className="rec-vacancy-card-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => {
                          toast(`विज्ञापन नं: ${vac.vacancyNo || vac.vacancy_no}\nपद: ${vac.title}\nविवरण: ${vac.description || 'कुनै थप विवरण छैन।'}`, { duration: 6000 });
                        }}
                        className="rec-btn rec-btn-outline"
                        style={{ color: '#334155', background: '#e2e8f0', borderColor: '#cbd5e1', fontSize: '0.78rem', padding: '0.4rem 0.75rem' }}
                      >
                        <Eye size={14} /> विवरण
                      </button>

                      <button
                        onClick={() => {
                          setSelectedNoticeVacancy(vac);
                          setShowExamNoticeModal(true);
                        }}
                        className="rec-btn rec-btn-outline"
                        style={{ color: '#1e3a8a', background: '#eff6ff', borderColor: '#bfdbfe', fontSize: '0.78rem', padding: '0.4rem 0.75rem', fontWeight: 700 }}
                        title="केन्द्रीकृत लेटरहेडमा आधिकारिक परीक्षा सूचना हेर्नुहोस् र प्रिन्ट गर्नुहोस्"
                      >
                        <FileText size={14} /> परीक्षा सूचना
                      </button>

                      <button
                        onClick={() => {
                          setSelectedAttendanceVacancy(vac);
                          setShowAttendanceSheetModal(true);
                        }}
                        className="rec-btn rec-btn-outline"
                        style={{ color: '#065f46', background: '#ecfdf5', borderColor: '#a7f3d0', fontSize: '0.78rem', padding: '0.4rem 0.75rem', fontWeight: 700 }}
                        title="परीक्षा हल उम्मेदवार हाजिरी तथा रुजु फारम हेर्नुहोस् र प्रिन्ट गर्नुहोस्"
                      >
                        <Users size={14} /> हाजिरी फारम
                      </button>

                      {!isPublicView && (
                        <button
                          onClick={() => openEditVacancyModal(vac)}
                          className="rec-btn"
                          style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            border: '1px solid #fde68a',
                            fontSize: '0.78rem',
                            padding: '0.4rem 0.75rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            borderRadius: '6px',
                            cursor: 'pointer'
                          }}
                          title="विज्ञापन संशोधन / सम्पादन गर्नुहोस्"
                        >
                          <Pencil size={13} /> संशोधन (Edit)
                        </button>
                      )}
                    </div>

                    {isActive ? (
                      <button
                        onClick={() => handleApplyToVacancy(vac)}
                        className="rec-btn rec-btn-primary"
                        style={{ fontSize: '0.78rem', padding: '0.45rem 0.9rem' }}
                      >
                        अनलाइन दरखास्त भर्नुहोस्
                        <ArrowRight size={14} />
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 600, fontStyle: 'italic' }}>
                        म्याद सकिएको
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    )}

    {/* ============================================================== */}
    {/* 4C. PUBLIC TAB: FINAL SELECTION RESULTS & ALTERNATE LIST       */}
    {/* ============================================================== */}
    {activeTab === 'results' && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>नतिजा लोड हुँदैछ...</div>}>
        <PublicResultsTab
        fiscalYear={dynamicActiveFiscalYear}
        letterhead={{
          palikaName: dynamicPalikaName,
          palikaNameEn: dynamicPalikaNameEn,
          localGovType: dynamicLocalGovType,
          officeTitle: dynamicOfficeTitle,
          location: dynamicAddress,
          provinceCountry: dynamicProvinceCountry,
          establishedYear: dynamicEstablishedYear,
          activeFiscalYear: dynamicActiveFiscalYear,
          slogan: dynamicSlogan,
          website: dynamicWebsite,
          email: dynamicEmail,
          phone: dynamicPhone,
          logoUrl: dynamicPalikaLogo,
          emblemUrl: dynamicEmblemUrl,
          dateBs: getDynamicDocDates().dateBs,
          dateAd: getDynamicDocDates().dateAd,
        }}
        />
      </Suspense>
    )}

    {/* ============================================================== */}
    {/* 4B. TAB: SELECTION DECISION, ALTERNATE LIST & SERVICE CONTRACT */}
    {/* ============================================================== */}
    {activeTab === 'selection' && !isPublicView && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>छनोट तथा करार मोड्युल लोड हुँदैछ...</div>}>
        <SelectionAndContractTab
        vacancies={vacancies}
        fiscalYear={dynamicActiveFiscalYear}
        letterhead={{
          palikaName: dynamicPalikaName,
          palikaNameEn: dynamicPalikaNameEn,
          localGovType: dynamicLocalGovType,
          officeTitle: dynamicOfficeTitle,
          location: dynamicAddress,
          provinceCountry: dynamicProvinceCountry,
          establishedYear: dynamicEstablishedYear,
          activeFiscalYear: dynamicActiveFiscalYear,
          slogan: dynamicSlogan,
          website: dynamicWebsite,
          email: dynamicEmail,
          phone: dynamicPhone,
          logoUrl: dynamicPalikaLogo,
          emblemUrl: dynamicEmblemUrl,
          dateBs: getDynamicDocDates().dateBs,
          dateAd: getDynamicDocDates().dateAd,
        }}
        onOpenOnboard={(app) => openOnboardModal(app)}
        onOpenRemoveHrms={(app) => setRemoveHrmsApp(app)}
        onOpenContract={(app) => setServiceContractApp(app)}
        onOpenAppointment={(app) => {
          setSelectedAppointmentApp(app);
          setShowAppointmentModal(true);
        }}
        />
      </Suspense>
    )}

    {/* 4. TAB 2: APPLICATIONS REVIEW (दरखास्त रुजु तथा पदपूर्ति डेस्क) */}
    {activeTab === 'applications' && !isPublicView && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        <ApplicationsReviewTab
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          paymentFilter={paymentFilter}
          setPaymentFilter={setPaymentFilter}
          refetchApps={refetchApps}
          refetchSummary={refetchSummary}
          handleExportExcel={handleExportExcel}
          isExportingExcel={isExportingExcel}
          filteredApplications={filteredApplications}
          isAppsLoading={isAppsLoading}
          appPagination={appPagination}
          vacancies={vacancies}
          handleConfirmPayment={handleConfirmPayment}
          handleFetchReceipt={handleFetchReceipt}
          setSelectedApp={setSelectedApp}
          setShowDetailModal={setShowDetailModal}
          setVerifyForm={setVerifyForm}
          setShowVerifyModal={setShowVerifyModal}
          setSelectedApprovalApp={setSelectedApprovalApp}
          setShowApprovalLetterModal={setShowApprovalLetterModal}
          setRemoveHrmsApp={setRemoveHrmsApp}
          setServiceContractApp={setServiceContractApp}
          setSelectedAppointmentApp={setSelectedAppointmentApp}
          setShowAppointmentModal={setShowAppointmentModal}
          openOnboardModal={openOnboardModal}
        />
      </Suspense>
    )}

    {/* 5. TAB 3: FINANCE & RECONCILIATION DESK (ADMIN ONLY) */}
    {activeTab === 'finance' && !isPublicView && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        <FinanceReconciliationTab
          reconciliation={reconciliation}
          adminPayments={adminPayments}
          refetchPayments={refetchPayments}
          refetchRecon={refetchRecon}
          handleConfirmPayment={handleConfirmPayment}
          setRefundForm={setRefundForm}
          setShowRefundModal={setShowRefundModal}
          appPagination={appPagination}
        />
      </Suspense>
    )}

    {/* 6. TAB 4: SECURITY AUDIT LOGS (ADMIN ONLY) */}
    {activeTab === 'audit' && !isPublicView && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        <AuditTrailTab auditLogs={auditLogs} refetchAuditLogs={refetchAuditLogs} />
      </Suspense>
    )}

    {/* 7. TAB 5: 5-STEP ONLINE APPLY WIZARD (नागरिक खुला दरखास्त) */}
    {activeTab === 'apply' && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        {!isPublicView && (
          <div style={{ marginBottom: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#19478C' }}>
              अनलाइन दरखास्त दर्ता फारम (कार्यालय सहायता / पूर्वावलोकन मोड)
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('vacancies')}
              className="rec-btn rec-btn-outline"
              style={{ color: '#19478C', borderColor: '#bfdbfe', background: '#eff6ff', fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
            >
              विज्ञापन सूचीमा फर्कनुहोस्
            </button>
          </div>
        )}
        <ApplyWizardTab
          wizardStep={wizardStep}
          setWizardStep={setWizardStep}
          applyForm={applyForm}
          setApplyForm={setApplyForm}
          vacancies={vacancies}
          toggleInclusiveCategory={toggleInclusiveCategory}
          calculatedFee={calculatedFee}
          isTeacherPost={isTeacherPost}
          handleProceedToStep2={handleProceedToStep2}
          handleProceedToStep3={handleProceedToStep3}
          handleProceedToPayment={handleProceedToPayment}
          handleFileUpload={handleFileUpload}
          handleRemoveFile={handleRemoveFile}
          savedDraftApp={savedDraftApp}
          selectedGateway={selectedGateway}
          setSelectedGateway={setSelectedGateway}
          handleInitiatePaymentForApp={handleInitiatePaymentForApp}
          payableAmount={payableAmount}
          setShowStandeeModal={setShowStandeeModal}
          handleVerifyPayment={handleVerifyPayment}
          isVerifyingPayment={isVerifyingPayment}
          activePaymentTxn={activePaymentTxn}
          activeReceipt={activeReceipt}
          setShowReceiptModal={setShowReceiptModal}
          setActiveTab={setActiveTab}
          setAdmitSearchQuery={setAdmitSearchQuery}
          handleSearchAdmitCard={handleSearchAdmitCard}
        />
      </Suspense>
    )}

    {/* 8. TAB 6: DIGITAL ADMIT CARD & PAY PENDING (प्रवेशपत्र तथा स्थिति) */}
    {activeTab === 'admitCard' && (
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
        <AdmitCardTab
          admitSearchQuery={admitSearchQuery}
          setAdmitSearchQuery={setAdmitSearchQuery}
          isAdmitSearching={isAdmitSearching}
          admitSearchError={admitSearchError}
          admitCardResult={admitCardResult}
          handleSearchAdmitCard={handleSearchAdmitCard}
          handlePayPendingLookup={handlePayPendingLookup}
          handleFetchReceipt={handleFetchReceipt}
          setShowAdmitCardPreviewModal={setShowAdmitCardPreviewModal}
          refetchApps={refetchApps}
          dynamicPalikaName={dynamicPalikaName}
          dynamicPalikaNameEn={dynamicPalikaNameEn}
          dynamicLocalGovType={dynamicLocalGovType}
          dynamicOfficeTitle={dynamicOfficeTitle}
          dynamicAddress={dynamicAddress}
          dynamicProvinceCountry={dynamicProvinceCountry}
          dynamicEstablishedYear={dynamicEstablishedYear}
          dynamicActiveFiscalYear={dynamicActiveFiscalYear}
          dynamicSlogan={dynamicSlogan}
          dynamicWebsite={dynamicWebsite}
          dynamicEmail={dynamicEmail}
          dynamicPhone={dynamicPhone}
          dynamicPalikaLogo={dynamicPalikaLogo}
          dynamicEmblemUrl={dynamicEmblemUrl}
        />
      </Suspense>
    )}

            {(showReceiptModal || showRefundModal || showAddVacancyModal || showEditVacancyModal || showVerifyModal || showDetailModal || showOnboardModal) && (
              <Suspense fallback={null}>
                <RecruitmentAdminModals
                  dynamicPalikaName={dynamicPalikaName}
                  dynamicPalikaLogo={dynamicPalikaLogo}
                  dynamicEmblemUrl={dynamicEmblemUrl}
                  dynamicProvinceCountry={dynamicProvinceCountry}
                  dynamicOfficeTitle={dynamicOfficeTitle}
                  dynamicAddress={dynamicAddress}
                  showReceiptModal={showReceiptModal}
                  setShowReceiptModal={setShowReceiptModal}
                  activeReceipt={activeReceipt}
                  receiptQrDataUrl={receiptQrDataUrl}
                  showRefundModal={showRefundModal}
                  setShowRefundModal={setShowRefundModal}
                  refundForm={refundForm}
                  setRefundForm={setRefundForm}
                  refundMutation={refundMutation}
                  showAddVacancyModal={showAddVacancyModal}
                  setShowAddVacancyModal={setShowAddVacancyModal}
                  vacancyForm={vacancyForm}
                  setVacancyForm={setVacancyForm}
                  createVacancyMutation={createVacancyMutation}
                  showEditVacancyModal={showEditVacancyModal}
                  setShowEditVacancyModal={setShowEditVacancyModal}
                  editingVacancy={editingVacancy}
                  setEditingVacancy={setEditingVacancy}
                  editVacancyForm={editVacancyForm}
                  setEditVacancyForm={setEditVacancyForm}
                  updateVacancyMutation={updateVacancyMutation}
                  showVerifyModal={showVerifyModal}
                  setShowVerifyModal={setShowVerifyModal}
                  showDetailModal={showDetailModal}
                  setShowDetailModal={setShowDetailModal}
                  selectedApp={selectedApp}
                  setSelectedApp={setSelectedApp}
                  verifyForm={verifyForm}
                  setVerifyForm={setVerifyForm}
                  verifyMutation={verifyMutation}
                  getAppDocuments={getAppDocuments}
                  isZipping={isZipping}
                  downloadingDocKey={downloadingDocKey}
                  handleDownloadAllDocsAsZip={handleDownloadAllDocsAsZip}
                  handleDownloadSingleDoc={handleDownloadSingleDoc}
                  setPreviewDoc={setPreviewDoc}
                  openOnboardModal={openOnboardModal}
                  showOnboardModal={showOnboardModal}
                  setShowOnboardModal={setShowOnboardModal}
                  onboardingApp={onboardingApp}
                  setOnboardingApp={setOnboardingApp}
                  onboardSuccessData={onboardSuccessData}
                  setOnboardSuccessData={setOnboardSuccessData}
                  onboardForm={onboardForm}
                  setOnboardForm={setOnboardForm}
                  isOnboardingLoading={isOnboardingLoading}
                  handleConfirmOnboard={handleConfirmOnboard}
                  withCurrentOption={withCurrentOption}
                  navigate={navigate}
                />
              </Suspense>
            )}

            {(showAdmitCardPreviewModal || showApprovalLetterModal || showExamNoticeModal || showAppointmentModal || showAttendanceSheetModal || Boolean(previewDoc) || showStandeeModal) && (
              <Suspense fallback={null}>
                <RecruitmentPrintModals
                  vacancies={vacancies}
                  applications={applications}
                  defaultBranchName={defaultBranchName}
                  dynamicPalikaName={dynamicPalikaName}
                  dynamicPalikaNameEn={dynamicPalikaNameEn}
                  dynamicLocalGovType={dynamicLocalGovType}
                  dynamicOfficeTitle={dynamicOfficeTitle}
                  dynamicAddress={dynamicAddress}
                  dynamicProvinceCountry={dynamicProvinceCountry}
                  dynamicEstablishedYear={dynamicEstablishedYear}
                  dynamicActiveFiscalYear={dynamicActiveFiscalYear}
                  dynamicSlogan={dynamicSlogan}
                  dynamicWebsite={dynamicWebsite}
                  dynamicEmail={dynamicEmail}
                  dynamicPhone={dynamicPhone}
                  dynamicPalikaLogo={dynamicPalikaLogo}
                  dynamicEmblemUrl={dynamicEmblemUrl}
                  showAdmitCardPreviewModal={showAdmitCardPreviewModal}
                  onCloseAdmitCard={() => setShowAdmitCardPreviewModal(false)}
                  admitCardResult={admitCardResult}
                  showApprovalLetterModal={showApprovalLetterModal}
                  onCloseApprovalLetter={() => setShowApprovalLetterModal(false)}
                  selectedApprovalApp={selectedApprovalApp}
                  showExamNoticeModal={showExamNoticeModal}
                  onCloseExamNotice={() => setShowExamNoticeModal(false)}
                  selectedNoticeVacancy={selectedNoticeVacancy}
                  showAppointmentModal={showAppointmentModal}
                  onCloseAppointment={() => setShowAppointmentModal(false)}
                  selectedAppointmentApp={selectedAppointmentApp}
                  showAttendanceSheetModal={showAttendanceSheetModal}
                  onCloseAttendanceSheet={() => setShowAttendanceSheetModal(false)}
                  selectedAttendanceVacancy={selectedAttendanceVacancy}
                  previewDoc={previewDoc}
                  onClosePreviewDoc={() => setPreviewDoc(null)}
                  showStandeeModal={showStandeeModal}
                  onCloseStandee={() => setShowStandeeModal(false)}
                />
              </Suspense>
            )}
            {/* Undo / Remove HRMS Onboarding Modal */}
            {removeHrmsApp && (
              <Suspense fallback={null}>
                <RemoveFromHrmsModal
                  application={removeHrmsApp}
                  onClose={() => setRemoveHrmsApp(null)}
                  onSuccess={(msg) => toast.success(msg)}
                />
              </Suspense>
            )}

            {/* Service Contract Agreement Modal (सेवा करार सम्झौता पत्र) */}
            {serviceContractApp && (
              <Suspense fallback={null}>
                <ServiceContractModal
                  application={serviceContractApp}
                  fiscalYear={dynamicActiveFiscalYear}
                  letterhead={{
                    palikaName: dynamicPalikaName,
                    palikaNameEn: dynamicPalikaNameEn,
                    localGovType: dynamicLocalGovType,
                    officeTitle: dynamicOfficeTitle,
                    location: dynamicAddress,
                    provinceCountry: dynamicProvinceCountry,
                    establishedYear: dynamicEstablishedYear,
                    activeFiscalYear: dynamicActiveFiscalYear,
                    slogan: dynamicSlogan,
                    website: dynamicWebsite,
                    email: dynamicEmail,
                    phone: dynamicPhone,
                    logoUrl: dynamicPalikaLogo,
                    emblemUrl: dynamicEmblemUrl,
                    dateBs: getDynamicDocDates().dateBs,
                    dateAd: getDynamicDocDates().dateAd,
                  }}
                  onClose={() => setServiceContractApp(null)}
                  onSaved={(msg) => toast.success(msg)}
                />
              </Suspense>
            )}
            {confirmModal}
          </div>
        );
};

        export default RecruitmentPage;

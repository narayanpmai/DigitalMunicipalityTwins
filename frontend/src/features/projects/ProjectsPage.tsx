import React, { useState, useMemo, lazy, Suspense } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '../../api/projects';
import type { Project, ProjectDocument } from '../../api/projects';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useTenant } from '../../context/TenantContext';
import { useAuth } from '../../context/AuthContext';
import { useWardScope } from '../../utils/wardScope';
import {
  FolderGit2,
  CheckCircle2,
  Coins,
  CheckSquare,
  Plus,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  ArrowRightLeft,
  TrendingUp,
  AlertCircle,
  Users,
  Award,
  Eye,
  Calculator,
  Map,
  BarChart3,
  FolderOpen,
  Smartphone,
} from 'lucide-react';
import { APPROVAL_PIPELINE_STAGES, toNepaliNum } from './projectApprovalConstants';

const ProjectApprovalModal = lazy(() =>
  import('./components/ProjectApprovalModal').then((m) => ({ default: m.ProjectApprovalModal })),
);
const ProjectsReportListTab = lazy(() =>
  import('./components/ProjectsReportListTab').then((m) => ({ default: m.ProjectsReportListTab })),
);
const ProjectsSecondaryTabs = lazy(() =>
  import('./components/ProjectsSecondaryTabs').then((m) => ({ default: m.ProjectsSecondaryTabs })),
);
import type { BudgetSubHeadItem, TimeExtensionRecord } from '../../types/sectoral';

const ProjectAgreementModal = lazy(() =>
  import('./components/ProjectAgreementModal').then((m) => ({ default: m.ProjectAgreementModal })),
);
const ProjectAgreementPrintModal = lazy(() =>
  import('./components/ProjectAgreementPrintModal').then((m) => ({ default: m.ProjectAgreementPrintModal })),
);
const BudgetVirementModal = lazy(() =>
  import('./components/BudgetVirementModal').then((m) => ({ default: m.BudgetVirementModal })),
);
const ProjectExcelImportModal = lazy(() =>
  import('./components/ProjectExcelImportModal').then((m) => ({ default: m.ProjectExcelImportModal })),
);
const OfficialLettersGeneratorModal = lazy(() =>
  import('./components/OfficialLettersGeneratorModal').then((m) => ({ default: m.OfficialLettersGeneratorModal })),
);
const ConsumerCommitteeModal = lazy(() =>
  import('./components/ConsumerCommitteeModal').then((m) => ({ default: m.ConsumerCommitteeModal })),
);
const MeasurementBookInstallmentModal = lazy(() =>
  import('./components/MeasurementBookInstallmentModal').then((m) => ({ default: m.MeasurementBookInstallmentModal })),
);
const MonitoringSocialAuditModal = lazy(() =>
  import('./components/MonitoringSocialAuditModal').then((m) => ({ default: m.MonitoringSocialAuditModal })),
);
const ProjectFarfarakModal = lazy(() =>
  import('./components/ProjectFarfarakModal').then((m) => ({ default: m.ProjectFarfarakModal })),
);
const ProjectDocumentsModal = lazy(() =>
  import('./components/ProjectDocumentsModal').then((m) => ({ default: m.ProjectDocumentsModal })),
);
const ProjectHoardingBoardModal = lazy(() =>
  import('./components/ProjectHoardingBoardModal').then((m) => ({ default: m.ProjectHoardingBoardModal })),
);
const ProjectTimeExtensionModal = lazy(() =>
  import('./components/ProjectTimeExtensionModal').then((m) => ({ default: m.ProjectTimeExtensionModal })),
);
const ProjectSutraAuditExportModal = lazy(() =>
  import('./components/ProjectSutraAuditExportModal').then((m) => ({ default: m.ProjectSutraAuditExportModal })),
);
const ProjectSmsNotificationModal = lazy(() =>
  import('./components/ProjectSmsNotificationModal').then((m) => ({ default: m.ProjectSmsNotificationModal })),
);
const ProjectsDashboardTab = lazy(() =>
  import('./components/ProjectsDashboardTab').then((m) => ({ default: m.ProjectsDashboardTab })),
);
const ProjectsGisTab = lazy(() =>
  import('./components/ProjectsGisTab').then((m) => ({ default: m.ProjectsGisTab })),
);
const BudgetSourcesTab = lazy(() =>
  import('./components/BudgetSourcesTab').then((m) => ({ default: m.BudgetSourcesTab })),
);
const BudgetSubHeadsTab = lazy(() =>
  import('./components/BudgetSubHeadsTab').then((m) => ({ default: m.BudgetSubHeadsTab })),
);
const ProcurementWorksSyncModal = lazy(() =>
  import('./components/ProcurementWorksSyncModal').then((m) => ({ default: m.ProcurementWorksSyncModal })),
);

export const ProjectsPage: React.FC = () => {
  const queryClient = useQueryClient();

  // Navigation tab state supporting all modern municipal modules in 2 balanced rows
  const [activeTab, setActiveTab] = useState<
    | 'report_list'
    | 'committees_list'
    | 'mb_installments'
    | 'monitoring_audit'
    | 'farfarak_clearance'
    | 'budget_virement'
    | 'budget_sources'
    | 'budget_subheads'
    | 'dashboard'
    | 'gis_map'
    | 'sutra_audit'
    | 'sms_hub'
  >('dashboard');

  const { fiscalYears, activeFiscalYear } = useFiscalYear();
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const { hasRole } = useAuth();
  const { assignedWard, isWardScopedUser, wardLabel } = useWardScope();
  const [onlyMyWardProjects, setOnlyMyWardProjects] = useState(false);

  React.useEffect(() => {
    if (isWardScopedUser && assignedWard) {
      setOnlyMyWardProjects(true);
    }
  }, [isWardScopedUser, assignedWard]);
  const canCreateEditProject = hasRole([
    'super_admin',
    'admin',
    'cao',
    'it_admin',
    'planning_officer',
    'engineer',
    'accountant',
    'ward_user',
    'data_entry',
  ]);
  const canDeleteProject = hasRole(['super_admin', 'admin', 'cao', 'planning_officer']);
  const canTransferBudget = hasRole(['super_admin', 'admin', 'cao', 'accountant', 'planning_officer']);

  // Filter states (automatically follow global activeFiscalYear unless manually overridden on page)
  const [filterFiscalYear, setFilterFiscalYear] = useState<string>(activeFiscalYear || 'all');
  const [userPickedFy, setUserPickedFy] = useState<boolean>(false);
  const prevActiveFyRef = React.useRef<string>(activeFiscalYear);

  React.useEffect(() => {
    if (!activeFiscalYear) return;
    if (activeFiscalYear !== prevActiveFyRef.current) {
      prevActiveFyRef.current = activeFiscalYear;
      setUserPickedFy(false);
      setFilterFiscalYear(activeFiscalYear);
    } else if (!userPickedFy && filterFiscalYear !== activeFiscalYear) {
      setFilterFiscalYear(activeFiscalYear);
    }
  }, [activeFiscalYear, userPickedFy, filterFiscalYear]);
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterBudgetSource, setFilterBudgetSource] = useState<string>('all');
  const [filterProjectName, setFilterProjectName] = useState<string>('');
  const [filterDate, setFilterDate] = useState<string>('');

  // Modals state
  const [isAgreementModalOpen, setIsAgreementModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);
  const [isProcurementSyncModalOpen, setIsProcurementSyncModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isVirementModalOpen, setIsVirementModalOpen] = useState(false);
  const [isLettersModalOpen, setIsLettersModalOpen] = useState(false);
  const [isCommitteeModalOpen, setIsCommitteeModalOpen] = useState(false);
  const [isMBModalOpen, setIsMBModalOpen] = useState(false);
  const [isMonitoringModalOpen, setIsMonitoringModalOpen] = useState(false);
  const [isFarfarakModalOpen, setIsFarfarakModalOpen] = useState(false);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [isHoardingModalOpen, setIsHoardingModalOpen] = useState(false);
  const [isTimeExtModalOpen, setIsTimeExtModalOpen] = useState(false);
  const [isSutraModalOpen, setIsSutraModalOpen] = useState(false);
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [initialLetterType, setInitialLetterType] = useState<string>('work_order');

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [actionMenuState, setActionMenuState] = useState<{
    project: Project;
    top: number;
    left: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  React.useEffect(() => {
    if (!actionMenuState) return;
    const closeMenu = () => setActionMenuState(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [actionMenuState]);

  // Queries
  const { data: projectsData, isLoading, refetch } = useQuery({
    queryKey: ['projects-list', filterFiscalYear, filterLevel, filterBudgetSource, filterProjectName, filterDate],
    queryFn: () =>
      projectsApi.getAll({
        fiscalYear: filterFiscalYear === 'all' ? undefined : filterFiscalYear,
        level: filterLevel === 'all' ? undefined : filterLevel,
        budgetSource: filterBudgetSource === 'all' ? undefined : filterBudgetSource,
        search: filterProjectName.trim() === '' ? undefined : filterProjectName,
        date: filterDate.trim() === '' ? undefined : filterDate,
      }),
  });

  const rawProjects: Project[] = Array.isArray(projectsData)
    ? projectsData
    : (projectsData?.data && Array.isArray(projectsData.data) ? projectsData.data : []);

  const projects: Project[] = useMemo(() => {
    if (!assignedWard) return rawProjects;
    if (onlyMyWardProjects) {
      return rawProjects.filter((p) => Number(p.wardNumber) === assignedWard);
    }
    return [...rawProjects].sort((a, b) => {
      const aMatch = Number(a.wardNumber) === assignedWard ? 0 : 1;
      const bMatch = Number(b.wardNumber) === assignedWard ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [rawProjects, assignedWard, onlyMyWardProjects]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Mutations
  const saveProjectMutation = useMutation({
    mutationFn: (data: Partial<Project>) => {
      if (selectedProject?.id) {
        return projectsApi.update(selectedProject.id, data);
      } else {
        return projectsApi.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      setIsAgreementModalOpen(false);
      setSelectedProject(null);
      showToast(selectedProject?.id ? 'आयोजना विवरण सफलतापूर्वक अद्यावधिक गरियो!' : 'नयाँ आयोजना सम्झौता फारम सुरक्षित गरियो!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err?.message || 'आयोजना सुरक्षित गर्दा त्रुटि भयो', 'error');
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      setProjectToDelete(null);
      showToast('आयोजना सफलतापूर्वक हटाइयो!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.detail || err?.message || 'हटाउँदा त्रुटि भयो', 'error');
    },
  });

  const saveCommitteeMutation = useMutation({
    mutationFn: (data: any) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.update(selectedProject.id, {
        committeeName: data.committeeName,
        committeeChair: data.chairperson?.name,
        committeeSecretary: data.secretary?.name,
        committeeTreasurer: data.treasurer?.name,
        consumerCommittee: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      setIsCommitteeModalOpen(false);
      setSelectedProject(null);
      showToast('उपभोक्ता समिति विवरण सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'समिति सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const saveBoqMutation = useMutation({
    mutationFn: ({ boqItems, syncEstimate }: { boqItems: any[]; syncEstimate?: boolean }) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.saveBoq(selectedProject.id, boqItems, syncEstimate);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('BOQ विवरण सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'BOQ सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const addInstallmentMutation = useMutation({
    mutationFn: (inst: { amount: number; installmentPhase: string; deductions: any }) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.recordInstallment(selectedProject.id, inst);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('किस्ता भुक्तानी सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'किस्ता सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const updateMeasurementBookMutation = useMutation({
    mutationFn: (mb: any) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.addMeasurementBook(selectedProject.id, mb);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('नापी किताब (MB) प्रविष्टि सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'MB सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const addMonitoringMutation = useMutation({
    mutationFn: (rec: any) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      const existing = selectedProject.monitoringRecords || [];
      return projectsApi.update(selectedProject.id, {
        monitoringRecords: [rec, ...existing],
        progressPercentage: rec.progressObserved ?? selectedProject.progressPercentage,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('स्थलगत अनुगमन प्रतिवेदन दर्ता गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'अनुगमन सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const saveSocialAuditMutation = useMutation({
    mutationFn: (audit: any) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.update(selectedProject.id, { socialAudit: audit });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('सार्वजनिक सुनुवाइ तथा सामाजिक परीक्षण सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'सामाजिक परीक्षण सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const saveFarfarakMutation = useMutation({
    mutationFn: (farfarak: any) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.processFarfarak(selectedProject.id, farfarak);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      setIsFarfarakModalOpen(false);
      setSelectedProject(null);
      showToast('योजना सम्पन्नता तथा फरफारक अभिलेख सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'फरफारक सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const addDocumentMutation = useMutation({
    mutationFn: (doc: Partial<ProjectDocument>) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.addDocument(selectedProject.id, doc);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('कागजात अभिलेख सुरक्षित गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'कागजात सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: (docId: string) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.deleteDocument(selectedProject.id, docId);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('कागजात अभिलेख हटाइयो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'कागजात हटाउँदा त्रुटि भयो', 'error'),
  });

  const updateTimeExtensionMutation = useMutation({
    mutationFn: (record: Partial<TimeExtensionRecord>) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.addTimeExtension(selectedProject.id, record);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('म्याद थप अभिलेख तथा आदेश सफलतापूर्वक अद्यावधिक गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'म्याद थप सुरक्षित गर्दा त्रुटि भयो', 'error'),
  });

  const updateApprovalMutation = useMutation({
    mutationFn: (payload: { decision: 'approve' | 'return'; targetStage?: string; remarks?: string }) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.submitApproval(selectedProject.id, payload);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('स्वीकृति तह (Approval Pipeline) अद्यावधिक गरियो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'स्वीकृति प्रक्रिया त्रुटि', 'error'),
  });

  const sendSmsMutation = useMutation({
    mutationFn: (payload: {
      phone: string;
      message: string;
      recipientRole?: string;
      recipientName?: string;
      templateKey?: string;
      sentDateBs?: string;
    }) => {
      if (!selectedProject?.id) throw new Error('कुनै आयोजना छनोट गरिएको छैन।');
      return projectsApi.sendProjectSms(selectedProject.id, payload);
    },
    onSuccess: (updated: any) => {
      if (updated?.id) setSelectedProject(updated);
      queryClient.invalidateQueries({ queryKey: ['projects-list'] });
      showToast('SMS सूचना सफलतापूर्वक पठाइयो!');
    },
    onError: (err: any) => showToast(err?.response?.data?.detail || err?.message || 'SMS पठाउँदा त्रुटि भयो', 'error'),
  });

  // Financial calculations & dynamic budget source list
  const { totalOfficeCost, totalCommitteeCost, totalPaidAmount } = useMemo(() => {
    let office = 0;
    let committee = 0;
    let paid = 0;
    projects.forEach((p) => {
      office += Number(p.officeCost || p.budget || 0);
      committee += Number(p.committeeCost || 0);
      paid += Number(p.paidAmount || 0);
    });
    return { totalOfficeCost: office, totalCommitteeCost: committee, totalPaidAmount: paid };
  }, [projects]);

  const budgetSourceOptions = useMemo(() => {
    const defaults = [
      'गाउँपालिका आन्तरिक स्रोत',
      'संघीय सरकार वित्तीय समानीकरण अनुदान',
      'संघीय विशेष अनुदान',
      'प्रदेश समपूरक अनुदान',
      'प्रदेश विशेष अनुदान',
      'वडास्तरीय बजेट',
      'प्रकोप/विपद् व्यवस्थापन कोष',
    ];
    const fromProjects = rawProjects
      .map((p: any) => String(p.budgetSource || '').trim())
      .filter(Boolean);
    return Array.from(new Set([...fromProjects, ...defaults]));
  }, [rawProjects]);


  // Handlers
  const handleOpenEditModal = (p: Project) => {
    setSelectedProject(p);
    setIsAgreementModalOpen(true);
  };

  const handleOpenPrintModal = (p: Project) => {
    setSelectedProject(p);
    setIsPrintModalOpen(true);
  };

  const handleOpenLettersModal = (p: Project, letterType = 'work_order') => {
    setSelectedProject(p);
    setInitialLetterType(letterType);
    setIsLettersModalOpen(true);
  };

  const handleOpenCommitteeModal = (p: Project) => {
    setSelectedProject(p);
    setIsCommitteeModalOpen(true);
  };

  const handleOpenMBModal = (p: Project) => {
    setSelectedProject(p);
    setIsMBModalOpen(true);
  };

  const handleOpenMonitoringModal = (p: Project) => {
    setSelectedProject(p);
    setIsMonitoringModalOpen(true);
  };

  const handleOpenFarfarakModal = (p: Project) => {
    setSelectedProject(p);
    setIsFarfarakModalOpen(true);
  };

  const handleOpenDocsModal = (p: Project) => {
    setSelectedProject(p);
    setIsDocsModalOpen(true);
  };

  const handleOpenApprovalModal = (p: Project) => {
    setSelectedProject(p);
    setIsApprovalModalOpen(true);
  };

  const handleOpenHoardingModal = (p: Project) => {
    setSelectedProject(p);
    setIsHoardingModalOpen(true);
  };

  const handleOpenTimeExtModal = (p: Project) => {
    setSelectedProject(p);
    setIsTimeExtModalOpen(true);
  };

  const handleOpenSutraModal = (p?: Project) => {
    if (p) setSelectedProject(p);
    setIsSutraModalOpen(true);
  };

  const handleOpenSmsModal = (p?: Project) => {
    if (p) setSelectedProject(p);
    setIsSmsModalOpen(true);
  };

  const handleExportExcel = async () => {
    if (!projects || projects.length === 0) {
      showToast('निर्यात गर्न कुनै डाटा छैन!', 'error');
      return;
    }
    const XLSX = await import('xlsx');
    const exportData = projects.map((p, idx) => ({
      'क्र.स.': idx + 1,
      'आर्थिक वर्ष': p.fiscalYear || '',
      'बजेट स्रोत': p.budgetSource || '',
      'वडा/नगर': p.wardNumber ? `वडा नं. ${p.wardNumber}` : p.level || '',
      'आयोजनाको नाम': p.name || '',
      'मार्फत': p.marfat || 'उपभोक्ता समिति',
      'सुरु हुने मिति': p.startDateBs || '',
      'सम्पन्न हुने मिति': p.completionDateBs || '',
      'कार्यालय लागत (रु.)': Number(p.officeCost || p.budget || 0),
      'उपभोक्ता समिति लागत (रु.)': Number(p.committeeCost || 0),
      'कुल भुक्तानी (रु.)': Number(p.paidAmount || 0),
      'स्थिति': p.status || '',
      'स्वीकृति तह': APPROVAL_PIPELINE_STAGES.find((s) => s.key === p.approvalStage)?.labelNp || p.approvalStage || 'योजना दर्ता',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'योजना सम्झौता सुची');
    XLSX.writeFile(wb, `योजना_सम्झौता_प्रतिवेदन_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Excel फाइल सफलतापूर्वक डाउनलोड भयो!');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="dt-page-container" style={{ padding: '1.25rem', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 99999,
            backgroundColor: toastMessage.type === 'error' ? '#ef4444' : '#10b981',
            color: '#ffffff',
            padding: '0.75rem 1.25rem',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 600,
            fontSize: '0.875rem',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          {toastMessage.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Main Header matching Government Banner */}
      <div
        className="d-print-none"
        style={{
          background: 'linear-gradient(135deg, #0f4c81 0%, #1e3a8a 100%)',
          borderRadius: '12px',
          padding: '1.25rem 1.5rem',
          color: '#ffffff',
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: '0 4px 12px rgba(15, 76, 129, 0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(4px)',
            }}
          >
            <FolderGit2 size={26} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.7rem',
                  letterSpacing: '0.5px',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontWeight: 600,
                }}
              >
                LGOA २०७४ अनुसूची ८ • स्थानीय स्तरका विकास आयोजना तथा पूर्वाधार
              </span>
              {wardLabel && (
                <button
                  type="button"
                  onClick={() => setOnlyMyWardProjects((v) => !v)}
                  style={{
                    fontSize: '0.72rem',
                    backgroundColor: onlyMyWardProjects ? '#fde047' : 'rgba(255,255,255,0.22)',
                    color: onlyMyWardProjects ? '#0f172a' : '#ffffff',
                    padding: '2px 9px',
                    borderRadius: '999px',
                    fontWeight: 800,
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {onlyMyWardProjects ? `वडा कार्यक्षेत्र: ${wardLabel} (सबै हेर्न क्लिक)` : `${wardLabel} मात्र फिल्टर गर्नुहोस्`}
                </button>
              )}
            </div>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: '4px 0 2px 0' }}>
              आधुनिक योजना सम्झौता तथा कार्यान्वयन व्यवस्थापन प्रणाली
            </h1>
            <p style={{ fontSize: '0.8rem', color: '#bfdbfe', margin: 0 }}>
              {palikaName} — योजना सम्झौता, उपभोक्ता समिति, कार्यादेश, नापी किताब (MB), किस्ता निकासा, अनुगमन र फरफारक
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          {canCreateEditProject && (
            <button
              type="button"
              onClick={() => setIsProcurementSyncModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 0.95rem',
                borderRadius: '8px',
                backgroundColor: '#10b981',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.825rem',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
              }}
            >
              <FolderOpen size={15} />
              <span>खरिद योजनाबाट निर्माण योजना तान्नुहोस्</span>
            </button>
          )}

          <button
            onClick={() => setIsExcelImportModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.55rem 0.95rem',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.825rem',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
          >
            <Download size={15} />
            <span>Excel फाइल अपलोड</span>
          </button>

          {canTransferBudget && (
            <button
              onClick={() => setIsVirementModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 0.95rem',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.825rem',
                cursor: 'pointer',
              }}
            >
              <ArrowRightLeft size={15} />
              <span>बजेट रकमान्तर</span>
            </button>
          )}

          {canCreateEditProject && (
            <button
              onClick={() => {
                setSelectedProject(null);
                setIsAgreementModalOpen(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 1.1rem',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#0f4c81',
                border: 'none',
                fontWeight: 700,
                fontSize: '0.825rem',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)',
              }}
            >
              <Plus size={16} />
              <span>+ नयाँ योजना सम्झौता फारम</span>
            </button>
          )}
        </div>
      </div>

      {/* 2-Row Balanced Tab Navigation Bar (६-६ वटा ट्याब) */}
      <div
        className="d-print-none"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
          marginBottom: '1.15rem',
        }}
      >
        {/* Row 1: Core Planning & Execution (६ वटा ट्याब - बराबर चौडाइ) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            gap: '0.5rem',
          }}
        >
          {[
            { id: 'dashboard', label: 'ड्यासबोर्ड (Dashboard)', icon: <BarChart3 size={15} /> },
            { id: 'gis_map', label: 'GIS नक्सा (Spatial Map)', icon: <Map size={15} /> },
            { id: 'report_list', label: '१. योजना तथा सम्झौता', icon: <FileText size={15} /> },
            { id: 'committees_list', label: '२. उपभोक्ता समिति', icon: <Users size={15} /> },
            { id: 'mb_installments', label: '३. किस्ता र नापी किताब', icon: <Calculator size={15} /> },
            { id: 'monitoring_audit', label: '४. अनुगमन तथा परीक्षण', icon: <Eye size={15} /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                title={tab.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 0.5rem',
                  borderRadius: '10px',
                  border: isActive ? '1.5px solid #0f4c81' : '1px solid #cbd5e1',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  background: isActive
                    ? 'linear-gradient(135deg, #0f4c81 0%, #1e3a8a 100%)'
                    : '#ffffff',
                  color: isActive ? '#ffffff' : '#1e293b',
                  boxShadow: isActive ? '0 4px 12px rgba(15, 76, 129, 0.25)' : '0 1px 3px rgba(0,0,0,0.03)',
                  transition: 'all 0.15s ease',
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '6px',
                    background: isActive ? 'rgba(255,255,255,0.2)' : '#f0f9ff',
                    color: isActive ? '#ffffff' : '#0f4c81',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {tab.icon}
                </div>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Governance, Quality, Budget & Communication (६ वटा ट्याब - बराबर चौडाइ) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
            gap: '0.5rem',
          }}
        >
          {[
            { id: 'farfarak_clearance', label: '५. फरफारक र सम्पन्नता', icon: <Award size={15} /> },
            { id: 'budget_virement', label: '६. बजेट रकमान्तर', icon: <ArrowRightLeft size={15} /> },
            { id: 'budget_subheads', label: '७. बजेट उप-शीर्षक रकम', icon: <Layers size={15} /> },
            { id: 'budget_sources', label: '८. बजेट स्रोत सूची', icon: <Coins size={15} /> },
            { id: 'sms_hub', label: '९. SMS सूचना केन्द्र', icon: <Smartphone size={15} /> },
            { id: 'sutra_audit', label: '१०. SuTRA तथा अडिट', icon: <FileSpreadsheet size={15} /> },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'sutra_audit') {
                    setIsSutraModalOpen(true);
                  } else if (tab.id === 'sms_hub') {
                    handleOpenSmsModal(projects[0] || null);
                  } else {
                    setActiveTab(tab.id as any);
                  }
                }}
                title={tab.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 0.5rem',
                  borderRadius: '10px',
                  border: isActive ? '1.5px solid #0f4c81' : '1px solid #cbd5e1',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  background: isActive
                    ? 'linear-gradient(135deg, #0f4c81 0%, #1e3a8a 100%)'
                    : '#ffffff',
                  color: isActive ? '#ffffff' : '#1e293b',
                  boxShadow: isActive ? '0 4px 12px rgba(15, 76, 129, 0.25)' : '0 1px 3px rgba(0,0,0,0.03)',
                  transition: 'all 0.15s ease',
                  minWidth: 0,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '6px',
                    background: isActive ? 'rgba(255,255,255,0.2)' : '#f0f9ff',
                    color: isActive ? '#ffffff' : '#0f4c81',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {tab.icon}
                </div>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div
        className="d-print-none"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '1rem 1.15rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.9rem',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 3px 8px rgba(2, 132, 199, 0.28)',
            }}
          >
            <FolderGit2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>कुल सम्झौता आयोजना</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginTop: '1px' }}>
              {toNepaliNum(projects.length)} वटा आयोजना
            </div>
            <div style={{ fontSize: '0.7rem', color: '#0284c7', fontWeight: 600, marginTop: '1px' }}>
              चालु तथा स्वीकृत योजनाहरू
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '1rem 1.15rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.9rem',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 3px 8px rgba(16, 185, 129, 0.28)',
            }}
          >
            <Coins size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>कुल कार्यालय लागत (अनुदान)</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857', marginTop: '1px' }}>
              रु. {toNepaliNum((totalOfficeCost / 100000).toFixed(2))} लाख
            </div>
            <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 600, marginTop: '1px' }}>
              गाउँपालिका विनियोजित बजेट
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '1rem 1.15rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.9rem',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 3px 8px rgba(245, 158, 11, 0.28)',
            }}
          >
            <CheckSquare size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>उपभोक्ता समिति जनसहभागिता</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#d97706', marginTop: '1px' }}>
              रु. {toNepaliNum((totalCommitteeCost / 100000).toFixed(2))} लाख
            </div>
            <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600, marginTop: '1px' }}>
              श्रमदान तथा स्थानीय लागत
            </div>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '1rem 1.15rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.9rem',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 3px 8px rgba(139, 92, 246, 0.28)',
            }}
          >
            <TrendingUp size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>कुल भुक्तानी निकासा भएको</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#6d28d9', marginTop: '1px' }}>
              रु. {toNepaliNum((totalPaidAmount / 100000).toFixed(2))} लाख
            </div>
            <div style={{ fontSize: '0.7rem', color: '#7c3aed', fontWeight: 600, marginTop: '1px' }}>
              वित्तीय प्रगति: {totalOfficeCost > 0 ? toNepaliNum(((totalPaidAmount / totalOfficeCost) * 100).toFixed(1)) : '०'}%
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB: Dashboard */}
      {/* ========================================================================= */}
      {activeTab === 'dashboard' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>ड्यासबोर्ड लोड हुँदैछ...</div>}>
          <ProjectsDashboardTab projects={projects} />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* TAB: GIS Map */}
      {/* ========================================================================= */}
      {activeTab === 'gis_map' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>GIS नक्सा लोड हुँदैछ...</div>}>
          <ProjectsGisTab
            projects={projects}
            onOpenProject={(p) => handleOpenEditModal(p)}
            onUpdateCoordinates={async (projectId, lat, lng) => {
              await projectsApi.update(projectId, { latitude: lat, longitude: lng });
              queryClient.invalidateQueries({ queryKey: ['projects-list'] });
              showToast('आयोजनाको GPS स्थान सफलतापूर्वक अद्यावधिक गरियो!');
            }}
          />
        </Suspense>
      )}

      {activeTab === 'report_list' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>योजना सूची लोड हुँदैछ...</div>}>
          <ProjectsReportListTab
            projects={projects}
            isLoading={isLoading}
            refetch={refetch}
            fiscalYears={fiscalYears}
            filterFiscalYear={filterFiscalYear}
            setFilterFiscalYear={setFilterFiscalYear}
            setUserPickedFy={setUserPickedFy}
            filterLevel={filterLevel}
            setFilterLevel={setFilterLevel}
            filterBudgetSource={filterBudgetSource}
            setFilterBudgetSource={setFilterBudgetSource}
            budgetSourceOptions={budgetSourceOptions}
            filterProjectName={filterProjectName}
            setFilterProjectName={setFilterProjectName}
            filterDate={filterDate}
            setFilterDate={setFilterDate}
            totalOfficeCost={totalOfficeCost}
            totalCommitteeCost={totalCommitteeCost}
            canCreateEditProject={canCreateEditProject}
            canDeleteProject={canDeleteProject}
            handleExportExcel={handleExportExcel}
            handlePrint={handlePrint}
            handleOpenEditModal={handleOpenEditModal}
            handleOpenPrintModal={handleOpenPrintModal}
            handleOpenLettersModal={handleOpenLettersModal}
            handleOpenMBModal={handleOpenMBModal}
            handleOpenDocsModal={handleOpenDocsModal}
            handleOpenApprovalModal={handleOpenApprovalModal}
            handleOpenHoardingModal={handleOpenHoardingModal}
            handleOpenTimeExtModal={handleOpenTimeExtModal}
            handleOpenSmsModal={handleOpenSmsModal}
            handleOpenSutraModal={handleOpenSutraModal}
            setProjectToDelete={setProjectToDelete}
          />
        </Suspense>
      )}

      {(activeTab === 'committees_list' ||
        activeTab === 'mb_installments' ||
        activeTab === 'monitoring_audit' ||
        activeTab === 'farfarak_clearance' ||
        activeTab === 'budget_virement') && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>ट्याब सामग्री लोड हुँदैछ...</div>}>
          <ProjectsSecondaryTabs
            activeTab={activeTab}
            projects={projects}
            canTransferBudget={canTransferBudget}
            handleOpenCommitteeModal={handleOpenCommitteeModal}
            handleOpenMBModal={handleOpenMBModal}
            handleOpenMonitoringModal={handleOpenMonitoringModal}
            handleOpenFarfarakModal={handleOpenFarfarakModal}
            onOpenVirementModal={(p) => {
              if (p) setSelectedProject(p);
              setIsVirementModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: बजेट उप-शीर्षक रकम */}
      {/* ========================================================================= */}
      {activeTab === 'budget_subheads' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>बजेट उप-शीर्षक लोड हुँदैछ...</div>}>
          <BudgetSubHeadsTab />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: बजेट स्रोत सूची */}
      {/* ========================================================================= */}
      {activeTab === 'budget_sources' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>बजेट स्रोत लोड हुँदैछ...</div>}>
          <BudgetSourcesTab />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* ALL MODALS */}
      {/* ========================================================================= */}
      {isAgreementModalOpen && (
        <Suspense fallback={null}>
          <ProjectAgreementModal
            isOpen={isAgreementModalOpen}
            onClose={() => {
              setIsAgreementModalOpen(false);
              setSelectedProject(null);
            }}
            onSave={async (data) => {
              await saveProjectMutation.mutateAsync(data);
            }}
            projectToEdit={selectedProject}
            isSubmitting={saveProjectMutation.isPending}
          />
        </Suspense>
      )}

      {isPrintModalOpen && (
        <Suspense fallback={null}>
          <ProjectAgreementPrintModal
            isOpen={isPrintModalOpen}
            onClose={() => {
              setIsPrintModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
          />
        </Suspense>
      )}

      {isLettersModalOpen && (
        <Suspense fallback={null}>
          <OfficialLettersGeneratorModal
            isOpen={isLettersModalOpen}
            onClose={() => {
              setIsLettersModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            initialLetter={initialLetterType as any}
          />
        </Suspense>
      )}

      {isCommitteeModalOpen && (
        <Suspense fallback={null}>
          <ConsumerCommitteeModal
            isOpen={isCommitteeModalOpen}
            onClose={() => {
              setIsCommitteeModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onSave={async (committee) => {
              await saveCommitteeMutation.mutateAsync(committee);
            }}
            onOpenLetter={(letterType) => {
              setIsCommitteeModalOpen(false);
              setInitialLetterType(letterType);
              setIsLettersModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {isMBModalOpen && (
        <Suspense fallback={null}>
          <MeasurementBookInstallmentModal
            isOpen={isMBModalOpen}
            onClose={() => {
              setIsMBModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onSaveBOQ={async (boqItems, syncEstimate) => {
              await saveBoqMutation.mutateAsync({ boqItems, syncEstimate });
            }}
            onRecordPayment={async (payload) => {
              await addInstallmentMutation.mutateAsync(payload);
            }}
            onSaveMB={async (mb) => {
              await updateMeasurementBookMutation.mutateAsync(mb);
            }}
          />
        </Suspense>
      )}

      {isMonitoringModalOpen && (
        <Suspense fallback={null}>
          <MonitoringSocialAuditModal
            isOpen={isMonitoringModalOpen}
            onClose={() => {
              setIsMonitoringModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onAddMonitoring={async (rec) => {
              await addMonitoringMutation.mutateAsync(rec);
            }}
            onSaveSocialAudit={async (audit) => {
              await saveSocialAuditMutation.mutateAsync(audit);
            }}
          />
        </Suspense>
      )}

      {isFarfarakModalOpen && (
        <Suspense fallback={null}>
          <ProjectFarfarakModal
            isOpen={isFarfarakModalOpen}
            onClose={() => {
              setIsFarfarakModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onProcessFarfarak={async (details) => {
              await saveFarfarakMutation.mutateAsync(details);
            }}
            onOpenLetter={(letterType) => {
              setIsFarfarakModalOpen(false);
              setInitialLetterType(letterType);
              setIsLettersModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {isDocsModalOpen && (
        <Suspense fallback={null}>
          <ProjectDocumentsModal
            isOpen={isDocsModalOpen}
            onClose={() => {
              setIsDocsModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onUploadFile={(file) => projectsApi.uploadMedia(file)}
            onAddDocument={async (doc) => {
              await addDocumentMutation.mutateAsync(doc);
            }}
            onDeleteDocument={async (docId) => {
              await deleteDocumentMutation.mutateAsync(docId);
            }}
          />
        </Suspense>
      )}

      {isApprovalModalOpen && (
        <Suspense fallback={null}>
          <ProjectApprovalModal
            isOpen={isApprovalModalOpen}
            onClose={() => {
              setIsApprovalModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onSubmitApproval={async (payload) => {
              await updateApprovalMutation.mutateAsync(payload);
            }}
          />
        </Suspense>
      )}

      {isHoardingModalOpen && (
        <Suspense fallback={null}>
          <ProjectHoardingBoardModal
            isOpen={isHoardingModalOpen}
            onClose={() => {
              setIsHoardingModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
          />
        </Suspense>
      )}

      {isTimeExtModalOpen && (
        <Suspense fallback={null}>
          <ProjectTimeExtensionModal
            isOpen={isTimeExtModalOpen}
            onClose={() => {
              setIsTimeExtModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onSaveTimeExtension={async (record) => {
              await updateTimeExtensionMutation.mutateAsync(record);
            }}
          />
        </Suspense>
      )}

      {isSutraModalOpen && (
        <Suspense fallback={null}>
          <ProjectSutraAuditExportModal
            isOpen={isSutraModalOpen}
            onClose={() => {
              setIsSutraModalOpen(false);
              setSelectedProject(null);
            }}
            projects={projects}
          />
        </Suspense>
      )}

      {isSmsModalOpen && (
        <Suspense fallback={null}>
          <ProjectSmsNotificationModal
            isOpen={isSmsModalOpen}
            onClose={() => {
              setIsSmsModalOpen(false);
              setSelectedProject(null);
            }}
            project={selectedProject}
            onSendSms={async (payload) => {
              await sendSmsMutation.mutateAsync(payload);
            }}
          />
        </Suspense>
      )}

      {isExcelImportModalOpen && (
        <Suspense fallback={null}>
          <ProjectExcelImportModal
            isOpen={isExcelImportModalOpen}
            onClose={() => setIsExcelImportModalOpen(false)}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['projects-list'] });
              showToast('Excel डाटा सफलतापूर्वक इम्पोर्ट भयो!');
            }}
          />
        </Suspense>
      )}

      {isProcurementSyncModalOpen && (
        <Suspense fallback={null}>
          <ProcurementWorksSyncModal
            isOpen={isProcurementSyncModalOpen}
            initialFiscalYear={filterFiscalYear !== 'all' ? filterFiscalYear : activeFiscalYear}
            onClose={() => setIsProcurementSyncModalOpen(false)}
            onSuccess={(res) => {
              queryClient.invalidateQueries({ queryKey: ['projects-list'] });
              queryClient.invalidateQueries({ queryKey: ['action-plans'] });
              queryClient.invalidateQueries({ queryKey: ['works-sync-candidates'] });
              queryClient.invalidateQueries({ queryKey: ['public-projects'] });
              setIsProcurementSyncModalOpen(false);
              showToast(
                `खरिद योजनाबाट ${toNepaliNum(res.createdCount)} नयाँ निर्माण योजना दर्ता गरियो${
                  res.skippedCount > 0 ? ` (${toNepaliNum(res.skippedCount)} पहिले नै दर्ता थिए)` : ''
                }!`
              );
            }}
          />
        </Suspense>
      )}

      {isVirementModalOpen && (
        <Suspense fallback={null}>
          <BudgetVirementModal
            isOpen={isVirementModalOpen}
            onClose={() => {
              setIsVirementModalOpen(false);
              setSelectedProject(null);
            }}
            projects={projects}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['projects-list'] });
              queryClient.invalidateQueries({ queryKey: ['action-plans'] });
              queryClient.invalidateQueries({ queryKey: ['budgets'] });
              queryClient.invalidateQueries({ queryKey: ['budget-sub-heads'] });
              queryClient.invalidateQueries({ queryKey: ['public-budgets'] });
              queryClient.invalidateQueries({ queryKey: ['public-projects'] });
              showToast('बजेट रकमान्तर सफलतापूर्वक सुरक्षित गरी कार्ययोजना र बजेटमा स्वतः सिङ्क गरियो!');
            }}
          />
        </Suspense>
      )}

      {/* Delete Confirmation Modal */}
      {projectToDelete && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '1.5rem',
              borderRadius: '8px',
              maxWidth: '400px',
              width: '90%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#0f172a' }}>आयोजना हटाउने पुष्टि</h3>
            <p style={{ margin: '0 0 1.25rem 0', color: '#64748b', fontSize: '0.875rem' }}>
              के तपाईं पक्का <strong>"{projectToDelete.name}"</strong> आयोजना हटाउन चाहनुहुन्छ? यो कार्य फिर्ता गर्न सकिँदैन।
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                onClick={() => setProjectToDelete(null)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                }}
              >
                रद्द गर्नुहोस्
              </button>
              <button
                onClick={() => deleteProjectMutation.mutate(projectToDelete.id)}
                disabled={deleteProjectMutation.isPending}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                }}
              >
                {deleteProjectMutation.isPending ? 'हटाउँदै...' : 'हटाउनुहोस्'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ProjectsPage;

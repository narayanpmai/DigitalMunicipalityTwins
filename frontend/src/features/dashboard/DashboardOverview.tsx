import React, { Suspense, lazy, useEffect, useState, useRef, useMemo } from 'react';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';
import { useFiscalYear } from '../../context/FiscalYearContext';
import {
  Activity,
  Layers,
  Users,
  FileCheck2,
  TrendingUp,
  Building2,
  AlertTriangle,
  Inbox,
  FileText,
  Banknote,
  RefreshCw,
  Home,
  ChevronRight,
  Edit3,
  Tractor,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { municipalityApi } from '../../api/municipality';
import { toNepaliDigits } from '../../utils/nepaliDigits';
import '../../pages/public/ExecutiveDashboard.css';

export { toNepaliDigits };

const PredictiveAnalytics = lazy(() =>
  import('../../components/analytics/PredictiveAnalytics').then((m) => ({
    default: m.PredictiveAnalytics,
  }))
);
const MunicipalGISMap = lazy(() =>
  import('../../components/maps/MunicipalGISMap').then((m) => ({
    default: m.MunicipalGISMap,
  }))
);
const ThematicPillarsMatrix = lazy(() =>
  import('./components/ThematicPillarsMatrix').then((m) => ({
    default: m.ThematicPillarsMatrix,
  }))
);
const DashboardOperationsTab = lazy(() =>
  import('./components/DashboardOperationsTab').then((m) => ({
    default: m.DashboardOperationsTab,
  }))
);

// ── Neutral Zero Baseline Counts (Populated live from backend SSoT per tenant) ──
const EMPTY_STATS: Record<string, any> = {
  totalCitizens: 0,
  totalPopulation: 0,
  malePopulation: 0,
  femalePopulation: 0,
  totalHouseholds: 0,
  totalGpsHouses: 0,
  highRiskHouses: 0,
  highRiskSettlements: 0,
  totalShelters: 0,
  totalShelterCapacity: 0,
  literacyRate: 0,
  maleLiteracyRate: 0,
  femaleLiteracyRate: 0,
  economicallyActive: 0,
  participationRate: 0,
  agricultureEmployed: 0,
  abroadPopulation: 0,
  roadLengthKm: 0,
  waterAccessPercent: 0,
  budgetUtilizationPercent: 0,
  totalSchools: 0,
  totalStudents: 0,
  maleStudents: 0,
  femaleStudents: 0,
  totalTeachers: 0,
  totalHealthFacilities: 0,
  totalPatients: 0,
  totalDarta: 0,
  totalChalani: 0,
  pendingDarta: 0,
  totalBusinesses: 0,
  activeBusinesses: 0,
  totalVitalEvents: 0,
  totalBirths: 0,
  malebirths: 0,
  femaleBirths: 0,
  totalDeaths: 0,
  totalMarriages: 0,
  totalDivorces: 0,
  totalMigrationOut: 0,
  totalMigrationIn: 0,
  ssisWardCount: 0,
  totalSocialSecurityBeneficiaries: 0,
  activeBeneficiaries: 0,
  totalFarmers: 0,
  totalBuildingPermits: 0,
  approvedPermits: 0,
  pendingPermits: 0,
  totalRevenueReceipts: 0,
  totalRevenueAmount: 0,
  totalDisasterEvents: 0,
  totalJudicialCases: 0,
  totalEmploymentRegistrations: 0,
  totalProcurements: 0,
  totalProjects: 0,
  totalComplaints: 0,
  pendingComplaints: 0,
  totalDestinations: 0,
  totalHotels: 0,
  totalTourists: 0,
  totalCooperatives: 0,
  activeCooperatives: 0,
  totalAllocatedBudget: 0,
  totalSpentBudget: 0,
  budgetBurnRate: 0,
  capitalBudget: 0,
  recurrentBudget: 0,
  bySector: {} as Record<string, number>,
  projectsCompleted: 0,
  projectsOngoing: 0,
  projectsPending: 0,
  projectItems: [] as any[],
};

// ── Main Component ────────────────────────────────────────────────────────────
export const DashboardOverview: React.FC<{ readOnly?: boolean; defaultTab?: string }> = ({
  readOnly = false,
  defaultTab = 'executive',
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');

  const palikaSlogan = (settings?.slogan && settings.slogan !== 'आधुनिक, सुशासनयुक्त र समृद्ध पालिका')
    ? settings.slogan
    : 'आधुनिक, सुशासनयुक्त र समृद्ध पालिका';

  const palikaTypeLabel = (palikaName || '').includes('नगरपालिका') ? 'नगरपालिका' : 'गाउँपालिका';

  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'executive' | 'thematic' | 'operations'>(
    (tabParam === 'executive' || tabParam === 'thematic' || tabParam === 'operations')
      ? tabParam
      : (defaultTab as any || 'executive')
  );

  useEffect(() => {
    if (tabParam && ['executive', 'thematic', 'operations'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
  }, [tabParam]);

  const handleTabChange = (tab: 'executive' | 'thematic' | 'operations') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const [selectedWard, setSelectedWard] = useState<number>(0);
  const { fiscalYears, activeFiscalYear, setActiveFiscalYear } = useFiscalYear();
  const fiscalYear = activeFiscalYear;
  const setFiscalYear = setActiveFiscalYear;

  const { data: profile } = useQuery({
    queryKey: ['municipality-profile', tenantId],
    queryFn: () => municipalityApi.getProfile(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: dbWards = [] } = useQuery({
    queryKey: ['wards', tenantId],
    queryFn: () => municipalityApi.getWards(),
    staleTime: 5 * 60 * 1000,
  });

  const [stats, setStats] = useState<Record<string, any>>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStats = async (targetFy = activeFiscalYear) => {
    setIsRefreshing(true);
    queryClient.invalidateQueries({ queryKey: ['municipality-profile'] });
    const token =
      localStorage.getItem('p5_token') ||
      localStorage.getItem('auth_token') ||
      sessionStorage.getItem('p5_token') ||
      sessionStorage.getItem('auth_token') ||
      '';

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const fyParam = targetFy ? `?fiscalYear=${encodeURIComponent(targetFy)}` : '';

    const candidateUrls = [
      `/api/v1/dashboard/stats${fyParam}`,
    ];

    let foundData = false;
    for (const url of candidateUrls) {
      try {
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          setStats((prev) => ({ ...prev, ...data }));
          foundData = true;
          break;
        }
      } catch (_) {
        // try next endpoint candidate
      }
    }

    // ── 2. Fetch individual endpoints in parallel ────────────────────────────
    const safeArray = async (url: string) => {
      try {
        const r = await fetch(url, { headers });
        if (r.ok) { const d = await r.json(); return Array.isArray(d) ? d : (d?.data && Array.isArray(d.data) ? d.data : null); }
      } catch (_) {}
      return null;
    };
    const safeObj = async (url: string) => {
      try {
        const r = await fetch(url, { headers });
        if (r.ok) { return await r.json(); }
      } catch (_) {}
      return null;
    };

    const [
      dartaList, chalaniList, businessList,
      buildingList, buildingStats,
      revenueList,
      employmentList,
      projectsData,
      tourismDests, tourismHotels,
      complaintsList,
      socialList,
      coopList,
      demoData,
      disasterStats,
      reportKpis,
      budgetStatsData,
    ] = await Promise.all([
      safeArray(`/api/v1/darta${fyParam}`),
      safeArray(`/api/v1/chalani${fyParam}`),
      safeArray('/api/v1/business'),
      safeArray('/api/v1/building-permits'),
      safeObj('/api/v1/building-permits/stats'),
      safeArray(`/api/v1/revenue${fyParam}`),
      safeArray('/api/v1/employment'),
      safeObj(`/api/v1/projects${fyParam}`),
      safeArray('/api/v1/tourism/destinations'),
      safeArray('/api/v1/tourism/hotels'),
      safeArray('/api/v1/complaints'),
      safeArray('/api/v1/social-security/beneficiaries'),
      safeArray('/api/v1/cooperatives'),
      safeObj('/api/v1/demographics/summary'),
      safeObj('/api/v1/disaster/stats'),
      safeObj('/api/v1/reports/kpis'),
      safeObj(`/api/v1/budgets/stats${fyParam}`),
    ]);

    setStats((prev) => {
      const next = { ...prev };

      // दर्ता
      if (dartaList) next.totalDarta = dartaList.length;
      if (chalaniList) next.totalChalani = chalaniList.length;

      // व्यवसाय
      if (businessList) {
        next.totalBusinesses = businessList.length;
        next.activeBusinesses = businessList.filter((b: any) =>
          (b.status || b.license_status || '').includes('सक्रिय') ||
          (b.status || b.license_status || '').toLowerCase().includes('active')
        ).length || businessList.length;
      }

      // घर-नक्सा
      if (buildingList) {
        next.totalBuildingPermits = buildingList.length;
        next.approvedPermits = buildingStats?.approvedPermits ??
          buildingList.filter((b: any) =>
            (b.status || '').includes('स्वीकृत') || (b.status || '').toLowerCase().includes('approv')
          ).length;
        next.pendingPermits = buildingStats?.pendingPermits ??
          buildingList.filter((b: any) =>
            (b.status || '').includes('प्रक्रिया') || (b.status || '').toLowerCase().includes('pending')
          ).length;
      }

      // राजस्व
      if (revenueList) {
        next.totalRevenueReceipts = revenueList.length;
        const totalAmt = revenueList.reduce((sum: number, r: any) =>
          sum + (Number(r.amount) || Number(r.totalAmount) || 0), 0);
        if (totalAmt > 0) next.totalRevenueAmount = totalAmt;
      }

      // श्रम बैंक
      if (employmentList) next.totalEmploymentRegistrations = employmentList.length;

      // विकास योजना
      if (projectsData) {
        const projItems: any[] = Array.isArray(projectsData)
          ? projectsData
          : (Array.isArray(projectsData.items) ? projectsData.items : (Array.isArray(projectsData.data) ? projectsData.data : []));
        next.totalProjects = projectsData.total ?? (projItems.length || prev.totalProjects);
        next.projectItems = projItems;
        next.projectsCompleted = projItems.filter((p: any) =>
          (p.status || '').includes('सम्पन्न') || String(p.status || '').toLowerCase() === 'completed' || Number(p.progress || p.physical_progress || 0) >= 100
        ).length;
        next.projectsOngoing = projItems.filter((p: any) =>
          (p.status || '').includes('चालु') || (p.status || '').includes('सम्झौता') || ['ongoing', 'in_progress', 'active'].includes(String(p.status || '').toLowerCase())
        ).length;
        next.projectsPending = Math.max(0, projItems.length - next.projectsCompleted - next.projectsOngoing);
      }

      // बजेट तथा खर्च सारांश
      if (budgetStatsData) {
        next.totalAllocatedBudget = Number(budgetStatsData.totalAllocated ?? prev.totalAllocatedBudget ?? 0);
        next.totalSpentBudget = Number(budgetStatsData.totalSpent ?? prev.totalSpentBudget ?? 0);
        next.budgetBurnRate = Number(budgetStatsData.burnRate ?? prev.budgetBurnRate ?? 0);
        next.capitalBudget = Number(budgetStatsData.capitalBudget ?? 0);
        next.recurrentBudget = Number(budgetStatsData.recurrentBudget ?? 0);
        next.bySector = budgetStatsData.bySector || {};
      }

      // पर्यटन
      if (tourismDests) next.totalDestinations = tourismDests.length;
      if (tourismHotels) next.totalHotels = tourismHotels.length;

      // गुनासो
      if (complaintsList) {
        next.totalComplaints = complaintsList.length;
        next.pendingComplaints = complaintsList.filter((c: any) =>
          !(c.status || '').includes('फछ्र्यौट') &&
          !(c.status || '').toLowerCase().includes('resolved') &&
          !(c.status || '').toLowerCase().includes('closed')
        ).length;
      }

      // सामाजिक सुरक्षा
      if (socialList) {
        next.totalSocialSecurityBeneficiaries = socialList.length;
        next.activeBeneficiaries = socialList.filter((b: any) =>
          (b.status || '').includes('सक्रिय') || (b.status || '').toLowerCase().includes('active')
        ).length || socialList.length;
      }

      // सहकारी
      if (coopList) {
        next.totalCooperatives = coopList.length;
        next.activeCooperatives = coopList.filter((c: any) =>
          (c.status || c.registration_status || '').includes('सक्रिय') ||
          !(c.status || c.registration_status || '').includes('रद्द')
        ).length || coopList.length;
      }

      // विपद् व्यवस्थापन (Real Data)
      if (disasterStats) {
        next.totalDisasterEvents = Number(disasterStats.totalEvents ?? 0);
        next.activeDisasterEvents = Number(disasterStats.activeEvents ?? 0);
        next.highRiskSettlements = Number(disasterStats.highRiskSettlements ?? 0);
        next.totalShelters = Number(disasterStats.totalShelters ?? 0);
        next.totalShelterCapacity = Number(disasterStats.totalShelterCapacity ?? 0);
        next.totalDamageLossNPR = Number(disasterStats.totalDamageLossNPR ?? 0);
      }

      // भौतिक पूर्वाधार तथा प्रगति KPIs (Real Data)
      if (reportKpis) {
        next.roadLengthKm = Number(reportKpis.roadLengthKm ?? 0);
        next.waterAccessPercent = Number(reportKpis.waterAccessPercent ?? 0);
        next.budgetUtilizationPercent = Number(reportKpis.budgetUtilizationPercent ?? 0);
      }

      // जनसांख्यिकी (Real Data from Single Source of Truth)
      if (demoData) {
        next.totalPopulation = Number(demoData?.population?.total) || prev.totalPopulation || 0;
        next.malePopulation = Number(demoData?.population?.male) || prev.malePopulation || 0;
        next.femalePopulation = Number(demoData?.population?.female) || prev.femalePopulation || 0;
        next.totalHouseholds = Number(demoData?.population?.households) || prev.totalHouseholds || 0;
        next.totalGpsHouses = Number(demoData?.householdRegistry?.registeredCount ?? prev.totalGpsHouses ?? 0);
        next.highRiskHouses = Number(demoData?.householdRegistry?.highRiskCount ?? prev.highRiskHouses ?? 0);
        next.literacyRate = Number(demoData?.literacy?.totalRate) || prev.literacyRate || 0;
        next.maleLiteracyRate = Number(demoData?.literacy?.maleRate) || prev.maleLiteracyRate || 0;
        next.femaleLiteracyRate = Number(demoData?.literacy?.femaleRate) || prev.femaleLiteracyRate || 0;
        next.economicallyActive = Number(demoData?.economic?.active) || prev.economicallyActive || 0;
        next.participationRate = Number(demoData?.economic?.participationRate) || prev.participationRate || 0;
        next.abroadPopulation = Number(demoData?.economic?.abroad) || prev.abroadPopulation || 0;
      }

      return next;
    });

    setLastUpdated(new Date());
    setLoading(false);
    setIsRefreshing(false);
  };

  useEffect(() => {
    setStats(EMPTY_STATS);
    fetchStats(activeFiscalYear);
  }, [activeFiscalYear, tenantId]);

  // 18 Sector Cards populated from live backend SSoT per tenant

  // ── Executive Spending & Ward Rankings (Tenant-aware & SSoT) ───────────
  const sectorBudgetBreakdown = useMemo(() => {
    const entries = Object.entries((stats.bySector as Record<string, number>) || {})
      .filter(([, amt]) => Number(amt) > 0)
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .slice(0, 8);
    const total = entries.reduce((sum, [, amt]) => sum + Number(amt), 0) || 1;
    return entries.map(([sector, amt]) => ({
      sector,
      crore: (Number(amt) / 1e7).toFixed(2),
      pct: Math.round((Number(amt) / total) * 100),
    }));
  }, [stats.bySector]);

  const capitalSharePct = useMemo(() => {
    const cap = Number(stats.capitalBudget || 0);
    const rec = Number(stats.recurrentBudget || 0);
    const sum = cap + rec;
    if (sum <= 0) return { capital: 0, recurrent: 0 };
    const capital = Number(((cap / sum) * 100).toFixed(1));
    return { capital, recurrent: Number((100 - capital).toFixed(1)) };
  }, [stats.capitalBudget, stats.recurrentBudget]);

  const projectHealthBreakdown = useMemo(() => {
    const items: any[] = Array.isArray(stats.projectItems) ? stats.projectItems : [];
    const total = items.length;
    if (total === 0) {
      return { total: 0, completedCount: 0, ongoingCount: 0, pendingCount: 0, completedPct: 0, ongoingPct: 0, pendingPct: 0 };
    }
    const completedCount = Number(stats.projectsCompleted || 0);
    const ongoingCount = Number(stats.projectsOngoing || 0);
    const pendingCount = Number(stats.projectsPending || 0);
    const completedPct = Number(((completedCount / total) * 100).toFixed(1));
    const ongoingPct = Number(((ongoingCount / total) * 100).toFixed(1));
    const pendingPct = Number(Math.max(0, 100 - completedPct - ongoingPct).toFixed(1));
    return { total, completedCount, ongoingCount, pendingCount, completedPct, ongoingPct, pendingPct };
  }, [stats.projectItems, stats.projectsCompleted, stats.projectsOngoing, stats.projectsPending]);

  const wardRankings = useMemo(() => {
    if (Array.isArray(dbWards) && dbWards.length > 0) {
      const items: any[] = Array.isArray(stats.projectItems) ? stats.projectItems : [];
      const sorted = [...dbWards].sort((a: any, b: any) => (a.ward_number || a.wardNo || 0) - (b.ward_number || b.wardNo || 0));
      return sorted.map((w: any, idx: number) => {
        const wNo = w.ward_number || w.wardNo || (idx + 1);
        const rawName = w.name || '';
        const wName = rawName.startsWith('वडा') ? rawName : `वडा नं. ${toNepaliDigits(wNo)} (${rawName || 'वडा'})`;
        const wardProjects = items.filter((p: any) => Number(p.ward_number || p.wardNo || p.ward || 0) === Number(wNo));
        const completed = wardProjects.filter((p: any) =>
          (p.status || '').includes('सम्पन्न') || String(p.status || '').toLowerCase() === 'completed' || Number(p.progress || p.physical_progress || 0) >= 100
        ).length;
        const avgProgress = wardProjects.length > 0
          ? Number((wardProjects.reduce((acc, p) => acc + Number(p.progress || p.physical_progress || ((p.status || '').includes('सम्पन्न') ? 100 : 0)), 0) / wardProjects.length).toFixed(1))
          : 0;
        return {
          rank: idx + 1,
          wardNo: wNo,
          name: wName,
          score: avgProgress,
          completed,
          budget: `${toNepaliDigits(avgProgress)}%`,
        };
      }).sort((a, b) => b.score - a.score || a.wardNo - b.wardNo).map((w, rankIdx) => ({ ...w, rank: rankIdx + 1 }));
    }
    return [];
  }, [dbWards, stats.projectItems]);

  const wardsList = useMemo(() => {
    if (Array.isArray(dbWards) && dbWards.length > 0) {
      return [...dbWards].sort((a: any, b: any) => (a.ward_number || a.wardNo || 0) - (b.ward_number || b.wardNo || 0)).map((w: any, idx: number) => {
        const wNo = w.ward_number || w.wardNo || (idx + 1);
        const rawName = w.name || '';
        const wName = rawName.startsWith('वडा') ? rawName : `वडा नं. ${toNepaliDigits(wNo)} (${rawName || 'वडा'})`;
        return { ward_number: wNo, name: wName };
      });
    }
    return [];
  }, [dbWards]);

  const totalWardsCount = wardsList.length || profile?.totalWards || 0;

  // Live Admin Action Queue (My Daily Work Queue)
  const { data: actionQueue = { pendingTippani: 0, pendingSifaris: 0, pendingComplaints: 0, pendingPermits: 0 } } = useQuery({
    queryKey: ['admin-dashboard-action-queue', tenantId],
    enabled: !readOnly,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const token = localStorage.getItem('p5_token') || localStorage.getItem('auth_token') || '';
      const h: Record<string, string> = {};
      if (tenantId) h['X-Tenant-Id'] = tenantId;
      if (token) h['Authorization'] = `Bearer ${token}`;
      const fetchList = async (url: string) => {
        try {
          const r = await fetch(url, { headers: h });
          if (!r.ok) return [];
          const d = await r.json();
          return Array.isArray(d) ? d : (d?.data || d?.items || []);
        } catch {
          return [];
        }
      };
      const [tippani, sifaris, complaints, permits] = await Promise.all([
        fetchList('/api/v1/e-office/tippani/'),
        fetchList('/api/v1/citizen-services'),
        fetchList('/api/v1/complaints'),
        fetchList('/api/v1/building-permits'),
      ]);
      const isPending = (v: any) => ['pending', 'submitted', 'in_review', 'review', 'पेन्डिङ'].includes(String(v || '').toLowerCase());
      return {
        pendingTippani: tippani.filter((x: any) => isPending(x.status)).length,
        pendingSifaris: sifaris.filter((x: any) => isPending(x.status)).length || sifaris.length,
        pendingComplaints: complaints.filter((x: any) => isPending(x.status)).length,
        pendingPermits: permits.filter((x: any) => isPending(x.status)).length,
      };
    },
  });

  // ── 6 Core Executive KPI Cards (Single Source of Truth) ────────────────────
  const kpiMetrics = [
    {
      key: 'total_citizens',
      titleNepali: 'कुल नागरिक (जनसंख्या)',
      titleEn: 'TOTAL CITIZENS',
      value: toNepaliDigits(profile?.totalPopulation || stats.totalPopulation || 0),
      unit: 'जना',
      icon: <Users size={22} />,
      color: '#38BDF8',
      bgColor: 'rgba(56, 189, 248, 0.15)',
      trendText: '🟢 केन्द्रीय SSoT सिंक',
      isUp: true,
      note: `घरधुरी औसत: ${profile?.demographics?.averageFamilySize || '—'} जना • जनघनत्व: ${profile?.demographics?.density || '—'}/कि.मि.²`,
      onClick: () => navigate(readOnly ? '/profile?tab=demographics' : '/app/profile?tab=demographics'),
      tooltip: 'पालिका प्रोफाइल तथा जनसांख्यिकी हेर्न क्लिक गर्नुहोस्',
    },
    {
      key: 'total_households',
      titleNepali: 'डिजिटल दर्ता घरधुरी',
      titleEn: 'REGISTERED HOUSEHOLDS',
      value: toNepaliDigits(profile?.totalHouseholds || stats.totalHouseholds || 0),
      unit: 'घर',
      icon: <Home size={22} />,
      color: '#10B981',
      bgColor: 'rgba(16, 185, 129, 0.15)',
      trendText: '🟢 लाइभ GIS म्यापिङ',
      isUp: true,
      note: `GPS घरधुरी: ${toNepaliDigits(stats.totalGpsHouses || 0)} • जोखिम क्षेत्र: ${toNepaliDigits(stats.highRiskHouses || profile?.demographics?.highRiskHouses || 0)} घर`,
      onClick: () => handleTabChange('operations'),
      tooltip: 'घरधुरी म्याट्रिक्स लगत हेर्न क्लिक गर्नुहोस्',
    },
    {
      key: 'active_projects',
      titleNepali: 'सञ्चालित विकास योजनाहरू',
      titleEn: 'ACTIVE PROJECTS',
      value: toNepaliDigits(stats.totalProjects || 0),
      unit: 'योजना',
      icon: <Tractor size={22} />,
      color: '#F59E0B',
      bgColor: 'rgba(245, 158, 11, 0.15)',
      trendText: '🟢 लाइभ योजना लगत',
      isUp: true,
      note: `कुल दर्ता योजना: ${toNepaliDigits(stats.totalProjects || 0)}`,
      onClick: () => navigate(readOnly ? '/progress-reports' : '/app/progress-reports', { state: { selectedModuleKey: 2 } }),
      tooltip: 'विकास योजना प्रतिवेदन खोल्न क्लिक गर्नुहोस्',
    },
    {
      key: 'budget_utilization',
      titleNepali: 'बजेट उपयोग तथा खर्च',
      titleEn: 'BUDGET UTILIZED',
      value: stats.totalSpentBudget ? `रु. ${toNepaliDigits(Math.round(Number(stats.totalSpentBudget) / 100000) / 100)}` : (profile?.annualBudget || '०'),
      unit: stats.totalSpentBudget ? 'करोड' : '',
      icon: <Banknote size={22} />,
      color: '#EC4899',
      bgColor: 'rgba(236, 72, 153, 0.15)',
      trendText: `🟢 ${toNepaliDigits(stats.budgetBurnRate ?? 0)}% वित्तीय प्रगति`,
      isUp: true,
      note: `कुल विनियोजन: ${profile?.annualBudget || '—'} • आन्तरिक: ${profile?.internalRevenue || '—'}`,
      onClick: () => handleTabChange('executive'),
      tooltip: 'बजेट उपयोग विवरण हेर्न क्लिक गर्नुहोस्',
    },
    {
      key: 'sifaris_issued',
      titleNepali: 'विद्युतीय सिफारिस (ई-सेवा)',
      titleEn: 'SIFARIS ISSUED',
      value: toNepaliDigits(actionQueue.pendingSifaris || stats.totalDarta || 0),
      unit: 'वटा',
      icon: <FileText size={22} />,
      color: '#8B5CF6',
      bgColor: 'rgba(139, 92, 246, 0.15)',
      trendText: '🟢 डिजिटल नागरिक सेवा',
      isUp: true,
      note: `सक्रिय सेवा आवेदन: ${toNepaliDigits(actionQueue.pendingSifaris || 0)}`,
      onClick: () => navigate('/citizen-services'),
      tooltip: 'नागरिक ई-सेवा फाराम खोल्न क्लिक गर्नुहोस्',
    },
    {
      key: 'building_permits',
      titleNepali: 'भवन निर्माण तथा नक्सा पास',
      titleEn: 'BUILDING PERMITS',
      value: toNepaliDigits(stats.totalBuildingPermits || 0),
      unit: 'वटा',
      icon: <Building2 size={22} />,
      color: '#06B6D4',
      bgColor: 'rgba(6, 182, 212, 0.15)',
      trendText: `🟢 ${toNepaliDigits(stats.approvedPermits || 0)} स्वीकृत`,
      isUp: true,
      note: `प्रक्रियामा: ${toNepaliDigits(stats.pendingPermits || 0)} • पास: ${toNepaliDigits(stats.approvedPermits || 0)}`,
      onClick: () => (readOnly ? navigate('/ebps') : handleTabChange('operations')),
      tooltip: 'भवन निर्माण तथा नक्सा पास हेर्न क्लिक गर्नुहोस्',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* CSS Animations */}
      <style>{`
        @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.35)} }
      `}</style>

      {/* ── Hero Banner (Clean Admin Executive Workbench vs Public View Banner) ── */}
      {!readOnly ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* 1. Compact Government Executive Command Bar */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #dbe4f0',
              borderTop: '4px solid #003893',
              padding: '1.25rem 1.5rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#003893', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.74rem', fontWeight: 800, marginBottom: '0.45rem' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#16a34a', display: 'inline-block' }} />
                  <span>LIVE · एकीकृत कार्यालय कमान्ड ड्यासबोर्ड</span>
                  <span style={{ opacity: 0.4 }}>|</span>
                  <span style={{ color: '#dc2626' }}>{toNepaliDigits(totalWardsCount)} वडा • ३३ विषयगत क्षेत्र</span>
                </div>
                <h1 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0f172a', margin: '0 0 0.25rem' }}>
                  {palikaName} — कार्यकारी कार्यकक्ष
                </h1>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569' }}>
                  {palikaSlogan} • अन्तिम सिङ्क: {lastUpdated.toLocaleTimeString('ne-NP')}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.45rem 0.75rem', textAlign: 'center', minWidth: '88px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>कुल घरधुरी</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#003893' }}>
                    {toNepaliDigits(profile?.totalHouseholds || stats.totalHouseholds || 0)}
                  </div>
                </div>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.45rem 0.75rem', textAlign: 'center', minWidth: '88px' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>कुल जनसंख्या</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#059669' }}>
                    {toNepaliDigits(profile?.totalPopulation || stats.totalPopulation || 0)}
                  </div>
                </div>
              </div>
            </div>

            {/* Executive Controls & Quick Filters */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.65rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <select
                  value={selectedWard}
                  onChange={(e) => setSelectedWard(Number(e.target.value))}
                  style={{ backgroundColor: '#f8fafc', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.44rem 0.75rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                  title="वडा अनुसार फिल्टर गर्नुहोस्"
                >
                  <option value={0}>समग्र {palikaTypeLabel} (१–{toNepaliDigits(totalWardsCount)})</option>
                  {wardsList.map((w: any) => (
                    <option key={w.ward_number} value={w.ward_number}>{w.name}</option>
                  ))}
                </select>

                <select
                  value={fiscalYear}
                  onChange={(e) => setFiscalYear(e.target.value)}
                  style={{ backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.44rem 0.75rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                  title="आर्थिक वर्ष छनोट गर्नुहोस्"
                >
                  {fiscalYears.map((fy) => (
                    <option key={fy.id} value={fy.name}>
                      {fy.isCurrent ? `चालु आ.व. ${fy.name}` : `आ.व. ${fy.name}`}
                    </option>
                  ))}
                </select>

                <Link
                  to="/app/gis-map"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#003893', color: '#ffffff', padding: '0.44rem 0.85rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', textDecoration: 'none' }}
                >
                  <Layers size={14} /> <span>GIS नक्सा</span>
                </Link>

                <Link
                  to="/app/progress-reports"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#4f46e5', color: '#ffffff', padding: '0.44rem 0.85rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', textDecoration: 'none' }}
                >
                  <FileCheck2 size={14} /> <span>३३ विषयगत प्रतिवेदन</span>
                </Link>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Link
                  to="/app/profile?tab=demographics"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', padding: '0.44rem 0.8rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', textDecoration: 'none' }}
                >
                  <Edit3 size={14} /> <span>प्रोफाइल सम्पादन</span>
                </Link>
                <button
                  onClick={() => fetchStats()}
                  disabled={isRefreshing}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#f1f5f9', color: '#0f172a', border: '1px solid #cbd5e1', padding: '0.44rem 0.8rem', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  <RefreshCw size={14} style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
                  <span>{isRefreshing ? 'ताजा हुँदै...' : 'ताजा डाटा'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Today's Action Queue (दैनिक कारबाही कार्यसूची) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {[
              {
                title: 'ई-अफिस टिप्पणी तथा फाइल',
                count: actionQueue.pendingTippani,
                sub: 'स्वीकृति / सदर बाँकी',
                to: '/app/e-office',
                color: '#003893',
                icon: <Inbox size={18} color="#003893" />,
              },
              {
                title: 'नागरिक ई-सिफारिस',
                count: actionQueue.pendingSifaris,
                sub: 'दर्ता तथा प्रमाणपत्र जारी',
                to: '/app/citizen-services',
                color: '#059669',
                icon: <FileCheck2 size={18} color="#059669" />,
              },
              {
                title: 'नागरिक गुनासो सुनुवाई',
                count: actionQueue.pendingComplaints,
                sub: 'प्रक्रियामा / सम्बोधन बाँकी',
                to: '/app/complaints',
                color: '#dc2626',
                icon: <AlertTriangle size={18} color="#dc2626" />,
              },
              {
                title: 'घर-नक्सा (e-BPS) र चलानी',
                count: actionQueue.pendingPermits,
                sub: 'प्राविधिक रुजु र दर्ता/चलानी',
                to: '/app/darta-chalani',
                color: '#d97706',
                icon: <Building2 size={18} color="#d97706" />,
              },
            ].map((q) => (
              <Link
                key={q.title}
                to={q.to}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderLeft: `4px solid ${q.color}`,
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>{q.title}</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 900, color: q.color, lineHeight: 1.2, margin: '2px 0' }}>
                    {toNepaliDigits(q.count)} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#64748b' }}>वटा</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{q.sub} →</div>
                </div>
                <div style={{ width: '38px', height: '38px', borderRadius: '9px', backgroundColor: `${q.color}14`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {q.icon}
                </div>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        /* ── Public View Mode Header Banner ── */
        <div
          id="unified-dashboard"
          style={{
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #0d9488 100%)',
            color: '#ffffff',
            padding: '1.75rem 2rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 10px 30px rgba(15,23,42,0.18)',
            border: '1px solid rgba(255,255,255,0.15)',
          }}
        >
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    padding: '0.3rem 0.85rem',
                    borderRadius: '9999px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    marginBottom: '0.65rem',
                    border: '1px solid rgba(255,255,255,0.25)',
                  }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }} />
                  <span>सार्वजनिक दृश्य (Public View) · एकीकृत डिजिटल ट्विन कमान्ड</span>
                  <span style={{ opacity: 0.4 }}>|</span>
                  <span style={{ color: '#a7f3d0', fontWeight: 700 }}>३३ विषयगत क्षेत्र प्रत्यक्ष सिङ्क</span>
                </div>
                <h2 style={{ fontSize: '1.85rem', fontWeight: 800, margin: '0 0 0.35rem', color: '#ffffff', lineHeight: 1.25 }}>
                  {palikaName}: <span style={{ color: '#fbbf24' }}>एकीकृत कमान्ड ड्यासबोर्ड</span>
                </h2>
                <p style={{ color: '#cbd5e1', fontSize: '0.88rem', margin: 0, maxWidth: '750px', lineHeight: 1.5 }}>
                  कार्यपालिका निर्णय सहायता, ३३ वटै विषयगत क्षेत्रको प्रगति म्याट्रिक्स, र नागरिक कार्यसञ्चालनको प्रमाणित आधिकारिक विवरण (View Mode)
                </p>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', padding: '0.6rem 1rem', borderRadius: '12px', textAlign: 'right' }}>
                <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>डाटा प्रमाणीकरण</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#34d399' }}>केन्द्रीय SSoT सिङ्क</div>
              </div>
            </div>

            {/* Public Controls Toolbar */}
            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
                padding: '0.6rem 0.85rem',
                background: 'rgba(15, 23, 42, 0.6)',
                borderRadius: '14px',
                border: '1px solid rgba(255, 255, 255, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <select
                  value={selectedWard}
                  onChange={(e) => setSelectedWard(Number(e.target.value))}
                  style={{
                    background: 'rgba(30, 41, 59, 0.85)',
                    color: '#F8FAFC',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    padding: '0.45rem 0.75rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                  title="वडा अनुसार फिल्टर गर्नुहोस्"
                >
                  <option value={0}>समग्र {palikaTypeLabel} (All Wards)</option>
                  {wardsList.map((w: any) => (
                    <option key={w.ward_number} value={w.ward_number}>{w.name}</option>
                  ))}
                </select>

                <select
                  value={fiscalYear}
                  onChange={(e) => setFiscalYear(e.target.value)}
                  style={{
                    background: 'rgba(30, 41, 59, 0.85)',
                    color: '#F8FAFC',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    padding: '0.45rem 0.75rem',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                  title="आर्थिक वर्ष छनोट गर्नुहोस्"
                >
                  {fiscalYears.map((fy) => (
                    <option key={fy.id} value={fy.name}>
                      {fy.isCurrent ? `चालु आ.व. ${fy.name}` : `आ.व. ${fy.name}`}
                    </option>
                  ))}
                </select>

                <Link
                  to="/gis-map"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    backgroundColor: '#fbbf24',
                    color: '#0f172a',
                    padding: '0.45rem 0.85rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textDecoration: 'none',
                  }}
                >
                  <Layers size={14} />
                  <span>३D डिजिटल नक्सा</span>
                </Link>

                <Link
                  to="/progress-reports"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    backgroundColor: '#6366f1',
                    color: '#ffffff',
                    padding: '0.45rem 0.85rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textDecoration: 'none',
                  }}
                >
                  <FileCheck2 size={14} />
                  <span>३३ विषयगत प्रगति प्रतिवेदन</span>
                </Link>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <Link
                  to="/profile?tab=demographics"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: 'rgba(245, 158, 11, 0.18)',
                    color: '#FBBF24',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    padding: '0.45rem 0.85rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    textDecoration: 'none',
                  }}
                >
                  <Building2 size={14} />
                  <span>प्रमाणित पालिका प्रोफाइल</span>
                </Link>

                <button
                  type="button"
                  onClick={() => fetchStats()}
                  disabled={isRefreshing}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: 'rgba(16, 185, 129, 0.2)',
                    color: '#34D399',
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    padding: '0.45rem 0.85rem',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: isRefreshing ? 'not-allowed' : 'pointer',
                  }}
                >
                  <RefreshCw size={14} style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
                  <span>{isRefreshing ? 'ताजा हुँदै...' : 'ताजा डाटा'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 6 Core Executive KPI Cards (Single Source of Truth) ── */}
      <div className="exec-kpi-grid">
        {kpiMetrics.map((kpi) => (
          <div
            className="exec-kpi-card"
            key={kpi.key}
            style={{
              '--card-accent': kpi.color,
              cursor: typeof kpi.onClick === 'function' ? 'pointer' : 'default',
            } as React.CSSProperties}
            onClick={kpi.onClick}
            title={kpi.tooltip}
          >
            <div className="exec-kpi-top-row">
              <div
                className="exec-kpi-icon-badge"
                style={{
                  '--badge-bg': kpi.bgColor,
                  '--badge-color': kpi.color,
                } as React.CSSProperties}
              >
                {kpi.icon}
              </div>
              <span className="exec-trend-pill up">{kpi.trendText}</span>
            </div>

            <div className="exec-kpi-center">
              <div className="exec-kpi-title-nepali">{kpi.titleNepali}</div>
              <div className="exec-kpi-title-en">{kpi.titleEn}</div>
              <div className="exec-kpi-value-row">
                <span className="exec-kpi-number">{kpi.value}</span>
                <span className="exec-kpi-unit">{kpi.unit}</span>
              </div>
            </div>

            <div className="exec-kpi-footer">
              <span>{kpi.note}</span>
            </div>
          </div>
        ))}
      </div>

      {/* ── Master Unified 3 Mode Navigation Tabs ── */}
      <div className="unified-tabs-container">
        <button
          type="button"
          className={`unified-tab-button ${activeTab === 'executive' ? 'active' : ''}`}
          onClick={() => handleTabChange('executive')}
        >
          <TrendingUp size={18} />
          <span>१. कार्यपालिका कमान्ड (Executive BI)</span>
          <span className="unified-tab-tag">निर्णय सहायता</span>
        </button>

        <button
          type="button"
          className={`unified-tab-button ${activeTab === 'thematic' ? 'active' : ''}`}
          onClick={() => handleTabChange('thematic')}
        >
          <Layers size={18} />
          <span>२. ३३ विषयगत क्षेत्र सारांश (Thematic Matrix)</span>
          <span className="unified-tab-tag">५ मुख्य विधा</span>
        </button>

        <button
          type="button"
          className={`unified-tab-button ${activeTab === 'operations' ? 'active' : ''}`}
          onClick={() => handleTabChange('operations')}
        >
          <Activity size={18} />
          <span>३. दैनिक कार्यसञ्चालन तथा सेवा (Operations)</span>
          <span className="unified-tab-tag">लगत तथा ई-सेवा</span>
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: कार्यपालिका कमान्ड (Executive BI & Intelligence)
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'executive' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Live Analytical Visual Panels */}
          <div className="exec-analytics-section">
            {/* Panel 1: विषयगत बजेट विनियोजन तथा खर्च विश्लेषण */}
            <div className="exec-panel-card">
              <div className="exec-panel-header">
                <h3 className="exec-panel-title">
                  <TrendingUp size={19} color="#38BDF8" />
                  <span>विषयगत बजेट विनियोजन तथा खर्च अवस्था ({fiscalYear})</span>
                </h3>
                <span className="exec-panel-subtitle">
                  कुल खर्च: <strong style={{ color: '#059669' }}>रु. {toNepaliDigits((Number(stats.totalSpentBudget || 0) / 1e7).toFixed(2))} करोड ({toNepaliDigits(Number(stats.budgetBurnRate || 0).toFixed(1))}%)</strong>
                </span>
              </div>

              <div className="exec-chart-bars-wrap">
                {sectorBudgetBreakdown.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94A3B8', fontSize: '0.84rem' }}>
                    यस आ.व. ({fiscalYear}) को बजेट विनियोजन विवरण प्रविष्ट हुन बाँकी छ।
                  </div>
                ) : sectorBudgetBreakdown.map((item, idx) => (
                  <div className="exec-chart-month-row" key={idx}>
                    <span className="exec-month-label">{item.sector}</span>
                    <div className="exec-month-track" title={`${item.sector}: रु. ${toNepaliDigits(item.crore)} करोड (${toNepaliDigits(item.pct)}%)`}>
                      <div
                        className="exec-month-bar-spent"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <span className="exec-month-val">रु. {toNepaliDigits(item.crore)} करोड ({toNepaliDigits(item.pct)}%)</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94A3B8', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span>📊 पूँजीगत: <strong>{toNepaliDigits(capitalSharePct.capital)}%</strong> • चालु: <strong>{toNepaliDigits(capitalSharePct.recurrent)}%</strong></span>
                <span style={{ color: '#38BDF8' }}>स्रोत: प्रत्यक्ष डेटाबेस (SuTRA / बजेट मोड्युल)</span>
              </div>
            </div>

            {/* Panel 2: वडागत विकास श्रेणी तथा योजना प्रगति */}
            <div className="exec-panel-card">
              <div className="exec-panel-header">
                <h3 className="exec-panel-title">
                  <ShieldCheck size={19} color="#10B981" />
                  <span>वडागत विकास श्रेणी तथा योजना अवस्था</span>
                </h3>
                <span className="exec-panel-subtitle">{toNepaliDigits(totalWardsCount)} वटा वडाको समग्र कार्यसम्पादन</span>
              </div>

              {/* Project / Asset Health Bar */}
              <div style={{ padding: '0.65rem 0.85rem', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span style={{ color: '#34D399' }}>🟢 सम्पन्न: {toNepaliDigits(projectHealthBreakdown.completedPct)}% ({toNepaliDigits(projectHealthBreakdown.completedCount)})</span>
                  <span style={{ color: '#FBBF24' }}>🟡 चालु/प्रगतिमा: {toNepaliDigits(projectHealthBreakdown.ongoingPct)}% ({toNepaliDigits(projectHealthBreakdown.ongoingCount)})</span>
                  <span style={{ color: '#F87171' }}>🔴 बाँकी: {toNepaliDigits(projectHealthBreakdown.pendingPct)}% ({toNepaliDigits(projectHealthBreakdown.pendingCount)})</span>
                </div>
                <div style={{ height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
                  <div style={{ width: `${projectHealthBreakdown.completedPct}%`, background: '#10B981' }} />
                  <div style={{ width: `${projectHealthBreakdown.ongoingPct}%`, background: '#F59E0B' }} />
                  <div style={{ width: `${projectHealthBreakdown.pendingPct}%`, background: '#EF4444' }} />
                </div>
              </div>

              {/* Ward Ranking List */}
              <div className="exec-ward-rankings-list">
                {wardRankings.slice(0, 5).map((w) => (
                  <div className="exec-ward-row" key={w.rank}>
                    <div className="exec-ward-rank-pill">#{w.rank}</div>
                    <div className="exec-ward-name">{w.name}</div>
                    <div className="exec-ward-bar-wrap">
                      <div className="exec-ward-bar-fill" style={{ width: `${w.score}%` }} />
                    </div>
                    <div className="exec-ward-score">{w.score}%</div>
                  </div>
                ))}
              </div>

              <div style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => navigate('/app/progress-reports', { state: { activeTab: 'kpis' } })}
                  style={{ background: 'none', border: 'none', color: '#38BDF8', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <span>सबै {toNepaliDigits(totalWardsCount)} वडाको विस्तृत श्रेणी हेर्नुहोस्</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* AI & GIS Section in Tab 1 */}
          <div>
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={24} color="#3b82f6" /> 
                डिजिटल ट्विन स्मार्ट ड्यासबोर्ड (Predictive AI & GIS)
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0.25rem 0 0 0' }}>
                आर्टिफिसियल इन्टेलिजेन्समा आधारित प्रक्षेपण र भौगोलिक नक्साङ्कन प्रणाली
              </p>
            </div>
            
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', marginBottom: '2rem' }}>
              <Suspense fallback={null}><PredictiveAnalytics /></Suspense>
            </div>

            <div style={{ border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', height: '600px' }}>
              <Suspense fallback={null}><MunicipalGISMap /></Suspense>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: ३३ विषयगत क्षेत्र सारांश (33 Thematic Sectors Matrix)
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'thematic' && (
        <Suspense fallback={null}><ThematicPillarsMatrix readOnly={readOnly} /></Suspense>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 3: दैनिक कार्यसञ्चालन तथा सेवा (Operations & Live Registry)
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'operations' && (
        <Suspense fallback={null}>
          <DashboardOperationsTab
            stats={stats}
            loading={loading}
            dbWards={dbWards}
            palikaName={palikaName}
            totalWardsCount={totalWardsCount}
            readOnly={readOnly}
            settings={settings}
            isPanchpokhari={isPanchpokhari}
            profile={profile}
          />
        </Suspense>
      )}
    </div>
  );
};

export default DashboardOverview;

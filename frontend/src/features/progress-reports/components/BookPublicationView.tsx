import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Camera,
  Edit3,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '../../../api/client';
import { municipalityApi } from '../../../api/municipality';
import { representativesApi, type Representative } from '../../../api/representatives';
import type { GeneratedReportData, ThematicRecordItem } from '../../../api/reports';
import type { WardProfileSummaryData } from '../../palika-profile/components/WardSocioEconomicProfilePanel';
import {
  LGOA_DOMAINS,
  THEMATIC_MODULE_SCHEMAS,
  getImpactFieldLabel,
  getLgoaDomain,
  getModuleSchema,
  resolveCanonicalModuleKey,
} from '../thematicModuleSchemas';
import { CONDITION_BADGES, formatNprShort, npNum, npText } from '../progressReportsShared';
import {
  CentralLetterheadFooter,
  CentralLetterheadHeader,
} from '../../../components/common/CentralLetterhead';
import { getNepalTodayBs } from '../../../utils/nepaliCalendar';
import { useTenant } from '../../../context/TenantContext';
import {
  type BookTrimSize,
  STRUCTURED_META_KEYS,
  buildSevenIntroSections,
  printBookContainer,
  renderChapterMasthead as chapterMasthead,
} from './bookPublicationUtils';
import { BookBestPracticesSection } from './BookBestPracticesSection';
import { BookWardSnapshotsSection } from './BookWardSnapshotsSection';
import { BookEditorialModal } from './BookEditorialModal';
import { BookTocAndPartOneSection } from './BookTocAndPartOneSection';
import { BookDemographicsSurveySummarySection } from './BookDemographicsSurveySummarySection';
import { BookTourismEnterpriseSection } from './BookTourismEnterpriseSection';

export interface BookPublicationViewProps {
  report: GeneratedReportData;
  reportType: '1_year' | '5_year' | '10_year' | 'best_practice';
  selectedWard: number;
  isTenYearTenure: boolean;
  termRangeLabel: string;
}

export const BookPublicationView: React.FC<BookPublicationViewProps> = ({
  report,
  reportType,
  selectedWard,
  isTenYearTenure,
  termRangeLabel,
}) => {
  const { settings, tenantId } = useTenant();
  const queryClient = useQueryClient();
  const [trimSize, setTrimSize] = useState<BookTrimSize>('A4');
  const [showSectionOptions, setShowSectionOptions] = useState(false);
  const [showEditorialModal, setShowEditorialModal] = useState(false);
  const [editorialDraft, setEditorialDraft] = useState<Record<string, string>>({});
  const [editorialStatus, setEditorialStatus] = useState<string | null>(null);

  const { data: allWardSummaries = [] } = useQuery<WardProfileSummaryData[]>({
    queryKey: ['book-ward-profile-summary-all', tenantId],
    queryFn: () => api.get('/demographics/ward-profile-summary-all'),
    staleTime: 60 * 1000,
  });

  const { data: liveWardsList = [] } = useQuery<any[]>({
    queryKey: ['book-wards-directory', tenantId],
    queryFn: () => municipalityApi.getWards(),
    staleTime: 60 * 1000,
  });

  const { data: livePalikaProfile } = useQuery<any>({
    queryKey: ['book-palika-profile', tenantId],
    queryFn: async () => {
      try {
        return await municipalityApi.getProfile();
      } catch {
        return null;
      }
    },
    staleTime: 60 * 1000,
  });

  const { data: liveRepresentatives = [] } = useQuery<Representative[]>({
    queryKey: ['book-representatives', tenantId],
    queryFn: async () => {
      try {
        return await representativesApi.getAll();
      } catch {
        return [];
      }
    },
    staleTime: 60 * 1000,
  });

  const { data: bookEditorial } = useQuery<Record<string, string>>({
    queryKey: ['book-editorial', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/reports/book-editorial');
        return res?.data || res || {};
      } catch {
        return {};
      }
    },
    staleTime: 60 * 1000,
  });

  // Live PostgreSQL queries for Part 4 (Tourism, Heritage & Enterprise) — zero mock fallbacks
  const { data: liveDestinations = [] } = useQuery<any[]>({
    queryKey: ['book-tourism-destinations', tenantId],
    queryFn: () => api.get('/tourism/destinations').then((r: any) => (Array.isArray(r) ? r : r?.data || [])).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });
  const { data: liveHotels = [] } = useQuery<any[]>({
    queryKey: ['book-tourism-hotels', tenantId],
    queryFn: () => api.get('/tourism/hotels').then((r: any) => (Array.isArray(r) ? r : r?.data || [])).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });
  const { data: liveLocalProducts = [] } = useQuery<any[]>({
    queryKey: ['book-tourism-products', tenantId],
    queryFn: () => api.get('/tourism/local-products').then((r: any) => (Array.isArray(r) ? r : r?.data || [])).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });
  const { data: liveHeritageSites = [] } = useQuery<any[]>({
    queryKey: ['book-heritage-sites', tenantId],
    queryFn: () => api.get('/heritage/sites').then((r: any) => (Array.isArray(r) ? r : r?.data || [])).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });
  const { data: liveCooperatives = [] } = useQuery<any[]>({
    queryKey: ['book-cooperatives', tenantId],
    queryFn: () => api.get('/cooperatives').then((r: any) => (Array.isArray(r) ? r : r?.data || [])).catch(() => []),
    staleTime: 5 * 60 * 1000,
  });
  const { data: liveBusinessStats } = useQuery<any>({
    queryKey: ['book-business-stats', tenantId],
    queryFn: () => api.get('/businesses/stats').then((r: any) => r?.data || r || null).catch(() => null),
    staleTime: 5 * 60 * 1000,
  });

  const saveEditorialMutation = useMutation({
    mutationFn: async (payload: Record<string, string>) => {
      return await api.put('/reports/book-editorial', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['book-editorial', tenantId] });
      setEditorialStatus('मन्तव्य र भाषागत पाठ सफलतापूर्वक सुरक्षित गरियो!');
      setTimeout(() => {
        setShowEditorialModal(false);
        setEditorialStatus(null);
      }, 900);
    },
    onError: (err: any) => {
      setEditorialStatus(err?.response?.data?.detail || 'सुरक्षित गर्न सकिएन। कृपया एडमिन/कर्मचारी खाताबाट लग-इन गर्नुहोस्।');
    },
  });

  const filteredWardSummaries = useMemo(() => {
    if (selectedWard > 0) {
      return allWardSummaries.filter((w) => w.wardNumber === selectedWard);
    }
    return allWardSummaries;
  }, [allWardSummaries, selectedWard]);

  const filteredLiveWards = useMemo(() => {
    const sorted = [...(liveWardsList || [])].sort(
      (a: any, b: any) => Number(a.wardNo ?? a.wardNumber ?? 0) - Number(b.wardNo ?? b.wardNumber ?? 0)
    );
    if (selectedWard > 0) {
      return sorted.filter((w: any) => Number(w.wardNo ?? w.wardNumber) === selectedWard);
    }
    return sorted;
  }, [liveWardsList, selectedWard]);

  const [includeCover, setIncludeCover] = useState(true);
  const [includeForewords, setIncludeForewords] = useState(true);
  const [includeToc, setIncludeToc] = useState(true);
  const [includeGeography, setIncludeGeography] = useState(true);
  const [includeDemographics, setIncludeDemographics] = useState(true);
  const [includeSurvey, setIncludeSurvey] = useState(true);
  const [includeTourismEnterprise, setIncludeTourismEnterprise] = useState(true);
  const [includeFullBusinessList, setIncludeFullBusinessList] = useState(false);
  const [includeBeforeAfter, setIncludeBeforeAfter] = useState(true);
  const [includeBestPracticesChapter, setIncludeBestPracticesChapter] = useState(true);
  const [includeWardSnapshots, setIncludeWardSnapshots] = useState(true);
  const [includeStoriesAndPhotos, setIncludeStoriesAndPhotos] = useState(true);

  const { data: liveBusinesses = [], isFetching: isLoadingBusinesses } = useQuery<any[]>({
    queryKey: ['book-businesses-full', tenantId, selectedWard],
    queryFn: () => {
      const qs = selectedWard > 0 ? `?ward=${selectedWard}` : '';
      return api.get(`/businesses${qs}`).then((r: any) => (Array.isArray(r) ? r : r?.data || [])).catch(() => []);
    },
    enabled: includeTourismEnterprise && includeFullBusinessList,
    staleTime: 5 * 60 * 1000,
  });

  const foundation = report.foundationContext;
  const geo = foundation?.geography;
  const demo = foundation?.demographics;
  const survey = foundation?.survey;
  const hasSurvey = Boolean(survey?.hasSurveyData);
  const hasHhSurvey = (survey?.surveyedHouseholds || 0) > 0;
  const hasLandSurvey = Boolean(survey?.landUseSurvey?.hasLandSurvey);
  const hasBaselineInd = (survey?.baselineIndicators?.length || 0) > 0;

  const isTenYearContext = isTenYearTenure || reportType === '10_year';
  const palikaName =
    geo?.municipalityName || report.metadata.municipalityName || settings?.palika_name || 'स्थानीय तह';
  const officeTitle =
    geo?.officeTitle || (geo?.isUrban ? 'नगर कार्यपालिकाको कार्यालय' : 'गाउँ कार्यपालिकाको कार्यालय');
  const officeName = report.metadata.officeName || `${palikaName}, ${officeTitle}`;
  const district = geo?.district || report.metadata.district || settings?.district || '';
  const province = geo?.province || report.metadata.province || settings?.province || '';
  const palikaSlogan =
    settings?.slogan || 'स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुरूप प्रमाणित तथ्याङ्क, प्रगति तथा असल अभ्यास प्रकाशन';
  const logoUrl =
    settings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png';
  const todayBs = npText(getNepalTodayBs());
  const fiscalYearNp = npText(report.metadata.fiscalYear);

  const coverHeroPhoto = geo?.panoramaUrl || geo?.galleryPhotos?.[0]?.imageUrl || '';
  const palikaGallery = geo?.galleryPhotos || [];

  const sevenIntroSections = useMemo(() => {
    const base = buildSevenIntroSections(palikaName, district, province, geo, demo);
    return base.map((sec, idx) => {
      if (idx === 0 && bookEditorial?.introNarrative?.trim()) {
        return { ...sec, body: bookEditorial.introNarrative.trim() };
      }
      if (idx === 1 && bookEditorial?.geoNarrative?.trim()) {
        return { ...sec, body: bookEditorial.geoNarrative.trim() };
      }
      return sec;
    });
  }, [palikaName, district, province, geo, demo, bookEditorial]);

  const demographicNarrativeProse = useMemo(() => {
    if (bookEditorial?.demoNarrative?.trim()) {
      return bookEditorial.demoNarrative.trim();
    }
    if (!demo) return '';
    const wardsArr = demo.wardDemographics || [];
    const largest = wardsArr.length > 0 ? [...wardsArr].sort((a, b) => (b.population || 0) - (a.population || 0))[0] : null;
    const smallest = wardsArr.length > 0 ? [...wardsArr].sort((a, b) => (a.population || 0) - (b.population || 0))[0] : null;
    const p1 = `${npText(demo.censusYear || '२०७८')} को जनगणना तथा पालिकागत अद्यावधिक अभिलेखअनुसार ${palikaName}को कुल जनसंख्या ${npNum(demo.totalPopulation)} जना रहेको छ, जसमध्ये पुरुष ${npNum(demo.malePopulation)} जना (${npText(demo.malePercent)}%) र महिला ${npNum(demo.femalePopulation)} जना (${npText(demo.femalePercent)}%) रहेका छन्। पालिकाको लैङ्गिक अनुपात प्रति १०० महिलामा ${npText(demo.sexRatio)} पुरुष रहेको छ।`;
    const p2 = `यस पालिकामा कुल ${npNum(demo.totalHouseholds)} घरधुरी बसोबास गर्दछन् भने औसत परिवार संख्या ${npText(demo.averageHouseholdSize)} जना र जनघनत्व प्रति वर्ग कि.मि. ${npText(demo.populationDensity)} जना रहेको छ।${demo.literacyRate > 0 ? ` समग्र साक्षरता दर ${npText(demo.literacyRate)}% (पुरुष ${npText(demo.maleLiteracyRate)}% र महिला ${npText(demo.femaleLiteracyRate)}%) रहेको छ।` : ''}`;
    const p3 = largest && smallest && largest.wardNumber !== smallest.wardNumber
      ? `वडागत वितरणका दृष्टिले वडा नं. ${npNum(largest.wardNumber)} (${largest.name}) मा सबैभन्दा बढी ${npNum(largest.population)} जना (${npText(largest.sharePercent)}%) तथा वडा नं. ${npNum(smallest.wardNumber)} (${smallest.name}) मा सबैभन्दा कम ${npNum(smallest.population)} जना (${npText(smallest.sharePercent)}%) जनसंख्या बसोबास गर्दछन्। यस जनसाङ्ख्यिक संरचनालाई आधार मानी पालिकाले शिक्षा, स्वास्थ्य, खानेपानी, कृषि तथा सामाजिक सुरक्षाका कार्यक्रमहरू सन्तुलित रूपमा सञ्चालन गर्दै आएको छ।`
      : '';
    return [p1, p2, p3].filter(Boolean).join('\n\n');
  }, [demo, palikaName, bookEditorial]);

  const sourceRecords: ThematicRecordItem[] = useMemo(() => {
    if (reportType === 'best_practice') {
      return report.bestPractices && report.bestPractices.length > 0
        ? report.bestPractices
        : (report.records || []).filter(
            (r) =>
              r.periodType === 'best_practice' ||
              String(r.thematicData?.isBestPractice || '').toLowerCase() === 'yes',
          );
    }
    return report.records || [];
  }, [report, reportType]);

  const bestPracticesList: ThematicRecordItem[] = useMemo(() => {
    if (report.bestPractices && report.bestPractices.length > 0) {
      return report.bestPractices;
    }
    return (report.records || []).filter(
      (r) =>
        r.periodType === 'best_practice' ||
        String(r.thematicData?.isBestPractice || '').toLowerCase() === 'yes',
    );
  }, [report]);

  const chapters = useMemo(() => {
    const byCanonKey = new Map<number, ThematicRecordItem[]>();
    sourceRecords.forEach((rec) => {
      const canon = resolveCanonicalModuleKey(rec.moduleKey);
      const list = byCanonKey.get(canon) || [];
      list.push(rec);
      byCanonKey.set(canon, list);
    });

    return LGOA_DOMAINS.map((domain, idx) => {
      const schemas = THEMATIC_MODULE_SCHEMAS.filter((m) => m.lgoaDomain === domain.id);
      const populatedModules = schemas
        .map((schema) => ({
          schema,
          records: byCanonKey.get(schema.key) || [],
        }))
        .filter((entry) => entry.records.length > 0);

      const totalRecords = populatedModules.reduce((acc, m) => acc + m.records.length, 0);
      const totalExpenditure = populatedModules.reduce(
        (acc, m) => acc + m.records.reduce((s, r) => s + Number(r.expenditureAmount || 0), 0),
        0,
      );
      const totalBeneficiaries = populatedModules.reduce(
        (acc, m) => acc + m.records.reduce((s, r) => s + Number(r.beneficiaryPopulation || 0), 0),
        0,
      );

      return {
        chapterNo: idx + 1,
        domain,
        populatedModules,
        totalRecords,
        totalExpenditure,
        totalBeneficiaries,
      };
    }).filter((ch) => ch.totalRecords > 0);
  }, [sourceRecords]);

  const bookMainTitle =
    reportType === '10_year'
      ? 'पालिका पार्श्वचित्र, १० वर्षे जनप्रतिनिधि उपलब्धि तथा असल अभ्यास स्मारिका'
      : reportType === '5_year'
        ? 'पालिका पार्श्वचित्र, ५ वर्षे आवधिक प्रगति तथा असल अभ्यास पुस्तिका'
        : reportType === 'best_practice'
          ? 'पालिका परिचय तथा उल्लेखनीय असल अभ्यास र गौरवका कार्यहरूको सँगालो'
          : `पालिका पार्श्वचित्र तथा वार्षिक प्रगति प्रतिवेदन पुस्तिका (आ.व. ${fiscalYearNp})`;

  const bookSubtitle =
    isTenYearContext && (reportType === '10_year' || reportType === '5_year')
      ? `${palikaName}को भौगोलिक परिचय, जनसाङ्ख्यिक संरचना, सर्वेक्षण विवरण तथा प्रथम र दोस्रो कार्यकाल (वि.सं. २०७४–२०८४) को समग्र क्षेत्रगत उपलब्धि र असल अभ्यास`
      : `${palikaName}को भौगोलिक, जनसाङ्ख्यिक र सर्वेक्षण विवरण सहित स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुरूप प्रमाणित प्रतिवेदन`;

  // Unified leadership derived from Palika Digital Profile (municipality/profile) + Representatives + report foundationContext
  const resolvedLeaders = useMemo(() => {
    const reps = Array.isArray(liveRepresentatives) ? liveRepresentatives : [];
    const savedLd = (livePalikaProfile as any)?.leadership || {};
    const apiLeaders = Array.isArray((livePalikaProfile as any)?.leaders) ? (livePalikaProfile as any).leaders : [];
    const geoLeaders = Array.isArray(geo?.leaders) ? geo.leaders : [];
    const isMun = Boolean(geo?.isUrban || (palikaName.includes('नगरपालिका') && !palikaName.includes('गाउँपालिका')));

    const findPhotoUrl = (personName?: string, fallbackUrl?: string) => {
      const clean = personName?.trim();
      const norm = clean?.replace(/ा+$/g, '');
      if (!clean) return fallbackUrl || '';
      const repMatch = reps.find(
        (r) =>
          (r.name?.trim() === clean || (norm && r.name?.trim().replace(/ा+$/g, '') === norm)) && r.photoUrl
      );
      if (repMatch?.photoUrl) return repMatch.photoUrl;
      return fallbackUrl || '';
    };

    const validName = (val?: string) => {
      const s = (val || '').trim();
      return s && s !== 'प्रविष्ट गर्न बाँकी' ? s : '';
    };

    const repChair = reps.find((r) =>
      r.isCurrent !== false && !r.wardNo && (
        r.designation === 'अध्यक्ष' ||
        r.designation === 'गाउँपालिका अध्यक्ष' ||
        r.designation === 'नगर प्रमुख' ||
        r.designation?.toLowerCase().includes('mayor') ||
        (r.designation?.includes('अध्यक्ष') && !r.designation?.includes('वडा') && !r.designation?.includes('उपाध्यक्ष')) ||
        (r.designation?.includes('प्रमुख') && !r.designation?.includes('उपप्रमुख') && !r.designation?.includes('प्रशासकीय'))
      )
    );
    const repVice = reps.find((r) =>
      r.isCurrent !== false && !r.wardNo && r.designation &&
      (r.designation === 'उपाध्यक्ष' || r.designation?.includes('उपाध्यक्ष') || r.designation?.includes('उपप्रमुख'))
    );
    const repCao = reps.find((r) =>
      r.isCurrent !== false && !r.wardNo &&
      (r.designation === 'प्रमुख प्रशासकीय अधिकृत' || r.designation?.includes('प्रशासकीय'))
    );
    const repSpokes = reps.find((r) =>
      r.isCurrent !== false && r.designation?.includes('प्रवक्ता')
    );

    const mayorName =
      validName(apiLeaders[0]?.name) ||
      validName(savedLd.mayor?.name) ||
      validName(geoLeaders[0]?.name) ||
      validName(repChair?.name) ||
      (isMun ? 'नगर प्रमुख' : 'गाउँपालिका अध्यक्ष');

    const deputyName =
      validName(apiLeaders[1]?.name) ||
      validName(savedLd.deputyMayor?.name) ||
      validName(geoLeaders[1]?.name) ||
      validName(repVice?.name) ||
      (isMun ? 'नगर उपप्रमुख' : 'गाउँपालिका उपाध्यक्ष');

    const caoName =
      validName(apiLeaders[2]?.name) ||
      validName(savedLd.chiefOfficer?.name) ||
      validName(geoLeaders[2]?.name) ||
      validName(repCao?.name) ||
      'प्रमुख प्रशासकीय अधिकृत';

    const spokesName =
      validName(apiLeaders[3]?.name) ||
      validName(savedLd.spokesperson?.name) ||
      validName(geoLeaders[3]?.name) ||
      validName(repSpokes?.name) ||
      '';

    const list = [
      {
        name: mayorName,
        role: apiLeaders[0]?.role || savedLd.mayor?.designation || geoLeaders[0]?.role || repChair?.designation || (isMun ? 'नगर प्रमुख' : 'गाउँपालिका अध्यक्ष'),
        phone: apiLeaders[0]?.phone || savedLd.mayor?.phone || geoLeaders[0]?.phone || repChair?.phone || '',
        email: apiLeaders[0]?.email || savedLd.mayor?.email || repChair?.email || '',
        initials: mayorName.slice(0, 2),
        photoUrl: findPhotoUrl(mayorName, apiLeaders[0]?.photoUrl || savedLd.mayor?.photoUrl || geoLeaders[0]?.photoUrl || repChair?.photoUrl),
      },
      {
        name: deputyName,
        role: apiLeaders[1]?.role || savedLd.deputyMayor?.designation || geoLeaders[1]?.role || repVice?.designation || (isMun ? 'नगर उपप्रमुख' : 'गाउँपालिका उपाध्यक्ष'),
        phone: apiLeaders[1]?.phone || savedLd.deputyMayor?.phone || geoLeaders[1]?.phone || repVice?.phone || '',
        email: apiLeaders[1]?.email || savedLd.deputyMayor?.email || repVice?.email || '',
        initials: deputyName.slice(0, 2),
        photoUrl: findPhotoUrl(deputyName, apiLeaders[1]?.photoUrl || savedLd.deputyMayor?.photoUrl || geoLeaders[1]?.photoUrl || repVice?.photoUrl),
      },
      {
        name: caoName,
        role: apiLeaders[2]?.role || savedLd.chiefOfficer?.designation || geoLeaders[2]?.role || repCao?.designation || 'प्रमुख प्रशासकीय अधिकृत',
        phone: apiLeaders[2]?.phone || savedLd.chiefOfficer?.phone || geoLeaders[2]?.phone || repCao?.phone || '',
        email: apiLeaders[2]?.email || savedLd.chiefOfficer?.email || repCao?.email || '',
        initials: caoName.slice(0, 2),
        photoUrl: findPhotoUrl(caoName, apiLeaders[2]?.photoUrl || savedLd.chiefOfficer?.photoUrl || geoLeaders[2]?.photoUrl || repCao?.photoUrl),
      },
    ];

    if (spokesName) {
      list.push({
        name: spokesName,
        role: apiLeaders[3]?.role || savedLd.spokesperson?.designation || geoLeaders[3]?.role || repSpokes?.designation || 'प्रवक्ता',
        phone: apiLeaders[3]?.phone || savedLd.spokesperson?.phone || geoLeaders[3]?.phone || repSpokes?.phone || '',
        email: apiLeaders[3]?.email || savedLd.spokesperson?.email || repSpokes?.email || '',
        initials: spokesName.slice(0, 2),
        photoUrl: findPhotoUrl(spokesName, apiLeaders[3]?.photoUrl || savedLd.spokesperson?.photoUrl || geoLeaders[3]?.photoUrl || repSpokes?.photoUrl),
      });
    }
    return list;
  }, [livePalikaProfile, liveRepresentatives, geo, palikaName]);

  const mayorLeader = resolvedLeaders[0];
  const deputyLeader = resolvedLeaders[1];
  const caoLeader = resolvedLeaders[2];

  const defaultChairForeword = `संघीय लोकतान्त्रिक गणतन्त्रको संस्थागत विकाससँगै वि.सं. २०७४ देखि सुरु भएको स्थानीय सरकारको ${isTenYearContext ? '१० वर्षे निरन्तर यात्रामा' : 'कार्यकालमा'} ${palikaName}ले पूर्वाधार, शिक्षा, स्वास्थ्य, कृषि, पर्यटन र डिजिटल सुशासनका क्षेत्रमा उल्लेखनीय फड्को मारेको छ। नागरिकको विश्वास, जनप्रतिनिधिहरूको सामूहिक संकल्प र कर्मचारी साथीहरूको निरन्तर परिश्रमबाट हासिल भएका यी उपलब्धि तथा असल अभ्यासहरूलाई एक आधिकारिक पुस्तकका रूपमा सार्वजनिक गर्न पाउँदा मलाई अत्यन्त खुसी लागेको छ।`;
  const defaultViceChairForeword = `स्थानीय तहको योजना तर्जुमा, न्यायिक निरूपण, अनुगमन तथा सामाजिक समावेशीकरणको मर्मलाई आत्मसात् गर्दै ${palikaName}ले महिला, बालबालिका, ज्येष्ठ नागरिक, दलित तथा सीमान्तकृत समुदायको सशक्तीकरणलाई प्राथमिकतामा राखेको छ। यस प्रगति पुस्तकले विगतका सिकाइ र भावी समृद्धिको स्पष्ट मार्गचित्र प्रस्तुत गर्ने विश्वास लिएको छु।`;
  const defaultCaoForeword = `स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम तथ्य र प्रमाणमा आधारित योजना, पारदर्शी वित्तीय व्यवस्थापन र प्रविधिमैत्री सार्वजनिक सेवा प्रवाह हाम्रो प्रमुख प्रतिबद्धता हो। पालिकाको परिचय, भौगोलिक एवं जनसाङ्ख्यिक यथार्थ र क्षेत्रगत प्रगतिलाई एउटै डिजिटल तथा मुद्रणीय पुस्तिकामा समेटिएको यो प्रकाशन सबै सरोकारवालाका लागि उपयोगी सन्दर्भ सामग्री बन्नेछ।`;

  const displayPop = demo?.totalPopulation || report.kpis?.totalPopulation || 0;
  const displayHh = demo?.totalHouseholds || report.kpis?.totalHouseholds || 0;
  const displayArea = geo?.areaSqKm || report.kpis?.areaSqKm || 0;
  const displayWards = geo?.totalWards || report.kpis?.wardCount || 0;

  const surveySummaryTag = hasHhSurvey
    ? `${npNum(survey?.surveyedHouseholds || 0)} घरधुरी सर्वेक्षण`
    : hasLandSurvey
      ? `${npNum(survey?.landUseSurvey?.totalCadastreParcels || survey?.landUseSurvey?.totalPolygons || 0)} कित्ता / भू-उपयोग सर्वेक्षण`
      : hasBaselineInd
        ? `${npNum(survey?.baselineIndicators?.length || 0)} आधारभूत सर्वेक्षण सूचक`
        : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* ── MINIMAL SINGLE-LINE BOOK ACTION BAR (No-Print) ────────────────── */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '0.7rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <BookOpen size={17} color="#0B3B66" />
            <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A' }}>
              पुस्तक प्रकाशन — {palikaName}
            </span>
            <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
              ({npNum(sourceRecords.length)} अभिलेख • {npNum(bestPracticesList.length)} असल अभ्यास)
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setEditorialStatus(null);
                setEditorialDraft({
                  publicationEdition: bookEditorial?.publicationEdition || 'प्रथम संस्करण • वि.सं. २०८३/०८४',
                  chairForeword: bookEditorial?.chairForeword || '',
                  viceChairForeword: bookEditorial?.viceChairForeword || '',
                  caoForeword: bookEditorial?.caoForeword || '',
                  introNarrative: bookEditorial?.introNarrative || '',
                  geoNarrative: bookEditorial?.geoNarrative || '',
                  demoNarrative: bookEditorial?.demoNarrative || '',
                  closingNote: bookEditorial?.closingNote || '',
                });
                setShowEditorialModal(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.44rem 0.78rem',
                borderRadius: '8px',
                border: '1px solid #F59E0B',
                backgroundColor: '#FFFBEB',
                color: '#92400E',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Edit3 size={14} />
              <span>मन्तव्य र भाषागत पाठ सम्पादन</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSectionOptions((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.44rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: showSectionOptions ? '#EFF6FF' : '#F8FAFC',
                color: '#1E293B',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <SlidersHorizontal size={14} />
              <span>खण्ड छनोट</span>
            </button>

            <select
              value={trimSize}
              onChange={(e) => setTrimSize(e.target.value as BookTrimSize)}
              style={{
                padding: '0.44rem 0.65rem',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: '#0F172A',
              }}
            >
              <option value="A4">A4 साइज</option>
              <option value="B5">B5 पुस्तिका साइज</option>
            </select>

            <button
              type="button"
              onClick={() =>
                printBookContainer(
                  'printable-progress-book-publication',
                  trimSize,
                  `${palikaName} — ${bookMainTitle}`,
                )
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.48rem 1rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0B3B66',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <Printer size={15} />
              <span>पुस्तक प्रिन्ट / PDF</span>
            </button>
          </div>
        </div>

        {/* Collapsible Section Checkboxes (Hidden by default for clean screen) */}
        {showSectionOptions && (
          <div
            style={{
              display: 'flex',
              gap: '0.85rem',
              flexWrap: 'wrap',
              fontSize: '0.75rem',
              color: '#334155',
              paddingTop: '0.55rem',
              borderTop: '1px dashed #CBD5E1',
            }}
          >
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeCover} onChange={(e) => setIncludeCover(e.target.checked)} />
              कभर र नेतृत्व
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeForewords} onChange={(e) => setIncludeForewords(e.target.checked)} />
              शुभकामना र मन्तव्य
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeToc} onChange={(e) => setIncludeToc(e.target.checked)} />
              विषय सूची
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeGeography} onChange={(e) => setIncludeGeography(e.target.checked)} />
              १. भौगोलिक तथा प्रशासनिक अवस्थिति
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeDemographics} onChange={(e) => setIncludeDemographics(e.target.checked)} />
              २. तथ्याङ्क र जनसांख्यिकी विश्लेषण
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeSurvey} onChange={(e) => setIncludeSurvey(e.target.checked)} />
              २.ख सर्वेक्षण विवरण
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeWardSnapshots} onChange={(e) => setIncludeWardSnapshots(e.target.checked)} />
              ३. विस्तृत वडा परिचय ({npNum(filteredLiveWards.length)})
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeTourismEnterprise} onChange={(e) => setIncludeTourismEnterprise(e.target.checked)} />
              ४. पर्यटन, सम्पदा र उद्यमशीलता
            </label>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                cursor: includeTourismEnterprise ? 'pointer' : 'not-allowed',
                opacity: includeTourismEnterprise ? 1 : 0.5,
              }}
            >
              <input
                type="checkbox"
                checked={includeFullBusinessList}
                disabled={!includeTourismEnterprise}
                onChange={(e) => setIncludeFullBusinessList(e.target.checked)}
              />
              ४.४ पूरा व्यवसाय सूची ({npNum(Number(liveBusinessStats?.totalRegistered || 0))})
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeBeforeAfter} onChange={(e) => setIncludeBeforeAfter(e.target.checked)} />
              ५. तुलनात्मक प्रगति
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeBestPracticesChapter} onChange={(e) => setIncludeBestPracticesChapter(e.target.checked)} />
              ६. असल अभ्यास ({npNum(bestPracticesList.length)})
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeStoriesAndPhotos} onChange={(e) => setIncludeStoriesAndPhotos(e.target.checked)} />
              फोटो र सफलताका कथा
            </label>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* PRESS-READY EDITORIAL BOOK ROOT                                        */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div
        id="printable-progress-book-publication"
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          border: '1px solid #CBD5E1',
          padding: '2.25rem 2.4rem',
          maxWidth: trimSize === 'B5' ? '760px' : '960px',
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box',
          color: '#0F172A',
          boxShadow: '0 8px 30px rgba(15, 23, 42, 0.06)',
        }}
      >
        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* 0. CLASSIC ROYAL EDITORIAL BOOK COVER                                */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeCover && (
          <div
            className="book-cover-sheet"
            style={{
              border: '3px double #0B3B66',
              outline: '1px solid #D97706',
              outlineOffset: '-8px',
              borderRadius: '6px',
              padding: '2.5rem 2.2rem',
              minHeight: '800px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textAlign: 'center',
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 65%, #F1F5F9 100%)',
              marginBottom: '2rem',
            }}
          >
            {/* Top Royal Header */}
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#991B1B', letterSpacing: '0.05em' }}>
                नेपाल सरकार • स्थानीय तह आधिकारिक प्रकाशन
              </div>
              <div style={{ width: '64px', height: '2px', backgroundColor: '#D97706', margin: '0.55rem auto 1rem' }} />
              <img
                src={logoUrl}
                alt={palikaName}
                style={{ width: '84px', height: '84px', objectFit: 'contain', margin: '0 auto 0.65rem', display: 'block' }}
              />
              <h2 style={{ fontSize: '1.65rem', fontWeight: 900, color: '#0B3B66', margin: '0.1rem 0' }}>
                {palikaName}
              </h2>
              <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#1E293B' }}>{officeTitle}</div>
              {(district || province) && (
                <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '0.2rem' }}>
                  {[geo?.headquarters, district, province].filter(Boolean).join(' • ')}
                </div>
              )}
              {palikaSlogan && (
                <div style={{ fontSize: '0.78rem', color: '#065F46', fontStyle: 'italic', fontWeight: 600, marginTop: '0.35rem' }}>
                  &ldquo;{palikaSlogan}&rdquo;
                </div>
              )}
            </div>

            {/* Optional Cover Panorama / Landmark Photo (Auto-displayed when uploaded) */}
            {coverHeroPhoto && (
              <div style={{ margin: '1.1rem auto 0.5rem', width: '100%', maxWidth: '640px' }}>
                <img
                  src={coverHeroPhoto}
                  alt={palikaName}
                  style={{
                    width: '100%',
                    height: '190px',
                    objectFit: 'cover',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                  }}
                />
              </div>
            )}

            {/* Main Title Centerpiece */}
            <div style={{ margin: '1.25rem auto', maxWidth: '680px' }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '0.28rem 1rem',
                  borderRadius: '4px',
                  border: '1px solid #0B3B66',
                  color: '#0B3B66',
                  backgroundColor: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  marginBottom: '0.85rem',
                }}
              >
                {selectedWard > 0 ? `वडा नं. ${npNum(selectedWard)} विशेष खण्ड` : npText(termRangeLabel)}
              </div>
              <h1 style={{ fontSize: '1.9rem', lineHeight: 1.38, fontWeight: 900, color: '#0A2540', margin: '0 0 0.75rem' }}>
                {bookMainTitle}
              </h1>
              <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.65, margin: 0 }}>{bookSubtitle}</p>

              {/* Clean 4-Metric Cover Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '0.5rem',
                  marginTop: '1.5rem',
                  padding: '0.8rem 0.6rem',
                  borderTop: '1.5px solid #0B3B66',
                  borderBottom: '1.5px solid #0B3B66',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.67rem', color: '#64748B', fontWeight: 700 }}>क्षेत्रफल / वडा</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#0B3B66', marginTop: '2px' }}>
                    {npText(displayArea)} व.कि.मि.
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#475569' }}>{npNum(displayWards)} वडा</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.67rem', color: '#64748B', fontWeight: 700 }}>जनसंख्या / घरधुरी</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>
                    {npNum(displayPop)}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#475569' }}>{npNum(displayHh)} घरधुरी</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.67rem', color: '#64748B', fontWeight: 700 }}>
                    {hasSurvey ? 'सम्पन्न सर्वेक्षण' : 'विषयगत क्षेत्र'}
                  </div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#065F46', marginTop: '2px' }}>
                    {hasHhSurvey
                      ? `${npNum(survey?.surveyedHouseholds || 0)} घर`
                      : hasLandSurvey
                        ? `${npNum(survey?.landUseSurvey?.totalCadastreParcels || 0)} कित्ता`
                        : `${npNum(chapters.length)} क्षेत्र`}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#475569' }}>
                    {hasHhSurvey ? 'घरधुरी लगत' : hasLandSurvey ? 'भू-उपयोग GIS' : 'LGOA २०७४'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.67rem', color: '#64748B', fontWeight: 700 }}>प्रगति र असल अभ्यास</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#B45309', marginTop: '2px' }}>
                    {npNum(sourceRecords.length)} अभिलेख
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#065F46', fontWeight: 700 }}>
                    ★ {npNum(bestPracticesList.length)} असल अभ्यास
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Publisher Colophon */}
            <div style={{ fontSize: '0.78rem', color: '#475569', paddingTop: '0.75rem' }}>
              <div style={{ fontWeight: 800, color: '#0F172A' }}>
                प्रकाशक: {officeName} (योजना, अनुगमन तथा तथ्याङ्क शाखा)
              </div>
              <div style={{ marginTop: '0.2rem' }}>
                प्रकाशन मिति: वि.सं. {todayBs} • चालु आ.व. {fiscalYearNp}
                {geo?.website ? ` • ${geo.website}` : ''}
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* FRONT MATTER: LEADERSHIP, EDITORIAL NOTE & TABLE OF CONTENTS         */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <div className={includeCover ? 'book-page-break' : ''} style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          <CentralLetterheadHeader
            branchTitle="पालिका पार्श्वचित्र, आवधिक प्रगति तथा असल अभ्यास प्रकाशन"
            patraSankhya={fiscalYearNp}
            chalaniNo={selectedWard > 0 ? `वडा नं. ${npNum(selectedWard)}` : 'समग्र पालिका'}
            dateBs={todayBs}
            showNepalSambat={true}
          />

          {/* Executive Leadership Roster */}
          {includeCover && resolvedLeaders.length > 0 && (
            <div className="book-avoid-break">
              <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#0B3B66', borderBottom: '1.5px solid #0B3B66', paddingBottom: '0.3rem', marginBottom: '0.75rem' }}>
                {palikaName} — कार्यपालिका प्रमुख नेतृत्व तथा पदाधिकारीहरू
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(4, resolvedLeaders.length)}, 1fr)`, gap: '0.75rem' }}>
                {resolvedLeaders.slice(0, 4).map((ld, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '0.75rem 0.6rem',
                      textAlign: 'center',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    {ld.photoUrl ? (
                      <img
                        src={ld.photoUrl}
                        alt={ld.name}
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          margin: '0 auto 0.45rem',
                          display: 'block',
                          border: '2px solid #0B3B66',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '50%',
                          backgroundColor: '#F1F5F9',
                          color: '#0B3B66',
                          fontWeight: 900,
                          fontSize: '0.88rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          margin: '0 auto 0.45rem',
                          border: '1.5px solid #CBD5E1',
                        }}
                      >
                        {ld.initials || ld.name.slice(0, 2)}
                      </div>
                    )}
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>{ld.name}</div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0B3B66', marginTop: '2px' }}>{ld.role}</div>
                    {ld.phone && ld.phone !== '-' && (
                      <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '2px' }}>{npText(ld.phone)}</div>
                    )}
                  </div>
                ))}
              </div>
              <p
                style={{
                  margin: '0.85rem 0 0',
                  padding: '0.7rem 0.95rem',
                  borderLeft: '3px solid #D97706',
                  backgroundColor: '#F8FAFC',
                  fontSize: '0.78rem',
                  color: '#334155',
                  lineHeight: 1.65,
                }}
              >
                <strong>प्रकाशकीय नोट:</strong> यस आधिकारिक पुस्तिकामा सर्वप्रथम <strong>{palikaName}</strong> को भौगोलिक तथा
                प्रशासनिक परिचय, जनसाङ्ख्यिक संरचना{hasSurvey ? ', पालिकाबाट सम्पन्न सर्वेक्षणको यथार्थ विवरण' : ''} र सोपश्चात्{' '}
                <strong>{npText(termRangeLabel)}</strong> मा हासिल गरिएका समग्र उपलब्धि, नमुना असल अभ्यास तथा स्थानीय सरकार सञ्चालन ऐन,
                २०७४ बमोजिमका विषयगत प्रगति विवरणहरू क्रमबद्ध रूपमा प्रस्तुत गरिएको छ।
              </p>
            </div>
          )}

          {/* Forewords / Messages from Palika Leadership */}
          {includeForewords && (
            <div className="book-page-break" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ borderBottom: '2px solid #0B3B66', paddingBottom: '0.35rem', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 900, color: '#0B3B66', margin: 0 }}>
                  शुभकामना तथा मन्तव्य
                </h2>
                <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>
                  {bookEditorial?.publicationEdition || 'प्रथम संस्करण'}
                </span>
              </div>

              {[
                {
                  leader: mayorLeader,
                  fallbackTitle: geo?.isUrban ? 'नगर प्रमुख' : 'गाउँपालिका अध्यक्ष',
                  heading: geo?.isUrban ? 'नगर प्रमुखको मन्तव्य' : 'गाउँपालिका अध्यक्षको मन्तव्य',
                  message: bookEditorial?.chairForeword?.trim() || defaultChairForeword,
                  accent: '#0B3B66',
                },
                {
                  leader: deputyLeader,
                  fallbackTitle: geo?.isUrban ? 'नगर उपप्रमुख' : 'गाउँपालिका उपाध्यक्ष',
                  heading: geo?.isUrban ? 'नगर उपप्रमुखको मन्तव्य' : 'गाउँपालिका उपाध्यक्षको मन्तव्य',
                  message: bookEditorial?.viceChairForeword?.trim() || defaultViceChairForeword,
                  accent: '#059669',
                },
                {
                  leader: caoLeader,
                  fallbackTitle: 'प्रमुख प्रशासकीय अधिकृत',
                  heading: 'प्रमुख प्रशासकीय अधिकृतको भनाइ',
                  message: bookEditorial?.caoForeword?.trim() || defaultCaoForeword,
                  accent: '#B45309',
                },
              ].map((fw, idx) => (
                <div
                  key={idx}
                  className="book-avoid-break"
                  style={{
                    border: '1px solid #E2E8F0',
                    borderLeft: `4px solid ${fw.accent}`,
                    borderRadius: '8px',
                    padding: '0.85rem 1rem',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    gap: '0.9rem',
                    alignItems: 'flex-start',
                  }}
                >
                  <div style={{ width: '74px', flexShrink: 0, textAlign: 'center' }}>
                    {fw.leader?.photoUrl ? (
                      <img
                        src={fw.leader.photoUrl}
                        alt={fw.leader.name}
                        style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: `2px solid ${fw.accent}` }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: '50%',
                          backgroundColor: '#EFF6FF',
                          color: fw.accent,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 900,
                          fontSize: '0.95rem',
                          margin: '0 auto',
                          border: `2px solid ${fw.accent}`,
                        }}
                      >
                        {fw.leader?.initials || (fw.leader?.name ? fw.leader.name.slice(0, 2) : 'पा')}
                      </div>
                    )}
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#0F172A', marginTop: '4px', lineHeight: 1.25 }}>
                      {fw.leader?.name && fw.leader.name !== 'प्रविष्ट गर्न बाँकी' ? fw.leader.name : fw.fallbackTitle}
                    </div>
                    <div style={{ fontSize: '0.64rem', color: '#64748B', marginTop: '1px' }}>
                      {fw.leader?.role || fw.fallbackTitle}
                    </div>
                    {fw.leader?.phone && fw.leader.phone !== '-' && (
                      <div style={{ fontSize: '0.62rem', color: '#0284C7', fontWeight: 600, marginTop: '2px' }}>
                        {npText(fw.leader.phone)}
                      </div>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: fw.accent, marginBottom: '0.35rem' }}>
                      {fw.heading}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.79rem', color: '#1E293B', lineHeight: 1.75, textAlign: 'justify', whiteSpace: 'pre-line' }}>
                      “{fw.message}”
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <BookTocAndPartOneSection
            includeToc={includeToc}
            includeGeography={includeGeography}
            includeDemographics={includeDemographics}
            includeSurvey={includeSurvey}
            hasSurvey={hasSurvey}
            surveySummaryTag={surveySummaryTag}
            isTenYearContext={isTenYearContext}
            includeTourismEnterprise={includeTourismEnterprise}
            tourismCount={liveDestinations.length}
            businessCount={Number(liveBusinessStats?.totalRegistered || 0)}
            includeBestPracticesChapter={includeBestPracticesChapter}
            bestPracticesCount={bestPracticesList.length}
            chapters={chapters}
            includeWardSnapshots={includeWardSnapshots}
            filteredLiveWardsCount={filteredLiveWards.length}
            palikaName={palikaName}
            district={district}
            province={province}
            demoCensusYear={demo?.censusYear}
            geo={geo}
            sevenIntroSections={sevenIntroSections}
            coverHeroPhoto={coverHeroPhoto}
            palikaGallery={palikaGallery}
          />
        </div>

        {/* PART 2: DEMOGRAPHICS, DATA ANALYSIS & SURVEY REPORT */}
        <BookDemographicsSurveySummarySection
          palikaName={palikaName}
          includeDemographics={includeDemographics}
          demo={demo}
          demographicNarrativeProse={demographicNarrativeProse}
          filteredWardSummaries={filteredWardSummaries}
          includeSurvey={includeSurvey}
          hasSurvey={hasSurvey}
          survey={survey}
          hasHhSurvey={hasHhSurvey}
          hasLandSurvey={hasLandSurvey}
          hasBaselineInd={hasBaselineInd}
          surveySummaryTag={surveySummaryTag}
          termRangeLabel={termRangeLabel}
          isTenYearContext={isTenYearContext}
          report={report}
          includeBeforeAfter={includeBeforeAfter}
          sectionMode="demographics_survey"
        />

        {/* PART 3: DETAILED WARD PROFILES (वडा नं. १ देखि ८ सम्मको विस्तृत वडा परिचय) */}
        {includeWardSnapshots && (
          <BookWardSnapshotsSection
            palikaName={palikaName}
            filteredLiveWards={filteredLiveWards}
          />
        )}

        {/* PART 4: TOURISM, HERITAGE & ENTERPRISE MANAGEMENT SYSTEM */}
        {includeTourismEnterprise && (
          <BookTourismEnterpriseSection
            palikaName={palikaName}
            selectedWard={selectedWard}
            destinations={liveDestinations}
            hotels={liveHotels}
            localProducts={liveLocalProducts}
            heritageSites={liveHeritageSites}
            cooperatives={liveCooperatives}
            businessStats={liveBusinessStats}
            includeStoriesAndPhotos={includeStoriesAndPhotos}
            includeFullBusinessList={includeFullBusinessList}
            onToggleFullBusinessList={() => setIncludeFullBusinessList((v) => !v)}
            businesses={liveBusinesses}
            isLoadingBusinesses={isLoadingBusinesses}
          />
        )}

        {/* PART 5: EXECUTIVE PROGRESS SUMMARY & COMPARATIVE TABLE */}
        <BookDemographicsSurveySummarySection
          palikaName={palikaName}
          includeDemographics={includeDemographics}
          demo={demo}
          demographicNarrativeProse={demographicNarrativeProse}
          filteredWardSummaries={filteredWardSummaries}
          includeSurvey={includeSurvey}
          hasSurvey={hasSurvey}
          survey={survey}
          hasHhSurvey={hasHhSurvey}
          hasLandSurvey={hasLandSurvey}
          hasBaselineInd={hasBaselineInd}
          surveySummaryTag={surveySummaryTag}
          termRangeLabel={termRangeLabel}
          isTenYearContext={isTenYearContext}
          report={report}
          includeBeforeAfter={includeBeforeAfter}
          sectionMode="executive_summary"
        />

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 6: CLEAN BEST PRACTICES COMPENDIUM (LISA STANDARD)              */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeBestPracticesChapter && (
          <BookBestPracticesSection
            palikaName={palikaName}
            bestPracticesList={bestPracticesList}
            includeStoriesAndPhotos={includeStoriesAndPhotos}
          />
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 7: CHAPTERS 1..5 — DETAILED SECTORAL PROGRESS                   */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {!chapters.length ? (
          <div style={{ marginTop: '1.5rem', padding: '1.75rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
            चयन गरिएको अवधि वा वडामा हालसम्म प्रगति अभिलेख फेला परेन।
          </div>
        ) : (
          chapters.map((ch) => (
            <section key={ch.domain.id} className="book-page-break" style={{ marginTop: '2rem' }}>
              {chapterMasthead(
                `भाग ७ (अध्याय ${npNum(ch.chapterNo)}) • ${ch.domain.legalRef}`,
                ch.domain.titleNp,
                `जम्मा अभिलेख: ${npNum(ch.totalRecords)} • कुल यथार्थ खर्च: ${formatNprShort(ch.totalExpenditure)} • लाभान्वित: ${npNum(ch.totalBeneficiaries)} जना`,
                ch.domain.color,
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {ch.populatedModules.map(({ schema, records }) => {
                  const sectorFields = schema.fields.filter((f) => !STRUCTURED_META_KEYS.has(f.id));
                  const photoRecords = records.filter((r) => r.beforePhotoUrl || r.afterPhotoUrl);

                  return (
                    <div key={schema.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                      <div className="book-avoid-break" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1.5px solid #CBD5E1', paddingBottom: '0.28rem' }}>
                        <h3 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>{schema.title}</h3>
                        <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569' }}>
                          {npNum(records.length)} अभिलेख
                        </span>
                      </div>

                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#F8FAFC', color: '#1E293B', textAlign: 'left' }}>
                            <th style={{ padding: '0.38rem', border: '1px solid #CBD5E1', width: '34px', textAlign: 'center' }}>क्र.सं.</th>
                            <th style={{ padding: '0.38rem', border: '1px solid #CBD5E1' }}>आयोजना / उपलब्धि</th>
                            <th style={{ padding: '0.38rem', border: '1px solid #CBD5E1', width: '76px' }}>वडा / आ.व.</th>
                            <th style={{ padding: '0.38rem', border: '1px solid #CBD5E1', width: '92px', textAlign: 'right' }}>खर्च / प्रगति</th>
                            <th style={{ padding: '0.38rem', border: '1px solid #CBD5E1' }}>विषयगत सूचक</th>
                            <th style={{ padding: '0.38rem', border: '1px solid #CBD5E1' }}>
                              आधारभूत → {isTenYearContext ? '२०७९ → ' : ''}उपलब्धि
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {records.map((rec, idx) => {
                            const td = rec.thematicData || {};
                            const condBadge = CONDITION_BADGES[rec.condition] || CONDITION_BADGES.good;
                            const fieldLookup = [...sectorFields, ...(schema.legacyFieldDefs || [])];
                            const formatPair = (f: typeof sectorFields[number], rawVal: any) => {
                              if (rawVal === '' || rawVal === null || rawVal === undefined) return null;
                              let displayVal = npText(rawVal);
                              if (f.type === 'boolean') displayVal = rawVal ? 'छ' : 'छैन';
                              else if (f.type === 'select') {
                                displayVal = f.options?.find((o) => o.value === rawVal)?.label || displayVal;
                              }
                              const cleanLabel = getImpactFieldLabel(f, isTenYearContext).replace(' (पुरानो)', '');
                              return `${cleanLabel}: ${displayVal}${f.unit ? ` ${f.unit}` : ''}`;
                            };
                            const groupedPairs =
                              schema.indicatorGroups && schema.indicatorGroups.length > 0
                                ? schema.indicatorGroups
                                    .slice()
                                    .sort((a, b) => a.order - b.order)
                                    .map((g) => ({
                                      title: g.title,
                                      items: sectorFields
                                        .filter((f) => f.groupId === g.id)
                                        .map((f) => formatPair(f, td[f.id]))
                                        .filter(Boolean) as string[],
                                    }))
                                    .filter((g) => g.items.length > 0)
                                : [];
                            const dynamicPairs =
                              groupedPairs.length > 0
                                ? (schema.legacyFieldDefs || [])
                                    .map((f) => formatPair(f, td[f.id]))
                                    .filter(Boolean) as string[]
                                : (fieldLookup
                                    .map((f) => formatPair(f, td[f.id]))
                                    .filter(Boolean) as string[]);

                            return (
                              <tr key={rec.id}>
                                <td style={{ padding: '0.36rem', border: '1px solid #CBD5E1', textAlign: 'center', verticalAlign: 'top' }}>
                                  {npNum(idx + 1)}
                                </td>
                                <td style={{ padding: '0.36rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{rec.assetName}</div>
                                  <div style={{ fontSize: '0.65rem', color: '#64748B', marginTop: '2px' }}>
                                    अवस्था: {condBadge.label}
                                    {rec.toleBasti ? ` • स्थान: ${rec.toleBasti}` : ''}
                                  </div>
                                </td>
                                <td style={{ padding: '0.36rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  <div style={{ fontWeight: 700 }}>
                                    {rec.wardNumber > 0 ? `वडा ${npNum(rec.wardNumber)}` : 'पालिकास्तर'}
                                  </div>
                                  <div style={{ fontSize: '0.66rem', color: '#475569' }}>{npText(rec.fiscalYear)}</div>
                                </td>
                                <td style={{ padding: '0.36rem', border: '1px solid #CBD5E1', textAlign: 'right', verticalAlign: 'top' }}>
                                  <div style={{ fontWeight: 700 }}>{formatNprShort(rec.expenditureAmount)}</div>
                                  <div style={{ fontSize: '0.66rem', color: '#065F46', fontWeight: 700 }}>
                                    {npText(rec.physicalProgressPercent)}%
                                  </div>
                                  {(rec.beneficiaryPopulation || 0) > 0 && (
                                    <div style={{ fontSize: '0.64rem', color: '#64748B' }}>
                                      लाभग्राही: {npNum(rec.beneficiaryPopulation)}
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: '0.36rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  {groupedPairs.length > 0 || dynamicPairs.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      {groupedPairs.map((grp) => (
                                        <div key={grp.title}>
                                          <div style={{ fontWeight: 700, color: '#264F8B', fontSize: '0.68rem' }}>{grp.title}</div>
                                          {grp.items.map((item, i) => (
                                            <div key={i}>• {item}</div>
                                          ))}
                                        </div>
                                      ))}
                                      {dynamicPairs.map((item, i) => (
                                        <div key={`leg-${i}`}>• {item}</div>
                                      ))}
                                    </div>
                                  ) : (
                                    <span style={{ color: '#94A3B8' }}>—</span>
                                  )}
                                </td>
                                <td style={{ padding: '0.36rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  {td.baselineStatus && <div><strong>सुरु:</strong> {npText(td.baselineStatus)}</div>}
                                  {td.midterm2079Status && <div><strong>२०७९:</strong> {npText(td.midterm2079Status)}</div>}
                                  {td.achievedMilestone && <div style={{ color: '#065F46' }}><strong>उपलब्धि:</strong> {npText(td.achievedMilestone)}</div>}
                                  {!td.baselineStatus && !td.midterm2079Status && !td.achievedMilestone && <span style={{ color: '#94A3B8' }}>—</span>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {/* Before/After Photo Showcase for this Subsector */}
                      {includeStoriesAndPhotos && photoRecords.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.6rem', marginTop: '0.2rem' }}>
                          {photoRecords.map((rec) => (
                            <div key={`${rec.id}-ph`} className="book-avoid-break" style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC', fontSize: '0.72rem' }}>
                              <div style={{ fontWeight: 800, color: '#0F172A', marginBottom: '0.3rem' }}>
                                {rec.assetName} ({rec.wardNumber > 0 ? `वडा ${npNum(rec.wardNumber)}` : 'पालिकास्तर'})
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                {rec.beforePhotoUrl && (
                                  <div>
                                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '3px', marginBottom: '2px' }}>
                                      <Camera size={10} /> पहिले
                                    </div>
                                    <img src={rec.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '90px', objectFit: 'cover', borderRadius: '4px' }} />
                                  </div>
                                )}
                                {rec.afterPhotoUrl && (
                                  <div>
                                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#065F46', display: 'flex', alignItems: 'center', gap: '3px', marginBottom: '2px' }}>
                                      <Camera size={10} /> पछि
                                    </div>
                                    <img src={rec.afterPhotoUrl} alt="After" style={{ width: '100%', height: '90px', objectFit: 'cover', borderRadius: '4px' }} />
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* FINAL PART: OFFICIAL SIGN-OFF, DIGITAL VERIFICATION & COLOPHON       */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <div className="book-page-break book-avoid-break" style={{ marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '2px solid #0B3B66' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.85rem', textAlign: 'center' }}>
            प्रतिवेदन प्रमाणीकरण तथा आधिकारिक प्रकाशन अभिलेख ({palikaName})
          </h3>
          {bookEditorial?.closingNote?.trim() && (
            <p style={{ margin: '0 0 1rem', padding: '0.7rem 0.95rem', backgroundColor: '#F8FAFC', borderLeft: '3px solid #0B3B66', fontSize: '0.78rem', color: '#334155', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
              {bookEditorial.closingNote.trim()}
            </p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', paddingTop: '2rem', textAlign: 'center', fontSize: '0.8rem', color: '#334155' }}>
            <div>
              <div style={{ borderTop: '1px solid #64748B', paddingTop: '0.45rem', fontWeight: 800, color: '#0F172A' }}>
                योजना, अनुगमन तथा तथ्याङ्क शाखा प्रमुख
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>तयार गर्ने</div>
            </div>
            <div>
              <div style={{ borderTop: '1px solid #64748B', paddingTop: '0.45rem', fontWeight: 800, color: '#0F172A' }}>
                {caoLeader?.name && caoLeader.name !== 'प्रविष्ट गर्न बाँकी' ? caoLeader.name : 'प्रमुख प्रशासकीय अधिकृत'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                {caoLeader?.role || 'प्रमुख प्रशासकीय अधिकृत'} (प्रमाणित गर्ने)
              </div>
            </div>
            <div>
              <div style={{ borderTop: '1px solid #64748B', paddingTop: '0.45rem', fontWeight: 800, color: '#0F172A' }}>
                {mayorLeader?.name && mayorLeader.name !== 'प्रविष्ट गर्न बाँकी'
                  ? mayorLeader.name
                  : geo?.isUrban
                    ? 'नगर प्रमुख'
                    : 'गाउँपालिका अध्यक्ष'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                {mayorLeader?.role || (geo?.isUrban ? 'नगर प्रमुख' : 'गाउँपालिका अध्यक्ष')} (स्वीकृत गर्ने)
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px dashed #94A3B8', backgroundColor: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.73rem', color: '#475569' }}>
            <div>
              <strong style={{ color: '#0B3B66' }}>डिजिटल संस्करण तथा प्रकाशन विवरण:</strong> {bookEditorial?.publicationEdition || 'प्रथम संस्करण'} • प्रकाशन मिति: {todayBs}
              <div style={{ marginTop: '2px' }}>लाइभ डिजिटल पोर्टल: <strong>{typeof window !== 'undefined' ? window.location.origin : ''}/progress-reports</strong></div>
            </div>
            <div style={{ fontWeight: 700, color: '#065F46' }}>✓ डिजिटल नगरपालिका ट्विन प्रणालीबाट प्रमाणित</div>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <CentralLetterheadFooter />
          </div>
        </div>
      </div>

      {/* ── EDITORIAL MODAL (Forewords & Narrative Prose Editor) ─────────── */}
      <BookEditorialModal
        isOpen={showEditorialModal}
        palikaName={palikaName}
        editorialDraft={editorialDraft}
        editorialStatus={editorialStatus}
        isSaving={saveEditorialMutation.isPending}
        onChangeDraft={setEditorialDraft}
        onClose={() => setShowEditorialModal(false)}
        onSave={() => {
          setEditorialStatus(null);
          saveEditorialMutation.mutate(editorialDraft);
        }}
      />
    </div>
  );
};

export default BookPublicationView;

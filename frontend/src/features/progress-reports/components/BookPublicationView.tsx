import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Camera,
  Edit3,
  Printer,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api } from '../../../api/client';
import { municipalityApi } from '../../../api/municipality';
import { representativesApi, type Representative } from '../../../api/representatives';
import type { GeneratedReportData, ThematicRecordItem } from '../../../api/reports';
import type { WardProfileSummaryData } from '../../palika-profile/components/WardSocioEconomicProfilePanel';
import {
  LGOA_DOMAINS,
  THEMATIC_MODULE_SCHEMAS,
  getBestPracticeCategoryMeta,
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

export interface BookPublicationViewProps {
  report: GeneratedReportData;
  reportType: '1_year' | '5_year' | '10_year' | 'best_practice';
  selectedWard: number;
  isTenYearTenure: boolean;
  termRangeLabel: string;
}

type BookTrimSize = 'A4' | 'B5';

const STRUCTURED_META_KEYS = new Set([
  'lgoaDomain',
  'lgoaSectionRef',
  'baselineStatus',
  'midterm2079Status',
  'fiveYearTarget',
  'achievedMilestone',
  'isBestPractice',
  'narrativeHighlight',
  'bestPracticeCategory',
  'innovationMethod',
  'costOrTimeSavingNote',
  'replicabilityNote',
  'decisionOrPolicyRef',
]);

function printBookContainer(elementId: string, trimSize: BookTrimSize, docTitle: string) {
  const el = document.getElementById(elementId);
  if (!el) {
    window.print();
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const pri = iframe.contentWindow;
  const doc = iframe.contentDocument || pri?.document;
  if (!doc || !pri) {
    window.print();
    return;
  }

  let stylesHtml = '';
  document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    stylesHtml += node.outerHTML;
  });

  const pageCssSize = trimSize === 'B5' ? '176mm 250mm' : 'A4 portrait';
  const maxWidthCss = trimSize === 'B5' ? '176mm' : '210mm';

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="ne">
      <head>
        <meta charset="utf-8" />
        <title>${docTitle}</title>
        ${stylesHtml}
        <style>
          @page {
            size: ${pageCssSize};
            margin: 13mm 14mm 16mm 14mm;
            @bottom-center {
              content: "— पृष्ठ " counter(page) " —";
              font-size: 9pt;
              color: #475569;
            }
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #0f172a !important;
            font-family: 'Noto Sans Devanagari', 'Mukta', sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #${elementId} {
            max-width: ${maxWidthCss} !important;
            margin: 0 auto !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
          .book-page-break {
            break-before: page !important;
            page-break-before: always !important;
          }
          .book-avoid-break {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .book-cover-sheet {
            min-height: ${trimSize === 'B5' ? '218mm' : '262mm'} !important;
            box-shadow: none !important;
          }
          table {
            border-collapse: collapse !important;
            width: 100% !important;
          }
          thead {
            display: table-header-group !important;
          }
          tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .no-print, button {
            display: none !important;
          }
        </style>
      </head>
      <body>${el.outerHTML}</body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    try {
      pri.focus();
      pri.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }
  }, 450);
}

const chapterMasthead = (
  partLabel: string,
  title: string,
  subtitle?: string,
  accentColor = '#0B3B66',
) => (
  <div
    className="book-avoid-break"
    style={{
      borderBottom: `2px solid ${accentColor}`,
      paddingBottom: '0.6rem',
      marginBottom: '1rem',
    }}
  >
    <div
      style={{
        fontSize: '0.72rem',
        fontWeight: 800,
        color: '#B45309',
        letterSpacing: '0.03em',
        marginBottom: '0.18rem',
      }}
    >
      {partLabel}
    </div>
    <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: '#0F172A', margin: 0, lineHeight: 1.3 }}>
      {title}
    </h2>
    {subtitle && (
      <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.25rem' }}>{subtitle}</div>
    )}
  </div>
);

interface PalikaIntroSection {
  num: string;
  title: string;
  body: string;
}

function buildSevenIntroSections(
  palikaName: string,
  district: string,
  province: string,
  geo: NonNullable<GeneratedReportData['foundationContext']>['geography'] | undefined,
  demo: NonNullable<GeneratedReportData['foundationContext']>['demographics'] | undefined,
): PalikaIntroSection[] {
  const rawIntro = (geo?.introduction || '').trim();

  const headingPatterns: Array<{ key: string; patterns: string[] }> = [
    { key: 'intro', patterns: ['#पालिका : परिचय', '# पालिका : परिचय', 'पालिका : परिचय', 'परिचय'] },
    { key: 'geo', patterns: ['#भौगोलिक अवस्था र प्राकृतिक सम्पदा', '# भौगोलिक अवस्था र प्राकृतिक सम्पदा', 'भौगोलिक अवस्था र प्राकृतिक सम्पदा'] },
    { key: 'religious', patterns: ['#धार्मिक तथा पर्यटकीय महत्व', '# धार्मिक तथा पर्यटकीय महत्व', 'धार्मिक तथा पर्यटकीय महत्व'] },
    { key: 'culture', patterns: ['#भाषा, कला, संस्कृति र परम्परा', '# भाषा, कला, संस्कृति र परम्परा', 'भाषा, कला, संस्कृति र परम्परा'] },
    { key: 'economy', patterns: ['#कृषि, पशुपालन तथा आर्थिक सम्भावना', '# कृषि, पशुपालन तथा आर्थिक सम्भावना', 'कृषि, पशुपालन तथा आर्थिक सम्भावना'] },
    { key: 'challenges', patterns: ['#विकासका सम्भावना र चुनौती', '# विकासका सम्भावना र चुनौती', 'विकासका सम्भावना र चुनौती'] },
    { key: 'conclusion', patterns: ['#निष्कर्ष', '# निष्कर्ष', 'निष्कर्ष'] },
  ];

  // Attempt to extract sections if the municipality's stored introduction already contains these headings
  const extracted: Record<string, string> = {};
  if (rawIntro) {
    const hits: Array<{ key: string; idx: number; len: number }> = [];
    for (const hp of headingPatterns) {
      for (const pat of hp.patterns) {
        const pos = rawIntro.indexOf(pat);
        if (pos !== -1) {
          hits.push({ key: hp.key, idx: pos, len: pat.length });
          break;
        }
      }
    }
    hits.sort((a, b) => a.idx - b.idx);
    if (hits.length >= 2) {
      hits.forEach((h, i) => {
        const start = h.idx + h.len;
        const end = i + 1 < hits.length ? hits[i + 1].idx : rawIntro.length;
        const chunk = rawIntro.slice(start, end).replace(/^[:：\-\s]+/, '').trim();
        if (chunk) extracted[h.key] = chunk;
      });
    } else {
      extracted.intro = rawIntro;
    }
  }

  const areaStr = geo?.areaSqKm ? `${npText(geo.areaSqKm)} वर्ग कि.मि.` : 'उल्लेखनीय क्षेत्रफल';
  const wardStr = geo?.totalWards ? `${npNum(geo.totalWards)} वटा वडा` : 'विभिन्न वडाहरू';
  const hqStr = geo?.headquarters ? `प्रशासनिक केन्द्र ${geo.headquarters} रहेको` : '';
  const locStr = [province, district ? `${district} जिल्ला` : ''].filter(Boolean).join(' अन्तर्गत ');
  const topCastes = (demo?.casteEthnicity || []).slice(0, 4).map((c) => c.name_np).filter(Boolean).join(', ');
  const topLangs = (demo?.motherTongue || []).slice(0, 3).map((m) => m.name_np).filter(Boolean).join(', ');
  const topReligions = (demo?.religion || []).slice(0, 3).map((r) => r.name_np).filter(Boolean).join(', ');

  return [
    {
      num: '१.१',
      title: 'पालिका : परिचय',
      body:
        extracted.intro ||
        `${locStr ? `${locStr}मा अवस्थित ` : ''}${palikaName} प्राकृतिक सौन्दर्य, सांस्कृतिक विविधता र विकासका प्रचुर सम्भावनाले भरिपूर्ण स्थानीय तह हो। ${hqStr ? `${hqStr} यस पालिकामा ` : 'यस पालिकामा '}जम्मा ${wardStr} रहेका छन् भने कुल क्षेत्रफल ${areaStr} फैलिएको छ। स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम नागरिकमैत्री सेवा प्रवाह, सुशासन र दिगो विकासमा यो पालिका निरन्तर क्रियाशील छ।`,
    },
    {
      num: '१.२',
      title: 'भौगोलिक अवस्था र प्राकृतिक सम्पदा',
      body:
        extracted.geo ||
        [
          geo?.geographyNote,
          `${palikaName}को भौगोलिक बनावट विविधतायुक्त छ${geo?.elevationMeters ? ` (उचाइ सीमा: ${npText(geo.elevationMeters)})` : ''}।`,
          geo?.majorRivers ? `यहाँका प्रमुख नदीनालाहरूमा ${geo.majorRivers} पर्दछन्।` : 'हरियाली वनजङ्गल, स्वच्छ पानीका मुहान, खोलानाला र जैविक विविधता यहाँका प्रमुख प्राकृतिक सम्पदा हुन्।',
        ]
          .filter(Boolean)
          .join(' '),
    },
    {
      num: '१.३',
      title: 'धार्मिक तथा पर्यटकीय महत्व',
      body:
        extracted.religious ||
        [
          geo?.majorReligiousSites || geo?.majorTouristSites
            ? `${palikaName} भित्र रहेका प्रमुख धार्मिक तथा पर्यटकीय स्थलहरूमा ${[geo?.majorReligiousSites, geo?.majorTouristSites].filter(Boolean).join(', ')} पर्दछन्।`
            : `${palikaName} धार्मिक आस्था, ऐतिहासिक सम्पदा र प्राकृतिक पर्यटनको दृष्टिले अत्यन्त महत्वपूर्ण स्थानीय तह हो।`,
          'यी धार्मिक, सांस्कृतिक तथा प्राकृतिक गन्तव्यहरूको संरक्षण, प्रवर्द्धन र पर्यटकीय पूर्वाधार विकासमार्फत आन्तरिक तथा बाह्य पर्यटन विस्तार गर्ने प्रशस्त सम्भावना रहेको छ।',
        ].join(' '),
    },
    {
      num: '१.४',
      title: 'भाषा, कला, संस्कृति र परम्परा',
      body:
        extracted.culture ||
        `${palikaName} जातीय, भाषिक, धार्मिक तथा सांस्कृतिक विविधताले सम्पन्न क्षेत्र हो। ${topCastes ? `यहाँ मुख्य रूपमा ${topCastes} लगायत विभिन्न समुदायको बसोबास रहेको छ। ` : ''}${topLangs ? `प्रमुख मातृभाषाहरूमा ${topLangs} बोलिन्छन् ` : ''}${topReligions ? `भने ${topReligions} लगायतका धर्म तथा संस्कृति मान्ने नागरिकहरूबीच आपसी सद्भाव र सहअस्तित्व कायम छ।` : 'परम्परागत मेलापर्व, मौलिक लोकसंस्कृति, भेषभूषा र रीतिरिवाज यस पालिकाको अमूल्य पहिचान हुन्।'}`,
    },
    {
      num: '१.५',
      title: 'कृषि, पशुपालन तथा आर्थिक सम्भावना',
      body:
        extracted.economy ||
        `${palikaName}का अधिकांश घरधुरीको मुख्य जीविकोपार्जनको आधार कृषि तथा पशुपालन हो। स्थानीय हावापानी अनुकूल खाद्यान्न, नगदे बाली, तरकारी, फलफूल खेती, पशुपालन, सहकारी प्रवर्द्धन, स्थानीय उद्यमशीलता तथा पर्या-पर्यटनको एकीकृत विकासमार्फत रोजगारी सिर्जना र आर्थिक समृद्धि हासिल गर्ने बलियो आधार रहेको छ।`,
    },
    {
      num: '१.६',
      title: 'विकासका सम्भावना र चुनौती',
      body:
        extracted.challenges ||
        `भौगोलिक विविधता, छरिएको बस्ती संरचना, सडक सञ्जालको स्तरोन्नति, गुणस्तरीय शिक्षा र स्वास्थ्य सेवामा समतामूलक पहुँच, विपद् जोखिम न्यूनीकरण तथा युवा पलायन रोक्नु प्रमुख चुनौतीका रूपमा रहेका छन्। अर्कोतर्फ डिजिटल सुशासन, कृषि आधुनिकीकरण, पर्यटन प्रवर्द्धन र वडागत तथ्याङ्कमा आधारित योजना तर्जुमाले दिगो र समावेशी विकासको स्पष्ट अवसर प्रदान गरेको छ।`,
    },
    {
      num: '१.७',
      title: 'निष्कर्ष',
      body:
        extracted.conclusion ||
        `समग्रमा, ${palikaName} प्राकृतिक सम्पदा, सांस्कृतिक विविधता र सक्रिय जनसहभागिताको संगम हो। वडागत वास्तविक जनसाङ्ख्यिक तथा आर्थिक तथ्याङ्कलाई आधार मानी पारदर्शी, जवाफदेही र परिणाममुखी बजेट तथा कार्यक्रम कार्यान्वयन गर्न सकेमा यस पालिकालाई समृद्ध, सुशासनयुक्त र नमुना स्थानीय तहका रूपमा स्थापित गर्न सकिन्छ।`,
    },
  ];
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
  const [includeBeforeAfter, setIncludeBeforeAfter] = useState(true);
  const [includeBestPracticesChapter, setIncludeBestPracticesChapter] = useState(true);
  const [includeWardSnapshots, setIncludeWardSnapshots] = useState(true);
  const [includeStoriesAndPhotos, setIncludeStoriesAndPhotos] = useState(true);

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
              १. पालिका चिनारी (७ खण्ड)
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeDemographics} onChange={(e) => setIncludeDemographics(e.target.checked)} />
              २. वडागत जनसाङ्ख्यिक र आर्थिक विवरण
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeSurvey} onChange={(e) => setIncludeSurvey(e.target.checked)} />
              ३. सर्वेक्षण विवरण
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeBeforeAfter} onChange={(e) => setIncludeBeforeAfter(e.target.checked)} />
              ४. तुलनात्मक तालिका
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeBestPracticesChapter} onChange={(e) => setIncludeBestPracticesChapter(e.target.checked)} />
              ५. असल अभ्यास ({npNum(bestPracticesList.length)})
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeWardSnapshots} onChange={(e) => setIncludeWardSnapshots(e.target.checked)} />
              वडा विशेष चिनारी ({npNum(filteredLiveWards.length)})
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

          {/* Classic Dotted Table of Contents */}
          {includeToc && (
            <div className="book-avoid-break" style={{ padding: '0.95rem 1.1rem', border: '1px solid #CBD5E1', borderRadius: '8px' }}>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0B3B66', margin: '0 0 0.7rem', borderBottom: '1.5px solid #0B3B66', paddingBottom: '0.3rem' }}>
                विषय सूची
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem' }}>
                {includeGeography && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                    <strong>भाग १: {palikaName} — परिचय, भूगोल, सम्पदा, संस्कृति, अर्थतन्त्र, सम्भावना र निष्कर्ष (७ खण्ड)</strong>
                    <span style={{ color: '#475569' }}>आधारभूत चिनारी</span>
                  </div>
                )}
                {includeDemographics && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                    <strong>भाग २: वडागत जनसाङ्ख्यिक तथा घरधुरी आर्थिक विवरण (२४ सूचक)</strong>
                    <span style={{ color: '#475569' }}>{npText(demo?.censusYear || '२०७८')}</span>
                  </div>
                )}
                {includeSurvey && hasSurvey && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                    <strong>भाग ३: स्थानीय तहबाट सम्पन्न सर्वेक्षण प्रतिवेदन</strong>
                    <span style={{ color: '#065F46', fontWeight: 700 }}>{surveySummaryTag}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                  <strong>भाग ४: {isTenYearContext ? '१० वर्षे' : '५ वर्षे'} कार्यकारी सारांश तथा तुलनात्मक प्रगति</strong>
                  <span style={{ color: '#475569' }}>आवधिक संश्लेषण</span>
                </div>
                {includeBestPracticesChapter && bestPracticesList.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                    <strong>भाग ५: स्थानीय तहका उत्कृष्ट असल अभ्यास तथा गौरवका कार्यहरू</strong>
                    <span style={{ color: '#065F46', fontWeight: 700 }}>{npNum(bestPracticesList.length)} केस-स्टडी</span>
                  </div>
                )}
                {chapters.map((ch) => (
                  <div key={ch.domain.id} style={{ borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.28rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#0F172A' }}>
                      <span>
                        भाग ६ (अध्याय {npNum(ch.chapterNo)}): {ch.domain.titleNp}
                      </span>
                      <span style={{ color: '#475569' }}>{npNum(ch.totalRecords)} अभिलेख</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', paddingLeft: '1rem', marginTop: '2px' }}>
                      {ch.populatedModules.map((m) => `${m.schema.category} (${npNum(m.records.length)})`).join(' • ')}
                    </div>
                  </div>
                ))}
                {includeWardSnapshots && filteredLiveWards.length > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                    <strong>भाग ७: वडागत संक्षिप्त चिनारी तथा प्रोफाइल ({npNum(filteredLiveWards.length)} वडा)</strong>
                    <span style={{ color: '#0B3B66', fontWeight: 700 }}>वडा खण्ड</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.1rem' }}>
                  <strong>अन्तिम खण्ड: प्रतिवेदन प्रमाणीकरण तथा प्रकाशन अभिलेख</strong>
                  <span style={{ color: '#475569' }}>अन्तिम पृष्ठ</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 1: PALIKA 7-PART INTRODUCTION & GEOGRAPHICAL PROFILE            */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeGeography && geo && (
          <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {chapterMasthead(
              'भाग १ • पालिका चिनारी, भौगोलिक अवस्था तथा विकास पृष्ठभूमि',
              `१. ${palikaName} : परिचय, सम्पदा, संस्कृति र आर्थिक सम्भावना`,
              `${[district ? `${district} जिल्ला` : '', province, geo.headquarters ? `केन्द्र: ${geo.headquarters}` : ''].filter(Boolean).join(' • ')}`,
            )}

            {/* 7 Official Narrative Sections */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {sevenIntroSections.map((sec, idx) => (
                <div
                  key={sec.num}
                  className="book-avoid-break"
                  style={{
                    borderLeft: '3px solid #0B3B66',
                    paddingLeft: '0.85rem',
                    paddingTop: '0.15rem',
                    paddingBottom: '0.15rem',
                  }}
                >
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 900, color: '#0B3B66', margin: '0 0 0.32rem' }}>
                    {sec.num} {sec.title}
                  </h3>
                  {idx === 0 && coverHeroPhoto ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1.35fr 1fr',
                        gap: '1rem',
                        alignItems: 'start',
                      }}
                    >
                      <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.75, color: '#1E293B', textAlign: 'justify' }}>
                        {npText(sec.body)}
                      </p>
                      <figure style={{ margin: 0 }}>
                        <img
                          src={coverHeroPhoto}
                          alt={palikaName}
                          style={{ width: '100%', height: '155px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #CBD5E1' }}
                        />
                        <figcaption style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '0.25rem', textAlign: 'center' }}>
                          तस्बिर: {palikaName}को भौगोलिक तथा प्राकृतिक परिदृश्य
                        </figcaption>
                      </figure>
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.75, color: '#1E293B', textAlign: 'justify' }}>
                      {npText(sec.body)}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Clean Administrative Facts + 4 Boundaries Side-by-Side */}
            <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.45rem' }}>
                  १.८ मुख्य प्रशासनिक तथा भौगोलिक विवरण
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                  <tbody>
                    {[
                      { k: 'स्थानीय तहको नाम', v: geo.municipalityName },
                      { k: 'तहको प्रकार / जिल्ला / प्रदेश', v: [geo.type, district, province].filter(Boolean).join(' • ') },
                      { k: 'प्रशासनिक केन्द्र', v: geo.headquarters || '—' },
                      { k: 'कुल क्षेत्रफल / वडा संख्या', v: `${npText(geo.areaSqKm)} वर्ग कि.मि. (${npNum(geo.totalWards)} वडा)` },
                      geo.elevationMeters ? { k: 'उचाइ सीमा', v: npText(geo.elevationMeters) } : null,
                      geo.coordinates?.lat
                        ? {
                            k: 'भौगोलिक अवस्थिति (GPS)',
                            v: `${npText(Number(geo.coordinates.lat).toFixed(4))}° उ., ${npText(Number(geo.coordinates.lng).toFixed(4))}° पू.`,
                          }
                        : null,
                    ]
                      .filter(Boolean)
                      .map((row: any, i) => (
                        <tr key={i}>
                          <td style={{ padding: '0.38rem 0.5rem', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', fontWeight: 700, color: '#475569', width: '44%' }}>
                            {row.k}
                          </td>
                          <td style={{ padding: '0.38rem 0.5rem', border: '1px solid #CBD5E1', fontWeight: 700, color: '#0F172A' }}>
                            {row.v}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.45rem' }}>
                  १.९ चार किल्ला भौगोलिक सिमाना
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                  <tbody>
                    {[
                      { dir: 'पूर्व (East)', val: geo.boundaries?.east },
                      { dir: 'पश्चिम (West)', val: geo.boundaries?.west },
                      { dir: 'उत्तर (North)', val: geo.boundaries?.north },
                      { dir: 'दक्षिण (South)', val: geo.boundaries?.south },
                    ].map((b, i) => (
                      <tr key={i}>
                        <td style={{ padding: '0.42rem 0.5rem', border: '1px solid #CBD5E1', width: '105px', fontWeight: 800, backgroundColor: '#F8FAFC', color: '#0B3B66' }}>
                          {b.dir}
                        </td>
                        <td style={{ padding: '0.42rem 0.5rem', border: '1px solid #CBD5E1', fontWeight: 600, color: '#0F172A' }}>
                          {b.val || 'पालिका सिमाना अभिलेख अनुसार'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {(geo.majorRivers || geo.majorTouristSites || geo.majorReligiousSites) && (
                  <div style={{ marginTop: '0.55rem', fontSize: '0.74rem', color: '#334155', lineHeight: 1.55 }}>
                    {geo.majorRivers && (
                      <div>
                        <strong>प्रमुख नदीनाला:</strong> {geo.majorRivers}
                      </div>
                    )}
                    {(geo.majorTouristSites || geo.majorReligiousSites) && (
                      <div>
                        <strong>प्रमुख सम्पदा / पर्यटन:</strong> {[geo.majorTouristSites, geo.majorReligiousSites].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Natural & Cultural Heritage + Photo Gallery (Photo-Ready for future uploads) */}
            {((geo.culturalIdentity?.length ?? 0) > 0 || palikaGallery.length > 0) && (
              <div className="book-avoid-break" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: 0 }}>
                  १.१० प्राकृतिक, धार्मिक तथा सांस्कृतिक पहिचान
                </h3>

                {(geo.culturalIdentity?.length ?? 0) > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.7rem' }}>
                    {geo.culturalIdentity.map((ci: any, idx: number) => (
                      <div
                        key={idx}
                        style={{
                          border: '1px solid #E2E8F0',
                          borderLeft: '3px solid #D97706',
                          borderRadius: '6px',
                          padding: '0.65rem 0.8rem',
                          backgroundColor: '#FFFFFF',
                          fontSize: '0.76rem',
                        }}
                      >
                        {ci.photoUrl && (
                          <img
                            src={ci.photoUrl}
                            alt={ci.title}
                            style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '4px', marginBottom: '0.45rem' }}
                          />
                        )}
                        <div style={{ fontWeight: 800, color: '#0F172A', marginBottom: '3px' }}>{ci.title}</div>
                        <div style={{ color: '#475569', lineHeight: 1.55 }}>{npText(ci.desc)}</div>
                      </div>
                    ))}
                  </div>
                )}

                {palikaGallery.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(3, palikaGallery.length)}, 1fr)`, gap: '0.7rem', marginTop: '0.2rem' }}>
                    {palikaGallery.slice(0, 3).map((ph, idx) => (
                      <figure key={idx} style={{ margin: 0, border: '1px solid #E2E8F0', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#F8FAFC' }}>
                        <img
                          src={ph.imageUrl}
                          alt={ph.title}
                          style={{ width: '100%', height: '120px', objectFit: 'cover', display: 'block' }}
                        />
                        <figcaption style={{ padding: '0.35rem 0.5rem', fontSize: '0.7rem', color: '#334155', fontWeight: 700 }}>
                          {ph.title}
                          {ph.caption ? ` • ${npText(ph.caption)}` : ''}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Ward-wise Administrative Table */}
            {(geo.wards?.length ?? 0) > 0 && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.1rem 0 0.45rem' }}>
                  १.११ वडागत प्रशासनिक केन्द्र, क्षेत्रफल तथा जनप्रतिनिधि विवरण
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '0.42rem', border: '1px solid #0B3B66', textAlign: 'center', width: '56px' }}>वडा नं.</th>
                      <th style={{ padding: '0.42rem', border: '1px solid #0B3B66' }}>वडाको नाम / मुख्य बस्ती</th>
                      <th style={{ padding: '0.42rem', border: '1px solid #0B3B66', textAlign: 'right' }}>क्षेत्रफल (व.कि.मि.)</th>
                      <th style={{ padding: '0.42rem', border: '1px solid #0B3B66' }}>वडा अध्यक्ष</th>
                      <th style={{ padding: '0.42rem', border: '1px solid #0B3B66' }}>सम्पर्क / वडा कार्यालय</th>
                    </tr>
                  </thead>
                  <tbody>
                    {geo.wards.map((w) => (
                      <tr key={w.wardNumber}>
                        <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>
                          {npNum(w.wardNumber)}
                        </td>
                        <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{w.name}</td>
                        <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {w.areaSqKm > 0 ? npText(w.areaSqKm) : '—'}
                        </td>
                        <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>
                          {w.chairperson || '—'}
                        </td>
                        <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', color: '#475569' }}>
                          {npText([w.phone, w.officeLocation].filter(Boolean).join(' • ')) || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 2: DEMOGRAPHIC & CENSUS PROFILE                                 */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeDemographics && demo && (
          <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {chapterMasthead(
              `भाग २ • जनसाङ्ख्यिक तथा सामाजिक संरचना (${npText(demo.censusYear)})`,
              `२. ${palikaName}को जनसाङ्ख्यिक विवरण`,
              `स्रोत: ${npText(demo.sourceAgency)}`,
            )}

            {/* Narrative Demographic Analysis (भाषागत जनसाङ्ख्यिक विवरण) */}
            {demographicNarrativeProse && (
              <div
                className="book-avoid-break"
                style={{
                  borderLeft: '3.5px solid #0B3B66',
                  backgroundColor: '#F8FAFC',
                  padding: '0.8rem 1rem',
                  borderRadius: '0 8px 8px 0',
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0B3B66', marginBottom: '0.35rem' }}>
                  जनसाङ्ख्यिक संरचनाको भाषागत विश्लेषण
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#1E293B', lineHeight: 1.78, textAlign: 'justify', whiteSpace: 'pre-line' }}>
                  {demographicNarrativeProse}
                </p>
              </div>
            )}

            {/* Clean 4-Column Stat Grid */}
            <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem' }}>
              {[
                { label: 'कुल जनसंख्या', val: `${npNum(demo.totalPopulation)} जना`, sub: `लैङ्गिक अनुपात: ${npText(demo.sexRatio)}` },
                { label: 'पुरुष / महिला', val: `${npNum(demo.malePopulation)} / ${npNum(demo.femalePopulation)}`, sub: `पुरुष ${npText(demo.malePercent)}% • महिला ${npText(demo.femalePercent)}%` },
                { label: 'कुल घरधुरी र परिवार', val: `${npNum(demo.totalHouseholds)} घर`, sub: `औसत परिवार: ${npText(demo.averageHouseholdSize)} जना` },
                {
                  label: 'जनघनत्व र साक्षरता',
                  val: `${npText(demo.populationDensity)} / व.कि.मि.`,
                  sub: demo.literacyRate > 0 ? `साक्षरता: ${npText(demo.literacyRate)}% (पु. ${npText(demo.maleLiteracyRate)}% / म. ${npText(demo.femaleLiteracyRate)}%)` : 'जनगणना सूचक',
                },
              ].map((card, i) => (
                <div key={i} style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #0B3B66', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                  <div style={{ fontSize: '0.69rem', color: '#64748B', fontWeight: 700 }}>{card.label}</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>{card.val}</div>
                  <div style={{ fontSize: '0.66rem', color: '#475569', marginTop: '2px' }}>{card.sub}</div>
                </div>
              ))}
            </div>

            {/* Ward-wise Demographic Table */}
            {(demo.wardDemographics?.length ?? 0) > 0 && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.45rem' }}>
                  २.१ वडागत जनसंख्या तथा घरधुरी वितरण तालिका
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'center', width: '54px' }}>वडा</th>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66' }}>वडा / मुख्य बस्ती</th>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>पुरुष</th>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>महिला</th>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>कुल जनसंख्या</th>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>घरधुरी</th>
                      <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right', width: '78px' }}>हिस्सा %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demo.wardDemographics.map((w) => (
                      <tr key={w.wardNumber}>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>{npNum(w.wardNumber)}</td>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{w.name}</td>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(w.male)}</td>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(w.female)}</td>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>{npNum(w.population)}</td>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{w.households > 0 ? npNum(w.households) : '—'}</td>
                        <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 700 }}>{npText(w.sharePercent)}%</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 900 }}>
                      <td colSpan={2} style={{ padding: '0.4rem', border: '1px solid #CBD5E1' }}>जम्मा ({palikaName})</td>
                      <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(demo.malePopulation)}</td>
                      <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(demo.femalePopulation)}</td>
                      <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#0B3B66' }}>{npNum(demo.totalPopulation)}</td>
                      <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(demo.totalHouseholds)}</td>
                      <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>१००%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Caste, Language & Religion */}
            {((demo.casteEthnicity?.length ?? 0) > 0 || (demo.motherTongue?.length ?? 0) > 0 || (demo.religion?.length ?? 0) > 0) && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.1rem 0 0.45rem' }}>
                  २.२ जातजाति, मातृभाषा तथा धार्मिक संरचना
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                  {(demo.casteEthnicity?.length ?? 0) > 0 && (
                    <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0B3B66', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                        प्रमुख जातजाति / समुदाय
                      </div>
                      {demo.casteEthnicity.slice(0, 7).map((c, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                          <span>{c.name_np}</span>
                          <strong>{npText(c.percentage)}% ({npNum(c.population || 0)})</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  {(demo.motherTongue?.length ?? 0) > 0 && (
                    <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0B3B66', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                        प्रमुख मातृभाषाहरू
                      </div>
                      {demo.motherTongue.slice(0, 6).map((m, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                          <span>{m.name_np}</span>
                          <strong>{npText(m.percentage)}% ({npNum(m.speakers || 0)})</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  {(demo.religion?.length ?? 0) > 0 && (
                    <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0B3B66', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                        धार्मिक संरचना
                      </div>
                      {demo.religion.slice(0, 6).map((r, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                          <span>{r.name_np}</span>
                          <strong>{npText(r.percentage)}% ({npNum(r.population || 0)})</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ward-wise 14 Population Indicators Matrix (Dynamic + Editable from Ward Profile) */}
            {filteredWardSummaries.length > 0 && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.25rem 0 0.45rem' }}>
                  २.३ वडागत जनसाङ्ख्यिक सूचक विवरण (उमेर समूह, अपाङ्गता, एकल तथा बसाइँसराइ)
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.69rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'right' }}>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66', textAlign: 'center', width: '48px' }}>वडा</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>जनसंख्या</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>पु. / म.</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>घरधुरी (औसत)</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>बाल (०–१५)</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>युवा (१६–४०)</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>ज्येष्ठ (६०+)</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>अपाङ्गता</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>एकल म./पु.</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>बसाइँसराइ (आ/बा)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWardSummaries.map((ws) => {
                      const p = ws.population;
                      const childrenTotal = (p.children0To5 || 0) + (p.children6To15 || 0);
                      return (
                        <tr key={ws.wardNumber}>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>
                            वडा {npNum(ws.wardNumber)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>
                            {npNum(p.totalPopulation)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.male)} / {npNum(p.female)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.totalHouseholds)} ({npText(p.averageFamilySize)})
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(childrenTotal)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.youth16To40)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.senior60Plus)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.disabilityTotal)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.singleWomen)} / {npNum(p.singleMen)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(p.inMigrationHouseholds)} / {npNum(p.outMigrationHouseholds)}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredWardSummaries.length > 1 && (
                      <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 900 }}>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>जम्मा</td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#0B3B66' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.totalPopulation || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.male || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.female || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.totalHouseholds || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(
                            filteredWardSummaries.reduce(
                              (s, w) => s + (w.population.children0To5 || 0) + (w.population.children6To15 || 0),
                              0,
                            ),
                          )}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.youth16To40 || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.senior60Plus || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.disabilityTotal || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.singleWomen || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.singleMen || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.inMigrationHouseholds || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.outMigrationHouseholds || 0), 0))}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Ward-wise 10 Household & Economic Indicators Matrix */}
            {filteredWardSummaries.length > 0 && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.25rem 0 0.45rem' }}>
                  २.४ वडागत घरधुरी तथा आर्थिक अवस्था (आवास, रोजगारी, वित्तीय पहुँच तथा सामाजिक सुरक्षा)
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.68rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#065F46', color: '#FFFFFF', textAlign: 'right' }}>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46', textAlign: 'center', width: '48px' }}>वडा</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>पक्की / अर्ध / कच्ची</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>भूमिहीन</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>आफ्नै / भाडा</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>गरिबी रेखामुनि</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>वैदेशिक रोजगारी</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>बेरोजगार यु./म.</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>स्वरोजगार</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>बैंक / सहकारी</th>
                      <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>सा.सु. भत्ता</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWardSummaries.map((ws) => {
                      const e = ws.economic;
                      return (
                        <tr key={ws.wardNumber}>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>
                            वडा {npNum(ws.wardNumber)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.houseTypes?.pakki)} / {npNum(e.houseTypes?.ardhapakki)} / {npNum(e.houseTypes?.kachhi)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.landlessHouseholds)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.ownHouseHouseholds)} / {npNum(e.rentedHouseHouseholds)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.belowPovertyHouseholds)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.foreignMigrantsCount)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.unemployedYouth)} / {npNum(e.unemployedWomen)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.selfEmployedEntrepreneurs)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                            {npNum(e.bankAccountHouseholds)} / {npNum(e.cooperativeHouseholds)}
                          </td>
                          <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>
                            {npNum(e.socialSecurityBeneficiaries)}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredWardSummaries.length > 1 && (
                      <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 900 }}>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>जम्मा</td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.houseTypes?.pakki || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.houseTypes?.ardhapakki || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.houseTypes?.kachhi || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.landlessHouseholds || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.ownHouseHouseholds || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.rentedHouseHouseholds || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.belowPovertyHouseholds || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.foreignMigrantsCount || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.unemployedYouth || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.unemployedWomen || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.selfEmployedEntrepreneurs || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.bankAccountHouseholds || 0), 0))} /{' '}
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.cooperativeHouseholds || 0), 0))}
                        </td>
                        <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#065F46' }}>
                          {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.socialSecurityBeneficiaries || 0), 0))}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 3: MUNICIPAL SURVEY FINDINGS (ONLY WHEN CONDUCTED)              */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeSurvey && hasSurvey && survey && (
          <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {chapterMasthead(
              'भाग ३ • स्थानीय तहको सर्वेक्षण प्रतिवेदन',
              `३. ${palikaName}बाट सम्पन्न सर्वेक्षण तथा आधारभूत लगत विवरण`,
              `${survey.surveySourceNote}${surveySummaryTag ? ` • ${surveySummaryTag}` : ''}`,
              '#065F46',
            )}

            {/* 3A: Household Matrix / Field Survey */}
            {hasHhSurvey && (
              <>
                <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.6rem' }}>
                  {[
                    { label: 'सर्वेक्षण घरधुरी', val: `${npNum(survey.surveyedHouseholds)} घर`, sub: `कभरेज: ${npText(survey.coveragePercent)}%` },
                    { label: 'सर्वेक्षण सदस्य / महिला मूली', val: `${npNum(survey.surveyedPopulation)} जना`, sub: `महिला घरमूली: ${npText(survey.femaleHeadedPercent)}%` },
                    { label: 'GPS तथा प्रमाणित लगत', val: `${npNum(survey.gpsMappedHouseholds)} GPS`, sub: `प्रमाणित: ${npNum(survey.verifiedHouseholds)} (${npText(survey.verifiedPercent)}%)` },
                    { label: 'खानेपानी / शौचालय / जोखिम', val: `${npText(survey.safeWaterPercent)}% / ${npText(survey.toiletAccessPercent)}%`, sub: `जोखिमयुक्त घर: ${npNum(survey.atRiskHouseholds)}` },
                  ].map((item, idx) => (
                    <div key={idx} style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #065F46', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                      <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>{item.val}</div>
                      <div style={{ fontSize: '0.66rem', color: '#475569', marginTop: '2px' }}>{item.sub}</div>
                    </div>
                  ))}
                </div>

                <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  {[
                    { title: 'आवास संरचना प्रकार', rows: survey.housingTypes },
                    { title: 'खानेपानीको स्रोत', rows: survey.waterSources },
                    { title: 'खाना पकाउने इन्धन', rows: survey.cookingFuels },
                  ].map((block, bIdx) => (
                    <div key={bIdx} style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#065F46', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                        {block.title}
                      </div>
                      {block.rows.map((r, rIdx) => (
                        <div key={rIdx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                          <span>{r.label}</span>
                          <strong>{npText(r.pct)}% ({npNum(r.count)})</strong>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {(survey.wardSurveyBreakdown?.length ?? 0) > 0 && (
                  <div className="book-avoid-break">
                    <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0.1rem 0 0.45rem' }}>
                      ३.१ वडागत घरधुरी सर्वेक्षण तथा समेटिएका टोल/बस्तीहरू
                    </h3>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#065F46', color: '#FFFFFF', textAlign: 'left' }}>
                          <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'center', width: '50px' }}>वडा</th>
                          <th style={{ padding: '0.38rem', border: '1px solid #065F46' }}>वडाको नाम</th>
                          <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'right' }}>सर्वेक्षण घर</th>
                          <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'right' }}>सदस्य</th>
                          <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'right' }}>GPS</th>
                          <th style={{ padding: '0.38rem', border: '1px solid #065F46' }}>प्रमुख टोल / बस्ती</th>
                        </tr>
                      </thead>
                      <tbody>
                        {survey.wardSurveyBreakdown.map((ws) => (
                          <tr key={ws.wardNumber}>
                            <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>{npNum(ws.wardNumber)}</td>
                            <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{ws.wardName}</td>
                            <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>{npNum(ws.surveyedHouseholds)}</td>
                            <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(ws.surveyedPopulation)}</td>
                            <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(ws.gpsMapped)}</td>
                            <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', color: '#475569' }}>{ws.sampleToles}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* 3B: Land-Use Classification & Cadastral Parcel GIS Survey */}
            {hasLandSurvey && survey.landUseSurvey && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0.1rem 0 0.45rem' }}>
                  {hasHhSurvey ? '३.२ ' : '३.१ '}
                  {survey.landUseSurvey.surveyName || 'भू-उपयोग वर्गीकरण तथा डिजिटल नापी कित्ता GIS सर्वेक्षण'}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginBottom: '0.65rem' }}>
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>वर्गीकृत भू-उपयोग क्षेत्र</div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#065F46' }}>{npNum(survey.landUseSurvey.totalPolygons || 0)} पोलिगन</div>
                  </div>
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>कुल क्षेत्रफल</div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#0B3B66' }}>{npText(survey.landUseSurvey.totalAreaHectare || 0)} हेक्टर</div>
                    {survey.landUseSurvey.totalAreaRopani && (
                      <div style={{ fontSize: '0.66rem', color: '#475569' }}>{npText(survey.landUseSurvey.totalAreaRopani)}</div>
                    )}
                  </div>
                  {(survey.landUseSurvey.totalCadastreParcels || 0) > 0 && (
                    <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                      <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>डिजिटल नापी कित्ता</div>
                      <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#B45309' }}>{npNum(survey.landUseSurvey.totalCadastreParcels || 0)} कित्ता</div>
                      {survey.landUseSurvey.cadastreAreaRopani && (
                        <div style={{ fontSize: '0.66rem', color: '#475569' }}>{npText(survey.landUseSurvey.cadastreAreaRopani)}</div>
                      )}
                    </div>
                  )}
                </div>

                {survey.landUseSurvey.zones.length > 0 && (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#065F46', color: '#FFFFFF', textAlign: 'left' }}>
                        <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46' }}>भू-उपयोग क्षेत्र</th>
                        <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46', textAlign: 'right' }}>पोलिगन</th>
                        <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46', textAlign: 'right' }}>क्षेत्रफल (हेक्टर)</th>
                        <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46' }}>रोपनी विवरण</th>
                        <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46', textAlign: 'right' }}>हिस्सा %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {survey.landUseSurvey.zones.map((z) => (
                        <tr key={z.zoneCode}>
                          <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{z.zoneNameNp}</td>
                          <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(z.polygonCount)}</td>
                          <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 700 }}>{npText(z.areaHectare)}</td>
                          <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', color: '#475569' }}>{npText(z.areaRopaniStr) || '—'}</td>
                          <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>{npText(z.percentage)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* 3C: Municipal Baseline Survey Indicators */}
            {hasBaselineInd && (survey.baselineIndicators?.length ?? 0) > 0 && (
              <div className="book-avoid-break">
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.15rem 0 0.45rem' }}>
                  पालिकास्तरीय विषयगत आधारभूत तथा आवधिक सर्वेक्षण सूचकाङ्कहरू
                </h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66' }}>सर्वेक्षण सूचकाङ्क</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>आधारभूत</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>हालको नतिजा</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>लक्ष्य</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66' }}>स्रोत शाखा</th>
                    </tr>
                  </thead>
                  <tbody>
                    {survey.baselineIndicators!.map((ind, idx) => (
                      <tr key={ind.code || idx}>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{ind.titleNp}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npText(ind.baselineValue)}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: '#065F46' }}>{npText(ind.currentValue)}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npText(ind.targetValue)}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', color: '#475569' }}>{ind.sourceDepartment || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 4: 10 / 5 / 1-YEAR EXECUTIVE PROGRESS SUMMARY                   */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {chapterMasthead(
            `भाग ४ • आवधिक प्रगति प्रतिवेदन (${npText(termRangeLabel)})`,
            `४. ${palikaName}को ${isTenYearContext ? '१० वर्षे (२०७४–२०८४)' : '५ वर्षे आवधिक'} समग्र प्रगति सारांश`,
            'स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम १९ विषयगत क्षेत्रको भौतिक तथा वित्तीय प्रगति संश्लेषण',
          )}

          {/* Sectoral Summary Table */}
          <div className="book-avoid-break">
            {report.sectorSummaries.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.45rem', border: '1px solid #0B3B66' }}>विषयगत क्षेत्र</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>अभिलेख</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>सम्पन्न</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'right' }}>यथार्थ खर्च</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>प्रगति %</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #0B3B66' }}>प्रमुख उपलब्धि टिपोट</th>
                  </tr>
                </thead>
                <tbody>
                  {report.sectorSummaries.map((s) => (
                    <tr key={s.moduleKey}>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{s.title}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npNum(s.targetCount)}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 700, color: '#065F46' }}>{npNum(s.completedCount)}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npText(s.expenditure)}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 700 }}>{npText(s.utilization)}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', color: '#334155' }}>{npText(s.achievementNote) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '1rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '0.82rem', color: '#64748B' }}>
                यो अवधिमा विषयगत अभिलेख प्रविष्ट भएपछि सारांश स्वतः तयार हुनेछ।
              </div>
            )}
          </div>

          {/* Before / After Comparison Table */}
          {includeBeforeAfter && (report.beforeAfterData?.length ?? 0) > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0B3B66', margin: '0.2rem 0 0.45rem' }}>
                ४.२ ऐतिहासिक तथा कार्यकालगत तुलनात्मक सूचकाङ्क (२०७४ → २०७९ → २०८४)
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A', textAlign: 'left' }}>
                    <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1' }}>तुलनात्मक सूचक</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>आधारभूत (२०७४)</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>प्रथम कार्यकाल (२०७९)</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>हाल (२०८४)</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>परिवर्तन %</th>
                  </tr>
                </thead>
                <tbody>
                  {report.beforeAfterData.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{npText(row.indicator)}</td>
                      <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>
                        {npText(row.baseline2074)} {row.unit}
                      </td>
                      <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>
                        {npText(row.midline2079)} {row.unit}
                      </td>
                      <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: '#065F46' }}>
                        {npText(row.current2084)} {row.unit}
                      </td>
                      <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: row.growthPercent >= 0 ? '#065F46' : '#B91C1C' }}>
                        {row.growthPercent >= 0 ? `+${npText(row.growthPercent)}%` : `${npText(row.growthPercent)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 5: CLEAN BEST PRACTICES COMPENDIUM (LISA STANDARD)              */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeBestPracticesChapter && bestPracticesList.length > 0 && (
          <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {chapterMasthead(
              'भाग ५ • स्थानीय तहका असल अभ्यास तथा गौरवका कार्यहरू',
              `५. ${palikaName}का नमुना असल अभ्यासहरूको सँगालो (${npNum(bestPracticesList.length)} वटा)`,
              'समस्या/पृष्ठभूमि, अवलम्बन गरिएको नवीन अभ्यास, ठोस नतिजा र अन्य स्थानीय तहले अनुकरण गर्न सक्ने पक्ष',
              '#065F46',
            )}

            {bestPracticesList.map((bp, idx) => {
              const td = bp.thematicData || {};
              const mod = getModuleSchema(bp.moduleKey);
              const dom = getLgoaDomain(mod.lgoaDomain);
              const catMeta = getBestPracticeCategoryMeta(td.bestPracticeCategory);

              return (
                <div
                  key={bp.id}
                  className="book-avoid-break"
                  style={{
                    border: '1px solid #CBD5E1',
                    borderLeft: '4px solid #065F46',
                    borderRadius: '6px',
                    padding: '0.85rem 1rem',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.4rem', borderBottom: '1px solid #F1F5F9', paddingBottom: '0.4rem' }}>
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#065F46' }}>
                        असल अभ्यास {npNum(idx + 1)} • {dom.titleNp} • {td.bestPracticeCategory ? catMeta.label : mod.category}
                      </div>
                      <h3 style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', margin: '0.15rem 0 0' }}>
                        {bp.assetName}
                      </h3>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', textAlign: 'right' }}>
                      <strong>{bp.wardNumber > 0 ? `वडा नं. ${npNum(bp.wardNumber)}` : 'पालिकास्तर'}</strong> • आ.व. {npText(bp.fiscalYear)}
                      <br />
                      लाभान्वित: <strong>{npNum(bp.beneficiaryPopulation || 0)} जना</strong> • खर्च: <strong>{formatNprShort(bp.expenditureAmount)}</strong>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', fontSize: '0.75rem' }}>
                    {td.baselineStatus && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #B91C1C' }}>
                        <strong style={{ color: '#991B1B', display: 'block', fontSize: '0.68rem' }}>पहिलेको अवस्था / चुनौती:</strong>
                        {npText(td.baselineStatus)}
                      </div>
                    )}
                    {(td.innovationMethod || td.midterm2079Status) && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #0B3B66' }}>
                        <strong style={{ color: '#0B3B66', display: 'block', fontSize: '0.68rem' }}>
                          {td.innovationMethod ? 'नवीनतम अभ्यास / प्रक्रिया:' : 'क्रमागत् विकास चरण:'}
                        </strong>
                        {npText(td.innovationMethod || td.midterm2079Status)}
                      </div>
                    )}
                    {(td.achievedMilestone || td.costOrTimeSavingNote) && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #065F46' }}>
                        <strong style={{ color: '#065F46', display: 'block', fontSize: '0.68rem' }}>मुख्य उपलब्धि र प्रभाव:</strong>
                        {npText([td.achievedMilestone, td.costOrTimeSavingNote].filter(Boolean).join(' • '))}
                      </div>
                    )}
                    {td.replicabilityNote && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #6D28D9' }}>
                        <strong style={{ color: '#5B21B6', display: 'block', fontSize: '0.68rem' }}>अनुकरणीय पक्ष:</strong>
                        {npText(td.replicabilityNote)}
                      </div>
                    )}
                  </div>

                  {td.narrativeHighlight && (
                    <div style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.55 }}>
                      {npText(td.narrativeHighlight)}
                      {td.decisionOrPolicyRef ? ` (सन्दर्भ: ${npText(td.decisionOrPolicyRef)})` : ''}
                    </div>
                  )}

                  {includeStoriesAndPhotos && (bp.beforePhotoUrl || bp.afterPhotoUrl) && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem', marginTop: '0.2rem' }}>
                      {bp.beforePhotoUrl && (
                        <figure style={{ margin: 0 }}>
                          <img src={bp.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #CBD5E1' }} />
                          <figcaption style={{ fontSize: '0.66rem', color: '#64748B', marginTop: '2px' }}>पहिले (Before)</figcaption>
                        </figure>
                      )}
                      {bp.afterPhotoUrl && (
                        <figure style={{ margin: 0 }}>
                          <img src={bp.afterPhotoUrl} alt="After" style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #CBD5E1' }} />
                          <figcaption style={{ fontSize: '0.66rem', color: '#065F46', fontWeight: 700, marginTop: '2px' }}>सम्पन्न पछि (After)</figcaption>
                        </figure>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* PART 6: CHAPTERS 1..5 — DETAILED SECTORAL PROGRESS                   */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {!chapters.length ? (
          <div style={{ marginTop: '1.5rem', padding: '1.75rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
            चयन गरिएको अवधि वा वडामा हालसम्म प्रगति अभिलेख फेला परेन।
          </div>
        ) : (
          chapters.map((ch) => (
            <section key={ch.domain.id} className="book-page-break" style={{ marginTop: '2rem' }}>
              {chapterMasthead(
                `भाग ६ (अध्याय ${npNum(ch.chapterNo)}) • ${ch.domain.legalRef}`,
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
                            const dynamicPairs = sectorFields
                              .map((f) => {
                                const rawVal = td[f.id];
                                if (rawVal === '' || rawVal === null || rawVal === undefined) return null;
                                let displayVal = npText(rawVal);
                                if (f.type === 'boolean') displayVal = rawVal ? 'छ' : 'छैन';
                                else if (f.type === 'select') {
                                  displayVal = f.options?.find((o) => o.value === rawVal)?.label || displayVal;
                                }
                                return `${getImpactFieldLabel(f, isTenYearContext)}: ${displayVal}${f.unit ? ` ${f.unit}` : ''}`;
                              })
                              .filter(Boolean) as string[];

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
                                  {dynamicPairs.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                      {dynamicPairs.map((item, i) => (
                                        <div key={i}>• {item}</div>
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
        {/* PART 7: WARD-WISE PROFILE SNAPSHOTS (वडा १–८ विशेष चिनारी)            */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {includeWardSnapshots && filteredLiveWards.length > 0 && (
          <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {chapterMasthead(
              'भाग ७ • वडागत संक्षिप्त चिनारी तथा आधारभूत प्रोफाइल',
              `वडा नं. १ देखि ${npNum(filteredLiveWards.length)} सम्मको विस्तृत वडा परिचय`,
              `${palikaName} • वडा कार्यालयगत अद्यावधिक अभिलेख`,
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {filteredLiveWards.map((w: any) => {
                const wNo = Number(w.wardNo ?? w.wardNumber ?? 0);
                const bounds = w.boundaries || {};
                const hasBounds = bounds.east || bounds.west || bounds.north || bounds.south;
                return (
                  <div
                    key={wNo}
                    className="book-avoid-break"
                    style={{
                      border: '1px solid #CBD5E1',
                      borderTop: '3.5px solid #0B3B66',
                      borderRadius: '8px',
                      padding: '0.85rem 1rem',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.4rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.45rem', marginBottom: '0.55rem' }}>
                      <div style={{ fontSize: '0.94rem', fontWeight: 900, color: '#0B3B66' }}>
                        वडा नं. {npNum(wNo)} — {w.name || `वडा नं. ${npNum(wNo)}`}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#475569', fontWeight: 700 }}>
                        क्षेत्रफल: {w.areaSqKm ? `${npText(w.areaSqKm)} व.कि.मि.` : '—'} • जनसंख्या: {npNum(w.totalPopulation || w.population || 0)} • घरधुरी: {npNum(w.households || 0)}
                      </div>
                    </div>

                    {w.description && (
                      <p style={{ margin: '0 0 0.55rem', fontSize: '0.78rem', color: '#1E293B', lineHeight: 1.7, textAlign: 'justify', whiteSpace: 'pre-line' }}>
                        {w.description}
                      </p>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.73rem', backgroundColor: '#F8FAFC', padding: '0.55rem 0.7rem', borderRadius: '6px' }}>
                      <div><strong>वडा अध्यक्ष:</strong> {w.wardChairName || w.chairperson || '—'}</div>
                      <div><strong>वडा सचिव:</strong> {w.secretary || '—'}</div>
                      <div><strong>सम्पर्क:</strong> {w.phone ? npText(w.phone) : '—'}</div>
                      <div><strong>कार्यालय स्थान:</strong> {w.officeLocation || '—'}</div>
                      <div><strong>साक्षरता दर:</strong> {w.literacyRate ? `${npText(w.literacyRate)}%` : '—'}</div>
                      <div><strong>विद्यालय / स्वास्थ्य:</strong> {npNum(w.schools || 0)} / {npNum(w.healthPosts || 0)}</div>
                    </div>

                    {w.mainSettlement && (
                      <div style={{ marginTop: '0.45rem', fontSize: '0.74rem', color: '#334155' }}>
                        <strong>मुख्य बस्ती तथा टोलहरू:</strong> {w.mainSettlement}
                      </div>
                    )}

                    {hasBounds && (
                      <div style={{ marginTop: '0.4rem', fontSize: '0.72rem', color: '#475569', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.25rem 0.8rem' }}>
                        <span><strong>पूर्व:</strong> {bounds.east || '—'}</span>
                        <span><strong>पश्चिम:</strong> {bounds.west || '—'}</span>
                        <span><strong>उत्तर:</strong> {bounds.north || '—'}</span>
                        <span><strong>दक्षिण:</strong> {bounds.south || '—'}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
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
      {showEditorialModal && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15,23,42,0.68)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
        >
          <div style={{ maxWidth: '760px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', background: '#FFFFFF', borderRadius: '14px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.28)' }}>
            <div style={{ padding: '1rem 1.35rem', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h4 style={{ margin: 0, fontWeight: 900, fontSize: '1.05rem', color: '#0F172A' }}>
                  पुस्तक सम्पादन — मन्तव्य तथा भाषागत पाठ ({palikaName})
                </h4>
                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  खाली छोडिएका खण्डहरूमा डेटाबेसबाट स्वतः नेपाली भाषागत पाठ तयार हुनेछ।
                </span>
              </div>
              <button type="button" onClick={() => setShowEditorialModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.15rem 1.35rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem', flex: 1 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>प्रकाशन संस्करण</label>
                <input
                  type="text"
                  value={editorialDraft.publicationEdition || ''}
                  onChange={(e) => setEditorialDraft({ ...editorialDraft, publicationEdition: e.target.value })}
                  style={{ width: '100%', padding: '0.48rem 0.7rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.85rem', boxSizing: 'border-box' }}
                />
              </div>

              {[
                { key: 'chairForeword', label: 'गाउँपालिका अध्यक्षको मन्तव्य', rows: 3 },
                { key: 'viceChairForeword', label: 'गाउँपालिका उपाध्यक्षको मन्तव्य', rows: 3 },
                { key: 'caoForeword', label: 'प्रमुख प्रशासकीय अधिकृतको भनाइ', rows: 3 },
                { key: 'introNarrative', label: 'पालिका : परिचय (भाषागत पाठ — खाली छोडे स्वतः भरिने)', rows: 3 },
                { key: 'geoNarrative', label: 'भौगोलिक अवस्था र प्राकृतिक सम्पदा (भाषागत पाठ — खाली छोडे स्वतः भरिने)', rows: 3 },
                { key: 'demoNarrative', label: 'जनसाङ्ख्यिक संरचना (भाषागत विश्लेषण — खाली छोडे स्वतः भरिने)', rows: 3 },
                { key: 'closingNote', label: 'अन्तिम पृष्ठ आभार / समापन नोट (ऐच्छिक)', rows: 2 },
              ].map((fld) => (
                <div key={fld.key}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: '3px' }}>{fld.label}</label>
                  <textarea
                    rows={fld.rows}
                    value={editorialDraft[fld.key] || ''}
                    onChange={(e) => setEditorialDraft({ ...editorialDraft, [fld.key]: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1.5px solid #CBD5E1', fontSize: '0.84rem', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.55 }}
                  />
                </div>
              ))}
            </div>

            <div style={{ padding: '0.9rem 1.35rem', borderTop: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '180px' }}>
                {editorialStatus && (
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: editorialStatus.includes('सफलतापूर्वक') ? '#065F46' : '#B91C1C' }}>
                    {editorialStatus.includes('सफलतापूर्वक') ? '✓ ' : '⚠️ '}{editorialStatus}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="button" onClick={() => setShowEditorialModal(false)} style={{ padding: '0.48rem 1rem', borderRadius: '8px', border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontWeight: 700, cursor: 'pointer' }}>
                  रद्द
                </button>
                <button
                  type="button"
                  disabled={saveEditorialMutation.isPending}
                  onClick={() => {
                    setEditorialStatus(null);
                    saveEditorialMutation.mutate(editorialDraft);
                  }}
                  style={{ padding: '0.48rem 1.2rem', borderRadius: '8px', border: 'none', background: '#0B3B66', color: '#FFFFFF', fontWeight: 800, cursor: 'pointer' }}
                >
                  {saveEditorialMutation.isPending ? 'सुरक्षित हुँदैछ...' : 'परिवर्तन सुरक्षित गर्नुहोस्'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookPublicationView;

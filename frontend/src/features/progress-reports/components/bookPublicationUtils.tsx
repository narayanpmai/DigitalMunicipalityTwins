import React from 'react';
import type { GeneratedReportData } from '../../../api/reports';
import { npNum, npText } from '../progressReportsShared';

export type BookTrimSize = 'A4' | 'B5';

export const STRUCTURED_META_KEYS = new Set([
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

export interface PalikaIntroSection {
  num: string;
  title: string;
  body: string;
}

export function printBookContainer(elementId: string, trimSize: BookTrimSize, docTitle: string) {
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

export const renderChapterMasthead = (
  partLabel: string,
  title: string,
  subtitle?: string,
  accentColor = '#0B3B66',
): React.ReactNode => (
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

export function buildSevenIntroSections(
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

import React, { useMemo, useState } from 'react';
import { BookOpen, Camera, Printer } from 'lucide-react';
import type { GeneratedReportData, ThematicRecordItem } from '../../../api/reports';
import {
  LGOA_DOMAINS,
  THEMATIC_MODULE_SCHEMAS,
  getImpactFieldLabel,
  resolveCanonicalModuleKey,
} from '../thematicModuleSchemas';
import { CONDITION_BADGES, formatNprShort } from '../progressReportsShared';
import {
  CentralLetterheadFooter,
  CentralLetterheadHeader,
} from '../../../components/common/CentralLetterhead';
import { getNepalTodayBs, toNepaliDigits } from '../../../utils/nepaliCalendar';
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
            min-height: ${trimSize === 'B5' ? '218mm' : '264mm'} !important;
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

export const BookPublicationView: React.FC<BookPublicationViewProps> = ({
  report,
  reportType,
  selectedWard,
  isTenYearTenure,
  termRangeLabel,
}) => {
  const { settings } = useTenant();
  const [trimSize, setTrimSize] = useState<BookTrimSize>('A4');
  const [includeCover, setIncludeCover] = useState(true);
  const [includeToc, setIncludeToc] = useState(true);
  const [includeBeforeAfter, setIncludeBeforeAfter] = useState(true);
  const [includeStoriesAndPhotos, setIncludeStoriesAndPhotos] = useState(true);

  const isTenYearContext = isTenYearTenure || reportType === '10_year';
  const palikaName = report.metadata.municipalityName || settings?.palika_name || 'स्थानीय तह';
  const officeName = report.metadata.officeName || `${palikaName} कार्यपालिकाको कार्यालय`;
  const district = report.metadata.district || settings?.district || '';
  const province = report.metadata.province || settings?.province || '';
  const logoUrl =
    settings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png';
  const todayBs = getNepalTodayBs();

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

  // Organize raw records by LGOA Domain (Chapter 1..5) -> Subsector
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
      ? '१० वर्षे निरन्तर कार्यकाल: प्रगति, उपलब्धि तथा असल अभ्यास स्मारिका'
      : reportType === '5_year'
        ? '५ वर्षे जनप्रतिनिधि आवधिक प्रगति तथा उपलब्धि पुस्तिका'
        : reportType === 'best_practice'
          ? 'उल्लेखनीय असल अभ्यास तथा गौरवका कार्यहरूको सँगालो'
          : `वार्षिक प्रगति प्रतिवेदन पुस्तिका (आ.व. ${report.metadata.fiscalYear})`;

  const bookSubtitle =
    isTenYearContext && (reportType === '10_year' || reportType === '5_year')
      ? 'प्रथम र दोस्रो कार्यकाल (वि.सं. २०७४–२०८४) को समग्र क्षेत्रगत उपलब्धि र प्रमाणित अभिलेख'
      : `${report.metadata.period} • स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुरूप क्षेत्रगत विस्तृत प्रतिवेदन`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Book Publication Toolbar (Not printed) */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#FFFBEB',
          border: '1px solid #FDE68A',
          borderRadius: '12px',
          padding: '0.9rem 1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#92400E', fontWeight: 800, fontSize: '0.88rem' }}>
            <BookOpen size={17} />
            <span>पुस्तक प्रकाशन संस्करण (Press-Ready Book Print — कुल {toNepaliDigits(sourceRecords.length)} Raw Data अभिलेख)</span>
          </div>
          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', fontSize: '0.76rem', color: '#475569' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeCover} onChange={(e) => setIncludeCover(e.target.checked)} />
              कभर पृष्ठ
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeToc} onChange={(e) => setIncludeToc(e.target.checked)} />
              विषय सूची
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeBeforeAfter} onChange={(e) => setIncludeBeforeAfter(e.target.checked)} />
              २०७४→२०७९→२०८४ तुलना
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={includeStoriesAndPhotos} onChange={(e) => setIncludeStoriesAndPhotos(e.target.checked)} />
              उल्लेखनीय कथा र Before/After फोटो
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            value={trimSize}
            onChange={(e) => setTrimSize(e.target.value as BookTrimSize)}
            style={{
              padding: '0.45rem 0.7rem',
              borderRadius: '8px',
              border: '1px solid #F59E0B',
              backgroundColor: '#FFFFFF',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#0F172A',
            }}
          >
            <option value="A4">A4 साइज (210 × 297 mm)</option>
            <option value="B5">B5 पुस्तक साइज (176 × 250 mm)</option>
          </select>

          <button
            type="button"
            onClick={() => printBookContainer('printable-progress-book-publication', trimSize, `${palikaName} — ${bookMainTitle}`)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.52rem 1.05rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#0F4C81',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.82rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(15, 76, 129, 0.25)',
            }}
          >
            <Printer size={15} />
            <span>पुस्तक प्रिन्ट / PDF बचत गर्नुहोस्</span>
          </button>
        </div>
      </div>

      {/* Printable Book Root */}
      <div
        id="printable-progress-book-publication"
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #CBD5E1',
          padding: '2rem',
          maxWidth: trimSize === 'B5' ? '760px' : '960px',
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box',
          color: '#0F172A',
        }}
      >
        {/* 1. BOOK COVER PAGE */}
        {includeCover && (
          <div
            className="book-cover-sheet"
            style={{
              border: '4px double #0F4C81',
              borderRadius: '12px',
              padding: '2.5rem 2rem',
              minHeight: '780px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textAlign: 'center',
              background: 'linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 45%, #EFF6FF 100%)',
              marginBottom: '2rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#B91C1C', letterSpacing: '0.04em' }}>
                नेपाल सरकार • स्थानीय तह प्रकाशन
              </div>
              <img
                src={logoUrl}
                alt={palikaName}
                style={{ width: '88px', height: '88px', objectFit: 'contain', margin: '1rem auto 0.65rem', display: 'block' }}
              />
              <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0F4C81', margin: '0.2rem 0' }}>
                {palikaName}
              </h2>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#334155' }}>
                {officeName}
              </div>
              {(district || province) && (
                <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '0.2rem' }}>
                  {district}{district && province ? ', ' : ''}{province}
                </div>
              )}
            </div>

            <div style={{ margin: '2rem auto', maxWidth: '640px' }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '0.32rem 1.1rem',
                  borderRadius: '999px',
                  backgroundColor: '#0F4C81',
                  color: '#FFFFFF',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  marginBottom: '1rem',
                }}
              >
                {selectedWard > 0 ? `वडा नं. ${toNepaliDigits(selectedWard)} विशेष खण्ड` : termRangeLabel}
              </div>
              <h1 style={{ fontSize: '2rem', lineHeight: 1.35, fontWeight: 900, color: '#0A2540', margin: '0 0 0.85rem' }}>
                {bookMainTitle}
              </h1>
              <p style={{ fontSize: '0.98rem', color: '#334155', lineHeight: 1.6, margin: 0 }}>
                {bookSubtitle}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '0.75rem',
                  marginTop: '1.75rem',
                  padding: '0.9rem',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255,255,255,0.9)',
                  border: '1px solid #BFDBFE',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>समेटिएका विषयगत क्षेत्र</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0F4C81' }}>
                    {toNepaliDigits(chapters.length)} मुख्य क्षेत्र
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>प्रमाणित Raw Data अभिलेख</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#059669' }}>
                    {toNepaliDigits(sourceRecords.length)} वटा
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>सम्पन्न / चालु योजना</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#B45309' }}>
                    {toNepaliDigits((report.kpis?.completedProjectsCount || 0) + (report.kpis?.ongoingProjectsCount || 0))} वटा
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: '1rem', fontSize: '0.82rem', color: '#475569' }}>
              <div style={{ fontWeight: 800, color: '#0F172A' }}>
                प्रकाशक: {officeName} (योजना, अनुगमन तथा डिजिटल ट्विन शाखा)
              </div>
              <div style={{ marginTop: '0.2rem' }}>
                प्रकाशन मिति: वि.सं. {todayBs} • चालु आ.व. {report.metadata.fiscalYear}
              </div>
            </div>
          </div>
        )}

        {/* 2. TABLE OF CONTENTS + EXECUTIVE SUMMARY */}
        <div className={includeCover ? 'book-page-break' : ''} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <CentralLetterheadHeader
            branchTitle="पुस्तक प्रकाशन संस्करण — कार्यकारी सारांश"
            patraSankhya={report.metadata.fiscalYear}
            chalaniNo={selectedWard > 0 ? `वडा नं. ${toNepaliDigits(selectedWard)}` : 'समग्र पालिका'}
            dateBs={todayBs}
            showNepalSambat={true}
          />

          {includeToc && (
            <div className="book-avoid-break" style={{ border: '1px solid #CBD5E1', borderRadius: '10px', padding: '1rem 1.25rem', backgroundColor: '#F8FAFC' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0F4C81', margin: '0 0 0.75rem', borderBottom: '2px solid #0F4C81', paddingBottom: '0.35rem' }}>
                विषय सूची (Table of Contents)
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                  <strong>खण्ड क: कार्यकारी सारांश, समग्र KPI र क्षेत्रगत प्रगति तालिका</strong>
                  <span>प्रारम्भिक खण्ड</span>
                </div>
                {chapters.map((ch) => (
                  <div key={ch.domain.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.3rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: ch.domain.color }}>
                      <span>अध्याय {toNepaliDigits(ch.chapterNo)}: {ch.domain.titleNp} ({ch.domain.legalRef})</span>
                      <span>{toNepaliDigits(ch.totalRecords)} अभिलेख</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#475569', paddingLeft: '1rem' }}>
                      उपक्षेत्रहरू: {ch.populatedModules.map((m) => `${m.schema.category} (${toNepaliDigits(m.records.length)})`).join(' • ')}
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.15rem' }}>
                  <strong>खण्ड ख: प्रमाणितकर्ता तथा प्रकाशन अभिलेख</strong>
                  <span>अन्तिम पृष्ठ</span>
                </div>
              </div>
            </div>
          )}

          {/* Executive Sectoral Summary */}
          <div className="book-avoid-break">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0F172A', margin: '0 0 0.55rem' }}>
              खण्ड क: LGOA २०७४ समग्र क्षेत्रगत भौतिक तथा वित्तीय सारांश
            </h2>
            {report.sectorSummaries.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem', border: '1px solid #0F4C81' }}>विषयगत क्षेत्र</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #0F4C81', textAlign: 'center' }}>अभिलेख</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #0F4C81', textAlign: 'center' }}>सम्पन्न</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #0F4C81', textAlign: 'right' }}>यथार्थ खर्च</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #0F4C81', textAlign: 'center' }}>प्रगति %</th>
                    <th style={{ padding: '0.5rem', border: '1px solid #0F4C81' }}>प्रमुख उपलब्धि टिपोट</th>
                  </tr>
                </thead>
                <tbody>
                  {report.sectorSummaries.map((s) => (
                    <tr key={s.moduleKey}>
                      <td style={{ padding: '0.45rem 0.5rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{s.title}</td>
                      <td style={{ padding: '0.45rem 0.5rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{toNepaliDigits(s.targetCount)}</td>
                      <td style={{ padding: '0.45rem 0.5rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 700, color: '#059669' }}>{toNepaliDigits(s.completedCount)}</td>
                      <td style={{ padding: '0.45rem 0.5rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{s.expenditure}</td>
                      <td style={{ padding: '0.45rem 0.5rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 700 }}>{s.utilization}</td>
                      <td style={{ padding: '0.45rem 0.5rem', border: '1px solid #CBD5E1', color: '#334155' }}>{s.achievementNote || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: '1rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '0.82rem', color: '#64748B' }}>
                यो अवधिमा विषयगत अभिलेख प्रविष्ट भएपछि सारांश स्वतः तयार हुनेछ।
              </div>
            )}
          </div>

          {/* 2074 -> 2079 -> 2084 Before/After Comparison Table */}
          {includeBeforeAfter && (report.beforeAfterData?.length ?? 0) > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F4C81', margin: '0.25rem 0 0.5rem' }}>
                ऐतिहासिक तथा कार्यकालगत तुलनात्मक सूचकाङ्क (२०७४ → २०७९ → २०८४)
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A', textAlign: 'left' }}>
                    <th style={{ padding: '0.45rem', border: '1px solid #CBD5E1' }}>तुलनात्मक सूचक</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>आधारभूत (२०७४)</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>प्रथम कार्यकाल (२०७९)</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>हाल (२०८४)</th>
                    <th style={{ padding: '0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>परिवर्तन %</th>
                  </tr>
                </thead>
                <tbody>
                  {report.beforeAfterData.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{row.indicator}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{row.baseline2074} {row.unit}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{row.midline2079} {row.unit}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: '#059669' }}>{row.current2084} {row.unit}</td>
                      <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: row.growthPercent >= 0 ? '#059669' : '#DC2626' }}>
                        {row.growthPercent >= 0 ? `+${row.growthPercent}%` : `${row.growthPercent}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 3. CHAPTERS 1..5 WITH COMPLETE RAW DATA PER SUBSECTOR */}
        {!chapters.length ? (
          <div style={{ marginTop: '1.5rem', padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1', color: '#64748B' }}>
            चयन गरिएको अवधि वा वडामा हालसम्म Raw Data अभिलेख फेला परेन। कृपया पहिले विषयगत क्षेत्रहरूमा अभिलेख प्रविष्ट गर्नुहोस्।
          </div>
        ) : (
          chapters.map((ch) => (
            <section key={ch.domain.id} className="book-page-break" style={{ marginTop: '1.75rem' }}>
              {/* Chapter Banner */}
              <div
                className="book-avoid-break"
                style={{
                  borderLeft: `6px solid ${ch.domain.color}`,
                  backgroundColor: ch.domain.bgSoft,
                  border: `1px solid ${ch.domain.borderColor}`,
                  borderLeftWidth: '6px',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1rem',
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: ch.domain.color, textTransform: 'uppercase' }}>
                  अध्याय {toNepaliDigits(ch.chapterNo)} • {ch.domain.legalRef}
                </div>
                <h2 style={{ fontSize: '1.22rem', fontWeight: 900, color: '#0F172A', margin: '0.2rem 0' }}>
                  {ch.domain.titleNp}
                </h2>
                <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                  जम्मा अभिलेख: <strong>{toNepaliDigits(ch.totalRecords)}</strong> • कुल यथार्थ खर्च: <strong>{formatNprShort(ch.totalExpenditure)}</strong> • कुल लाभान्वित: <strong>{ch.totalBeneficiaries.toLocaleString()} जना</strong>
                </div>
              </div>

              {/* Subsectors under Chapter */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {ch.populatedModules.map(({ schema, records }) => {
                  const sectorFields = schema.fields.filter((f) => !STRUCTURED_META_KEYS.has(f.id));
                  const narrativeOrPhotoRecords = records.filter(
                    (r) =>
                      r.thematicData?.narrativeHighlight ||
                      r.beforePhotoUrl ||
                      r.afterPhotoUrl ||
                      r.periodType === 'best_practice' ||
                      String(r.thematicData?.isBestPractice || '').toLowerCase() === 'yes',
                  );

                  return (
                    <div key={schema.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                      <div className="book-avoid-break" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `2px solid ${schema.color}`, paddingBottom: '0.3rem' }}>
                        <div>
                          <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                            {schema.title}
                          </h3>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{schema.lgoaSectionRef}</div>
                        </div>
                        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: schema.color }}>
                          {toNepaliDigits(records.length)} वटा प्रविष्ट अभिलेख
                        </span>
                      </div>

                      {/* Raw Data Print Table */}
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#F8FAFC', color: '#1E293B', textAlign: 'left' }}>
                            <th style={{ padding: '0.4rem', border: '1px solid #CBD5E1', width: '32px', textAlign: 'center' }}>क्र.सं.</th>
                            <th style={{ padding: '0.4rem', border: '1px solid #CBD5E1' }}>आयोजना / उपलब्धि र कोड</th>
                            <th style={{ padding: '0.4rem', border: '1px solid #CBD5E1', width: '78px' }}>वडा / आ.व.</th>
                            <th style={{ padding: '0.4rem', border: '1px solid #CBD5E1', width: '92px', textAlign: 'right' }}>खर्च / प्रगति</th>
                            <th style={{ padding: '0.4rem', border: '1px solid #CBD5E1' }}>उपक्षेत्र विशिष्ट सूचक (Raw Indicators)</th>
                            <th style={{ padding: '0.4rem', border: '1px solid #CBD5E1' }}>आधारभूत → {isTenYearContext ? '२०७९ → ' : ''}उपलब्धि</th>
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
                                let displayVal = String(rawVal);
                                if (f.type === 'boolean') displayVal = rawVal ? 'छ/हो' : 'छैन';
                                else if (f.type === 'select') {
                                  displayVal = f.options?.find((o) => o.value === rawVal)?.label || displayVal;
                                }
                                return `${getImpactFieldLabel(f, isTenYearContext)}: ${displayVal}${f.unit ? ` ${f.unit}` : ''}`;
                              })
                              .filter(Boolean) as string[];

                            return (
                              <tr key={rec.id}>
                                <td style={{ padding: '0.38rem', border: '1px solid #CBD5E1', textAlign: 'center', verticalAlign: 'top' }}>
                                  {toNepaliDigits(idx + 1)}
                                </td>
                                <td style={{ padding: '0.38rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  <div style={{ fontWeight: 700, color: '#0F172A' }}>{rec.assetName}</div>
                                  <div style={{ fontSize: '0.66rem', color: '#64748B', marginTop: '2px' }}>
                                    कोड: {rec.assetUniqueId} • अवस्था: {condBadge.label}
                                  </div>
                                  {rec.toleBasti && (
                                    <div style={{ fontSize: '0.66rem', color: '#475569' }}>स्थान: {rec.toleBasti}</div>
                                  )}
                                </td>
                                <td style={{ padding: '0.38rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  <div style={{ fontWeight: 700 }}>
                                    {rec.wardNumber > 0 ? `वडा ${toNepaliDigits(rec.wardNumber)}` : 'पालिकास्तर'}
                                  </div>
                                  <div style={{ fontSize: '0.67rem', color: '#475569' }}>{rec.fiscalYear}</div>
                                </td>
                                <td style={{ padding: '0.38rem', border: '1px solid #CBD5E1', textAlign: 'right', verticalAlign: 'top' }}>
                                  <div style={{ fontWeight: 700 }}>{formatNprShort(rec.expenditureAmount)}</div>
                                  <div style={{ fontSize: '0.67rem', color: '#059669', fontWeight: 700 }}>
                                    प्रगति: {toNepaliDigits(rec.physicalProgressPercent)}%
                                  </div>
                                  {(rec.beneficiaryPopulation || 0) > 0 && (
                                    <div style={{ fontSize: '0.65rem', color: '#64748B' }}>
                                      लाभग्राही: {rec.beneficiaryPopulation.toLocaleString()}
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: '0.38rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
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
                                <td style={{ padding: '0.38rem', border: '1px solid #CBD5E1', verticalAlign: 'top' }}>
                                  {td.baselineStatus && <div><strong>सुरु:</strong> {td.baselineStatus}</div>}
                                  {td.midterm2079Status && <div><strong>२०७९:</strong> {td.midterm2079Status}</div>}
                                  {td.fiveYearTarget && <div><strong>लक्ष्य:</strong> {td.fiveYearTarget}</div>}
                                  {td.achievedMilestone && <div style={{ color: '#065F46' }}><strong>उपलब्धि:</strong> {td.achievedMilestone}</div>}
                                  {!td.baselineStatus && !td.midterm2079Status && !td.fiveYearTarget && !td.achievedMilestone && (
                                    <span style={{ color: '#94A3B8' }}>—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      {/* Narrative Highlights & Before/After Photos */}
                      {includeStoriesAndPhotos && narrativeOrPhotoRecords.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '0.65rem', marginTop: '0.25rem' }}>
                          {narrativeOrPhotoRecords.map((rec) => (
                            <div
                              key={`${rec.id}-story`}
                              className="book-avoid-break"
                              style={{
                                border: '1px solid #D1FAE5',
                                backgroundColor: '#F0FDF4',
                                borderRadius: '8px',
                                padding: '0.65rem 0.8rem',
                                fontSize: '0.74rem',
                              }}
                            >
                              <div style={{ fontWeight: 800, color: '#065F46', marginBottom: '0.2rem' }}>
                                ★ {rec.assetName} ({rec.wardNumber > 0 ? `वडा ${toNepaliDigits(rec.wardNumber)}` : 'पालिकास्तर'})
                              </div>
                              {rec.thematicData?.narrativeHighlight && (
                                <p style={{ margin: '0.2rem 0 0.45rem', color: '#1E293B', lineHeight: 1.5 }}>
                                  {rec.thematicData.narrativeHighlight}
                                </p>
                              )}
                              {(rec.beforePhotoUrl || rec.afterPhotoUrl) && (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem', marginTop: '0.35rem' }}>
                                  {rec.beforePhotoUrl && (
                                    <div>
                                      <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '3px', marginBottom: '2px' }}>
                                        <Camera size={10} /> पहिले (Before)
                                      </div>
                                      <img src={rec.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '95px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #CBD5E1' }} />
                                    </div>
                                  )}
                                  {rec.afterPhotoUrl && (
                                    <div>
                                      <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: '3px', marginBottom: '2px' }}>
                                        <Camera size={10} /> पछि (After)
                                      </div>
                                      <img src={rec.afterPhotoUrl} alt="After" style={{ width: '100%', height: '95px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #86EFAC' }} />
                                    </div>
                                  )}
                                </div>
                              )}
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

        {/* 4. OFFICIAL SIGN-OFF & COLOPHON */}
        <div className="book-page-break book-avoid-break" style={{ marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '2px solid #0F4C81' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F4C81', margin: '0 0 1.25rem', textAlign: 'center' }}>
            खण्ड ख: प्रतिवेदन प्रमाणीकरण तथा प्रकाशन अभिलेख
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', paddingTop: '2rem', textAlign: 'center', fontSize: '0.8rem', color: '#334155' }}>
            <div>
              <div style={{ borderTop: '1px solid #64748B', paddingTop: '0.4rem', fontWeight: 700 }}>योजना / अनुगमन शाखा प्रमुख</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>संकलन तथा तयार गर्ने</div>
            </div>
            <div>
              <div style={{ borderTop: '1px solid #64748B', paddingTop: '0.4rem', fontWeight: 700 }}>प्रमुख प्रशासकीय अधिकृत</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>सिफारिस तथा प्रमाणित</div>
            </div>
            <div>
              <div style={{ borderTop: '1px solid #64748B', paddingTop: '0.4rem', fontWeight: 700 }}>नगर प्रमुख / गाउँपालिका अध्यक्ष</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>स्वीकृत गर्ने</div>
            </div>
          </div>
          <div style={{ marginTop: '2rem' }}>
            <CentralLetterheadFooter />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookPublicationView;

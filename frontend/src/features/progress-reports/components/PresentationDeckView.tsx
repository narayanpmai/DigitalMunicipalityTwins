import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  Maximize2,
  Minimize2,
  Presentation,
  Award,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api/client';
import type { GeneratedReportData, ThematicRecordItem } from '../../../api/reports';
import { useTenant } from '../../../context/TenantContext';
import { getNepalTodayBs, toNepaliDigits } from '../../../utils/nepaliCalendar';
import { formatNprShort } from '../progressReportsShared';

export interface PresentationDeckViewProps {
  report: GeneratedReportData;
  reportType: '1_year' | '5_year' | '10_year' | 'best_practice';
  selectedWard: number;
  isTenYearTenure: boolean;
  termRangeLabel: string;
}

interface SlideDef {
  id: string;
  label: string;
  showFooter?: boolean;
  render: () => React.ReactNode;
}

function printAllSlidesAsLandscapePdf(containerId: string, docTitle: string) {
  const host = document.getElementById(containerId);
  if (!host) {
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
            size: 297mm 167mm;
            margin: 0;
          }
          * {
            box-sizing: border-box !important;
          }
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            font-family: 'Noto Sans Devanagari', 'Mukta', sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .pres-print-slide {
            width: 297mm !important;
            height: 167mm !important;
            overflow: hidden !important;
            page-break-after: always !important;
            break-after: page !important;
            position: relative !important;
          }
          .pres-print-slide:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        </style>
      </head>
      <body>${host.innerHTML}</body>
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
  }, 400);
}

export const PresentationDeckView: React.FC<PresentationDeckViewProps> = ({
  report,
  reportType,
  selectedWard,
  isTenYearTenure,
  termRangeLabel,
}) => {
  const { settings } = useTenant();
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDownloadingPptx, setIsDownloadingPptx] = useState(false);

  const palikaName = report.metadata.municipalityName || settings?.palika_name || 'स्थानीय तह';
  const officeName = report.metadata.officeName || `${palikaName} कार्यपालिकाको कार्यालय`;
  const district = report.metadata.district || settings?.district || '';
  const province = report.metadata.province || settings?.province || '';
  const logoUrl =
    settings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png';
  const todayBs = getNepalTodayBs();
  const fyLabel = report.metadata.fiscalYear || 'चालु आ.व.';
  const wardLabel = selectedWard > 0 ? `वडा नं. ${toNepaliDigits(selectedWard)}` : 'समग्र पालिका';
  const kpis = report.kpis;
  const sectors = report.sectorSummaries || [];

  const featuredItems: ThematicRecordItem[] = useMemo(() => {
    if (reportType === 'best_practice') {
      return (report.bestPractices || []).slice(0, 12);
    }
    if (report.topAchievements && report.topAchievements.length > 0) {
      return report.topAchievements.slice(0, 12);
    }
    return (report.records || []).slice(0, 12);
  }, [report, reportType]);

  const slideFooter = (idx: number, total: number) => (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '34px',
        padding: '0 28px',
        backgroundColor: '#F8FAFC',
        borderTop: '1px solid #E2E8F0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '11px',
        color: '#475569',
        fontWeight: 600,
      }}
    >
      <span>{officeName} • आ.व. {fyLabel} ({wardLabel})</span>
      <span>स्लाइड {toNepaliDigits(idx + 1)} / {toNepaliDigits(total)}</span>
    </div>
  );

  const slideHeader = (title: string, subtitle: string) => (
    <div
      style={{
        background: 'linear-gradient(135deg, #0A2540 0%, #0F4C81 75%, #1E3A8A 100%)',
        color: '#FFFFFF',
        padding: '14px 28px',
        borderBottom: '4px solid #DC2626',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <div>
        <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25 }}>
          {title}
        </h2>
        <div style={{ fontSize: '11.5px', color: '#BFDBFE', marginTop: '2px' }}>{subtitle}</div>
      </div>
      <div style={{ textAlign: 'right', fontSize: '11.5px', color: '#E2E8F0', fontWeight: 700 }}>
        <div>{palikaName}</div>
        <div style={{ color: '#FDE68A' }}>आ.व. {fyLabel}</div>
      </div>
    </div>
  );

  const slides: SlideDef[] = useMemo(() => {
    const list: SlideDef[] = [];

    // 1. COVER SLIDE
    list.push({
      id: 'cover',
      label: 'मुख्य पृष्ठ (Cover)',
      render: () => (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(135deg, #061A30 0%, #0A2540 50%, #0F4C81 100%)',
            color: '#FFFFFF',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '34px 42px',
            borderLeft: '14px solid #DC2626',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img
                src={logoUrl}
                alt={palikaName}
                style={{ width: '58px', height: '58px', objectFit: 'contain', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: '50%', padding: '4px' }}
              />
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#93C5FD' }}>
                  नेपाल सरकार • स्थानीय तह आधिकारिक प्रस्तुतीकरण
                </div>
                <div style={{ fontSize: '20px', fontWeight: 900, color: '#FFFFFF' }}>{palikaName}</div>
                <div style={{ fontSize: '12.5px', color: '#CBD5E1' }}>
                  {officeName}{district || province ? ` — ${[district, province].filter(Boolean).join(', ')}` : ''}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                backgroundColor: 'rgba(245, 158, 11, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.6)',
                color: '#FDE68A',
                fontWeight: 800,
                fontSize: '12px',
              }}
            >
              {reportType === '1_year' ? `चालु आ.व. ${fyLabel}` : termRangeLabel} • {wardLabel}
            </div>
          </div>

          <div style={{ maxWidth: '820px' }}>
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#34D399', marginBottom: '8px', letterSpacing: '0.02em' }}>
              {reportType === '1_year' ? 'वार्षिक कार्यसम्पादन समीक्षा (Current FY Snapshot)' : 'कार्यकालगत तथा विषयगत प्रगति प्रतिवेदन'}
            </div>
            <h1 style={{ fontSize: '34px', fontWeight: 900, color: '#FDE047', margin: '0 0 10px', lineHeight: 1.28 }}>
              {report.metadata.title}
            </h1>
            <p style={{ fontSize: '15px', color: '#E2E8F0', margin: 0, lineHeight: 1.55 }}>
              {report.metadata.subtitle}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
            {[
              { label: 'विनियोजित बजेट', val: formatNprShort(kpis?.allocatedBudgetTotal || 0), tone: '#93C5FD' },
              {
                label: 'यथार्थ खर्च र %',
                val: `${kpis?.budgetUtilizationPercent ?? 0}% (${formatNprShort(kpis?.spentBudgetTotal || 0)})`,
                tone: '#6EE7B7',
              },
              {
                label: 'आयोजना (सम्पन्न / चालु)',
                val: `${toNepaliDigits(kpis?.completedProjectsCount ?? 0)} / ${toNepaliDigits(kpis?.ongoingProjectsCount ?? 0)}`,
                tone: '#FDE68A',
              },
              {
                label: 'विषयगत उपलब्धि / असल अभ्यास',
                val: `${toNepaliDigits(kpis?.thematicRecordsCount ?? featuredItems.length)} / ${toNepaliDigits(kpis?.bestPracticesCount ?? 0)}`,
                tone: '#FDBA74',
              },
            ].map((item, i) => (
              <div
                key={i}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.09)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: '11px', color: '#CBD5E1', marginBottom: '4px' }}>{item.label}</div>
                <div style={{ fontSize: '16px', fontWeight: 900, color: item.tone }}>{item.val}</div>
              </div>
            ))}
          </div>
        </div>
      ),
    });

    // 2. EXECUTIVE KPI + SECTOR CHART SLIDE (DCC / MoFAGA Presentation Typography)
    const fyAct = report.currentFyActivities;
    const totalAlloc = fyAct?.budgets?.allocated || kpis?.allocatedBudgetTotal || 0;
    const totalSpent = fyAct?.budgets?.spent || kpis?.spentBudgetTotal || 0;
    const burnPct = fyAct?.budgets?.burnRate ?? kpis?.budgetUtilizationPercent ?? 0;
    const totalPrograms = fyAct?.actionPlans?.totalPrograms ?? 0;
    const totalProjects = fyAct?.projects?.total ?? ((kpis?.completedProjectsCount ?? 0) + (kpis?.ongoingProjectsCount ?? 0));
    const completedProjects = fyAct?.projects?.completed ?? kpis?.completedProjectsCount ?? 0;
    const ongoingProjects = fyAct?.projects?.ongoing ?? kpis?.ongoingProjectsCount ?? 0;
    const maxCount = Math.max(1, ...sectors.map((s) => Number(s.targetCount || 0)));
    list.push({
      id: 'kpi-overview',
      label: 'वित्तीय र भौतिक KPI',
      showFooter: true,
      render: () => (
        <div style={{ width: '100%', height: '100%', backgroundColor: '#FFFFFF', position: 'relative', display: 'flex', flexDirection: 'column' }}>
          {slideHeader(
            `कार्यकारी सारांश तथा वित्तीय-भौतिक स्थिति (आ.व. ${fyLabel})`,
            `${wardLabel} • जि.स.स. / MoFAGA प्रस्तुति सारांश (वास्तविक तथ्याङ्कमा आधारित)`,
          )}

          <div style={{ padding: '18px 28px 46px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
              {[
                {
                  title: 'कुल विनियोजित बजेट',
                  val: formatNprShort(totalAlloc),
                  sub: `पुँजीगत: ${toNepaliDigits(kpis?.capitalExpenditurePercent ?? 0)}% • चालु: ${toNepaliDigits(kpis?.recurrentExpenditurePercent ?? 0)}%`,
                  accent: '#0F4C81',
                },
                {
                  title: 'वित्तीय खर्च प्रगति',
                  val: `${toNepaliDigits(burnPct)}%`,
                  sub: `खर्च रकम: ${formatNprShort(totalSpent)}`,
                  accent: '#059669',
                },
                {
                  title: 'कार्ययोजना र आयोजना',
                  val: `${toNepaliDigits(totalPrograms)} कार्यक्रम`,
                  sub: `आयोजना: ${toNepaliDigits(totalProjects)} (सम्पन्न ${toNepaliDigits(completedProjects)} / चालु ${toNepaliDigits(ongoingProjects)})`,
                  accent: '#D97706',
                },
                {
                  title: 'राजस्व, सेवा र अभिलेख',
                  val: totalAlloc > 0 && (kpis?.totalRevenueCollected || 0) > 0 ? formatNprShort(kpis?.totalRevenueCollected || 0) : `${toNepaliDigits(fyAct?.governance?.employees ?? 0)} कर्मचारी`,
                  sub: `शाखा: ${toNepaliDigits(fyAct?.governance?.branches ?? 0)} • चलानी: ${toNepaliDigits(fyAct?.governance?.chalani ?? 0)} • सूचना: ${toNepaliDigits(fyAct?.governance?.publicNotices ?? 0)}`,
                  accent: '#B91C1C',
                },
              ].map((card, i) => (
                <div
                  key={i}
                  style={{
                    backgroundColor: '#F8FAFC',
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    borderTop: `4px solid ${card.accent}`,
                    padding: '14px 16px',
                  }}
                >
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569' }}>{card.title}</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: card.accent, margin: '6px 0 4px', lineHeight: 1.15 }}>{card.val}</div>
                  <div style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>{card.sub}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '16px', flex: 1 }}>
              {/* Visual Horizontal Bar Chart across Top Sectors */}
              <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px 18px', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                  विषयगत क्षेत्र अनुसार अभिलेख र सम्पन्न अवस्था
                </div>
                {!sectors.length ? (
                  <div style={{ margin: 'auto', fontSize: '14px', color: '#64748B', textAlign: 'center' }}>
                    आ.व. {fyLabel} का लागि विषयगत अभिलेख वा योजनाहरू थपिँदै गर्दा चार्ट यहाँ स्वतः देखिनेछ।
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', marginTop: '4px' }}>
                    {sectors.slice(0, 6).map((sec) => {
                      const totPct = Math.max(10, Math.round((sec.targetCount / maxCount) * 100));
                      const doneRatio = sec.targetCount > 0 ? Math.round((sec.completedCount / sec.targetCount) * 100) : 0;
                      return (
                        <div key={sec.moduleKey} style={{ display: 'grid', gridTemplateColumns: '235px 1fr 95px', gap: '12px', alignItems: 'center', fontSize: '13px' }}>
                          <div style={{ fontWeight: 700, color: '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {sec.title}
                          </div>
                          <div style={{ height: '16px', backgroundColor: '#F1F5F9', borderRadius: '999px', overflow: 'hidden', position: 'relative' }}>
                            <div style={{ width: `${totPct}%`, height: '100%', backgroundColor: '#BFDBFE', borderRadius: '999px', position: 'relative' }}>
                              <div style={{ width: `${doneRatio}%`, height: '100%', backgroundColor: '#0F4C81', borderRadius: '999px' }} />
                            </div>
                          </div>
                          <div style={{ textAlign: 'right', fontWeight: 800, color: '#059669' }}>
                            {toNepaliDigits(sec.completedCount)}/{toNepaliDigits(sec.targetCount)} ({sec.utilization})
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Key Municipality Metrics Panel */}
              <div style={{ border: '1px solid #BFDBFE', borderRadius: '12px', padding: '16px 18px', backgroundColor: '#EFF6FF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F4C81', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Building2 size={17} /> मुख्य पालिका सूचकाङ्क
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', fontSize: '13.5px', color: '#0F172A' }}>
                    <div>• जनसंख्या / घरधुरी: <strong>{toNepaliDigits((kpis?.totalPopulation ?? 0).toLocaleString())} जना / {toNepaliDigits((kpis?.totalHouseholds ?? 0).toLocaleString())} घर</strong></div>
                    <div>• विद्यालय / स्वास्थ्य संस्था: <strong>{toNepaliDigits(kpis?.schoolCount ?? 0)} / {toNepaliDigits(kpis?.healthFacilityCount ?? 0)}</strong></div>
                    <div>• डिजिटल पुस्तकालय / सङ्ग्रहालय: <strong>{toNepaliDigits(fyAct?.governance?.libraryBooks ?? 0)} पुस्तक / {toNepaliDigits(fyAct?.governance?.museumAssets ?? 0)} सामग्री</strong></div>
                    <div>• खुला तथ्याङ्क / खरिद: <strong>{toNepaliDigits(fyAct?.governance?.openData ?? 0)} डेटासेट / {toNepaliDigits(fyAct?.governance?.procurement ?? 0)} खरिद</strong></div>
                    <div>• घटना दर्ता / नक्सा पास: <strong>{toNepaliDigits(fyAct?.governance?.vitalEvents ?? 0)} / {toNepaliDigits(fyAct?.governance?.buildingPermits ?? 0)}</strong></div>
                    <div>• परिपत्र / सार्वजनिक सूचना: <strong>{toNepaliDigits(fyAct?.governance?.circulars ?? 0)} / {toNepaliDigits(fyAct?.governance?.publicNotices ?? 0)}</strong></div>
                  </div>
                </div>
                <div style={{ fontSize: '12px', color: '#1E40AF', fontWeight: 700, borderTop: '1px solid #BFDBFE', paddingTop: '8px' }}>
                  प्रकाशन मिति: वि.सं. {todayBs} • प्रस्तुति: जि.स.स. / MoFAGA
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    });

    // 2B. CURRENT FY ACTION PLANS & ALL MUNICIPAL ACTIVITIES SLIDE (DCC / MoFAGA Special)
    if (fyAct && (fyAct.actionPlans.totalPrograms > 0 || fyAct.governance.employees > 0)) {
      const topBranches = fyAct.actionPlans.topBranches || [];
      const maxBranchBudget = Math.max(1, ...topBranches.map((b) => Number(b.budgetNpr || 0)));
      list.push({
        id: 'fy-activities',
        label: 'कार्ययोजना र गतिविधि',
        showFooter: true,
        render: () => (
          <div style={{ width: '100%', height: '100%', backgroundColor: '#FFFFFF', position: 'relative', display: 'flex', flexDirection: 'column' }}>
            {slideHeader(
              `चालु आ.व. ${fyLabel} का कार्ययोजना, शाखागत कार्यक्रम तथा सेवा प्रवाह`,
              'जि.स.स. (DCC) तथा सङ्घीय मामिला मन्त्रालय (MoFAGA) प्रस्तुति विवरण',
            )}
            <div style={{ padding: '18px 28px 46px', display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '18px', flex: 1 }}>
              {/* Left: Top Branches by Action Plan Budget */}
              <div style={{ border: '1px solid #CBD5E1', borderRadius: '12px', padding: '16px 18px', backgroundColor: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                    शाखागत वार्षिक कार्ययोजना ({toNepaliDigits(fyAct.actionPlans.totalPrograms)} कार्यक्रम)
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 800, color: '#0F4C81', background: '#DBEAFE', padding: '3px 10px', borderRadius: '999px' }}>
                    {formatNprShort(fyAct.actionPlans.totalBudgetNpr)}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, justifyContent: 'center' }}>
                  {topBranches.map((tb, idx) => {
                    const wPct = Math.max(12, Math.round((Number(tb.budgetNpr || 0) / maxBranchBudget) * 100));
                    return (
                      <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>
                          <span>{tb.branchName} ({toNepaliDigits(tb.programCount)} कार्यक्रम)</span>
                          <span style={{ color: '#0F4C81', fontWeight: 800 }}>{formatNprShort(tb.budgetNpr)}</span>
                        </div>
                        <div style={{ height: '13px', backgroundColor: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${wPct}%`, height: '100%', background: 'linear-gradient(90deg, #0F4C81, #0284C7)', borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: All Other Municipal Activities Grid */}
              <div style={{ border: '1px solid #CBD5E1', borderRadius: '12px', padding: '16px 18px', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                  प्रशासनिक, डिजिटल तथा सार्वजनिक क्रियाकलापहरू
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', flex: 1 }}>
                  {[
                    { label: 'कर्मचारी / शाखा', val: `${toNepaliDigits(fyAct.governance.employees)} / ${toNepaliDigits(fyAct.governance.branches)}`, bg: '#EFF6FF', color: '#0F4C81' },
                    { label: 'दर्ता / चलानी', val: `${toNepaliDigits(fyAct.governance.darta)} / ${toNepaliDigits(fyAct.governance.chalani)}`, bg: '#ECFDF5', color: '#047857' },
                    { label: 'परिपत्र / सूचना', val: `${toNepaliDigits(fyAct.governance.circulars)} / ${toNepaliDigits(fyAct.governance.publicNotices)}`, bg: '#FFFBEB', color: '#B45309' },
                    { label: 'खरिद / विज्ञापन', val: `${toNepaliDigits(fyAct.governance.procurement)} / ${toNepaliDigits(fyAct.governance.vacancies)}`, bg: '#FEF2F2', color: '#B91C1C' },
                    { label: 'घटना दर्ता / नक्सा पास', val: `${toNepaliDigits(fyAct.governance.vitalEvents)} / ${toNepaliDigits(fyAct.governance.buildingPermits)}`, bg: '#F5F3FF', color: '#6D28D9' },
                    { label: 'पुस्तकालय / सङ्ग्रहालय', val: `${toNepaliDigits(fyAct.governance.libraryBooks)} / ${toNepaliDigits(fyAct.governance.museumAssets)}`, bg: '#F0FDFA', color: '#0F766E' },
                  ].map((box, i) => (
                    <div key={i} style={{ backgroundColor: box.bg, borderRadius: '10px', padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>{box.label}</div>
                      <div style={{ fontSize: '21px', fontWeight: 900, color: box.color, marginTop: '3px' }}>{box.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ),
      });
    }

    // 3. SECTOR SUMMARY SLIDE(S)
    if (sectors.length > 0) {
      for (let start = 0; start < sectors.length; start += 8) {
        const chunk = sectors.slice(start, start + 8);
        list.push({
          id: `sectors-${start}`,
          label: `क्षेत्रगत तालिका (${start + 1}-${start + chunk.length})`,
          showFooter: true,
          render: () => (
            <div style={{ width: '100%', height: '100%', backgroundColor: '#FFFFFF', position: 'relative', display: 'flex', flexDirection: 'column' }}>
              {slideHeader(
                `LGOA २०७४ विषयगत प्रगति सारांश (आ.व. ${fyLabel})`,
                'क्षेत्रगत भौतिक सम्पन्नता, यथार्थ खर्च तथा मुख्य उपलब्धि तालिका',
              )}
              <div style={{ padding: '18px 28px 48px', flex: 1 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '8px 10px' }}>विषयगत क्षेत्र</th>
                      <th style={{ padding: '8px 10px', textAlign: 'center' }}>कुल अभिलेख</th>
                      <th style={{ padding: '8px 10px', textAlign: 'center' }}>सम्पन्न / सफल</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right' }}>यथार्थ खर्च</th>
                      <th style={{ padding: '8px 10px', textAlign: 'center' }}>प्रगति %</th>
                      <th style={{ padding: '8px 10px' }}>मुख्य उपलब्धि</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((sec, idx) => (
                      <tr key={sec.moduleKey} style={{ backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                        <td style={{ padding: '7px 10px', fontWeight: 700, color: '#0F172A' }}>{sec.title}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 700 }}>{toNepaliDigits(sec.targetCount)}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 800, color: '#059669' }}>{toNepaliDigits(sec.completedCount)}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'right', fontWeight: 700 }}>{sec.expenditure}</td>
                        <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 800, color: '#0F4C81' }}>{sec.utilization}</td>
                        <td style={{ padding: '7px 10px', color: '#475569' }}>{sec.achievementNote || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ),
        });
      }
    }

    // 4. FEATURED ACHIEVEMENTS / PROJECTS SLIDE(S)
    if (featuredItems.length > 0) {
      for (let start = 0; start < featuredItems.length; start += 6) {
        const batch = featuredItems.slice(start, start + 6);
        list.push({
          id: `highlights-${start}`,
          label: `प्रमुख उपलब्धि (${start + 1}-${start + batch.length})`,
          showFooter: true,
          render: () => (
            <div style={{ width: '100%', height: '100%', backgroundColor: '#FFFFFF', position: 'relative', display: 'flex', flexDirection: 'column' }}>
              {slideHeader(
                `प्रमुख सम्पन्न कार्य, आयोजना तथा असल अभ्यास — आ.व. ${fyLabel}`,
                `${wardLabel} • प्रमुख उपलब्धि र बजेट/भौतिक प्रगति`,
              )}
              <div style={{ padding: '16px 28px 46px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', flex: 1, alignContent: 'start' }}>
                {batch.map((item) => {
                  const pct = Math.min(100, Math.round(Number(item.physicalProgressPercent || 0)));
                  const milestone = item.thematicData?.achievedMilestone || item.thematicData?.narrativeHighlight || item.moduleTitleNepali;
                  return (
                    <div
                      key={item.id}
                      style={{
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #CBD5E1',
                        borderLeft: `5px solid ${pct >= 85 ? '#059669' : '#0F4C81'}`,
                        borderRadius: '10px',
                        padding: '11px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'flex-start' }}>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
                          {item.assetName}
                        </div>
                        <span style={{ fontSize: '11px', fontWeight: 800, backgroundColor: '#DCFCE7', color: '#166534', padding: '2px 8px', borderRadius: '999px', flexShrink: 0 }}>
                          {pct}%
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: '#0F4C81', fontWeight: 700, display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <span>{item.wardNumber > 0 ? `वडा नं. ${toNepaliDigits(item.wardNumber)}` : 'पालिकास्तर'}</span>
                        <span>• खर्च/बजेट: {formatNprShort(item.expenditureAmount || item.constructionCost || 0)}</span>
                      </div>
                      {milestone && (
                        <div style={{ fontSize: '11px', color: '#475569', lineHeight: 1.35, display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <CheckCircle2 size={12} color="#059669" style={{ flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{milestone}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ),
        });
      }
    }

    // 5. CLOSING SLIDE
    list.push({
      id: 'closing',
      label: 'धन्यवाद (Closing)',
      render: () => (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(135deg, #061A30 0%, #0F4C81 100%)',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '40px',
          }}
        >
          <Award size={52} color="#FDE047" style={{ marginBottom: '12px' }} />
          <h1 style={{ fontSize: '44px', fontWeight: 900, color: '#FDE047', margin: '0 0 12px' }}>
            धन्यवाद !
          </h1>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px' }}>
            {palikaName} — {officeName}
          </div>
          <div style={{ fontSize: '13.5px', color: '#BFDBFE' }}>
            आ.व. {fyLabel} • स्थानीय सरकार सञ्चालन ऐन, २०७४ अनुरूप डिजिटल प्रगति प्रतिवेदन प्रणाली
          </div>
        </div>
      ),
    });

    return list;
  }, [report, reportType, selectedWard, palikaName, officeName, district, province, logoUrl, fyLabel, wardLabel, todayBs, termRangeLabel, kpis, sectors, featuredItems]);

  // Reset active slide if slide count shrinks
  useEffect(() => {
    if (activeSlideIdx >= slides.length) {
      setActiveSlideIdx(0);
    }
  }, [slides.length, activeSlideIdx]);

  // Keyboard navigation for Presentation Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setActiveSlideIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setActiveSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slides.length]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageWrapperRef.current) {
        await stageWrapperRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      toast.error('Fullscreen मोड खुल्न सकेन');
    }
  };

  const handleDownloadPptx = async () => {
    try {
      setIsDownloadingPptx(true);
      const blobData = await api.get('/reports/export-pptx', {
        params: {
          type: reportType,
          fiscalYear: reportType === '1_year' ? report.metadata.fiscalYear : undefined,
          ward: selectedWard || undefined,
        },
        responseType: 'blob',
      });
      const blob = new Blob([blobData as any], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Progress_Presentation_${reportType}_${fyLabel.replace('/', '-')}.pptx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('PowerPoint (.pptx) प्रस्तुतीकरण डाउनलोड भयो!');
    } catch (err: any) {
      toast.error('PowerPoint डाउनलोड असफल: ' + (err?.message || 'Error'));
    } finally {
      setIsDownloadingPptx(false);
    }
  };

  const currentSlide = slides[activeSlideIdx] || slides[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
      {/* Top Toolbar */}
      <div
        className="no-print"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '0.8rem 1.1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <Presentation size={18} color="#0F4C81" />
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0F172A' }}>
              १६:९ प्रस्तुतीकरण स्लाइड डेक (Presentation Mode)
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
              {reportType === '1_year' ? `चालु आ.व. ${fyLabel} विशेष` : termRangeLabel} • किबोर्ड ← / → बाट स्लाइड सार्नुहोस्
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={toggleFullscreen}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              color: '#0F172A',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'प्रस्तुति Fullscreen'}</span>
          </button>

          <button
            type="button"
            onClick={() => printAllSlidesAsLandscapePdf('pres-all-slides-print-dom', report.metadata.title)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.5rem 0.95rem',
              borderRadius: '8px',
              border: '1px solid #0F4C81',
              backgroundColor: '#EFF6FF',
              color: '#0F4C81',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            <FileDown size={15} />
            <span>16:9 Slide PDF</span>
          </button>

          <button
            type="button"
            disabled={isDownloadingPptx}
            onClick={handleDownloadPptx}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.52rem 1rem',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.8rem',
              cursor: isDownloadingPptx ? 'wait' : 'pointer',
              boxShadow: '0 4px 10px rgba(217, 119, 6, 0.25)',
            }}
          >
            <Download size={15} />
            <span>{isDownloadingPptx ? 'PPTX तयार हुँदैछ...' : 'PowerPoint (.pptx) डाउनलोड'}</span>
          </button>
        </div>
      </div>

      {/* Interactive 16:9 Stage */}
      <div
        ref={stageWrapperRef}
        style={{
          backgroundColor: isFullscreen ? '#020617' : '#0F172A',
          borderRadius: isFullscreen ? 0 : '14px',
          padding: isFullscreen ? '1.5rem' : '1rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.85rem',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: isFullscreen ? '1360px' : '1080px',
            aspectRatio: '16 / 9',
            borderRadius: '10px',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
            backgroundColor: '#FFFFFF',
            position: 'relative',
          }}
        >
          {currentSlide?.render()}
          {currentSlide?.showFooter && slideFooter(activeSlideIdx, slides.length)}
        </div>

        {/* Navigation Strip */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            maxWidth: isFullscreen ? '1360px' : '1080px',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            disabled={activeSlideIdx === 0}
            onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.2)',
              backgroundColor: activeSlideIdx === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.14)',
              color: activeSlideIdx === 0 ? '#64748B' : '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: activeSlideIdx === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronLeft size={16} /> अघिल्लो
          </button>

          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'nowrap', overflowX: 'auto', maxWidth: 'calc(100% - 210px)', padding: '2px 0' }}>
            {slides.map((sl, idx) => (
              <button
                key={sl.id}
                type="button"
                onClick={() => setActiveSlideIdx(idx)}
                style={{
                  padding: '0.32rem 0.7rem',
                  borderRadius: '999px',
                  border: idx === activeSlideIdx ? 'none' : '1px solid rgba(255,255,255,0.2)',
                  backgroundColor: idx === activeSlideIdx ? '#F59E0B' : 'rgba(255,255,255,0.08)',
                  color: idx === activeSlideIdx ? '#0F172A' : '#E2E8F0',
                  fontWeight: 700,
                  fontSize: '0.73rem',
                  cursor: 'pointer',
                }}
              >
                {toNepaliDigits(idx + 1)}. {sl.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={activeSlideIdx >= slides.length - 1}
            onClick={() => setActiveSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.2)',
              backgroundColor: activeSlideIdx >= slides.length - 1 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.14)',
              color: activeSlideIdx >= slides.length - 1 ? '#64748B' : '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: activeSlideIdx >= slides.length - 1 ? 'not-allowed' : 'pointer',
            }}
          >
            अर्को <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Off-screen Printable Slide Stack for 16:9 Landscape Slide PDF */}
      <div id="pres-all-slides-print-dom" style={{ display: 'none' }} aria-hidden="true">
        {slides.map((sl, idx) => (
          <div key={`print-${sl.id}`} className="pres-print-slide">
            {sl.render()}
            {idx > 0 && idx < slides.length - 1 && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '34px',
                  padding: '0 28px',
                  backgroundColor: '#F8FAFC',
                  borderTop: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '11px',
                  color: '#475569',
                  fontWeight: 600,
                }}
              >
                <span>{officeName} • आ.व. {fyLabel} ({wardLabel})</span>
                <span>स्लाइड {toNepaliDigits(idx + 1)} / {toNepaliDigits(slides.length)}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  TrendingUp,
  Award,
  Printer,
  Download,
  Plus,
  ShieldCheck,
  Star,
  Edit2,
  BookOpen,
  Presentation,
  Calendar,
} from 'lucide-react';
import {
  reportsApi,
  type ThematicRecordItem,
} from '../../../api/reports';
import {
  CentralLetterheadHeader,
  CentralLetterheadFooter,
  printElement,
} from '../../../components/common/CentralLetterhead';
import {
  TEN_YEAR_FISCAL_YEARS,
  getLgoaDomain,
  getModuleSchema,
} from '../thematicModuleSchemas';
import { getNepalTodayBs, toNepaliDigits } from '../../../utils/nepaliCalendar';
import {
  cardSurface,
  formatNprShort,
  type ActiveTabType,
} from '../progressReportsShared';

const BookPublicationView = lazy(() =>
  import('./BookPublicationView').then((m) => ({ default: m.BookPublicationView })),
);
const PresentationDeckView = lazy(() =>
  import('./PresentationDeckView').then((m) => ({ default: m.PresentationDeckView })),
);

export interface ProgressReportsSecondaryTabsProps {
  activeTab: 'best_practices' | 'kpis' | 'generator' | 'before_after';
  isAdmin: boolean;
  selectedWard: number;
  setSelectedWard: React.Dispatch<React.SetStateAction<number>>;
  activeFyDefault: string;
  bestPracticesData?: { items: ThematicRecordItem[]; total?: number };
  isBestPracticesLoading: boolean;
  kpiData?: Awaited<ReturnType<typeof reportsApi.getDashboardKpis>>;
  isKpiLoading: boolean;
  generatedReport?: Awaited<ReturnType<typeof reportsApi.generateReport>>;
  isReportLoading: boolean;
  beforeAfterData: Awaited<ReturnType<typeof reportsApi.getBeforeAfter>>;
  reportType: '1_year' | '5_year' | '10_year' | 'best_practice';
  setReportType: React.Dispatch<React.SetStateAction<'1_year' | '5_year' | '10_year' | 'best_practice'>>;
  reportFiscalYear: string;
  setReportFiscalYear: React.Dispatch<React.SetStateAction<string>>;
  handleExportCsv: () => void;
  isTenYearTenure?: boolean;
  termRangeLabel?: string;
  setModalInitialPeriod: React.Dispatch<React.SetStateAction<string>>;
  setSelectedModuleKey: React.Dispatch<React.SetStateAction<number>>;
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveTab: React.Dispatch<React.SetStateAction<ActiveTabType>>;
  setSelectedRecordForDetail: React.Dispatch<React.SetStateAction<ThematicRecordItem | null>>;
  onEditRecord?: (record: ThematicRecordItem) => void;
}

export const ProgressReportsSecondaryTabs: React.FC<ProgressReportsSecondaryTabsProps> = ({
  activeTab,
  isAdmin,
  selectedWard,
  setSelectedWard,
  activeFyDefault,
  bestPracticesData,
  isBestPracticesLoading,
  kpiData,
  isKpiLoading,
  generatedReport,
  isReportLoading,
  beforeAfterData,
  reportType,
  setReportType,
  reportFiscalYear,
  setReportFiscalYear,
  handleExportCsv,
  isTenYearTenure = false,
  termRangeLabel = '५ वर्षे जनप्रतिनिधि कार्यकाल',
  setModalInitialPeriod,
  setSelectedModuleKey,
  setIsModalOpen,
  setActiveTab,
  setSelectedRecordForDetail,
  onEditRecord,
}) => {
  const [generatorViewMode, setGeneratorViewMode] = useState<'presentation' | 'summary' | 'book'>(
    reportType === '1_year' ? 'presentation' : 'book'
  );
  useEffect(() => {
    if (reportType === '10_year' || reportType === '5_year' || reportType === 'best_practice') {
      setGeneratorViewMode('book');
    }
  }, [reportType]);
  const periodOptions = [
    { id: '1_year', label: `१ वर्षे वार्षिक प्रगति (${activeFyDefault})` },
    { id: '5_year', label: '५ वर्षे जनप्रतिनिधि आवधिक' },
    { id: '10_year', label: isTenYearTenure ? '१० वर्षे निरन्तर कार्यकाल (२०७४–२०८४)' : '१० वर्षे दीर्घकालीन परिदृश्य' },
    { id: 'best_practice', label: 'असल अभ्यास तथा गौरव संग्रह' },
  ];

  return (
    <>
      {activeTab === 'best_practices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #065F46 0%, #0F766E 100%)',
              color: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.25rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem' }}>
                <Star size={16} color="#FDE68A" />
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#A7F3D0' }}>
                  {termRangeLabel} — प्रतिबद्धता बनाम उपलब्धि र नमुना असल अभ्यास संग्रह
                </span>
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#FFFFFF' }}>
                उल्लेखनीय कार्य तथा असल अभ्यास प्रदर्शनी (Best Practices &amp; Term Highlights)
              </h2>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setSelectedModuleKey(19);
                  setModalInitialPeriod('best_practice');
                  setIsModalOpen(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 1.05rem',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: '#FDE68A',
                  color: '#0F172A',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} />
                <span>असल अभ्यास / {isTenYearTenure ? '१०' : '५'} वर्षे गौरव थप्नुहोस्</span>
              </button>
            )}
          </div>

          {isBestPracticesLoading ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              असल अभ्यास अभिलेख लोड हुँदैछ...
            </div>
          ) : !bestPracticesData?.items?.length ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#475569' }}>
              <Award size={36} color="#94A3B8" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                हालसम्म असल अभ्यास वा ५ वर्षे गौरवका कार्यहरू सूचीकृत गरिएको छैन।
              </div>
              <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 1rem' }}>
                कुनै पनि विषयगत फाराममा &ldquo;असल अभ्यास / गौरवको कार्य&rdquo; छनोट गरी सेभ गर्दा यहाँ स्वतः प्रदर्शनी कार्ड बन्नेछ।
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
              {bestPracticesData.items.map((bp) => {
                const mod = getModuleSchema(bp.moduleKey);
                const dom = getLgoaDomain(mod.lgoaDomain);
                return (
                  <div key={bp.id} style={{ ...cardSurface, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '5px', backgroundColor: dom.color }} />
                    <div style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: dom.bgSoft, color: dom.color, padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                          {dom.titleNp} • {mod.category}
                        </span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>
                          {bp.wardNumber > 0 ? `वडा ${bp.wardNumber}` : 'पालिकास्तर'} • आ.व. {bp.fiscalYear}
                        </span>
                      </div>

                      <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0F172A' }}>{bp.assetName}</h3>

                      {(bp.thematicData?.baselineStatus || bp.thematicData?.midterm2079Status || bp.thematicData?.achievedMilestone) && (
                        <div style={{ backgroundColor: '#F8FAFC', borderRadius: '8px', padding: '0.6rem 0.75rem', fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '0.3rem', border: '1px solid #E2E8F0' }}>
                          {bp.thematicData?.baselineStatus && (
                            <div><strong style={{ color: '#64748B' }}>पहिले (२०७४):</strong> {bp.thematicData.baselineStatus}</div>
                          )}
                          {bp.thematicData?.midterm2079Status && (
                            <div><strong style={{ color: '#B45309' }}>प्रथम कार्यकाल (२०७९):</strong> {bp.thematicData.midterm2079Status}</div>
                          )}
                          {bp.thematicData?.fiveYearTarget && (
                            <div><strong style={{ color: '#0F4C81' }}>{isTenYearTenure ? '१० वर्षे लक्ष्य' : '५ वर्षे लक्ष्य'}:</strong> {bp.thematicData.fiveYearTarget}</div>
                          )}
                          {bp.thematicData?.achievedMilestone && (
                            <div style={{ color: '#065F46' }}><strong>उपलब्धि:</strong> {bp.thematicData.achievedMilestone}</div>
                          )}
                        </div>
                      )}

                      {bp.thematicData?.narrativeHighlight && (
                        <p style={{ fontSize: '0.78rem', color: '#334155', margin: 0, lineHeight: 1.5 }}>
                          {bp.thematicData.narrativeHighlight}
                        </p>
                      )}

                      <div style={{ marginTop: 'auto', paddingTop: '0.6rem', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', gap: '0.5rem' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>
                          लाभग्राही: {(bp.beneficiaryPopulation || 0).toLocaleString()} जना • खर्च: {formatNprShort(bp.expenditureAmount)}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                          {isAdmin && onEditRecord && (
                            <button
                              type="button"
                              onClick={() => onEditRecord(bp)}
                              style={{ background: 'none', border: 'none', color: '#0284C7', fontWeight: 700, cursor: 'pointer', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                            >
                              <Edit2 size={12} /> सम्पादन
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedRecordForDetail(bp)}
                            style={{ background: 'none', border: 'none', color: '#0F4C81', fontWeight: 800, cursor: 'pointer', fontSize: '0.76rem' }}
                          >
                            विवरण →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: LIVE LGOA DASHBOARD & WARD RANKINGS                             */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'kpis' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {isKpiLoading ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              लाइभ PostgreSQL तथ्याङ्क संकलन हुँदैछ...
            </div>
          ) : (
            <>
              {/* Macro 4 Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #0F4C81' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>जनसाङ्ख्यिकी र भूगोल</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                    {(kpiData?.totalPopulation ?? 0).toLocaleString()} जना
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    घरधुरी: {(kpiData?.totalHouseholds ?? 0).toLocaleString()} • क्षेत्रफल: {kpiData?.areaSqKm ?? 0} वर्ग कि.मि.
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #10B981' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>वित्तीय प्रगति र आन्तरिक आय</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', marginTop: '0.35rem' }}>
                    {kpiData?.budgetUtilizationPercent ?? 0}%
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    खर्च: {formatNprShort(kpiData?.spentBudgetTotal ?? 0)} • राजस्व: {formatNprShort(kpiData?.totalRevenueCollected ?? 0)}
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #F59E0B' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>योजना सम्पन्नता र लाभग्राही</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                    {kpiData?.completedProjectsCount ?? 0} सम्पन्न
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    चालु योजना: {kpiData?.ongoingProjectsCount ?? 0} • लाभान्वित: {(kpiData?.totalBeneficiaries ?? 0).toLocaleString()} जना
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #7C3AED' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>सम्पत्ति अवस्था र GIS नक्साङ्कन</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6D28D9', marginTop: '0.35rem' }}>
                    {kpiData?.assetConditionSummary?.goodConditionPercent ?? 0}% राम्रो
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    कुल सम्पत्ति: {kpiData?.assetConditionSummary?.totalAssets ?? 0} • GIS कभरेज: {kpiData?.gisCoveragePercent ?? 0}%
                  </div>
                </div>
              </div>

              {/* Cross-Module Live LGOA Status Grid */}
              <div style={{ ...cardSurface, padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={18} color="#0F4C81" />
                  एकीकृत प्रणाली (Single Source of Truth) — प्रत्यक्ष विषयगत तथ्याङ्क
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.7rem' }}>
                  {[
                    { label: 'न्यायिक समिति (दफा ४७)', val: `${kpiData?.judicialCasesResolved ?? 0} / ${kpiData?.judicialCasesTotal ?? 0} समाधान`, color: '#6D28D9' },
                    { label: 'सहकारी र व्यवसाय दर्ता', val: `${kpiData?.cooperativesCount ?? 0} सहकारी • ${kpiData?.businessesCount ?? 0} व्यवसाय`, color: '#059669' },
                    { label: 'रोजगारी (PMEP कार्यदिन)', val: `${kpiData?.employmentPersonDays ?? 0} दिन (${kpiData?.employmentProjectsCount ?? 0} योजना)`, color: '#0D9488' },
                    { label: 'सामाजिक सुरक्षा र घटना दर्ता', val: `${kpiData?.ssaBeneficiariesCount ?? 0} भत्ता • ${kpiData?.vitalEventsCount ?? 0} घटना`, color: '#9333EA' },
                    { label: 'डिजिटल ई-सेवा र घरनक्सा', val: `${kpiData?.eServicesIssuedCount ?? 0} प्रमाणपत्र • ${kpiData?.ebpsApprovedCount ?? 0} नक्सा`, color: '#0F4C81' },
                    { label: 'स्वास्थ्य (HIMS) र पशु OPD', val: `${kpiData?.healthPatientsCount ?? 0} बिरामी • ${kpiData?.vetOpdVisitsCount ?? 0} पशु OPD`, color: '#DC2626' },
                    { label: 'शिक्षा र स्वास्थ्य संस्था', val: `${kpiData?.schoolCount ?? 0} विद्यालय • ${kpiData?.healthFacilityCount ?? 0} स्वास्थ्य केन्द्र`, color: '#2563EB' },
                    { label: 'पर्यटन गन्तव्य र सम्पदा', val: `${kpiData?.destinationsCount ?? 0} गन्तव्य • ${kpiData?.heritageSitesCount ?? 0} सम्पदा`, color: '#B45309' },
                  ].map((item, i) => (
                    <div key={i} style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: item.color, marginTop: '0.2rem' }}>{item.val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ward Rankings Table */}
              <div style={{ ...cardSurface, padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Award size={18} color="#D97706" />
                  वडा अनुसार कार्यसम्पादन तथा प्रगति विवरण ({kpiData?.wardRankings?.length ?? 0} वडा)
                </h3>
                {!kpiData?.wardRankings?.length ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748B', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
                    यस पालिकाको वडागत तथ्याङ्क प्रविष्ट भएपछि श्रेणीकरण यहाँ देखिनेछ।
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                          <th style={{ padding: '0.6rem 0.75rem' }}>श्रेणी</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>वडा नं. तथा नाम</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>जनसंख्या / घरधुरी</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>कार्यसम्पादन स्कोर</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>योजना (सम्पन्न/कुल)</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>बजेट उपयोग %</th>
                          <th style={{ padding: '0.6rem 0.75rem' }}>कार्य</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kpiData.wardRankings.map((w) => (
                          <tr key={w.wardNumber} style={{ borderBottom: '1px solid #E2E8F0' }}>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 800 }}>#{w.rank}</td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700 }}>
                              वडा नं. {w.wardNumber} ({w.wardName})
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              {(w.population || 0).toLocaleString()} जना / {(w.households || 0).toLocaleString()} घर
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 800, color: '#0F4C81' }}>{w.score}%</td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              {w.completedProjects} / {w.totalProjects ?? w.completedProjects} (अभिलेख: {w.thematicRecords ?? 0})
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700, color: '#059669' }}>{w.budgetUtil}%</td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedWard(w.wardNumber);
                                  setActiveTab('forms');
                                }}
                                style={{
                                  padding: '0.28rem 0.6rem',
                                  borderRadius: '6px',
                                  border: '1px solid #CBD5E1',
                                  backgroundColor: '#FFFFFF',
                                  color: '#0F4C81',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                }}
                              >
                                अभिलेख हेर्नुहोस्
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: PRINTABLE 1-YEAR, 5-YEAR & BEST PRACTICES REPORT BOOKLET        */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'generator' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Report Builder Toolbar */}
          <div className="no-print" style={{ ...cardSurface, padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {periodOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setReportType(opt.id as any);
                    if (opt.id === '1_year') {
                      setReportFiscalYear(activeFyDefault);
                      setGeneratorViewMode('presentation');
                    } else if (generatorViewMode === 'presentation') {
                      setGeneratorViewMode('book');
                    }
                  }}
                  style={{
                    padding: '0.48rem 0.85rem',
                    borderRadius: '8px',
                    border: reportType === opt.id ? 'none' : '1px solid #CBD5E1',
                    backgroundColor: reportType === opt.id ? '#0F4C81' : '#F8FAFC',
                    color: reportType === opt.id ? '#FFFFFF' : '#1E293B',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', backgroundColor: '#F1F5F9', padding: '3px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
                <button
                  type="button"
                  onClick={() => setGeneratorViewMode('presentation')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: generatorViewMode === 'presentation' ? '#D97706' : 'transparent',
                    color: generatorViewMode === 'presentation' ? '#FFFFFF' : '#334155',
                    fontWeight: 700,
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  <Presentation size={13} />
                  <span>१६:९ प्रेजेन्टेसन (Slides)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGeneratorViewMode('summary')}
                  style={{
                    padding: '0.35rem 0.7rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: generatorViewMode === 'summary' ? '#0F4C81' : 'transparent',
                    color: generatorViewMode === 'summary' ? '#FFFFFF' : '#334155',
                    fontWeight: 700,
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  संक्षिप्त सारांश
                </button>
                <button
                  type="button"
                  onClick={() => setGeneratorViewMode('book')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.35rem 0.7rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: generatorViewMode === 'book' ? '#0F4C81' : 'transparent',
                    color: generatorViewMode === 'book' ? '#FFFFFF' : '#334155',
                    fontWeight: 700,
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  <BookOpen size={13} />
                  <span>पुस्तक प्रकाशन</span>
                </button>
              </div>
              {reportType === '1_year' && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '0.25rem 0.55rem' }}>
                  <Calendar size={14} color="#0F4C81" />
                  <select
                    value={reportFiscalYear}
                    onChange={(e) => setReportFiscalYear(e.target.value)}
                    style={{ border: 'none', backgroundColor: 'transparent', fontSize: '0.8rem', fontWeight: 800, color: '#0F4C81', outline: 'none', cursor: 'pointer' }}
                  >
                    {Array.from(new Set([activeFyDefault, ...TEN_YEAR_FISCAL_YEARS])).map((fy) => (
                      <option key={fy} value={fy}>
                        आ.व. {fy} {fy === activeFyDefault ? '(चालु)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  <Download size={15} /> CSV डाउनलोड
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  title="प्रतिवेदन प्रिन्ट वा PDF सेभ गर्नुहोस्"
                >
                  <Printer size={15} /> प्रिन्ट / PDF
                </button>
              )}
              {generatorViewMode === 'summary' && (
                <button
                  type="button"
                  onClick={() => printElement('printable-progress-report-booklet', 'A4')}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  <Printer size={15} /> प्रिन्ट / PDF
                </button>
              )}
            </div>
          </div>

          {generatorViewMode === 'presentation' ? (
            isReportLoading ? (
              <div style={{ ...cardSurface, padding: '3rem', textAlign: 'center', color: '#64748B' }}>
                आ.व. {reportFiscalYear || activeFyDefault} को प्रस्तुतीकरण स्लाइड डेक तयार हुँदैछ...
              </div>
            ) : !generatedReport ? null : (
              <Suspense fallback={<div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>प्रस्तुतीकरण मोड लोड हुँदैछ...</div>}>
                <PresentationDeckView
                  report={generatedReport}
                  reportType={reportType}
                  selectedWard={selectedWard}
                  isTenYearTenure={isTenYearTenure}
                  termRangeLabel={termRangeLabel}
                />
              </Suspense>
            )
          ) : generatorViewMode === 'book' ? (
            isReportLoading ? (
              <div style={{ ...cardSurface, padding: '3rem', textAlign: 'center', color: '#64748B' }}>
                पुस्तक प्रकाशन प्रतिवेदन तयार हुँदैछ...
              </div>
            ) : !generatedReport ? null : (
              <Suspense fallback={<div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>पुस्तक लेआउट लोड हुँदैछ...</div>}>
                <BookPublicationView
                  report={generatedReport}
                  reportType={reportType}
                  selectedWard={selectedWard}
                  isTenYearTenure={isTenYearTenure}
                  termRangeLabel={termRangeLabel}
                />
              </Suspense>
            )
          ) : (
            <div id="printable-progress-report-booklet" style={{ ...cardSurface, padding: '2rem', borderTop: '6px solid #0F4C81' }}>
              {isReportLoading ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>प्रतिवेदन तयार हुँदैछ...</div>
              ) : !generatedReport ? null : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <CentralLetterheadHeader
                    branchTitle="योजना, अनुगमन तथा प्रगति प्रतिवेदन शाखा"
                    patraSankhya={generatedReport.metadata.fiscalYear}
                    chalaniNo={selectedWard > 0 ? `वडा नं. ${selectedWard}` : 'समग्र पालिका'}
                    dateBs={getNepalTodayBs()}
                    showNepalSambat={true}
                  />
                  <div style={{ textAlign: 'center', marginTop: '-0.5rem' }}>
                    <div style={{ display: 'inline-block', backgroundColor: '#EFF6FF', color: '#0F4C81', border: '1px solid #BFDBFE', padding: '0.3rem 1.1rem', borderRadius: '999px', fontWeight: 800, fontSize: '0.95rem' }}>
                      {generatedReport.metadata.title}
                    </div>
                  </div>

                  {/* Current FY / Report KPI Snapshot */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem' }}>
                    <div style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1' }}>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>विनियोजित बजेट</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#0F4C81' }}>
                        {formatNprShort(generatedReport.kpis?.allocatedBudgetTotal || 0)}
                      </div>
                    </div>
                    <div style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0' }}>
                      <div style={{ fontSize: '0.72rem', color: '#065F46', fontWeight: 700 }}>यथार्थ खर्च र प्रगति</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#059669' }}>
                        {generatedReport.kpis?.budgetUtilizationPercent ?? 0}% ({formatNprShort(generatedReport.kpis?.spentBudgetTotal || 0)})
                      </div>
                    </div>
                    <div style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A' }}>
                      <div style={{ fontSize: '0.72rem', color: '#92400E', fontWeight: 700 }}>आयोजना (सम्पन्न / चालु)</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#B45309' }}>
                        {toNepaliDigits(generatedReport.kpis?.completedProjectsCount ?? 0)} / {toNepaliDigits(generatedReport.kpis?.ongoingProjectsCount ?? 0)}
                      </div>
                    </div>
                    <div style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                      <div style={{ fontSize: '0.72rem', color: '#1E40AF', fontWeight: 700 }}>आन्तरिक राजस्व</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1D4ED8' }}>
                        {formatNprShort(generatedReport.kpis?.totalRevenueCollected || 0)}
                      </div>
                    </div>
                  </div>

                  {/* Live Sectoral Table */}
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.65rem' }}>
                      १. LGOA २०७४ क्षेत्रगत भौतिक तथा वित्तीय प्रगति सारांश
                    </h3>
                    {!generatedReport.sectorSummaries.length ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '8px', color: '#64748B' }}>
                        यस अवधिमा विषयगत अभिलेखहरू प्रविष्ट गरिएपछि सारांश तालिका यहाँ स्वतः आउनेछ।
                      </div>
                    ) : (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                            <th style={{ padding: '0.6rem' }}>विषयगत क्षेत्र</th>
                            <th style={{ padding: '0.6rem', textAlign: 'center' }}>कुल अभिलेख</th>
                            <th style={{ padding: '0.6rem', textAlign: 'center' }}>सम्पन्न / सफल</th>
                            <th style={{ padding: '0.6rem', textAlign: 'right' }}>यथार्थ खर्च</th>
                            <th style={{ padding: '0.6rem', textAlign: 'center' }}>प्रगति %</th>
                            <th style={{ padding: '0.6rem' }}>मुख्य उपलब्धि</th>
                          </tr>
                        </thead>
                        <tbody>
                          {generatedReport.sectorSummaries.map((s) => (
                            <tr key={s.moduleKey} style={{ borderBottom: '1px solid #E2E8F0' }}>
                              <td style={{ padding: '0.55rem 0.6rem', fontWeight: 700 }}>{s.title}</td>
                              <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center' }}>{s.targetCount}</td>
                              <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center', fontWeight: 700, color: '#059669' }}>{s.completedCount}</td>
                              <td style={{ padding: '0.55rem 0.6rem', textAlign: 'right' }}>{s.expenditure}</td>
                              <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center', fontWeight: 700 }}>{s.utilization}</td>
                              <td style={{ padding: '0.55rem 0.6rem', color: '#475569' }}>{s.achievementNote || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Best Practices Section inside Booklet */}
                  {(generatedReport.bestPractices?.length ?? 0) > 0 && (
                    <div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#065F46', marginBottom: '0.65rem' }}>
                        २. उल्लेखनीय असल अभ्यास तथा {isTenYearTenure ? '१० वर्षे' : '५ वर्षे'} गौरवका कार्यहरू
                      </h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
                        {generatedReport.bestPractices!.map((bp) => (
                          <div key={bp.id} style={{ padding: '0.8rem', borderRadius: '10px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                            <div style={{ fontWeight: 800, color: '#065F46', fontSize: '0.88rem' }}>★ {bp.assetName}</div>
                            <div style={{ fontSize: '0.75rem', color: '#334155', marginTop: '0.25rem' }}>
                              {bp.thematicData?.achievedMilestone || bp.thematicData?.narrativeHighlight || `प्रगति: ${bp.physicalProgressPercent}%`}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Official Signature Footer */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', paddingTop: '2rem', marginTop: '0.5rem', borderTop: '1px dashed #CBD5E1', textAlign: 'center', fontSize: '0.8rem', color: '#334155' }}>
                    <div>
                      <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.4rem', fontWeight: 700 }}>योजना / प्राविधिक शाखा प्रमुख</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>तयार गर्ने</div>
                    </div>
                    <div>
                      <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.4rem', fontWeight: 700 }}>प्रमुख प्रशासकीय अधिकृत</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>सिफारिस तथा प्रमाणित</div>
                    </div>
                    <div>
                      <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.4rem', fontWeight: 700 }}>नगर प्रमुख / गाउँपालिका अध्यक्ष</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>स्वीकृत गर्ने</div>
                    </div>
                  </div>
                  <CentralLetterheadFooter />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 5: BEFORE VS AFTER (LIVE DB HISTORICAL COMPARISON)                 */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'before_after' && (
        <div style={{ ...cardSurface, padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <TrendingUp size={18} color="#0F4C81" />
            ऐतिहासिक तथा कार्यकालगत तुलनात्मक सूचकाङ्क (Before vs After)
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 1rem' }}>
            आर्थिक वर्षको बजेट तथा विषयगत प्रगति अभिलेखहरूबाट स्वतः गणना गरिएको तुलनात्मक प्रगति:
          </p>

          {!beforeAfterData.length ? (
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B' }}>
              तुलनात्मक विश्लेषणका लागि विषयगत प्रगति वा बहु-आर्थिक वर्षको डेटा प्रविष्ट गर्नुहोस्।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.85rem' }}>
              {beforeAfterData.map((row, idx) => (
                <div key={idx} style={{ padding: '1rem', borderRadius: '11px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A', marginBottom: '0.5rem' }}>
                    {row.indicator}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', textAlign: 'center', backgroundColor: '#FFFFFF', padding: '0.55rem', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748B' }}>सुरुवात</div>
                      <div style={{ fontWeight: 700 }}>{row.baseline2074} {row.unit}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748B' }}>मध्यम</div>
                      <div style={{ fontWeight: 700 }}>{row.midline2079}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#059669' }}>हाल</div>
                      <div style={{ fontWeight: 800, color: '#059669' }}>{row.current2084} {row.unit}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.55rem', fontSize: '0.76rem' }}>
                    <span style={{ color: '#64748B' }}>{row.status}</span>
                    <span style={{ fontWeight: 800, color: row.growthPercent >= 0 ? '#059669' : '#DC2626' }}>
                      {row.growthPercent >= 0 ? `+${row.growthPercent}%` : `${row.growthPercent}%`} परिवर्तन
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </>
  );
};

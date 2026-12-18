import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  TrendingUp,
  Award,
  Download,
  Printer,
  Plus,
  ShieldCheck,
  Star,
  Edit2,
  BookOpen,
  Search,
  Camera,
  CheckCircle2,
} from 'lucide-react';
import {
  reportsApi,
  type ThematicRecordItem,
} from '../../../api/reports';
import {
  BEST_PRACTICE_CATEGORIES,
  LGOA_DOMAINS,
  TEN_YEAR_FISCAL_YEARS,
  getBestPracticeCategoryMeta,
  getLgoaDomain,
  getModuleSchema,
  type LgoaDomainId,
} from '../thematicModuleSchemas';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import {
  cardSurface,
  formatNprShort,
  npNum,
  npText,
  type ActiveTabType,
} from '../progressReportsShared';

const BookPublicationView = lazy(() =>
  import('./BookPublicationView').then((m) => ({ default: m.BookPublicationView })),
);

export interface ProgressReportsSecondaryTabsProps {
  activeTab: 'best_practices' | 'kpis' | 'generator';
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
  const [bpDomainFilter, setBpDomainFilter] = useState<LgoaDomainId | 'all'>('all');
  const [bpCategoryFilter, setBpCategoryFilter] = useState<string>('all');
  const [bpSearch, setBpSearch] = useState<string>('');

  const allBpItems = bestPracticesData?.items || [];

  const bpStats = useMemo(() => {
    const domainsSet = new Set<string>();
    let totalBen = 0;
    let totalExp = 0;
    let withPhotos = 0;
    const byDomain: Record<string, number> = {};

    allBpItems.forEach((bp) => {
      const mod = getModuleSchema(bp.moduleKey);
      domainsSet.add(mod.lgoaDomain);
      byDomain[mod.lgoaDomain] = (byDomain[mod.lgoaDomain] || 0) + 1;
      totalBen += Number(bp.beneficiaryPopulation || 0);
      totalExp += Number(bp.expenditureAmount || 0);
      if (bp.beforePhotoUrl || bp.afterPhotoUrl) withPhotos += 1;
    });

    return {
      total: allBpItems.length,
      domainsCovered: domainsSet.size,
      totalBeneficiaries: totalBen,
      totalExpenditure: totalExp,
      withPhotos,
      byDomain,
    };
  }, [allBpItems]);

  const filteredBestPractices = useMemo(() => {
    const q = bpSearch.trim().toLowerCase();
    return allBpItems.filter((bp) => {
      const mod = getModuleSchema(bp.moduleKey);
      const td = bp.thematicData || {};
      if (bpDomainFilter !== 'all' && mod.lgoaDomain !== bpDomainFilter) return false;
      if (bpCategoryFilter !== 'all' && (td.bestPracticeCategory || '') !== bpCategoryFilter) return false;
      if (q) {
        const hay = [
          bp.assetName,
          bp.toleBasti,
          mod.title,
          td.baselineStatus,
          td.innovationMethod,
          td.achievedMilestone,
          td.narrativeHighlight,
          td.replicabilityNote,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allBpItems, bpDomainFilter, bpCategoryFilter, bpSearch]);

  const periodOptions = isTenYearTenure
    ? [
        { id: '10_year', label: '१० वर्षे निरन्तर कार्यकाल (२०७४–२०८४)' },
        { id: '5_year', label: '५ वर्षे जनप्रतिनिधि आवधिक' },
        { id: '1_year', label: '१ वर्षे वार्षिक प्रगति प्रतिवेदन' },
        { id: 'best_practice', label: 'असल अभ्यास तथा गौरव संग्रह' },
      ]
    : [
        { id: '5_year', label: '५ वर्षे जनप्रतिनिधि आवधिक पुस्तिका' },
        { id: '1_year', label: '१ वर्षे वार्षिक प्रगति प्रतिवेदन' },
        { id: 'best_practice', label: 'असल अभ्यास तथा गौरव संग्रह' },
        { id: '10_year', label: '१० वर्षे दीर्घकालीन परिदृश्य' },
      ];

  return (
    <>
      {activeTab === 'best_practices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Best Practices Hero & Summary KPI Ribbon */}
          <div
            style={{
              background: 'linear-gradient(135deg, #064E3B 0%, #065F46 52%, #0F766E 100%)',
              color: '#FFFFFF',
              borderRadius: '14px',
              padding: '1.25rem 1.45rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              boxShadow: '0 8px 24px rgba(6, 95, 70, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
                  <Star size={16} color="#FDE68A" />
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#A7F3D0' }}>
                    {termRangeLabel} — संस्थागत क्षमता स्वमूल्याङ्कन (LISA) तथा नमुना असल अभ्यास अभिलेखालय
                  </span>
                </div>
                <h2 style={{ fontSize: '1.28rem', fontWeight: 900, margin: 0, color: '#FFFFFF' }}>
                  स्थानीय तहका उल्लेखनीय असल अभ्यास तथा गौरवका कार्यहरू (Best Practices Showcase)
                </h2>
                <p style={{ fontSize: '0.78rem', color: '#D1FAE5', margin: '0.25rem 0 0' }}>
                  पहिलेको समस्या/चुनौती, अवलम्बन गरिएको नवीनतम विधि, प्राप्त ठोस उपलब्धि र अन्य पालिकाले सिक्न सक्ने अनुकरणीय पक्षको स्पष्ट प्रस्तुति
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    setReportType('best_practice');
                    setActiveTab('generator');
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.55rem 0.95rem',
                    borderRadius: '9px',
                    border: '1px solid rgba(255,255,255,0.35)',
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  <BookOpen size={15} />
                  <span>असल अभ्यास पुस्तिका प्रिन्ट</span>
                </button>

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
                    <span>नयाँ असल अभ्यास / {isTenYearTenure ? '१०' : '५'} वर्षे गौरव थप्नुहोस्</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Best Practice Summary Counters */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                gap: '0.6rem',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '10px',
                padding: '0.6rem 0.85rem',
                fontSize: '0.76rem',
              }}
            >
              <div>
                <div style={{ color: '#A7F3D0', fontSize: '0.69rem' }}>सूचीकृत असल अभ्यास</div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#FDE68A' }}>
                  {toNepaliDigits(bpStats.total)} वटा नमुना कार्य
                </div>
              </div>
              <div>
                <div style={{ color: '#A7F3D0', fontSize: '0.69rem' }}>समेटिएका मुख्य क्षेत्र</div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#FFFFFF' }}>
                  {toNepaliDigits(bpStats.domainsCovered)} / ५ LGOA क्षेत्र
                </div>
              </div>
              <div>
                <div style={{ color: '#A7F3D0', fontSize: '0.69rem' }}>प्रत्यक्ष लाभान्वित जनसंख्या</div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#FFFFFF' }}>
                  {toNepaliDigits(bpStats.totalBeneficiaries.toLocaleString())} जना
                </div>
              </div>
              <div>
                <div style={{ color: '#A7F3D0', fontSize: '0.69rem' }}>कुल परिचालित लगानी</div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#6EE7B7' }}>
                  {formatNprShort(bpStats.totalExpenditure)}
                </div>
              </div>
            </div>
          </div>

          {/* Filter & Domain Navigation Bar */}
          {allBpItems.length > 0 && (
            <div
              style={{
                ...cardSurface,
                padding: '0.85rem 1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.65rem',
              }}
            >
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setBpDomainFilter('all')}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '999px',
                    border: bpDomainFilter === 'all' ? '1.5px solid #065F46' : '1px solid #CBD5E1',
                    backgroundColor: bpDomainFilter === 'all' ? '#065F46' : '#FFFFFF',
                    color: bpDomainFilter === 'all' ? '#FFFFFF' : '#334155',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  सबै क्षेत्र ({toNepaliDigits(bpStats.total)})
                </button>
                {LGOA_DOMAINS.map((dom) => {
                  const cnt = bpStats.byDomain[dom.id] || 0;
                  const active = bpDomainFilter === dom.id;
                  return (
                    <button
                      key={dom.id}
                      type="button"
                      onClick={() => setBpDomainFilter(dom.id)}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '999px',
                        border: `1.5px solid ${active ? dom.color : dom.borderColor}`,
                        backgroundColor: active ? dom.color : dom.bgSoft,
                        color: active ? '#FFFFFF' : '#0F172A',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {dom.titleNp} ({toNepaliDigits(cnt)})
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <select
                  value={bpCategoryFilter}
                  onChange={(e) => setBpCategoryFilter(e.target.value)}
                  style={{
                    padding: '0.42rem 0.65rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.78rem',
                    color: '#0F172A',
                    fontWeight: 600,
                  }}
                >
                  <option value="all">सबै असल अभ्यास विधा</option>
                  {BEST_PRACTICE_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>

                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '9px', top: '9px', color: '#64748B' }} />
                  <input
                    type="text"
                    placeholder="असल अभ्यास खोज्नुहोस्..."
                    value={bpSearch}
                    onChange={(e) => setBpSearch(e.target.value)}
                    style={{
                      padding: '0.42rem 0.7rem 0.42rem 1.85rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.78rem',
                      color: '#0F172A',
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {isBestPracticesLoading ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
              असल अभ्यास अभिलेख लोड हुँदैछ...
            </div>
          ) : !filteredBestPractices.length ? (
            <div style={{ ...cardSurface, padding: '2.5rem', textAlign: 'center', color: '#475569' }}>
              <Award size={36} color="#94A3B8" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                {allBpItems.length > 0
                  ? 'छनोट गरिएको फिल्टरमा कुनै असल अभ्यास फेला परेन।'
                  : `हालसम्म असल अभ्यास वा ${isTenYearTenure ? '१०' : '५'} वर्षे गौरवका कार्यहरू सूचीकृत गरिएको छैन।`}
              </div>
              <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 1rem' }}>
                कुनै पनि विषयगत फाराममा &ldquo;असल अभ्यास / गौरवको कार्य&rdquo; छनोट गरी सेभ गर्दा यहाँ स्वतः संरचित केस-स्टडी कार्ड बन्नेछ।
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(355px, 1fr))', gap: '1rem' }}>
              {filteredBestPractices.map((bp, idx) => {
                const mod = getModuleSchema(bp.moduleKey);
                const dom = getLgoaDomain(mod.lgoaDomain);
                const td = bp.thematicData || {};
                const catMeta = getBestPracticeCategoryMeta(td.bestPracticeCategory);
                return (
                  <div key={bp.id} style={{ ...cardSurface, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ height: '5px', backgroundColor: dom.color }} />
                    <div style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#065F46', color: '#FFFFFF', padding: '0.12rem 0.5rem', borderRadius: '999px' }}>
                            #{toNepaliDigits(idx + 1)}
                          </span>
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, backgroundColor: dom.bgSoft, color: dom.color, padding: '0.15rem 0.55rem', borderRadius: '999px' }}>
                            {dom.titleNp} • {mod.category}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B' }}>
                          {bp.wardNumber > 0 ? `वडा ${toNepaliDigits(bp.wardNumber)}` : 'पालिकास्तर'} • आ.व. {bp.fiscalYear}
                        </span>
                      </div>

                      {td.bestPracticeCategory && (
                        <div>
                          <span style={{ fontSize: '0.69rem', fontWeight: 700, backgroundColor: catMeta.bg, color: catMeta.color, padding: '0.12rem 0.55rem', borderRadius: '6px', border: `1px solid ${catMeta.color}30` }}>
                            {catMeta.label}
                          </span>
                        </div>
                      )}

                      <h3 style={{ fontSize: '1.02rem', fontWeight: 900, margin: 0, color: '#0F172A', lineHeight: 1.35 }}>
                        ★ {bp.assetName}
                      </h3>

                      {/* Before/After Visual Strip if uploaded */}
                      {(bp.beforePhotoUrl || bp.afterPhotoUrl) && (
                        <div style={{ display: 'grid', gridTemplateColumns: bp.beforePhotoUrl && bp.afterPhotoUrl ? '1fr 1fr' : '1fr', gap: '0.45rem' }}>
                          {bp.beforePhotoUrl && (
                            <div style={{ position: 'relative' }}>
                              <img src={bp.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '92px', objectFit: 'cover', borderRadius: '7px', border: '1px solid #CBD5E1' }} />
                              <span style={{ position: 'absolute', bottom: '5px', left: '5px', backgroundColor: 'rgba(15,23,42,0.75)', color: '#FFFFFF', fontSize: '0.62rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <Camera size={10} /> पहिले
                              </span>
                            </div>
                          )}
                          {bp.afterPhotoUrl && (
                            <div style={{ position: 'relative' }}>
                              <img src={bp.afterPhotoUrl} alt="After" style={{ width: '100%', height: '92px', objectFit: 'cover', borderRadius: '7px', border: '1px solid #86EFAC' }} />
                              <span style={{ position: 'absolute', bottom: '5px', left: '5px', backgroundColor: 'rgba(5,150,105,0.88)', color: '#FFFFFF', fontSize: '0.62rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <Camera size={10} /> पछि
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Structured LISA Best Practice Transformation Box */}
                      {(td.baselineStatus || td.innovationMethod || td.midterm2079Status || td.fiveYearTarget || td.achievedMilestone || td.costOrTimeSavingNote || td.replicabilityNote) && (
                        <div style={{ backgroundColor: '#F8FAFC', borderRadius: '9px', padding: '0.65rem 0.8rem', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', border: '1px solid #E2E8F0' }}>
                          {td.baselineStatus && (
                            <div style={{ borderLeft: '3px solid #EF4444', paddingLeft: '0.45rem' }}>
                              <strong style={{ color: '#B91C1C' }}>पहिले / चुनौती:</strong> {td.baselineStatus}
                            </div>
                          )}
                          {td.innovationMethod && (
                            <div style={{ borderLeft: '3px solid #0284C7', paddingLeft: '0.45rem' }}>
                              <strong style={{ color: '#0369A1' }}>नवीन अभ्यास:</strong> {td.innovationMethod}
                            </div>
                          )}
                          {td.midterm2079Status && (
                            <div style={{ borderLeft: '3px solid #D97706', paddingLeft: '0.45rem' }}>
                              <strong style={{ color: '#B45309' }}>प्रथम कार्यकाल (२०७९):</strong> {td.midterm2079Status}
                            </div>
                          )}
                          {td.fiveYearTarget && !td.innovationMethod && (
                            <div style={{ borderLeft: '3px solid #0F4C81', paddingLeft: '0.45rem' }}>
                              <strong style={{ color: '#0F4C81' }}>{isTenYearTenure ? '१० वर्षे लक्ष्य' : '५ वर्षे लक्ष्य'}:</strong> {td.fiveYearTarget}
                            </div>
                          )}
                          {td.achievedMilestone && (
                            <div style={{ borderLeft: '3px solid #059669', paddingLeft: '0.45rem', color: '#065F46', fontWeight: 700 }}>
                              <strong>मुख्य उपलब्धि:</strong> {td.achievedMilestone}
                            </div>
                          )}
                          {td.costOrTimeSavingNote && (
                            <div style={{ borderLeft: '3px solid #7C3AED', paddingLeft: '0.45rem', color: '#4C1D95' }}>
                              <strong>प्रत्यक्ष प्रभाव/बचत:</strong> {td.costOrTimeSavingNote}
                            </div>
                          )}
                          {td.replicabilityNote && (
                            <div style={{ borderLeft: '3px solid #0D9488', paddingLeft: '0.45rem', color: '#115E59' }}>
                              <strong>अनुकरणीय पक्ष:</strong> {td.replicabilityNote}
                            </div>
                          )}
                        </div>
                      )}

                      {td.narrativeHighlight && (
                        <p style={{ fontSize: '0.77rem', color: '#334155', margin: 0, lineHeight: 1.55 }}>
                          {td.narrativeHighlight}
                        </p>
                      )}

                      {td.decisionOrPolicyRef && (
                        <div style={{ fontSize: '0.7rem', color: '#0F766E', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <CheckCircle2 size={12} /> निर्णय/कार्यविधि: {td.decisionOrPolicyRef}
                        </div>
                      )}

                      <div style={{ marginTop: 'auto', paddingTop: '0.6rem', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', gap: '0.5rem' }}>
                        <span style={{ color: '#475569', fontWeight: 600 }}>
                          लाभग्राही: {npNum(bp.beneficiaryPopulation || 0)} जना • खर्च: {formatNprShort(bp.expenditureAmount)}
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
                            style={{ background: 'none', border: 'none', color: '#065F46', fontWeight: 800, cursor: 'pointer', fontSize: '0.76rem' }}
                          >
                            केस-स्टडी / प्रिन्ट →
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
                    {npNum(kpiData?.totalPopulation ?? 0)} जना
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    घरधुरी: {npNum(kpiData?.totalHouseholds ?? 0)} • क्षेत्रफल: {npText(kpiData?.areaSqKm ?? 0)} वर्ग कि.मि.
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #10B981' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>वित्तीय प्रगति र आन्तरिक आय</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', marginTop: '0.35rem' }}>
                    {npText(kpiData?.budgetUtilizationPercent ?? 0)}%
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    खर्च: {formatNprShort(kpiData?.spentBudgetTotal ?? 0)} • राजस्व: {formatNprShort(kpiData?.totalRevenueCollected ?? 0)}
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #F59E0B' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>योजना सम्पन्नता र लाभग्राही</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                    {npNum(kpiData?.completedProjectsCount ?? 0)} सम्पन्न
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    चालु योजना: {npNum(kpiData?.ongoingProjectsCount ?? 0)} • लाभान्वित: {npNum(kpiData?.totalBeneficiaries ?? 0)} जना
                  </div>
                </div>

                <div style={{ ...cardSurface, padding: '1rem', borderTop: '4px solid #7C3AED' }}>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>सम्पत्ति अवस्था र GIS नक्साङ्कन</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6D28D9', marginTop: '0.35rem' }}>
                    {npText(kpiData?.assetConditionSummary?.goodConditionPercent ?? 0)}% राम्रो
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    कुल सम्पत्ति: {npNum(kpiData?.assetConditionSummary?.totalAssets ?? 0)} • GIS कभरेज: {npText(kpiData?.gisCoveragePercent ?? 0)}%
                  </div>
                </div>
              </div>

              {/* Cross-Module Live LGOA Status Grid */}
              <div style={{ ...cardSurface, padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={18} color="#0F4C81" />
                  एकीकृत प्रणाली — प्रत्यक्ष विषयगत तथ्याङ्क
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.7rem' }}>
                  {[
                    { label: 'न्यायिक समिति (दफा ४७)', val: `${npNum(kpiData?.judicialCasesResolved ?? 0)} / ${npNum(kpiData?.judicialCasesTotal ?? 0)} समाधान`, color: '#6D28D9' },
                    { label: 'सहकारी र व्यवसाय दर्ता', val: `${npNum(kpiData?.cooperativesCount ?? 0)} सहकारी • ${npNum(kpiData?.businessesCount ?? 0)} व्यवसाय`, color: '#059669' },
                    { label: 'रोजगारी (PMEP कार्यदिन)', val: `${npNum(kpiData?.employmentPersonDays ?? 0)} दिन (${npNum(kpiData?.employmentProjectsCount ?? 0)} योजना)`, color: '#0D9488' },
                    { label: 'सामाजिक सुरक्षा र घटना दर्ता', val: `${npNum(kpiData?.ssaBeneficiariesCount ?? 0)} भत्ता • ${npNum(kpiData?.vitalEventsCount ?? 0)} घटना`, color: '#9333EA' },
                    { label: 'डिजिटल ई-सेवा र घरनक्सा', val: `${npNum(kpiData?.eServicesIssuedCount ?? 0)} प्रमाणपत्र • ${npNum(kpiData?.ebpsApprovedCount ?? 0)} नक्सा`, color: '#0F4C81' },
                    { label: 'स्वास्थ्य (HIMS) र पशु OPD', val: `${npNum(kpiData?.healthPatientsCount ?? 0)} बिरामी • ${npNum(kpiData?.vetOpdVisitsCount ?? 0)} पशु OPD`, color: '#DC2626' },
                    { label: 'शिक्षा र स्वास्थ्य संस्था', val: `${npNum(kpiData?.schoolCount ?? 0)} विद्यालय • ${npNum(kpiData?.healthFacilityCount ?? 0)} स्वास्थ्य केन्द्र`, color: '#2563EB' },
                    { label: 'पर्यटन गन्तव्य र सम्पदा', val: `${npNum(kpiData?.destinationsCount ?? 0)} गन्तव्य • ${npNum(kpiData?.heritageSitesCount ?? 0)} सम्पदा`, color: '#B45309' },
                  ].map((item, i) => (
                    <div key={i} style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>{item.label}</div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: item.color, marginTop: '0.2rem' }}>{item.val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Integrated Historical Before vs After Comparison */}
              {beforeAfterData.length > 0 && (
                <div style={{ ...cardSurface, padding: '1.15rem' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <TrendingUp size={18} color="#0F4C81" />
                    ऐतिहासिक तथा कार्यकालगत तुलनात्मक प्रगति (२०७४ → २०७९ → २०८४)
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))', gap: '0.75rem' }}>
                    {beforeAfterData.map((row, idx) => (
                      <div key={idx} style={{ padding: '0.85rem', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.84rem', color: '#0F172A', marginBottom: '0.45rem' }}>
                          {npText(row.indicator)}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.35rem', textAlign: 'center', backgroundColor: '#FFFFFF', padding: '0.45rem', borderRadius: '7px', border: '1px solid #E2E8F0', fontSize: '0.78rem' }}>
                          <div>
                            <div style={{ fontSize: '0.65rem', color: '#64748B' }}>सुरुवात</div>
                            <div style={{ fontWeight: 700 }}>{npText(row.baseline2074)} {row.unit}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.65rem', color: '#64748B' }}>मध्यम</div>
                            <div style={{ fontWeight: 700 }}>{npText(row.midline2079)}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.65rem', color: '#059669' }}>हाल</div>
                            <div style={{ fontWeight: 800, color: '#059669' }}>{npText(row.current2084)} {row.unit}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.45rem', fontSize: '0.74rem' }}>
                          <span style={{ color: '#64748B' }}>{npText(row.status)}</span>
                          <span style={{ fontWeight: 800, color: row.growthPercent >= 0 ? '#059669' : '#DC2626' }}>
                            {row.growthPercent >= 0 ? `+${npText(row.growthPercent)}%` : `${npText(row.growthPercent)}%`} परिवर्तन
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ward Rankings Table */}
              <div style={{ ...cardSurface, padding: '1.15rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Award size={18} color="#D97706" />
                  वडा अनुसार कार्यसम्पादन तथा प्रगति विवरण ({npNum(kpiData?.wardRankings?.length ?? 0)} वडा)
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
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 800 }}>#{npNum(w.rank)}</td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700 }}>
                              वडा नं. {npNum(w.wardNumber)} ({w.wardName})
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              {npNum(w.population || 0)} जना / {npNum(w.households || 0)} घर
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 800, color: '#0F4C81' }}>{npText(w.score)}%</td>
                            <td style={{ padding: '0.6rem 0.75rem' }}>
                              {npNum(w.completedProjects)} / {npNum(w.totalProjects ?? w.completedProjects)} (अभिलेख: {npNum(w.thematicRecords ?? 0)})
                            </td>
                            <td style={{ padding: '0.6rem 0.75rem', fontWeight: 700, color: '#059669' }}>{npText(w.budgetUtil)}%</td>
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
      {/* TAB 4: PRINTABLE 1-YEAR, 5-YEAR & 10-YEAR BOOK PUBLICATION             */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'generator' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="no-print" style={{ ...cardSurface, padding: '0.85rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {periodOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportType(opt.id as any)}
                  style={{
                    padding: '0.44rem 0.8rem',
                    borderRadius: '8px',
                    border: reportType === opt.id ? 'none' : '1px solid #CBD5E1',
                    backgroundColor: reportType === opt.id ? '#0B3B66' : '#F8FAFC',
                    color: reportType === opt.id ? '#FFFFFF' : '#1E293B',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {reportType === '1_year' && (
                <select
                  value={reportFiscalYear}
                  onChange={(e) => setReportFiscalYear(e.target.value)}
                  style={{ padding: '0.42rem 0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.78rem', fontWeight: 600 }}
                >
                  {Array.from(new Set([activeFyDefault, ...TEN_YEAR_FISCAL_YEARS])).map((fy) => (
                    <option key={fy} value={fy}>
                      आ.व. {npText(fy)}
                    </option>
                  ))}
                </select>
              )}
              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.44rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                >
                  <Download size={14} /> CSV डाउनलोड
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.44rem 0.8rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
                  title="प्रतिवेदन प्रिन्ट वा PDF सेभ गर्नुहोस्"
                >
                  <Printer size={14} /> प्रिन्ट / PDF
                </button>
              )}
            </div>
          </div>

          {isReportLoading ? (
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
          )}
        </div>
      )}
    </>
  );
};

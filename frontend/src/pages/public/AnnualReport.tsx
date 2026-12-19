import React, { useState, useEffect, useCallback } from 'react';
import {
  FileBarChart2, Download, BookOpen, BarChart2,
  TrendingUp, Users, Building2, Droplets, Zap, Wifi, RefreshCw,
  CheckCircle2, Clock, AlertCircle, ArrowUpRight, Globe, Layers,
  ChevronRight, Award, Target, Landmark, PieChart,
} from 'lucide-react';
import { reportsApi, ProgressKpiData, GeneratedReportData } from '../../api/reports';
import { revenueApi, RevenueStats } from '../../api/revenue';
import { municipalityApi } from '../../api/municipality';
import { demographicsApi } from '../../api/demographics';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import { Link } from 'react-router-dom';

type ReportType = '1_year' | '5_year' | '10_year';

const DEFAULT_FISCAL_YEARS = ['२०८३/०८४', '२०८२/०८३', '२०८१/०८२', '२०८०/०८१', '२०७९/०८०', '२०७८/०७९'];
const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  '1_year': 'वार्षिक (१ वर्ष)',
  '5_year': 'पञ्चवर्षीय (५ वर्ष)',
  '10_year': 'दशवर्षीय (१० वर्ष)',
};

const KpiCard: React.FC<{
  icon: React.ReactNode; label: string; value: string | number; color: string; sub?: string;
}> = ({ icon, label, value, color, sub }) => (
  <div
    style={{
      background: '#ffffff', borderRadius: 14, padding: '1.25rem 1.5rem',
      boxShadow: '0 2px 12px rgba(0,0,0,0.06)', borderTop: `4px solid ${color}`,
      display: 'flex', flexDirection: 'column', gap: 8, transition: 'transform .2s, box-shadow .2s',
    }}
    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)'; }}
    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = ''; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)'; }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, color }}>
      {icon}
      <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 500 }}>{label}</span>
    </div>
    <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{value}</div>
    {sub && <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{sub}</div>}
  </div>
);

const ProgressBar: React.FC<{ label: string; value: number; color?: string }> = ({ label, value, color = '#0284c7' }) => (
  <div style={{ marginBottom: '0.85rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
      <span style={{ fontSize: '0.875rem', color: '#334155', fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: '0.875rem', color, fontWeight: 700 }}>{toNepaliDigits(value)}%</span>
    </div>
    <div style={{ height: 8, background: '#e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
      <div style={{
        height: '100%', width: `${Math.min(value, 100)}%`,
        background: `linear-gradient(90deg, ${color}, ${color}cc)`,
        borderRadius: 8, transition: 'width 1s ease-out',
      }} />
    </div>
  </div>
);

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; sub?: string }> = ({ icon, title, sub }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.25rem' }}>
    <div style={{
      width: 40, height: 40, borderRadius: 10,
      background: 'linear-gradient(135deg,#0284c7,#0ea5e9)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    }}>
      {React.cloneElement(icon as React.ReactElement<any>, { size: 20, color: '#fff' })}
    </div>
    <div>
      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>{title}</h3>
      {sub && <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>{sub}</p>}
    </div>
  </div>
);

const LoadingSpinner = () => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem', gap: 16 }}>
    <div style={{
      width: 48, height: 48, border: '4px solid #e2e8f0',
      borderTopColor: '#0284c7', borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    <p style={{ color: '#64748b', margin: 0 }}>डाटा लोड हुँदैछ…</p>
  </div>
);

export const AnnualReport: React.FC = () => {
  const { tenantId, settings } = useTenant();
  const { activeFiscalYear, currentFiscalYear, fiscalYears } = useFiscalYear();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const fiscalYearOptions = fiscalYears.length > 0 ? fiscalYears.map((f) => f.name) : DEFAULT_FISCAL_YEARS;
  const [reportType, setReportType] = useState<ReportType>('1_year');
  const [fiscalYear, setFiscalYear] = useState(activeFiscalYear || currentFiscalYear?.name || fiscalYearOptions[0]);
  const [kpis, setKpis] = useState<ProgressKpiData | null>(null);
  const [report, setReport] = useState<GeneratedReportData | null>(null);
  const [revenue, setRevenue] = useState<RevenueStats | null>(null);
  const [liveFallback, setLiveFallback] = useState<{ totalPopulation: number; totalHouseholds: number; wardCount: number }>({
    totalPopulation: 0,
    totalHouseholds: 0,
    wardCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'sectors' | 'finance' | 'progress'>('overview');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kpiData, reportData, revenueData, profileData, censusData] = await Promise.allSettled([
        reportsApi.getDashboardKpis(),
        reportsApi.generateReport({ type: reportType, fiscalYear }),
        revenueApi.getRevenueStats(fiscalYear),
        municipalityApi.getProfile(),
        demographicsApi.getCensus2021(),
      ]);
      if (kpiData.status === 'fulfilled') setKpis(kpiData.value);
      if (reportData.status === 'fulfilled') setReport(reportData.value);
      if (revenueData.status === 'fulfilled') setRevenue(revenueData.value);

      const pVal = profileData.status === 'fulfilled' ? profileData.value : null;
      const cOv = censusData.status === 'fulfilled' ? censusData.value?.overview : null;
      setLiveFallback({
        totalPopulation: Number(cOv?.total_population ?? pVal?.totalPopulation ?? pVal?.demographics?.totalPopulation ?? 0),
        totalHouseholds: Number(cOv?.total_households ?? pVal?.totalHouseholds ?? pVal?.demographics?.households ?? 0),
        wardCount: Number(pVal?.totalWards ?? settings?.total_wards ?? 0),
      });

      if (kpiData.status === 'rejected' && reportData.status === 'rejected') {
        setError('API सेवा उपलब्ध छैन। उपलब्ध स्थानीय प्रोफाइल तथ्याङ्क प्रदर्शन गरिएको छ।');
      }
    } catch {
      setError('डाटा लोड गर्न सकिएन।');
    } finally {
      setLoading(false);
    }
  }, [reportType, fiscalYear, tenantId, settings?.total_wards]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fallbackWardCount = liveFallback.wardCount || Number(settings?.total_wards || 0);
  const staticKpis = {
    totalPopulation: liveFallback.totalPopulation,
    totalHouseholds: liveFallback.totalHouseholds,
    wardCount: fallbackWardCount,
    schoolCount: 0,
    healthFacilityCount: 0,
    roadLengthKm: 0,
    waterAccessPercent: 0,
    electrificationPercent: 0,
    internetAccessPercent: 0,
    budgetUtilizationPercent: 0,
    capitalExpenditurePercent: 0,
    recurrentExpenditurePercent: 0,
    completedProjectsCount: 0,
    ongoingProjectsCount: 0,
    revenueGrowthPercent: 0,
  } as ProgressKpiData;

  const displayKpis = {
    ...staticKpis,
    ...(kpis || {}),
    totalPopulation: kpis?.totalPopulation || liveFallback.totalPopulation,
    totalHouseholds: kpis?.totalHouseholds || liveFallback.totalHouseholds,
    wardCount: kpis?.wardCount || fallbackWardCount,
  };

  const tabs = [
    { key: 'overview' as const, label: 'सारांश', icon: <BarChart2 size={16} /> },
    { key: 'sectors' as const, label: 'क्षेत्रगत', icon: <Layers size={16} /> },
    { key: 'finance' as const, label: 'वित्तीय', icon: <Landmark size={16} /> },
    { key: 'progress' as const, label: 'प्रगति', icon: <Target size={16} /> },
  ];

  const beforeAfterRows = report?.beforeAfterData ?? [];
  const sectorRows = report?.sectorSummaries ?? [];

  return (
    <div style={{ padding: '2rem', fontFamily: "'Inter', sans-serif", maxWidth: 1200, margin: '0 auto' }}>

      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg,#0c1a3a 0%,#0284c7 100%)',
        borderRadius: 20, padding: '2.5rem', marginBottom: '2rem',
        color: '#fff', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
        <div style={{ position: 'absolute', bottom: -60, right: 60, width: 280, height: 280, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, position: 'relative' }}>
          <FileBarChart2 size={36} color="#38bdf8" />
          <div>
            <h1 style={{ margin: 0, fontSize: '1.9rem', fontWeight: 800 }}>वार्षिक प्रतिवेदन</h1>
            <p style={{ margin: 0, color: '#93c5fd', fontSize: '0.95rem' }}>
              {report?.metadata?.municipalityName ?? palikaName}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: '1.5rem', position: 'relative' }}>
          <select value={reportType} onChange={e => setReportType(e.target.value as ReportType)} style={{
            background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff', padding: '0.5rem 1rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.9rem',
          }}>
            {Object.entries(REPORT_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k} style={{ color: '#0f172a' }}>{v}</option>
            ))}
          </select>
          <select value={fiscalYear} onChange={e => setFiscalYear(e.target.value)} style={{
            background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)',
            color: '#fff', padding: '0.5rem 1rem', borderRadius: 10, cursor: 'pointer', fontSize: '0.9rem',
          }}>
            {fiscalYearOptions.map(y => <option key={y} value={y} style={{ color: '#0f172a' }}>आ.व. {toNepaliDigits(y)}</option>)}
          </select>
          <button onClick={fetchData} style={{
            background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.35)',
            color: '#fff', padding: '0.5rem 1rem', borderRadius: 10, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem',
          }}>
            <RefreshCw size={15} /> पुनःलोड
          </button>
          <button onClick={() => window.print()} style={{
            background: 'linear-gradient(135deg,#16a34a,#22c55e)',
            border: 'none', color: '#fff', padding: '0.5rem 1.25rem',
            borderRadius: 10, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', marginLeft: 'auto',
          }}>
            <Download size={15} /> PDF डाउनलोड
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12,
          padding: '1rem 1.5rem', marginBottom: '1.5rem',
          display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626',
        }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? <LoadingSpinner /> : (
        <>
          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <KpiCard icon={<Users size={20} />} label="जनसंख्या" value={displayKpis.totalPopulation ? toNepaliDigits(displayKpis.totalPopulation.toLocaleString('en-IN')) : '—'} color="#0284c7" sub={displayKpis.totalHouseholds ? `${toNepaliDigits(displayKpis.totalHouseholds.toLocaleString('en-IN'))} घरधुरी` : 'घरधुरी विवरण उपलब्ध छैन'} />
            <KpiCard icon={<Building2 size={20} />} label="वडा संख्या" value={displayKpis.wardCount ? toNepaliDigits(displayKpis.wardCount) : '—'} color="#7c3aed" sub="प्रशासनिक एकाइ" />
            <KpiCard icon={<CheckCircle2 size={20} />} label="सम्पन्न आयोजना" value={toNepaliDigits(displayKpis.completedProjectsCount ?? 0)} color="#16a34a" sub={`${toNepaliDigits(displayKpis.ongoingProjectsCount ?? 0)} जारी`} />
            <KpiCard icon={<Droplets size={20} />} label="खानेपानी पहुँच" value={`${toNepaliDigits(displayKpis.waterAccessPercent ?? 0)}%`} color="#0ea5e9" sub="घरधुरीहरू" />
            <KpiCard icon={<Zap size={20} />} label="विद्युतीकरण" value={`${toNepaliDigits(displayKpis.electrificationPercent ?? 0)}%`} color="#d97706" sub="सौर्य/ग्रिड" />
            <KpiCard icon={<Wifi size={20} />} label="इन्टरनेट पहुँच" value={`${toNepaliDigits(displayKpis.internetAccessPercent ?? 0)}%`} color="#8b5cf6" sub="ब्रोडब्यान्ड/मोबाइल" />
            <KpiCard icon={<Globe size={20} />} label="बजेट उपयोग" value={`${toNepaliDigits(displayKpis.budgetUtilizationPercent ?? 0)}%`} color="#dc2626" sub="चालु आ.व." />
            <KpiCard icon={<TrendingUp size={20} />} label="राजस्व वृद्धि" value={`${toNepaliDigits(displayKpis.revenueGrowthPercent ?? 0)}%`} color="#0284c7" sub="अघिल्लो वर्ष भन्दा" />
          </div>

          {/* Tabs (Official Nepal Gov Balanced Dock) */}
          <div
            className="gov-tab-dock gov-tab-dock--4"
            role="tablist"
            aria-label="वार्षिक प्रतिवेदन खण्डहरू"
            style={{ marginBottom: '1.5rem' }}
          >
            {tabs.map(t => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={activeTab === t.key}
                onClick={() => setActiveTab(t.key)}
                className={`gov-tab-btn${activeTab === t.key ? ' active' : ''}`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', gridColumn: '1/-1' }}>
                <SectionHeader icon={<BookOpen />} title="प्रतिवेदन विवरण" sub={report?.metadata?.title ?? 'वार्षिक कार्य प्रतिवेदन'} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1rem' }}>
                  {[
                    { label: 'आर्थिक वर्ष', value: toNepaliDigits(report?.metadata?.fiscalYear ?? fiscalYear) },
                    { label: 'प्रतिवेदन प्रकार', value: REPORT_TYPE_LABELS[reportType] },
                    { label: 'पालिका', value: report?.metadata?.municipalityName ?? palikaName },
                    { label: 'जिल्ला', value: report?.metadata?.district ?? settings?.district ?? '—' },
                    { label: 'प्रदेश', value: report?.metadata?.province ?? settings?.province ?? '—' },
                    { label: 'प्रकाशन मिति', value: toNepaliDigits(report?.metadata?.publishedDateNepali ?? '—') },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ background: '#f8fafc', borderRadius: 10, padding: '0.75rem 1rem' }}>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 4 }}>{label}</div>
                      <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.9rem' }}>{value}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <SectionHeader icon={<ArrowUpRight />} title="पहिले–पछि तुलना" sub="मुख्य सूचकहरू" />
                {beforeAfterRows.length === 0 ? (
                  <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem' }}>
                    यस पालिकाको तुलनात्मक आधाररेखा (Before vs After) सूचकहरू प्रविष्ट हुन बाँकी छन्।
                  </p>
                ) : beforeAfterRows.slice(0, 6).map(item => (
                  <div key={item.indicator} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid #f1f5f9' }}>
                    <span style={{ fontSize: '0.875rem', color: '#334155', fontWeight: 500 }}>{item.indicator}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{toNepaliDigits(item.baseline2074)} {item.unit}</span>
                      <ChevronRight size={14} color="#cbd5e1" />
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a' }}>{toNepaliDigits(item.current2084)} {item.unit}</span>
                      <span style={{
                        fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                        background: item.growthPercent >= 0 ? '#dcfce7' : '#fee2e2',
                        color: item.growthPercent >= 0 ? '#16a34a' : '#dc2626',
                      }}>{item.growthPercent >= 0 ? '+' : ''}{toNepaliDigits(item.growthPercent?.toFixed(1) ?? '0')}%</span>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <SectionHeader icon={<Award />} title="आयोजना अवस्था" sub="चालु आर्थिक वर्ष" />
                {[
                  { label: 'सम्पन्न', count: displayKpis.completedProjectsCount ?? 0, color: '#16a34a', bg: '#dcfce7' },
                  { label: 'जारी', count: displayKpis.ongoingProjectsCount ?? 0, color: '#0284c7', bg: '#dbeafe' },
                  { label: 'सुरु नभएको', count: 0, color: '#d97706', bg: '#fef3c7' },
                ].map(s => (
                  <div key={s.label} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.75rem 1rem', borderRadius: 10, background: s.bg, marginBottom: '0.5rem',
                  }}>
                    <span style={{ fontWeight: 600, color: s.color }}>{s.label}</span>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800, color: s.color }}>{toNepaliDigits(s.count)}</span>
                  </div>
                ))}
                <div style={{ marginTop: '1rem' }}>
                  <ProgressBar label="बजेट उपयोग" value={displayKpis.budgetUtilizationPercent ?? 0} color="#0284c7" />
                </div>
              </div>
            </div>
          )}

          {/* Sectors Tab */}
          {activeTab === 'sectors' && (
            <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <SectionHeader icon={<PieChart />} title="क्षेत्रगत प्रगति सारांश" sub="आर्थिक वर्षको विषयगत उपलब्धि" />
              {sectorRows.length === 0 ? (
                <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
                  यस आर्थिक वर्षका लागि क्षेत्रगत प्रगति अभिलेख उपलब्ध छैन।
                </p>
              ) : sectorRows.map((sec, i) => (
                <div key={i} style={{
                  background: '#f8fafc', borderRadius: 12, padding: '1.25rem',
                  marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap',
                }}>
                  <div style={{ minWidth: 120 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{sec.title}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{toNepaliDigits(sec.achievementNote || '')}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <ProgressBar
                      label={`${toNepaliDigits(sec.completedCount)}/${toNepaliDigits(sec.targetCount)} सम्पन्न`}
                      value={Math.round((sec.completedCount / (sec.targetCount || 1)) * 100)}
                      color={i % 3 === 0 ? '#0284c7' : i % 3 === 1 ? '#16a34a' : '#7c3aed'}
                    />
                  </div>
                  <div style={{ textAlign: 'right', minWidth: 80 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>रु. {toNepaliDigits(sec.expenditure)}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{toNepaliDigits(sec.utilization)}% उपयोग</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Finance Tab */}
          {activeTab === 'finance' && (
            <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <SectionHeader icon={<Landmark />} title="आम्दानी–खर्च विवरण" sub={`आ.व. ${toNepaliDigits(fiscalYear)}`} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                {[
                  { label: 'कुल राजस्व', value: revenue && revenue.totalRevenue ? `रु. ${toNepaliDigits((revenue.totalRevenue / 10000000).toFixed(2))} करोड` : '—', color: '#16a34a' },
                  { label: 'रसिद संख्या', value: revenue?.totalReceipts ? toNepaliDigits(revenue.totalReceipts.toLocaleString('en-IN')) : '—', color: '#0284c7' },
                  { label: 'पूँजीगत खर्च', value: `${toNepaliDigits(displayKpis.capitalExpenditurePercent ?? 0)}%`, color: '#7c3aed' },
                  { label: 'चालु खर्च', value: `${toNepaliDigits(displayKpis.recurrentExpenditurePercent ?? 0)}%`, color: '#d97706' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ background: '#f8fafc', borderRadius: 12, padding: '1rem 1.25rem', borderLeft: `4px solid ${color}` }}>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: 6 }}>{label}</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800, color }}>{value}</div>
                  </div>
                ))}
              </div>
              <ProgressBar label="पूँजीगत खर्च" value={displayKpis.capitalExpenditurePercent ?? 0} color="#7c3aed" />
              <ProgressBar label="चालु खर्च" value={displayKpis.recurrentExpenditurePercent ?? 0} color="#d97706" />
              <ProgressBar label="बजेट उपयोग (समग्र)" value={displayKpis.budgetUtilizationPercent ?? 0} color="#0284c7" />
              {revenue?.byType && revenue.byType.length > 0 && (
                <div style={{ marginTop: '1.5rem' }}>
                  <h4 style={{ color: '#0f172a', marginBottom: '1rem', fontSize: '0.95rem' }}>राजस्व स्रोत अनुसार</h4>
                  {revenue.byType.slice(0, 6).map((t, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ color: '#334155', fontSize: '0.875rem' }}>{t.type}</span>
                      <span style={{ fontWeight: 700, color: '#0284c7', fontSize: '0.875rem' }}>
                        रु. {toNepaliDigits(typeof t.amount === 'number' ? t.amount.toLocaleString('en-IN') : t.amount)} ({toNepaliDigits(t.count)} रसिद)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Progress Tab */}
          {activeTab === 'progress' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <SectionHeader icon={<Target />} title="पूर्वाधार सूचक" sub="सेवा पहुँच प्रतिशत" />
                <ProgressBar label="खानेपानी पहुँच" value={displayKpis.waterAccessPercent ?? 0} color="#0ea5e9" />
                <ProgressBar label="विद्युत पहुँच" value={displayKpis.electrificationPercent ?? 0} color="#d97706" />
                <ProgressBar label="इन्टरनेट पहुँच" value={displayKpis.internetAccessPercent ?? 0} color="#8b5cf6" />
                <ProgressBar label="बजेट उपयोग" value={displayKpis.budgetUtilizationPercent ?? 0} color="#0284c7" />
              </div>
              <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <SectionHeader icon={<Award />} title="शिक्षा तथा स्वास्थ्य" sub="सामाजिक सूचकहरू" />
                {[
                  { label: 'विद्यालय संख्या', value: displayKpis.schoolCount ?? 0, max: Math.max(displayKpis.schoolCount ?? 0, 35), unit: 'वटा' },
                  { label: 'स्वास्थ्य संस्था', value: displayKpis.healthFacilityCount ?? 0, max: Math.max(displayKpis.healthFacilityCount ?? 0, 20), unit: 'वटा' },
                  { label: 'सडक लम्बाइ', value: displayKpis.roadLengthKm ?? 0, max: Math.max(displayKpis.roadLengthKm ?? 0, 120), unit: 'कि.मि.' },
                ].map(s => (
                  <div key={s.label} style={{ marginBottom: '1.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: '0.875rem', color: '#334155', fontWeight: 500 }}>{s.label}</span>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{toNepaliDigits(s.value)} {s.unit}</span>
                    </div>
                    <div style={{ height: 10, background: '#e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', width: `${Math.min((s.value / s.max) * 100, 100)}%`,
                        background: 'linear-gradient(90deg,#0284c7,#38bdf8)', borderRadius: 8,
                        transition: 'width 1s ease-out',
                      }} />
                    </div>
                  </div>
                ))}
              </div>
              {displayKpis.wardRankings && displayKpis.wardRankings.length > 0 && (
                <div style={{ background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', gridColumn: '1/-1' }}>
                  <SectionHeader icon={<BarChart2 />} title="वडा क्रमाङ्क" sub="कार्यसम्पादन मूल्यांकन" />
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc' }}>
                          {['क्रम', 'वडा', 'वडानं.', 'स्कोर', 'सम्पन्न', 'बजेट उपयोग'].map(h => (
                            <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap', borderBottom: '2px solid #e2e8f0' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {displayKpis.wardRankings.map((w, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}
                            onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = '#f8fafc'}
                            onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = ''}
                          >
                            <td style={{ padding: '0.75rem 1rem' }}>
                              <span style={{
                                width: 28, height: 28, borderRadius: '50%',
                                background: i < 3 ? ['#d97706', '#94a3b8', '#c2965c'][i] : '#e2e8f0',
                                color: i < 3 ? '#fff' : '#64748b',
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: 700, fontSize: '0.8rem',
                              }}>{toNepaliDigits(w.rank)}</span>
                            </td>
                            <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#0f172a' }}>{toNepaliDigits(w.wardName)}</td>
                            <td style={{ padding: '0.75rem 1rem', color: '#64748b' }}>{toNepaliDigits(w.wardNumber)}</td>
                            <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#0284c7' }}>{toNepaliDigits(w.score)}</td>
                            <td style={{ padding: '0.75rem 1rem', color: '#16a34a', fontWeight: 600 }}>{toNepaliDigits(w.completedProjects)}</td>
                            <td style={{ padding: '0.75rem 1rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{ flex: 1, height: 6, background: '#e2e8f0', borderRadius: 4 }}>
                                  <div style={{ height: '100%', width: `${w.budgetUtil}%`, background: '#0284c7', borderRadius: 4 }} />
                                </div>
                                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{toNepaliDigits(w.budgetUtil)}%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Archive / Fiscal Year Quick Switch & Book Publication */}
          <div style={{ marginTop: '2rem', background: '#fff', borderRadius: 16, padding: '1.75rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <SectionHeader icon={<FileBarChart2 />} title="आर्थिक वर्षगत प्रतिवेदन संग्रह" sub="लाइभ डाटाबेसबाट आ.व. छनोट गरी हेर्नुहोस् वा प्रिन्ट गर्नुहोस्" />
              <Link
                to="/progress-reports"
                style={{
                  background: '#0f172a', color: '#fff', textDecoration: 'none',
                  padding: '0.55rem 1rem', borderRadius: 10, fontSize: '0.84rem', fontWeight: 700,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                }}
              >
                <BookOpen size={15} /> पूर्ण प्रगति पुस्तक खोल्नुहोस्
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: '1rem' }}>
              {fiscalYearOptions.slice(0, 4).map(year => {
                const isSelected = fiscalYear === year;
                return (
                  <div key={year} style={{
                    background: isSelected ? '#eff6ff' : '#f8fafc', borderRadius: 12, padding: '1rem 1.25rem',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    border: isSelected ? '1.5px solid #0284c7' : '1px solid #e2e8f0', transition: 'border-color .2s',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <BookOpen size={18} color="#0284c7" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>आ.व. {toNepaliDigits(year)}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          <Clock size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                          {isSelected ? 'सक्रिय प्रतिवेदन' : 'लाइभ अभिलेख'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFiscalYear(year);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      style={{
                        background: isSelected ? '#16a34a' : '#0284c7', color: '#fff', border: 'none',
                        padding: '0.4rem 0.9rem', borderRadius: 8, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', fontWeight: 600,
                      }}
                    >
                      {isSelected ? 'चयनित' : 'हेर्नुहोस्'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};


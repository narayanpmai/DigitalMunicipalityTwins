import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import * as echarts from 'echarts/core';
import { BarChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { ComposeOption } from 'echarts/core';
import type { BarSeriesOption, PieSeriesOption } from 'echarts/charts';
import type { GridComponentOption, TooltipComponentOption, LegendComponentOption } from 'echarts/components';

echarts.use([BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

type ECOption = ComposeOption<
  BarSeriesOption | PieSeriesOption | GridComponentOption | TooltipComponentOption | LegendComponentOption
>;
import { useQuery } from '@tanstack/react-query';
import { createApiClient } from '../../../api/client';
import { useTenant } from '../../../context/TenantContext';
import { useWardScope } from '../../../utils/wardScope';
import {
  Home,
  Users,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  BarChart3,
  PieChart as PieIcon,
  Layers,
  Download,
  Printer,
  Filter,
  MapPin,
  Table as TableIcon,
  SlidersHorizontal,
} from 'lucide-react';

export interface SectorChartItem {
  name: string;
  value: number;
  color?: string;
}

export interface SectorChartSpec {
  id: string;
  title: string;
  subtitle?: string;
  chartType: 'bar' | 'pie' | 'horizontal_bar';
  unit: string;
  clickableRisk?: boolean;
  items: SectorChartItem[];
}

export interface WardComparisonRow {
  wardNumber: number;
  wardLabel: string;
  households: number;
  population: number;
  atRisk: number;
  highRisk: number;
  mediumRisk: number;
  socialSecurity: number;
  disability: number;
  permanentHomes: number;
  safeToilet: number;
  agriOccupation: number;
  eduLiterate: number;
  sectorMetricValue: number;
  sectorMetricLabel: string;
}

export interface SectorGroupSpec {
  id: string;
  title: string;
  subtitle?: string;
  charts: SectorChartSpec[];
}

export interface AnalyticsApiResponse {
  sector: string;
  sectorMeta: {
    title: string;
    subtitle: string;
    primaryMetricLabel: string;
  };
  selectedWard: number | null;
  summary: {
    totalHouseholds: number;
    totalPopulation: number;
    malePop: number;
    femalePop: number;
    seniorCitizens: number;
    disabilityCount: number;
    socialSecurityCount: number;
    atRiskHouseholds: number;
    highRiskCount: number;
    mediumRiskCount: number;
    approvedCount: number;
    pendingCount: number;
  };
  charts: SectorChartSpec[];
  sectorGroups?: SectorGroupSpec[];
  wardComparison: WardComparisonRow[];
  availableSectors: { id: string; title: string; subtitle: string }[];
}

const SECTOR_OPTIONS = [
  { id: 'all', label: '०. सबै क्षेत्र एकैसाथ (All Sectors — सम्पूर्ण विषय)' },
  { id: 'overview', label: '१. समग्र घरधुरी तथा जनसांख्यिक सारांश (Overview)' },
  { id: 'social', label: '२. जनसांख्यिक, जाति, धर्म, भाषा र सामाजिक बनोट (Social & NSO)' },
  { id: 'education_occupation', label: '३. शिक्षा, पेसा तथा रोजगारी (Education & Occupation)' },
  { id: 'housing', label: '४. आवास, भवन तथा भू–उपयोग वर्गीकरण (Housing & Land)' },
  { id: 'wash_energy', label: '५. खानेपानी, सरसफाइ तथा ऊर्जा (WASH & Energy)' },
  { id: 'disaster_risk', label: '६. विपद् जोखिम तथा सुरक्षित बस्ती (Disaster Risk)' },
  { id: 'social_security', label: '७. सामाजिक सुरक्षा, अपाङ्गता, स्वास्थ्य र घटना दर्ता (SSIS)' },
  { id: 'agri_finance', label: '८. कृषि, पशुपालन, वित्तीय र प्रविधि पहुँच (Agri & Finance)' },
  { id: 'palika_mis', label: '९. पालिका कार्यप्रगति, SDG सूचक र संस्थागत अभिलेख (Palika MIS)' },
];

const DEFAULT_PALETTE = ['#2460B9', '#059669', '#D97706', '#7C3AED', '#DC2626', '#0891B2', '#EA580C', '#475569'];

interface DynamicChartProps {
  spec: SectorChartSpec;
  displayOverride: 'auto' | 'bar' | 'pie';
  onRiskClick?: (riskLevel: string) => void;
}

const DynamicSectorChart: React.FC<DynamicChartProps> = ({ spec, displayOverride, onRiskClick }) => {
  const chartRef = useRef<HTMLDivElement>(null);

  const effectiveType =
    displayOverride === 'bar'
      ? spec.chartType === 'horizontal_bar'
        ? 'horizontal_bar'
        : 'bar'
      : displayOverride === 'pie'
        ? 'pie'
        : spec.chartType;

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;

    const instance = echarts.init(el);
    const items = (spec.items || []).filter((it) => it && typeof it.value === 'number');
    const total = items.reduce((acc, it) => acc + (Number(it.value) || 0), 0);
    const hasData = items.some((it) => it.value > 0);

    let option: ECOption;

    if (effectiveType === 'pie') {
      option = {
        tooltip: {
          trigger: 'item',
          formatter: (p: any) => `${p.name}: <b>${Number(p.value || 0).toLocaleString()}</b> ${spec.unit} (${p.percent}%)`,
        },
        legend: {
          type: 'scroll',
          bottom: 4,
          left: 'center',
          itemWidth: 12,
          itemHeight: 12,
          textStyle: { fontSize: 12, color: '#334155' },
        },
        series: [
          {
            name: spec.title,
            type: 'pie',
            center: ['50%', '46%'],
            radius: ['38%', '63%'],
            avoidLabelOverlap: true,
            itemStyle: {
              borderRadius: 6,
              borderColor: '#ffffff',
              borderWidth: 2,
            },
            label: {
              show: hasData,
              fontSize: 11,
              color: '#1e293b',
              formatter: (p: any) => {
                if (!p.value && hasData) return '';
                return `${p.name}\n${Number(p.value || 0).toLocaleString()} (${p.percent}%)`;
              },
            },
            labelLine: {
              length: 10,
              length2: 10,
            },
            data: items.map((it, idx) => ({
              name: it.name,
              value: it.value,
              itemStyle: { color: it.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length] },
            })),
          },
        ],
      };
    } else if (effectiveType === 'horizontal_bar') {
      const reversed = [...items].reverse();
      option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const p = Array.isArray(params) ? params[0] : params;
            const v = Number(p?.value || 0);
            const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
            return `${p?.name}: <b>${v.toLocaleString()}</b> ${spec.unit} (${pct}%)`;
          },
        },
        grid: { left: 10, right: 64, top: 14, bottom: 16, containLabel: true },
        xAxis: {
          type: 'value',
          axisLabel: { color: '#475569', fontSize: 11 },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
        },
        yAxis: {
          type: 'category',
          data: reversed.map((it) => it.name),
          axisLabel: {
            color: '#1e293b',
            fontSize: 11.5,
            fontWeight: 600,
            width: 150,
            overflow: 'truncate',
          },
        },
        series: [
          {
            name: spec.unit,
            type: 'bar',
            barMaxWidth: 26,
            data: reversed.map((it, idx) => ({
              value: it.value,
              itemStyle: {
                color: it.color || DEFAULT_PALETTE[(reversed.length - 1 - idx) % DEFAULT_PALETTE.length],
                borderRadius: [0, 6, 6, 0],
              },
            })),
            label: {
              show: true,
              position: 'right',
              fontSize: 11,
              fontWeight: 700,
              color: '#0f172a',
              formatter: (p: any) => {
                const v = Number(p.value || 0);
                const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
                return `${v.toLocaleString()} (${pct}%)`;
              },
            },
          },
        ],
      };
    } else {
      option = {
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          formatter: (params: any) => {
            const p = Array.isArray(params) ? params[0] : params;
            const v = Number(p?.value || 0);
            const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
            return `${p?.name}: <b>${v.toLocaleString()}</b> ${spec.unit} (${pct}%)`;
          },
        },
        grid: { left: 14, right: 16, top: 32, bottom: 20, containLabel: true },
        xAxis: {
          type: 'category',
          data: items.map((it) => it.name),
          axisLabel: {
            fontSize: 11.5,
            color: '#1e293b',
            fontWeight: 600,
            interval: 0,
            rotate: items.length > 5 ? 18 : 0,
          },
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: '#475569', fontSize: 11 },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
        },
        series: [
          {
            name: spec.unit,
            type: 'bar',
            barMaxWidth: 52,
            data: items.map((it, idx) => ({
              value: it.value,
              itemStyle: {
                color: it.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length],
                borderRadius: [7, 7, 0, 0],
              },
            })),
            label: {
              show: true,
              position: 'top',
              fontSize: 11,
              fontWeight: 700,
              color: '#0f172a',
              formatter: (p: any) => {
                const v = Number(p.value || 0);
                const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
                return `${v.toLocaleString()} (${pct}%)`;
              },
            },
          },
        ],
      };
    }

    instance.setOption(option);

    if (spec.clickableRisk && onRiskClick) {
      instance.on('click', (params: any) => {
        const nm = String(params?.name || '');
        if (nm.includes('उच्च')) onRiskClick('high');
        else if (nm.includes('मध्यम')) onRiskClick('medium');
        else if (nm.includes('सुरक्षित')) onRiskClick('low');
        else if (nm.includes('जोखिम')) onRiskClick('high');
      });
    }

    const handleResize = () => instance.resize();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      instance.dispose();
    };
  }, [spec, effectiveType, onRiskClick]);

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        padding: '1.15rem 1.25rem',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ marginBottom: '0.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.55rem' }}>
        <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>{spec.title}</h3>
        {spec.subtitle && (
          <p style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: '#475569' }}>{spec.subtitle}</p>
        )}
      </div>
      <div ref={chartRef} style={{ width: '100%', height: '320px' }} />
    </div>
  );
};

export interface DemographicsAnalyticsProps {
  onRiskClick?: (riskLevel: string) => void;
  isPublicMode?: boolean;
}

export const DemographicsAnalytics: React.FC<DemographicsAnalyticsProps> = ({ onRiskClick, isPublicMode = false }) => {
  const location = useLocation();
  const { tenantId } = useTenant();
  const { assignedWard, isWardScopedUser } = useWardScope();

  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'auto' | 'bar' | 'pie' | 'table'>('auto');

  useEffect(() => {
    if (isWardScopedUser && assignedWard) {
      setSelectedWard(String(assignedWard));
    }
  }, [isWardScopedUser, assignedWard]);

  const {
    data: analyticsData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery<AnalyticsApiResponse>({
    queryKey: ['demographics-analytics', tenantId, selectedSector, selectedWard],
    queryFn: async () => {
      const client = createApiClient();
      const params = new URLSearchParams({ sector: selectedSector });
      if (selectedWard !== 'all') {
        params.set('ward', selectedWard);
      }
      const res = await client.get<AnalyticsApiResponse>(`/analytics/demographics?${params.toString()}`);
      return res.data;
    },
    staleTime: 30000,
    retry: 2,
  });

  const summary = analyticsData?.summary || {
    totalHouseholds: 0,
    totalPopulation: 0,
    malePop: 0,
    femalePop: 0,
    seniorCitizens: 0,
    disabilityCount: 0,
    socialSecurityCount: 0,
    atRiskHouseholds: 0,
    highRiskCount: 0,
    mediumRiskCount: 0,
    approvedCount: 0,
    pendingCount: 0,
  };

  const activeSectorObj = SECTOR_OPTIONS.find((s) => s.id === selectedSector) || SECTOR_OPTIONS[0];
  const charts = analyticsData?.charts || [];
  const sectorGroups: SectorGroupSpec[] =
    analyticsData?.sectorGroups && analyticsData.sectorGroups.length > 0
      ? analyticsData.sectorGroups
      : charts.length > 0
        ? [{ id: selectedSector, title: activeSectorObj.label, charts }]
        : [];
  const wardComparison = analyticsData?.wardComparison || [];

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push(`"डिजिटल घरधुरी सर्भे - क्षेत्रगत विश्लेषण प्रतिवेदन"`);
    lines.push(`"क्षेत्र","${activeSectorObj.label}"`);
    lines.push(`"वडा छनोट","${selectedWard === 'all' ? 'समग्र पालिका (वडा १-८)' : `वडा नं. ${selectedWard}`}"`);
    lines.push('');

    charts.forEach((c) => {
      lines.push(`"${c.title}"`);
      lines.push(`"वर्ग / सूचक","संख्या (${c.unit})"`);
      c.items.forEach((it) => {
        lines.push(`"${it.name.replace(/"/g, '""')}","${it.value}"`);
      });
      lines.push('');
    });

    if (wardComparison.length > 0) {
      lines.push(`"वडागत तुलनात्मक तालिका"`);
      lines.push(`"वडा","घरधुरी","जनसंख्या","जोखिममा घर","सामाजिक सुरक्षा","अपाङ्गता","पक्की घर","सुरक्षित चर्पी","कृषि जनशक्ति"`);
      wardComparison.forEach((w) => {
        lines.push(
          `"${w.wardLabel}",${w.households},${w.population},${w.atRisk},${w.socialSecurity},${w.disability},${w.permanentHomes},${w.safeToilet},${w.agriOccupation}`
        );
      });
    }

    const csv = '\uFEFF' + lines.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `survey_analytics_${selectedSector}_ward_${selectedWard}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Sectoral & Ward Dropdown Filter Bar (Nepal Gov DoIT Style) */}
      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #cbd5e1',
          borderTop: '3.5px solid #2460B9',
          borderRadius: '14px',
          padding: '1.15rem 1.25rem',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 700, color: '#2460B9', backgroundColor: '#EFF6FF', padding: '0.2rem 0.65rem', borderRadius: '999px', marginBottom: '0.3rem' }}>
              <SlidersHorizontal size={13} />
              डिजिटल घरधुरी सर्भे • क्षेत्रगत डाटा भिजुअलाइजेसन
            </div>
            <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#0f172a' }}>
              {analyticsData?.sectorMeta?.title || activeSectorObj.label}
            </h2>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#475569' }}>
              {analyticsData?.sectorMeta?.subtitle || 'तलको Dropdown बाट क्षेत्र र वडा छानी आवश्यकताअनुसार ग्राफ तथा तालिका हेर्नुहोस्।'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.48rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#1e293b',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
              रिफ्रेस
            </button>
            {!isPublicMode && location.pathname.startsWith('/app') ? (
              <button
                type="button"
                onClick={handleExportCsv}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.48rem 0.95rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  boxShadow: '0 3px 10px rgba(36, 96, 185, 0.22)',
                }}
              >
                <Download size={14} />
                CSV / Excel डाउनलोड
              </button>
            ) : (
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.48rem 0.95rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  boxShadow: '0 3px 10px rgba(36, 96, 185, 0.22)',
                }}
                title="तथ्याङ्क प्रिन्ट वा PDF सेभ गर्नुहोस्"
              >
                <Printer size={14} />
                प्रिन्ट / PDF
              </button>
            )}
          </div>
        </div>

        {/* Dropdown Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '0.85rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          {/* 1. Sector Dropdown */}
          <div>
            <label htmlFor="sector-select" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.35rem' }}>
              <Filter size={14} color="#2460B9" />
              क्षेत्र छान्नुहोस् (Thematic Sector)
            </label>
            <select
              id="sector-select"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1.5px solid #2460B9',
                backgroundColor: '#EFF6FF',
                color: '#0f172a',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {SECTOR_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Ward Dropdown */}
          <div>
            <label htmlFor="analytics-ward-select" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.35rem' }}>
              <MapPin size={14} color="#059669" />
              वडा क्षेत्र छान्नुहोस् (Ward Filter)
            </label>
            <select
              id="analytics-ward-select"
              value={selectedWard}
              onChange={(e) => setSelectedWard(e.target.value)}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                color: '#0f172a',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <option value="all">सबै वडा (समग्र गाउँपालिका)</option>
              {getTenantWardNumbers().map((w) => (
                <option key={w} value={String(w)}>
                  वडा नं. {w} {assignedWard === w ? '(मेरो वडा)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Visualization Display Mode */}
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.35rem' }}>
              <Layers size={14} color="#7C3AED" />
              प्रस्तुति शैली (Display Mode)
            </label>
            <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: '#f1f5f9', padding: '0.25rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              {[
                { key: 'auto', label: 'स्वतः', icon: <SlidersHorizontal size={13} /> },
                { key: 'bar', label: 'Bar', icon: <BarChart3 size={13} /> },
                { key: 'pie', label: 'Pie', icon: <PieIcon size={13} /> },
                { key: 'table', label: 'तालिका', icon: <TableIcon size={13} /> },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setViewMode(m.key as any)}
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.25rem',
                    padding: '0.38rem 0.45rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: viewMode === m.key ? '#2460B9' : 'transparent',
                    color: viewMode === m.key ? '#ffffff' : '#334155',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {m.icon}
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Summary KPIs for Selected Ward / Palika */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
        <KpiMiniCard
          title="विश्लेषित घरधुरी"
          value={summary.totalHouseholds.toLocaleString()}
          sub={`${summary.approvedCount.toLocaleString()} प्रमाणित • ${summary.pendingCount.toLocaleString()} पेन्डिङ`}
          color="#2460B9"
          icon={<Home size={19} color="#2460B9" />}
        />
        <KpiMiniCard
          title="दर्ता जनसंख्या"
          value={summary.totalPopulation.toLocaleString()}
          sub={`पुरुष ${summary.malePop.toLocaleString()} • महिला ${summary.femalePop.toLocaleString()}`}
          color="#059669"
          icon={<Users size={19} color="#059669" />}
        />
        <KpiMiniCard
          title="विपद् जोखिममा घरधुरी"
          value={summary.atRiskHouseholds.toLocaleString()}
          sub={`उच्च ${summary.highRiskCount.toLocaleString()} • मध्यम ${summary.mediumRiskCount.toLocaleString()}`}
          color="#DC2626"
          icon={<AlertTriangle size={19} color="#DC2626" />}
        />
        <KpiMiniCard
          title="ज्येष्ठ तथा सुरक्षा भत्ता"
          value={summary.seniorCitizens.toLocaleString()}
          sub={`भत्ता लगत: ${summary.socialSecurityCount.toLocaleString()} • अपाङ्गता: ${summary.disabilityCount.toLocaleString()}`}
          color="#D97706"
          icon={<ShieldCheck size={19} color="#D97706" />}
        />
      </div>

      {/* Charts Grid */}
      {isError ? (
        <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', color: '#991b1b', fontWeight: 600 }}>
          सर्भे विश्लेषण डाटा लोड गर्न सकिएन। कृपया रिफ्रेस थिच्नुहोस्।
        </div>
      ) : isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#475569', fontWeight: 600 }}>
          डाटा विश्लेषण लोड हुँदैछ...
        </div>
      ) : (
        <>
          {viewMode !== 'table' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
              {sectorGroups.map((grp) => (
                <div key={grp.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {sectorGroups.length > 1 && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        background: 'linear-gradient(90deg, #EFF6FF 0%, #F8FAFC 100%)',
                        borderLeft: '4px solid #2460B9',
                        borderRadius: '10px',
                        padding: '0.65rem 1rem',
                        borderTop: '1px solid #DBEAFE',
                        borderRight: '1px solid #DBEAFE',
                        borderBottom: '1px solid #DBEAFE',
                      }}
                    >
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1E3A8A' }}>{grp.title}</h3>
                        {grp.subtitle && (
                          <p style={{ margin: '0.1rem 0 0', fontSize: '0.78rem', color: '#475569' }}>{grp.subtitle}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedSector(grp.id)}
                        style={{
                          padding: '0.3rem 0.7rem',
                          borderRadius: '6px',
                          border: '1px solid #BFDBFE',
                          backgroundColor: '#ffffff',
                          color: '#2460B9',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        यो क्षेत्र मात्र हेर्नुहोस् →
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(430px, 1fr))', gap: '1.1rem' }}>
                    {grp.charts.map((spec) => (
                      <DynamicSectorChart
                        key={`${grp.id}-${selectedWard}-${viewMode}-${spec.id}`}
                        spec={spec}
                        displayOverride={viewMode === 'bar' ? 'bar' : viewMode === 'pie' ? 'pie' : 'auto'}
                        onRiskClick={onRiskClick}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Ward 1..8 Comparative Table */}
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1.15rem 1.25rem',
              boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                  वडागत तुलनात्मक तालिका (वडा नं. १ – ८)
                </h3>
                <p style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: '#475569' }}>
                  कुनै पनि वडाको पंक्तिमा क्लिक गरेर सोही वडाको ग्राफ हेर्न सकिन्छ।
                </p>
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1E40AF', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', padding: '0.25rem 0.65rem', borderRadius: '999px' }}>
                सक्रिय सूचक: {analyticsData?.sectorMeta?.primaryMetricLabel || 'कुल घरधुरी'}
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #cbd5e1', color: '#1e293b' }}>
                    <th style={thStyle}>वडा नं.</th>
                    <th style={thNumStyle}>घरधुरी</th>
                    <th style={thNumStyle}>जनसंख्या</th>
                    <th style={{ ...thNumStyle, backgroundColor: '#EFF6FF', color: '#1E40AF' }}>
                      {analyticsData?.sectorMeta?.primaryMetricLabel || 'सक्रिय सूचक'}
                    </th>
                    <th style={thNumStyle}>जोखिम घरधुरी</th>
                    <th style={thNumStyle}>सामाजिक सुरक्षा</th>
                    <th style={thNumStyle}>अपाङ्गता</th>
                    <th style={thNumStyle}>पक्की घर</th>
                    <th style={thNumStyle}>सुरक्षित चर्पी</th>
                  </tr>
                </thead>
                <tbody>
                  {wardComparison.map((w) => {
                    const isCurrent = selectedWard === String(w.wardNumber);
                    return (
                      <tr
                        key={w.wardNumber}
                        onClick={() => setSelectedWard(isCurrent ? 'all' : String(w.wardNumber))}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: isCurrent ? '#EFF6FF' : '#ffffff',
                          cursor: 'pointer',
                        }}
                      >
                        <td style={{ padding: '0.65rem 0.75rem', fontWeight: 700, color: isCurrent ? '#1E40AF' : '#0f172a' }}>
                          {w.wardLabel}
                        </td>
                        <td style={tdNumStyle}>{w.households.toLocaleString()}</td>
                        <td style={tdNumStyle}>{w.population.toLocaleString()}</td>
                        <td style={{ ...tdNumStyle, fontWeight: 800, color: '#2460B9', backgroundColor: isCurrent ? '#DBEAFE' : '#f8fafc' }}>
                          {w.sectorMetricValue.toLocaleString()}
                        </td>
                        <td style={{ ...tdNumStyle, color: w.atRisk > 0 ? '#dc2626' : '#475569', fontWeight: w.atRisk > 0 ? 700 : 500 }}>
                          {w.atRisk.toLocaleString()}
                        </td>
                        <td style={tdNumStyle}>{w.socialSecurity.toLocaleString()}</td>
                        <td style={tdNumStyle}>{w.disability.toLocaleString()}</td>
                        <td style={tdNumStyle}>{w.permanentHomes.toLocaleString()}</td>
                        <td style={tdNumStyle}>{w.safeToilet.toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const KpiMiniCard: React.FC<{ title: string; value: string; sub: string; color: string; icon: React.ReactNode }> = ({
  title,
  value,
  sub,
  color,
  icon,
}) => (
  <div
    style={{
      backgroundColor: '#ffffff',
      border: '1px solid #e2e8f0',
      borderLeft: `4px solid ${color}`,
      borderRadius: '12px',
      padding: '0.9rem 1rem',
      boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '0.6rem',
    }}
  >
    <div>
      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>{title}</div>
      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginTop: '0.15rem' }}>{value}</div>
      <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '0.15rem' }}>{sub}</div>
    </div>
    <div style={{ padding: '0.55rem', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>{icon}</div>
  </div>
);

const thStyle: React.CSSProperties = {
  padding: '0.65rem 0.75rem',
  textAlign: 'left',
  fontWeight: 800,
  whiteSpace: 'nowrap',
};

const thNumStyle: React.CSSProperties = {
  padding: '0.65rem 0.75rem',
  textAlign: 'right',
  fontWeight: 800,
  whiteSpace: 'nowrap',
};

const tdNumStyle: React.CSSProperties = {
  padding: '0.65rem 0.75rem',
  textAlign: 'right',
  color: '#1e293b',
  fontVariantNumeric: 'tabular-nums',
};

export default DemographicsAnalytics;

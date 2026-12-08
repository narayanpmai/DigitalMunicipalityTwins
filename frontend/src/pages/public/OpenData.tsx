import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Layers,
  Calendar,
  Sparkles,
  Search,
  Filter,
  RefreshCw,
  Building,
  Target,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  Eye,
  Award,
  BookOpen,
  TrendingUp,
  ShieldCheck,
  Compass,
  ChevronRight,
  X,
  Share2,
  Table,
  Cpu,
  Globe,
  Activity,
  Heart,
  Droplet,
  GraduationCap,
  Wheat,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { api, isPanchpokhariTenant } from '../../api/client';

const toNepaliDigits = (val: number | string | undefined | null): string => {
  if (val === undefined || val === null) return '०';
  const digits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(val).replace(/[0-9]/g, (d) => digits[parseInt(d, 10)] ?? d);
};

interface DatasetItem {
  id: string;
  title: string;
  titleEn: string;
  category: 'demographics' | 'finance' | 'agriculture' | 'education' | 'health' | 'infrastructure' | 'disaster' | string;
  categoryLabel: string;
  categoryIcon: any;
  fiscalYear: string;
  recordsCount: string;
  fileSizeCsv: string;
  fileSizeJson: string;
  publishDate: string;
  updatedDate: string;
  department: string;
  license: string;
  description: string;
  columns: string[];
  sampleData: Record<string, any>[];
}

const inferCategoryKey = (subCat?: string, title?: string): string => {
  const s = `${subCat || ''} ${title || ''}`.toLowerCase();
  if (s.includes('demograph') || s.includes('जनसंख्या') || s.includes('जनसांख्य')) return 'demographics';
  if (s.includes('financ') || s.includes('budget') || s.includes('बजेट') || s.includes('वित्त')) return 'finance';
  if (s.includes('agri') || s.includes('कृषि') || s.includes('पशु')) return 'agriculture';
  if (s.includes('edu') || s.includes('शिक्षा') || s.includes('विद्यालय')) return 'education';
  if (s.includes('health') || s.includes('स्वास्थ्य')) return 'health';
  if (s.includes('infra') || s.includes('road') || s.includes('सडक') || s.includes('पूर्वाधार')) return 'infrastructure';
  if (s.includes('disaster') || s.includes('विपद्') || s.includes('वातावरण')) return 'disaster';
  return 'demographics';
};

const CATEGORY_ICON_MAP: Record<string, any> = {
  demographics: Globe,
  finance: TrendingUp,
  agriculture: Wheat,
  education: GraduationCap,
  health: Heart,
  infrastructure: Building,
  disaster: Activity,
};

const SDG_COLOR_PALETTE = ['#e11d48', '#16a34a', '#c026d3', '#0284c7', '#d97706', '#059669', '#7c3aed'];

export const OpenData: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');

  const { data: openDataStats } = useQuery({
    queryKey: ['open-data-stats', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/open-data/stats');
        return res?.data || res || null;
      } catch {
        return null;
      }
    },
    staleTime: 2 * 60 * 1000,
  });

  const { data: rawRecords = [] } = useQuery<any[]>({
    queryKey: ['open-data-records', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/open-data');
        const list = Array.isArray(res) ? res : (res?.data || []);
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    },
    staleTime: 2 * 60 * 1000,
  });

  const { data: rawIndicators = [] } = useQuery<any[]>({
    queryKey: ['open-data-indicators', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/open-data/indicators/all');
        const list = Array.isArray(res) ? res : (res?.data || []);
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    },
    staleTime: 2 * 60 * 1000,
  });

  const activeDatasets: DatasetItem[] = useMemo(() => {
    return rawRecords
      .filter((r: any) => !r.category || r.category === 'datasets')
      .map((r: any) => {
        const catKey = inferCategoryKey(r.sub_category, r.title);
        const sampleRows = Array.isArray(r.sample_data) ? r.sample_data : [];
        const cols: string[] = Array.isArray(r.columns_schema) && r.columns_schema.length > 0
          ? r.columns_schema
          : (sampleRows.length > 0 ? Object.keys(sampleRows[0]) : ['id', 'title', 'fiscal_year', 'records_count']);
        const approxJsonKb = Math.max(1, Math.round(JSON.stringify(sampleRows).length / 1024) || 2);
        return {
          id: String(r.id),
          title: r.title || 'खुला तथ्याङ्क सेट',
          titleEn: r.sub_category || 'Municipal Open Dataset',
          category: catKey,
          categoryLabel: r.sub_category || 'खुला तथ्याङ्क',
          categoryIcon: CATEGORY_ICON_MAP[catKey] || Database,
          fiscalYear: r.fiscal_year || 'चालु आ.व.',
          recordsCount: r.records_count ? `${toNepaliDigits(r.records_count)} अभिलेख` : `${toNepaliDigits(sampleRows.length)} पङ्क्ति`,
          fileSizeCsv: r.file_size || `${toNepaliDigits(Math.max(1, Math.round(approxJsonKb * 0.6)))} KB`,
          fileSizeJson: `${toNepaliDigits(approxJsonKb)} KB`,
          publishDate: r.publish_date || (r.created_at ? String(r.created_at).slice(0, 10) : '—'),
          updatedDate: r.updated_at ? String(r.updated_at).slice(0, 10) : (r.publish_date || '—'),
          department: r.author_or_department || palikaName,
          license: r.license || 'CC-BY-SA 4.0',
          description: r.description || `${palikaName}को आधिकारिक खुला तथ्याङ्क संग्रह।`,
          columns: cols,
          sampleData: sampleRows,
        };
      });
  }, [rawRecords, palikaName]);

  const activeReports = useMemo(() => {
    return rawRecords
      .filter((r: any) => r.category === 'reports')
      .map((r: any) => ({
        id: String(r.id),
        title: r.title || 'सार्वजनिक प्रतिवेदन',
        category: r.sub_category || 'सार्वजनिक प्रतिवेदन',
        date: r.publish_date || (r.created_at ? String(r.created_at).slice(0, 10) : '—'),
        size: r.file_size || '—',
        format: r.format || 'PDF',
        fileUrl: r.file_url || '',
        description: r.description || '',
      }));
  }, [rawRecords]);

  const activePractices = useMemo(() => {
    return rawRecords.filter((r: any) => r.category === 'practices');
  }, [rawRecords]);

  const activeSdgGoals = useMemo(() => {
    return rawIndicators.map((ind: any, idx: number) => ({
      code: ind.sdg_goal || ind.indicator_code || `IND-${idx + 1}`,
      title: ind.title_np || ind.title_en || 'स्थानीय सूचक',
      target: ind.target_value ? `लक्ष्य: ${ind.target_value}${ind.unit ? ' ' + ind.unit : ''}` : (ind.title_en || ''),
      progress: Number(ind.progress_percent ?? 0),
      color: SDG_COLOR_PALETTE[idx % SDG_COLOR_PALETTE.length],
      status: ind.status === 'on_track' ? 'लक्ष्य उन्मुख' : (ind.status || 'सक्रिय'),
      metric: `वर्तमान स्थिति: ${ind.current_value || '०'}${ind.unit ? ' ' + ind.unit : ''}`,
    }));
  }, [rawIndicators]);

  const totalDatasetsCount = openDataStats?.totalDatasets ?? activeDatasets.length;
  const totalIndexedRows = openDataStats?.totalRecordsIndexed ?? rawRecords.reduce((s: number, r: any) => s + Number(r.records_count || 0), 0);
  const totalReportsCount = openDataStats?.totalReports ?? activeReports.length;
  const totalDownloadsCount = openDataStats?.totalDownloads ?? rawRecords.reduce((s: number, r: any) => s + Number(r.download_count || 0), 0);

  const [activeTab, setActiveTab] = useState<'datasets' | 'reports' | 'sdg' | 'practices'>('datasets');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDatasetForPreview, setSelectedDatasetForPreview] = useState<DatasetItem | null>(null);

  // Filter datasets
  const filteredDatasets = useMemo(() => {
    return activeDatasets.filter((ds) => {
      const matchCat = selectedCategory === 'all' || ds.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        ds.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ds.titleEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ds.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ds.department.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeDatasets, selectedCategory, searchQuery]);

  // Download CSV generator
  const downloadCsv = (dataset: DatasetItem) => {
    const headers = dataset.columns.join(',');
    const rows = dataset.sampleData.map((row) =>
      dataset.columns.map((col) => `"${row[col] ?? ''}"`).join(',')
    );
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${dataset.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    api.post(`/open-data/download/${dataset.id}`, {}).catch(() => {});
  };

  // Download JSON generator
  const downloadJson = (dataset: DatasetItem) => {
    const jsonContent = JSON.stringify(dataset.sampleData, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${dataset.id}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    api.post(`/open-data/download/${dataset.id}`, {}).catch(() => {});
  };

  return (
    <div style={{ width: '100%', maxWidth: '100%', margin: '0', padding: '1.5rem 0.5rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* ─── PAGE HEADER ─── */}
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.35rem 0.85rem', borderRadius: '20px', fontSize: '0.825rem', fontWeight: 800, marginBottom: '0.5rem' }}>
            <Database size={16} />
            <span>नेपाल सरकार स्थानीय तह खुला तथ्याङ्क (Open Government Data · CC-BY-SA 4.0)</span>
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.75rem', margin: 0, letterSpacing: '-0.5px' }}>
            <Database size={36} color="#0284c7" />
            खुला तथ्याङ्क तथा सार्वजनिक प्रतिवेदन पोर्टल
          </h1>
          <p style={{ color: '#64748b', fontSize: '1rem', marginTop: '0.4rem', margin: 0, maxWidth: '850px', lineHeight: 1.5 }}>
            नागरिक, अनुसन्धानकर्ता, सञ्चारकर्मी र विकास साझेदारहरूका लागि {palikaName}को आधिकारिक, मेसिनले पढ्न मिल्ने (Machine-Readable CSV, JSON) खुला तथ्याङ्क र वार्षिक सार्वजनिक प्रतिवेदनहरू।
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div
            style={{
              backgroundColor: '#f0fdf4',
              border: '1px solid #86efac',
              borderRadius: '10px',
              padding: '0.65rem 1.1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: '#166534',
              fontWeight: 800,
              fontSize: '0.88rem',
            }}
          >
            <ShieldCheck size={18} color="#16a34a" />
            <span>शतप्रतिशत खुला एवं पारदर्शी</span>
          </div>
        </div>
      </div>

      {/* ─── 4-METRIC EXECUTIVE KPI BAR ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ backgroundColor: '#ffffff', padding: '1.25rem 1.4rem', borderRadius: '14px', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0', borderTop: '4px solid #0284c7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>कुल खुला डेटासेटहरू</span>
            <Database size={22} color="#0284c7" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#0f172a', margin: '0.35rem 0 0.1rem' }}>
            {toNepaliDigits(totalDatasetsCount)} <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#64748b' }}>डेटासेट</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 700 }}>
            ७ विषयगत क्षेत्र (CSV/JSON प्रत्यक्ष)
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', padding: '1.25rem 1.4rem', borderRadius: '14px', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0', borderTop: '4px solid #16a34a' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>डिजिटल अनुक्रमणिका रेकर्ड</span>
            <Layers size={22} color="#16a34a" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#16a34a', margin: '0.35rem 0 0.1rem' }}>
            {toNepaliDigits(totalIndexedRows)} <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#64748b' }}>पङ्क्ति</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#15803d', fontWeight: 700 }}>
            जनगणना, कृषि, शिक्षा, सडक लगत
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', padding: '1.25rem 1.4rem', borderRadius: '14px', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0', borderTop: '4px solid #7c3aed' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>सार्वजनिक प्रतिवेदनहरू</span>
            <FileText size={22} color="#7c3aed" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#7c3aed', margin: '0.35rem 0 0.1rem' }}>
            {toNepaliDigits(totalReportsCount)} <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#64748b' }}>दस्तावेज</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#6b21a8', fontWeight: 700 }}>
            नीति, समीक्षा, लेखापरीक्षण (PDF)
          </div>
        </div>

        <div style={{ backgroundColor: '#ffffff', padding: '1.25rem 1.4rem', borderRadius: '14px', boxShadow: '0 4px 14px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0', borderTop: '4px solid #d97706' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>नागरिक डाउनलोड पहुँच</span>
            <Download size={22} color="#d97706" />
          </div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#d97706', margin: '0.35rem 0 0.1rem' }}>
            {toNepaliDigits(totalDownloadsCount)} <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#64748b' }}>पटक</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>
            अनुसन्धान तथा सार्वजनिक उपयोग
          </div>
        </div>
      </div>

      {/* ─── 4-TAB INTEGRATED NAVIGATION ─── */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          backgroundColor: '#f1f5f9',
          padding: '0.4rem',
          borderRadius: '12px',
          marginBottom: '1.75rem',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('datasets')}
          style={{
            flex: '1 1 200px',
            padding: '0.75rem 1.25rem',
            borderRadius: '9px',
            border: 'none',
            backgroundColor: activeTab === 'datasets' ? '#0284c7' : 'transparent',
            color: activeTab === 'datasets' ? '#ffffff' : '#334155',
            fontWeight: 800,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: activeTab === 'datasets' ? '0 2px 8px rgba(2,132,199,0.3)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <Database size={18} />
          <span>१. खुला डेटासेट सूची (Datasets & APIs)</span>
          <span style={{ fontSize: '0.72rem', backgroundColor: activeTab === 'datasets' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'datasets' ? '#ffffff' : '#475569', padding: '1px 6px', borderRadius: '10px' }}>
            {activeDatasets.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          style={{
            flex: '1 1 200px',
            padding: '0.75rem 1.25rem',
            borderRadius: '9px',
            border: 'none',
            backgroundColor: activeTab === 'reports' ? '#0284c7' : 'transparent',
            color: activeTab === 'reports' ? '#ffffff' : '#334155',
            fontWeight: 800,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: activeTab === 'reports' ? '0 2px 8px rgba(2,132,199,0.3)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <FileText size={18} />
          <span>२. वार्षिक प्रगति तथा सार्वजनिक प्रतिवेदन</span>
          <span style={{ fontSize: '0.72rem', backgroundColor: activeTab === 'reports' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'reports' ? '#ffffff' : '#475569', padding: '1px 6px', borderRadius: '10px' }}>
            {activeReports.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sdg')}
          style={{
            flex: '1 1 200px',
            padding: '0.75rem 1.25rem',
            borderRadius: '9px',
            border: 'none',
            backgroundColor: activeTab === 'sdg' ? '#0284c7' : 'transparent',
            color: activeTab === 'sdg' ? '#ffffff' : '#334155',
            fontWeight: 800,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: activeTab === 'sdg' ? '0 2px 8px rgba(2,132,199,0.3)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <Target size={18} />
          <span>३. दिगो विकास लक्ष्य (SDG 2030)</span>
          <span style={{ fontSize: '0.72rem', backgroundColor: activeTab === 'sdg' ? 'rgba(255,255,255,0.25)' : '#e2e8f0', color: activeTab === 'sdg' ? '#ffffff' : '#475569', padding: '1px 6px', borderRadius: '10px' }}>
            {toNepaliDigits(activeSdgGoals.length)} लक्ष्य
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('practices')}
          style={{
            flex: '1 1 200px',
            padding: '0.75rem 1.25rem',
            borderRadius: '9px',
            border: 'none',
            backgroundColor: activeTab === 'practices' ? '#0284c7' : 'transparent',
            color: activeTab === 'practices' ? '#ffffff' : '#334155',
            fontWeight: 800,
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: activeTab === 'practices' ? '0 2px 8px rgba(2,132,199,0.3)' : 'none',
            transition: 'all 0.15s ease',
          }}
        >
          <Award size={18} />
          <span>४. उत्कृष्ट स्थानीय अभ्यासहरू</span>
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          TAB 1: OPEN DATASETS LIST (CSV / JSON / TABLE PREVIEW)
         ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'datasets' && (
        <div>
          {/* Filters and Search */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              padding: '1.25rem 1.5rem',
              border: '1px solid #e2e8f0',
              marginBottom: '1.75rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', minWidth: '260px' }}>
                <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '11px' }} />
                <input
                  type="text"
                  placeholder="डेटासेट, विषय वा शाखा खोज्नुहोस्..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem 0.55rem 2.2rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    outline: 'none',
                  }}
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                <option value="all">सबै विषयगत क्षेत्रहरू</option>
                <option value="demographics">जनसांख्यिकी तथा घरधुरी</option>
                <option value="finance">बजेट तथा वित्त</option>
                <option value="agriculture">कृषि तथा पशुपन्छी</option>
                <option value="education">शिक्षा तथा विद्यालय</option>
                <option value="health">स्वास्थ्य सेवा तथा खोप</option>
                <option value="infrastructure">सडक तथा पूर्वाधार</option>
                <option value="disaster">विपद् तथा वातावरण</option>
              </select>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
              उपलब्ध खुला डेटासेट: <strong style={{ color: '#0284c7' }}>{filteredDatasets.length} वटा</strong>
            </div>
          </div>

          {/* Dataset Cards Grid */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {filteredDatasets.length === 0 ? (
              <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                {palikaName}को खुला तथ्याङ्क सेटहरू प्रकाशन हुन बाँकी छ।
              </div>
            ) : filteredDatasets.map((ds) => {
              const IconComp = ds.categoryIcon;
              return (
                <div
                  key={ds.id}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    boxShadow: '0 3px 10px rgba(0,0,0,0.02)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1.25rem',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ flex: '1 1 500px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 800, backgroundColor: '#f0f9ff', color: '#0369a1', padding: '0.2rem 0.65rem', borderRadius: '20px', border: '1px solid #bae6fd', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <IconComp size={13} />
                        <span>{ds.categoryLabel}</span>
                      </span>
                      <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                        आ.व. {ds.fiscalYear}
                      </span>
                      <span style={{ fontSize: '0.74rem', backgroundColor: '#f1f5f9', color: '#475569', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                        {ds.recordsCount}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>
                      {ds.title}
                    </h3>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', fontStyle: 'italic', marginBottom: '0.5rem' }}>
                      {ds.titleEn}
                    </div>

                    <p style={{ fontSize: '0.85rem', color: '#334155', margin: '0 0 0.65rem', lineHeight: 1.5 }}>
                      {ds.description}
                    </p>

                    <div style={{ display: 'flex', gap: '1rem', fontSize: '0.78rem', color: '#64748b', flexWrap: 'wrap' }}>
                      <span><strong>शाखा:</strong> {ds.department}</span>
                      <span>•</span>
                      <span><strong>लाइसेन्स:</strong> {ds.license}</span>
                      <span>•</span>
                      <span><strong>अद्यावधिक:</strong> {ds.updatedDate}</span>
                    </div>
                  </div>

                  {/* Actions (Preview, CSV, JSON) */}
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedDatasetForPreview(ds)}
                      style={{
                        padding: '0.55rem 0.95rem',
                        borderRadius: '8px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        color: '#334155',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Eye size={15} color="#0284c7" />
                      <span>डेटा पूर्वावलोकन</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadCsv(ds)}
                      style={{
                        padding: '0.55rem 0.95rem',
                        borderRadius: '8px',
                        backgroundColor: '#0284c7',
                        border: 'none',
                        color: 'white',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
                      }}
                      title="CSV ढाँचामा डाउनलोड गर्नुहोस्"
                    >
                      <FileSpreadsheet size={15} />
                      <span>CSV ({ds.fileSizeCsv})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadJson(ds)}
                      style={{
                        padding: '0.55rem 0.95rem',
                        borderRadius: '8px',
                        backgroundColor: '#0f172a',
                        border: 'none',
                        color: 'white',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                      title="JSON ढाँचामा डाउनलोड गर्नुहोस्"
                    >
                      <FileJson size={15} />
                      <span>JSON ({ds.fileSizeJson})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          TAB 2: ANNUAL REPORTS & SOCIAL AUDIT
         ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              padding: '1.5rem',
              boxShadow: '0 4px 14px rgba(0,0,0,0.02)',
              marginBottom: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={22} color="#7c3aed" />
                  <span>आधिकारिक सार्वजनिक प्रतिवेदन तथा लेखापरीक्षण संग्रह</span>
                </h3>
                <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                  वार्षिक बजेट वक्तव्य, चौमासिक समीक्षा, सामाजिक परीक्षण र महालेखा परीक्षक प्रतिवेदन
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {activeReports.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', backgroundColor: '#f8fafc', borderRadius: '12px' }}>
                  {palikaName}को वार्षिक प्रतिवेदन तथा लेखापरीक्षण फाइलहरू अपलोड हुन बाँकी छ।
                </div>
              ) : activeReports.map((rep, i) => (
                <div
                  key={i}
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    padding: '1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div style={{ flex: '1 1 450px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, backgroundColor: '#ede9fe', color: '#6d28d9', padding: '1px 8px', borderRadius: '4px' }}>
                        {rep.category}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>प्रकाशित मिति: {rep.date}</span>
                    </div>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>
                      {rep.title}
                    </h4>
                    <p style={{ fontSize: '0.82rem', color: '#475569', margin: 0, lineHeight: 1.4 }}>
                      {rep.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (rep.fileUrl) {
                        window.open(rep.fileUrl, '_blank', 'noopener,noreferrer');
                      } else {
                        alert(`📄 '${rep.title}' (${rep.format}, ${rep.size})\nप्रकाशक: ${palikaName}`);
                      }
                    }}
                    style={{
                      padding: '0.55rem 1.1rem',
                      borderRadius: '8px',
                      backgroundColor: '#7c3aed',
                      border: 'none',
                      color: 'white',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      boxShadow: '0 2px 6px rgba(124, 58, 237, 0.3)',
                    }}
                  >
                    <Download size={15} />
                    <span>डाउनलोड ({rep.size})</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          TAB 3: LOCAL SUSTAINABLE DEVELOPMENT GOALS (SDG 2030)
         ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'sdg' && (
        <div>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.02)', marginBottom: '1.5rem' }}>
            <div style={{ marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Target size={22} color="#059669" />
                <span>{palikaName} स्थानीय दिगो विकास लक्ष्य (SDG 2030 Local Indicators)</span>
              </h3>
              <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                संयुक्त राष्ट्रसंघीय दिगो विकास लक्ष्यहरूको स्थानीयकरण तथा पालिकाको आवधिक योजना लक्ष्य सूचक
              </p>
            </div>

            {activeSdgGoals.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', backgroundColor: '#f8fafc', borderRadius: '12px' }}>
                {palikaName}को स्थानीय SDG सूचक डेटाबेस अद्यावधिक हुन बाँकी छ।
              </div>
            ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {activeSdgGoals.map((g, i) => (
                <div
                  key={i}
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    borderLeft: `5px solid ${g.color}`,
                    padding: '1.25rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 900, color: g.color }}>{g.code}</span>
                    <span style={{ fontSize: '0.72rem', backgroundColor: '#dcfce7', color: '#166534', padding: '1px 7px', borderRadius: '10px', fontWeight: 700 }}>
                      {g.status}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>
                    {g.title}
                  </h4>
                  <div style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '0.75rem', lineHeight: 1.4 }}>
                    {g.target}
                  </div>

                  {/* Progress Bar */}
                  <div style={{ marginBottom: '0.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#64748b' }}>प्रगति दर:</span>
                      <strong style={{ color: g.color }}>{g.progress}%</strong>
                    </div>
                    <div style={{ width: '100%', height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${g.progress}%`,
                          height: '100%',
                          backgroundColor: g.color,
                          borderRadius: '4px',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ fontSize: '0.75rem', color: '#0f172a', fontWeight: 600 }}>
                    📌 {g.metric}
                  </div>
                </div>
              ))}
            </div>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          TAB 4: BEST LOCAL PRACTICES & DIGITAL TWIN MILESTONES
         ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'practices' && (
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.02)' }}>
          <div style={{ marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={22} color="#0284c7" />
              <span>उत्कृष्ट स्थानीय अभ्यास तथा डिजिटल ट्विन रूपान्तरण (Best Practices)</span>
            </h3>
            <p style={{ margin: '0.25rem 0 0', color: '#64748b', fontSize: '0.85rem' }}>
              प्रविधि, सुशासन र नागरिक सेवा प्रवाहमा {palikaName}ले हासिल गरेका प्रमुख उपलब्धिका केस-स्टडीहरू
            </p>
          </div>

          {activePractices.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', backgroundColor: '#f8fafc', borderRadius: '12px' }}>
              {palikaName}का उत्कृष्ट अभ्यास र केस-स्टडीहरू प्रकाशित हुन बाँकी छन्।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {activePractices.map((prac: any, idx: number) => (
                <div key={prac.id || idx} style={{ backgroundColor: '#f0f9ff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #bae6fd' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0369a1', marginBottom: '0.35rem' }}>
                    {prac.tag_badge || prac.sub_category || `केस स्टडी ${toNepaliDigits(idx + 1)}`}
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
                    {prac.title}
                  </h4>
                  <p style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.5, margin: 0 }}>
                    {prac.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          DATASET PREVIEW MODAL
         ═══════════════════════════════════════════════════════════════ */}
      {selectedDatasetForPreview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1rem',
          }}
          onClick={() => setSelectedDatasetForPreview(null)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '960px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #bae6fd',
              padding: '1.75rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, backgroundColor: '#e0f2fe', color: '#0369a1', padding: '1px 8px', borderRadius: '4px' }}>
                    {selectedDatasetForPreview.categoryLabel}
                  </span>
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>आ.व. {selectedDatasetForPreview.fiscalYear}</span>
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {selectedDatasetForPreview.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDatasetForPreview(null)}
                style={{
                  backgroundColor: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Metadata Badges */}
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', backgroundColor: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#475569', marginBottom: '1.25rem' }}>
              <div><strong>जिम्मेवार शाखा:</strong> {selectedDatasetForPreview.department}</div>
              <div>•</div>
              <div><strong>लाइसेन्स:</strong> {selectedDatasetForPreview.license}</div>
              <div>•</div>
              <div><strong>अभिलेख:</strong> {selectedDatasetForPreview.recordsCount}</div>
            </div>

            {/* Table Preview */}
            <div style={{ marginBottom: '1.5rem', border: '1px solid #cbd5e1', borderRadius: '10px', overflowX: 'auto' }}>
              <div style={{ backgroundColor: '#f1f5f9', padding: '0.5rem 0.85rem', fontWeight: 700, fontSize: '0.82rem', color: '#0f172a', borderBottom: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between' }}>
                <span>डेटासेट स्तम्भहरू तथा पहिलो नमुना रेकर्डहरू:</span>
                <span style={{ color: '#0284c7' }}>{selectedDatasetForPreview.columns.length} स्तम्भ (Columns)</span>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
                    {selectedDatasetForPreview.columns.map((col, idx) => (
                      <th key={idx} style={{ padding: '7px 10px', borderRight: '1px solid #e2e8f0', textAlign: 'left', fontWeight: 700, color: '#334155' }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedDatasetForPreview.sampleData.length === 0 ? (
                    <tr>
                      <td colSpan={selectedDatasetForPreview.columns.length} style={{ padding: '1rem', textAlign: 'center', color: '#64748b' }}>
                        नमुना पङ्क्ति तालिका उपलब्ध छैन। कृपया माथिबाट JSON/CSV डाउनलोड गर्नुहोस्।
                      </td>
                    </tr>
                  ) : selectedDatasetForPreview.sampleData.map((row, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      {selectedDatasetForPreview.columns.map((col, cIdx) => (
                        <td key={cIdx} style={{ padding: '6px 10px', borderRight: '1px solid #f1f5f9', color: '#1e293b' }}>
                          {String(row[col] ?? '-')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modal Bottom Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                मेसिन-पढ्न-मिल्ने खुला ढाँचामा तत्काल स्थानीय डिभाइसमा डाउनलोड गर्नुहोस्:
              </span>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => downloadCsv(selectedDatasetForPreview)}
                  style={{
                    padding: '0.55rem 1.1rem',
                    borderRadius: '8px',
                    backgroundColor: '#0284c7',
                    border: 'none',
                    color: 'white',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
                  }}
                >
                  <FileSpreadsheet size={15} />
                  <span>CSV फाइल डाउनलोड ({selectedDatasetForPreview.fileSizeCsv})</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadJson(selectedDatasetForPreview)}
                  style={{
                    padding: '0.55rem 1.1rem',
                    borderRadius: '8px',
                    backgroundColor: '#0f172a',
                    border: 'none',
                    color: 'white',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <FileJson size={15} />
                  <span>JSON डाउनलोड ({selectedDatasetForPreview.fileSizeJson})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OpenData;

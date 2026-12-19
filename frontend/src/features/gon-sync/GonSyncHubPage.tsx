import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Cloud,
  Database,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Settings,
  RefreshCw,
  ShieldCheck,
  History,
  Wifi,
  Play,
  ArrowRightLeft,
} from 'lucide-react';
import { gonSyncApi, type GonPreviewRow, type GonSystemSpec } from '../../api/gonSync';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';

type HubTab = 'systems' | 'importer' | 'reconciliation' | 'settings_logs';

const cardStyle: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.52rem 0.7rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.84rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

export const GonSyncHubPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const defaultFy = activeFiscalYear || currentFiscalYear?.name || '२०८१/०८२';

  const [activeTab, setActiveTab] = useState<HubTab>('systems');
  const [selectedSystemCode, setSelectedSystemCode] = useState<string>('sutra');
  const [importFiscalYear, setImportFiscalYear] = useState<string>(defaultFy);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [rawRows, setRawRows] = useState<Record<string, any>[]>([]);
  const [previewResult, setPreviewResult] = useState<{
    summary: { total: number; insert: number; update: number; error: number };
    rows: GonPreviewRow[];
  } | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Connector edit state
  const [editForm, setEditForm] = useState<{
    apiBaseUrl: string;
    orgUnitOrPalikaCode: string;
    syncMode: 'dual' | 'excel_only' | 'api_only';
    authType: 'none' | 'api_key' | 'bearer' | 'basic';
    authUsername: string;
    apiToken: string;
    isEnabled: boolean;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: catalogData, isLoading: isCatalogLoading } = useQuery({
    queryKey: ['gon-sync-catalog', tenantId],
    queryFn: () => gonSyncApi.getCatalog(),
  });

  const { data: logsData } = useQuery({
    queryKey: ['gon-sync-logs', tenantId],
    queryFn: () => gonSyncApi.getLogs(),
  });

  const { data: readinessData } = useQuery({
    queryKey: ['smart-palika-readiness', tenantId],
    queryFn: () => gonSyncApi.getSmartPalikaReadiness(),
  });

  const { data: reconData, isLoading: isReconLoading } = useQuery({
    queryKey: ['gon-sutra-reconciliation', tenantId, importFiscalYear],
    queryFn: () => gonSyncApi.getSutraReconciliation(importFiscalYear),
    enabled: activeTab === 'reconciliation',
  });

  const systems = catalogData?.systems || [];
  const selectedSystem: GonSystemSpec | undefined =
    systems.find((s) => s.systemCode === selectedSystemCode) || systems[0];

  React.useEffect(() => {
    if (selectedSystem) {
      setEditForm({
        apiBaseUrl: selectedSystem.connector.apiBaseUrl || selectedSystem.defaultApiUrl,
        orgUnitOrPalikaCode: selectedSystem.connector.orgUnitOrPalikaCode || '',
        syncMode: selectedSystem.connector.syncMode || 'dual',
        authType: selectedSystem.connector.authType || 'none',
        authUsername: selectedSystem.connector.authUsername || '',
        apiToken: '',
        isEnabled: selectedSystem.connector.isEnabled ?? true,
      });
    }
  }, [selectedSystemCode, catalogData]);

  const previewMutation = useMutation({
    mutationFn: (payload: { systemCode: string; fiscalYear: string; rows: Record<string, any>[] }) =>
      gonSyncApi.previewImport(payload),
    onSuccess: (res) => {
      setPreviewResult({ summary: res.summary, rows: res.rows });
      setStatusBanner(null);
    },
    onError: (err: any) => {
      setStatusBanner({ type: 'error', text: err?.response?.data?.detail || err.message });
    },
  });

  const commitMutation = useMutation({
    mutationFn: (payload: { systemCode: string; fiscalYear: string; fileName: string; rows: Record<string, any>[] }) =>
      gonSyncApi.commitImport(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['gon-sync-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['gon-sync-logs'] });
      setStatusBanner({
        type: 'success',
        text: `सफल सिङ्क: ${res.inserted} नयाँ थपियो, ${res.updated} अद्यावधिक भयो${res.errors.length ? `, ${res.errors.length} त्रुटि` : ''}।`,
      });
      setPreviewResult(null);
      setRawRows([]);
    },
    onError: (err: any) => {
      setStatusBanner({ type: 'error', text: err?.response?.data?.detail || err.message });
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: ({ code, payload }: { code: string; payload: Record<string, any> }) =>
      gonSyncApi.updateConnector(code, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gon-sync-catalog'] });
      setStatusBanner({ type: 'success', text: 'API कनेक्टर सेटिङ सुरक्षित गरियो।' });
    },
    onError: (err: any) => {
      setStatusBanner({ type: 'error', text: err?.response?.data?.detail || err.message });
    },
  });

  const testConnMutation = useMutation({
    mutationFn: (code: string) => gonSyncApi.testConnection(code),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['gon-sync-catalog'] });
      setStatusBanner({ type: res.reachable ? 'success' : 'error', text: res.message });
    },
    onError: (err: any) => {
      setStatusBanner({ type: 'error', text: err?.response?.data?.detail || err.message });
    },
  });

  const syncProjectsMutation = useMutation({
    mutationFn: () => gonSyncApi.syncSutraToProjects({ fiscalYear: importFiscalYear }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['gon-sutra-reconciliation'] });
      queryClient.invalidateQueries({ queryKey: ['gon-sync-logs'] });
      setStatusBanner({
        type: 'success',
        text: `SuTRA → योजना सिङ्क सफल: ${res.created} नयाँ योजना सिर्जना भयो, ${res.updated} अद्यावधिक भयो।`,
      });
    },
    onError: (err: any) => {
      setStatusBanner({ type: 'error', text: err?.response?.data?.detail || err.message });
    },
  });

  const handleDownloadTemplate = async (spec: GonSystemSpec) => {
    if (!spec.columns.length) return;
    const XLSX = await import('xlsx');
    const headers = spec.columns.map((c) => c.key);
    const sample = spec.columns.map((c) => spec.sampleRow[c.key] ?? '');
    const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
    ws['!cols'] = headers.map((h) => ({ wch: Math.max(h.length + 6, 18) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, spec.systemCode.toUpperCase());
    XLSX.writeFile(wb, `${spec.systemCode}_official_template.xlsx`);
  };

  const handleExportSystemData = async (code: string) => {
    try {
      const res = await gonSyncApi.exportPortalData(code);
      if (!res.rows.length) {
        setStatusBanner({ type: 'error', text: 'एक्सपोर्ट गर्न डेटाबेसमा कुनै अभिलेख भेटिएन।' });
        return;
      }
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(res.rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, code.toUpperCase());
      XLSX.writeFile(wb, `${code}_${tenantId || 'palika'}_export.xlsx`);
      setStatusBanner({ type: 'success', text: `${res.totalExported} वटा अभिलेख Excel मा डाउनलोड भयो।` });
    } catch (e: any) {
      setStatusBanner({ type: 'error', text: e?.response?.data?.detail || e.message });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const XLSX = await import('xlsx');
        const wb = XLSX.read(evt.target?.result, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const jsonRows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        if (!jsonRows.length) {
          setStatusBanner({ type: 'error', text: 'Excel फाइल खाली छ वा पढ्न सकिएन।' });
          return;
        }
        setRawRows(jsonRows);
        previewMutation.mutate({
          systemCode: selectedSystemCode,
          fiscalYear: importFiscalYear,
          rows: jsonRows,
        });
      } catch (err: any) {
        setStatusBanner({ type: 'error', text: 'फाइल पार्स त्रुटि: ' + (err.message || 'Invalid Excel') });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const totalInternalRecords = systems.reduce((acc, s) => acc + (s.internalRecordCount || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', paddingBottom: '3rem', color: '#0F172A' }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0A2540 0%, #0F4C81 55%, #065F46 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '1.35rem 1.5rem',
          boxShadow: '0 10px 26px rgba(15, 76, 129, 0.22)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
              <span style={{ backgroundColor: 'rgba(16, 185, 129, 0.25)', border: '1px solid rgba(16,185,129,0.5)', color: '#A7F3D0', padding: '0.16rem 0.6rem', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 800 }}>
                Dual Mode: Official Excel + API Connector Hub
              </span>
              <span style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#E2E8F0', padding: '0.16rem 0.6rem', borderRadius: '999px', fontSize: '0.73rem', fontWeight: 600 }}>
                {palikaName} • आ.व. {defaultFy}
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF' }}>
              नेपाल सरकार एकीकृत डाटा सिङ्क केन्द्र (GoN Sync Hub)
            </h1>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#CBD5E1' }}>
              SuTRA, राजस्व SuTRA, PAMS, IEMIS, DHIS2, BIPAD, VERSPIS र COPOMIS सँग सुरक्षित द्वि-तर्फी आदानप्रदान
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <div style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: '10px', padding: '0.5rem 0.85rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#CBD5E1' }}>एकीकृत प्रणाली</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{systems.length} पोर्टल</div>
            </div>
            <div style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: '10px', padding: '0.5rem 0.85rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#CBD5E1' }}>डेटाबेस अभिलेख</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#A7F3D0' }}>{totalInternalRecords.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Central Systems Lean-Mode Guidance Banner */}
      <div
        style={{
          padding: '0.75rem 1rem',
          borderRadius: '10px',
          border: '1px solid #bae6fd',
          backgroundColor: '#f0f9ff',
          color: '#0c4a6e',
          fontSize: '0.83rem',
          fontWeight: 600,
          lineHeight: 1.5,
        }}
      >
        नेपाल सरकारका केन्द्रीय प्रणालीहरू (<b>SUTRA, VERSP-MIS, HMIS/DHIS2, IEMIS, COPOMIS</b>) मा दोहोरो प्रविष्टि नहोस् भनी यसै <b>GoN Sync Hub</b> मार्फत API / Excel सिङ्क गरिन्छ।
      </div>

      {/* Status Alert */}
      {statusBanner && (
        <div
          style={{
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            border: `1px solid ${statusBanner.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
            backgroundColor: statusBanner.type === 'success' ? '#F0FDF4' : '#FEF2F2',
            color: statusBanner.type === 'success' ? '#166534' : '#991B1B',
            fontWeight: 700,
            fontSize: '0.84rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          {statusBanner.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Balanced 4-Tab Navigation Dock (2 x 2 Grid) */}
      <div style={{ ...cardStyle, padding: '0.65rem', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
        {[
          { id: 'systems' as HubTab, label: '१. सरकारी प्रणाली म्याट्रिक्स (८ पोर्टल)', icon: Cloud },
          { id: 'importer' as HubTab, label: '२. Excel / CSV Dry-Run अपलोड र सिङ्क', icon: FileSpreadsheet },
          { id: 'reconciliation' as HubTab, label: '३. SuTRA ↔ योजना ↔ राजस्व मिलान (Reconciliation)', icon: ArrowRightLeft },
          { id: 'settings_logs' as HubTab, label: '४. API कनेक्टर सेटिङ र अडिट लग', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: active ? '1.5px solid #0F4C81' : '1px solid #E2E8F0',
                backgroundColor: active ? '#0F4C81' : '#F8FAFC',
                color: active ? '#FFFFFF' : '#1E293B',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SYSTEMS MATRIX + SMART PALIKA READINESS */}
      {activeTab === 'systems' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {readinessData && (
            <div style={{ ...cardStyle, padding: '1.15rem', borderTop: '4px solid #059669' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <ShieldCheck size={18} color="#059669" />
                    पूर्ण Smart / Digital Palika तयारी स्कोरकार्ड ({readinessData.activePillarsCount}/{readinessData.totalPillarsCount} सक्रिय स्तम्भ)
                  </h2>
                  <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.2rem' }}>
                    PostgreSQL: {readinessData.securityAndOps.dbConnected ? '🟢 जडान सक्रिय' : '🔴 अफलाइन'} • ब्याकअप: {readinessData.securityAndOps.backupFilesCount} फाइल • सिङ्क इतिहास: {readinessData.securityAndOps.gonSyncEventsCount}
                  </div>
                </div>
                <div style={{ backgroundColor: '#ECFDF5', border: '1px solid #86EFAC', color: '#065F46', padding: '0.4rem 0.9rem', borderRadius: '999px', fontWeight: 900, fontSize: '0.95rem' }}>
                  Readiness: {readinessData.overallReadinessPercent}%
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '0.55rem' }}>
                {readinessData.pillars.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => navigate(p.route)}
                    style={{
                      textAlign: 'left',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '9px',
                      border: `1px solid ${p.count > 0 ? '#A7F3D0' : '#E2E8F0'}`,
                      backgroundColor: p.count > 0 ? '#F0FDF4' : '#F8FAFC',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0F172A' }}>{p.nameNp}</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748B' }}>{p.category}</div>
                    </div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, color: p.count > 0 ? '#059669' : '#64748B' }}>
                      {p.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
          {isCatalogLoading ? (
            <div style={{ ...cardStyle, padding: '2rem', gridColumn: '1 / -1', textAlign: 'center', color: '#64748B' }}>
              प्रणाली सूची लोड हुँदैछ...
            </div>
          ) : (
            systems.map((sys) => (
              <div key={sys.systemCode} style={{ ...cardStyle, padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#EFF6FF', color: '#0F4C81', padding: '0.15rem 0.5rem', borderRadius: '999px' }}>
                      {sys.systemCode.toUpperCase()}
                    </span>
                    <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: '0.35rem 0 0', color: '#0F172A' }}>{sys.systemNameNp}</h3>
                    <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '0.15rem' }}>{sys.ministryNp}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#059669' }}>{sys.internalRecordCount}</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B' }}>आन्तरिक रेकर्ड</div>
                  </div>
                </div>

                <div style={{ backgroundColor: '#F8FAFC', borderRadius: '8px', padding: '0.55rem 0.7rem', fontSize: '0.75rem', border: '1px solid #E2E8F0' }}>
                  <div><strong>लक्षित मोड्युल:</strong> {sys.targetModule}</div>
                  <div style={{ marginTop: '0.2rem', color: '#475569' }}>
                    <strong>पालिक कोड / OrgUnit:</strong> {sys.connector.orgUnitOrPalikaCode || 'सेट गर्न बाँकी'}
                  </div>
                  {sys.connector.lastSyncedAt && (
                    <div style={{ marginTop: '0.2rem', color: '#059669' }}>
                      पछिल्लो सिङ्क: {new Date(sys.connector.lastSyncedAt).toLocaleString()}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: 'auto' }}>
                  {sys.supportsExcelImport ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDownloadTemplate(sys)}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F172A', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <Download size={13} /> टेम्प्लेट
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSystemCode(sys.systemCode);
                          setPreviewResult(null);
                          setActiveTab('importer');
                        }}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.45rem 0.6rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <Upload size={13} /> Excel अपलोड
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportSystemData(sys.systemCode)}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.45rem 0.6rem', borderRadius: '8px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', color: '#065F46', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                      >
                        <FileSpreadsheet size={13} /> Export
                      </button>
                      {sys.systemCode === 'bipad' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await gonSyncApi.pullBipadIncidents();
                              queryClient.invalidateQueries({ queryKey: ['gon-sync-catalog'] });
                              queryClient.invalidateQueries({ queryKey: ['gon-sync-logs'] });
                              setStatusBanner({ type: res.pulledRemotely ? 'success' : 'error', text: res.message });
                            } catch (e: any) {
                              setStatusBanner({ type: 'error', text: e?.response?.data?.detail || e.message });
                            }
                          }}
                          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.42rem 0.6rem', borderRadius: '8px', border: '1px solid #FCA5A5', backgroundColor: '#FEF2F2', color: '#B91C1C', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}
                        >
                          <RefreshCw size={13} /> BIPAD API बाट तान्नुहोस् (Pull)
                        </button>
                      )}
                      {sys.systemCode === 'dhis2' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await gonSyncApi.exportDhis2DataValueSet();
                              const str = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res, null, 2));
                              const a = document.createElement('a');
                              a.href = str;
                              a.download = `DHIS2_DataValueSet_${tenantId || 'palika'}.json`;
                              document.body.appendChild(a);
                              a.click();
                              a.remove();
                              setStatusBanner({ type: 'success', text: `${res.reportCount} DHIS2 प्रतिवेदन JSON बन्डल डाउनलोड भयो।` });
                            } catch (e: any) {
                              setStatusBanner({ type: 'error', text: e?.response?.data?.detail || e.message });
                            }
                          }}
                          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.42rem 0.6rem', borderRadius: '8px', border: '1px solid #C4B5FD', backgroundColor: '#F5F3FF', color: '#6D28D9', fontWeight: 700, fontSize: '0.74rem', cursor: 'pointer' }}
                        >
                          <Download size={13} /> DHIS2 DataValueSet JSON डाउनलोड
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSystemCode(sys.systemCode);
                        setActiveTab('settings_logs');
                      }}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.45rem 0.7rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', color: '#0F4C81', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                    >
                      <Wifi size={13} /> API कनेक्टर कन्फिगर गर्नुहोस्
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
          </div>
        </div>
      )}

      {/* TAB 2: SMART EXCEL / CSV DRY-RUN UPLOADER */}
      {activeTab === 'importer' && (
        <div style={{ ...cardStyle, padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>
                आधिकारिक Excel अपलोड र Dry-Run पूर्वावलोकन
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                डेटाबेसमा सुरक्षित गर्नुअघि कति पङ्क्ति नयाँ थपिन्छन्, कति अपडेट हुन्छन् र कहाँ त्रुटि छ भनी स्वतः जाँच गरिन्छ।
              </p>
            </div>
            {selectedSystem?.supportsExcelImport && (
              <button
                type="button"
                onClick={() => handleDownloadTemplate(selectedSystem)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF', color: '#0F4C81', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
              >
                <Download size={15} /> {selectedSystem.systemCode.toUpperCase()} आधिकारिक टेम्प्लेट डाउनलोड
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', backgroundColor: '#F8FAFC', padding: '1rem', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>सरकारी प्रणाली छनोट*</label>
              <select
                value={selectedSystemCode}
                onChange={(e) => {
                  setSelectedSystemCode(e.target.value);
                  setPreviewResult(null);
                  setRawRows([]);
                }}
                style={inputStyle}
              >
                {systems.filter((s) => s.supportsExcelImport).map((s) => (
                  <option key={s.systemCode} value={s.systemCode}>
                    {s.systemNameNp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>आर्थिक वर्ष*</label>
              <input
                type="text"
                value={importFiscalYear}
                onChange={(e) => setImportFiscalYear(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.3rem' }}>Excel / CSV फाइल छनोट (.xlsx, .csv)*</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                style={inputStyle}
              />
            </div>
          </div>

          {previewMutation.isPending && (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#0F4C81', fontWeight: 700 }}>
              Dry-Run जाँच हुँदैछ...
            </div>
          )}

          {previewResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.85rem 1rem', backgroundColor: '#EFF6FF', borderRadius: '10px', border: '1px solid #BFDBFE' }}>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.85rem', fontWeight: 700 }}>
                  <span>कुल: {previewResult.summary.total}</span>
                  <span style={{ color: '#059669' }}>नयाँ थपिने: {previewResult.summary.insert}</span>
                  <span style={{ color: '#0F4C81' }}>अपडेट हुने: {previewResult.summary.update}</span>
                  <span style={{ color: '#DC2626' }}>त्रुटि: {previewResult.summary.error}</span>
                </div>

                <button
                  type="button"
                  disabled={commitMutation.isPending || (previewResult.summary.insert + previewResult.summary.update === 0)}
                  onClick={() =>
                    commitMutation.mutate({
                      systemCode: selectedSystemCode,
                      fiscalYear: importFiscalYear,
                      fileName: uploadedFileName || `${selectedSystemCode}.xlsx`,
                      rows: rawRows,
                    })
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.55rem 1.2rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#059669',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <Database size={16} />
                  {commitMutation.isPending ? 'सिङ्क हुँदैछ...' : 'डेटाबेसमा सिङ्क (Commit) गर्नुहोस्'}
                </button>
              </div>

              <div style={{ overflowX: 'auto', maxHeight: '380px', border: '1px solid #E2E8F0', borderRadius: '10px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem' }}>क्र.सं.</th>
                      <th style={{ padding: '0.55rem' }}>अवस्था (Action)</th>
                      <th style={{ padding: '0.55rem' }}>मुख्य विवरण (Normalized)</th>
                      <th style={{ padding: '0.55rem' }}>कैफियत / त्रुटि</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewResult.rows.slice(0, 100).map((r) => (
                      <tr key={r.rowIndex} style={{ borderBottom: '1px solid #E2E8F0' }}>
                        <td style={{ padding: '0.5rem', fontWeight: 700 }}>{r.rowIndex}</td>
                        <td style={{ padding: '0.5rem' }}>
                          <span
                            style={{
                              padding: '0.15rem 0.5rem',
                              borderRadius: '999px',
                              fontWeight: 800,
                              fontSize: '0.7rem',
                              backgroundColor: r.action === 'insert' ? '#DCFCE7' : r.action === 'update' ? '#DBEAFE' : '#FEE2E2',
                              color: r.action === 'insert' ? '#166534' : r.action === 'update' ? '#1D4ED8' : '#991B1B',
                            }}
                          >
                            {r.action === 'insert' ? 'नयाँ थपिने' : r.action === 'update' ? 'अपडेट' : 'त्रुटि'}
                          </span>
                        </td>
                        <td style={{ padding: '0.5rem', fontFamily: 'monospace', fontSize: '0.72rem', color: '#334155' }}>
                          {JSON.stringify(r.normalized).slice(0, 140)}
                        </td>
                        <td style={{ padding: '0.5rem', color: '#DC2626', fontWeight: 600 }}>{r.error || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUTRA <-> PROJECT <-> RAJASWA RECONCILIATION */}
      {activeTab === 'reconciliation' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ ...cardStyle, padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.85rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>
                SuTRA बजेट ↔ विकास योजना ↔ राजस्व SuTRA क्रस-मिलान (Reconciliation)
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                SuTRA बाट आयातित पूँजीगत बजेटलाई दोहोरो प्रविष्टि बिना सोझै योजना प्रणाली (Project Lifecycle) मा सिङ्क गर्नुहोस्।
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={importFiscalYear}
                onChange={(e) => setImportFiscalYear(e.target.value)}
                placeholder="आ.व."
                style={{ ...inputStyle, width: '130px', fontWeight: 700 }}
              />
              <button
                type="button"
                disabled={syncProjectsMutation.isPending}
                onClick={() => syncProjectsMutation.mutate()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 1.05rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#059669',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={15} />
                {syncProjectsMutation.isPending ? 'सिङ्क हुँदैछ...' : 'पूँजीगत बजेट → योजना सिङ्क'}
              </button>
            </div>
          </div>

          {isReconLoading || !reconData ? (
            <div style={{ ...cardStyle, padding: '2rem', textAlign: 'center', color: '#64748B' }}>
              वित्तीय मिलान तथ्याङ्क संकलन हुँदैछ...
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                <div style={{ ...cardStyle, padding: '1rem', borderTop: '4px solid #0F4C81' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>SuTRA कुल विनियोजित बजेट</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.25rem' }}>
                    रु. {(reconData.sutraSummary.totalAllocated / 100000).toFixed(2)} लाख
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.2rem' }}>
                    खर्च: रु. {(reconData.sutraSummary.totalSpent / 100000).toFixed(2)} लाख ({reconData.sutraSummary.burnRatePercent}%)
                  </div>
                </div>
                <div style={{ ...cardStyle, padding: '1rem', borderTop: '4px solid #059669' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>योजना लिङ्क स्थिति</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#059669', marginTop: '0.25rem' }}>
                    {reconData.projectSummary.linkedCount} / {reconData.projectSummary.totalProjects} लिङ्क
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#D97706', marginTop: '0.2rem', fontWeight: 700 }}>
                    सिङ्क हुन बाँकी पूँजीगत बजेट: {reconData.projectSummary.unmatchedCapitalBudgetCount}
                  </div>
                </div>
                <div style={{ ...cardStyle, padding: '1rem', borderTop: '4px solid #7C3AED' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 700 }}>राजस्व SuTRA कुल असुली</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#6D28D9', marginTop: '0.25rem' }}>
                    रु. {(reconData.rajaswaSummary.totalCollected / 100000).toFixed(2)} लाख
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '0.2rem' }}>
                    कुल रसिद: {reconData.rajaswaSummary.totalReceipts} वटा
                  </div>
                </div>
              </div>

              {reconData.unmatchedCapitalBudgets.length > 0 && (
                <div style={{ ...cardStyle, padding: '1.15rem' }}>
                  <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.96rem', fontWeight: 800, color: '#B45309' }}>
                    योजना प्रणालीमा सिङ्क हुन बाँकी पूँजीगत बजेट शीर्षक ({reconData.unmatchedCapitalBudgets.length})
                  </h3>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#FFFBEB', borderBottom: '2px solid #FDE68A', textAlign: 'left' }}>
                          <th style={{ padding: '0.5rem' }}>उपशीर्षक कोड</th>
                          <th style={{ padding: '0.5rem' }}>कार्यक्रम / बजेट नाम</th>
                          <th style={{ padding: '0.5rem' }}>वडा</th>
                          <th style={{ padding: '0.5rem', textAlign: 'right' }}>विनियोजित (रु.)</th>
                          <th style={{ padding: '0.5rem', textAlign: 'right' }}>खर्च (रु.)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reconData.unmatchedCapitalBudgets.map((u) => (
                          <tr key={u.budgetId} style={{ borderBottom: '1px solid #E2E8F0' }}>
                            <td style={{ padding: '0.5rem', fontFamily: 'monospace' }}>{u.subHeadNo || '-'}</td>
                            <td style={{ padding: '0.5rem', fontWeight: 700 }}>{u.title}</td>
                            <td style={{ padding: '0.5rem' }}>{u.wardNumber > 0 ? `वडा ${u.wardNumber}` : 'पालिका'}</td>
                            <td style={{ padding: '0.5rem', textAlign: 'right' }}>{u.allocatedAmount.toLocaleString()}</td>
                            <td style={{ padding: '0.5rem', textAlign: 'right' }}>{u.spentAmount.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 4: API CONNECTORS & AUDIT LOGS */}
      {activeTab === 'settings_logs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.1rem' }}>
          {/* Connector Settings Form */}
          <div style={{ ...cardStyle, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <ShieldCheck size={18} color="#0F4C81" /> API तथा पोर्टल कनेक्टर कन्फिगरेसन
            </h2>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>प्रणाली छनोट</label>
              <select value={selectedSystemCode} onChange={(e) => setSelectedSystemCode(e.target.value)} style={inputStyle}>
                {systems.map((s) => (
                  <option key={s.systemCode} value={s.systemCode}>
                    {s.systemNameNp}
                  </option>
                ))}
              </select>
            </div>

            {editForm && (
              <>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>API Endpoint URL (HTTPS)</label>
                  <input
                    type="url"
                    value={editForm.apiBaseUrl}
                    onChange={(e) => setEditForm({ ...editForm, apiBaseUrl: e.target.value })}
                    style={inputStyle}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Palika / OrgUnit Code</label>
                    <input
                      type="text"
                      placeholder="उदा: NP-301-01"
                      value={editForm.orgUnitOrPalikaCode}
                      onChange={(e) => setEditForm({ ...editForm, orgUnitOrPalikaCode: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Sync Mode</label>
                    <select
                      value={editForm.syncMode}
                      onChange={(e) => setEditForm({ ...editForm, syncMode: e.target.value as any })}
                      style={inputStyle}
                    >
                      <option value="dual">Dual (API + Excel)</option>
                      <option value="excel_only">Excel मात्र</option>
                      <option value="api_only">API मात्र</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>Auth Type</label>
                    <select
                      value={editForm.authType}
                      onChange={(e) => setEditForm({ ...editForm, authType: e.target.value as any })}
                      style={inputStyle}
                    >
                      <option value="none">None</option>
                      <option value="bearer">Bearer Token</option>
                      <option value="api_key">X-API-Key</option>
                      <option value="basic">Basic Auth</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                      नयाँ API Token {selectedSystem?.connector.hasApiToken ? `(${selectedSystem.connector.apiTokenMasked})` : ''}
                    </label>
                    <input
                      type="password"
                      placeholder="परिवर्तन गर्न मात्र लेख्नुहोस्"
                      value={editForm.apiToken}
                      onChange={(e) => setEditForm({ ...editForm, apiToken: e.target.value })}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.55rem', marginTop: '0.3rem' }}>
                  <button
                    type="button"
                    disabled={saveConfigMutation.isPending}
                    onClick={() => saveConfigMutation.mutate({ code: selectedSystemCode, payload: editForm })}
                    style={{ flex: 1, padding: '0.55rem 1rem', borderRadius: '8px', border: 'none', backgroundColor: '#0F4C81', color: '#FFFFFF', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    सेटिङ सुरक्षित गर्नुहोस्
                  </button>
                  <button
                    type="button"
                    disabled={testConnMutation.isPending}
                    onClick={() => testConnMutation.mutate(selectedSystemCode)}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.55rem 0.9rem', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', color: '#0F172A', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    <Play size={14} /> जडान जाँच (Test)
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Sync Audit History */}
          <div style={{ ...cardStyle, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <History size={18} color="#059669" /> सिङ्क अडिट इतिहास (Sync Logs)
              </h2>
              <button
                type="button"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['gon-sync-logs'] })}
                style={{ background: 'none', border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.28rem 0.55rem', cursor: 'pointer', fontSize: '0.74rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <RefreshCw size={12} /> रिफ्रेस
              </button>
            </div>

            {!logsData?.items?.length ? (
              <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: '10px', color: '#64748B', fontSize: '0.82rem' }}>
                हालसम्म कुनै Excel/API सिङ्क इतिहास रेकर्ड भएको छैन।
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', maxHeight: '400px', overflowY: 'auto' }}>
                {logsData.items.map((log) => (
                  <div key={log.id} style={{ padding: '0.7rem 0.85rem', borderRadius: '10px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 800 }}>
                      <span style={{ color: '#0F4C81', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <ArrowRightLeft size={13} /> {log.systemCode.toUpperCase()} ({log.channel.toUpperCase()})
                      </span>
                      <span style={{ color: log.status === 'success' ? '#059669' : '#D97706' }}>{log.status}</span>
                    </div>
                    <div style={{ marginTop: '0.25rem', color: '#334155' }}>{log.summaryMessage}</div>
                    <div style={{ marginTop: '0.2rem', fontSize: '0.7rem', color: '#64748B' }}>
                      {log.fileName || '-'} • {log.executedByName || 'प्रयोगकर्ता'} • {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

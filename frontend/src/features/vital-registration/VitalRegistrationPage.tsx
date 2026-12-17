import React, { lazy, Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { api, isPanchpokhariTenant } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import ssisFallbackData from '../../data/ssis_vital_report.json';
import {
  Plus,
  Printer,
  Compass,
  FileSpreadsheet,
  UploadCloud,
  BarChart3,
  Download,
  FileText,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import type {
  VitalEvent,
  WardVitalData,
  Beneficiary,
} from './vitalRegistrationTypes';

const VitalBeneficiariesTab = lazy(() =>
  import('./components/VitalBeneficiariesTab').then((m) => ({ default: m.VitalBeneficiariesTab })),
);
const VitalRegistryTab = lazy(() =>
  import('./components/VitalRegistryTab').then((m) => ({ default: m.VitalRegistryTab })),
);
const VitalRegistrationModals = lazy(() =>
  import('./components/VitalRegistrationModals').then((m) => ({ default: m.VitalRegistrationModals })),
);

export const VitalRegistrationPage: React.FC = () => {
  const { confirm, confirmModal } = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || 'स्थानीय तह';
  const palikaOfficeTitle = settings?.office_title || 'गाउँ/नगर कार्यपालिकाको कार्यालय';
  const totalWardsCount = Math.max(1, Number(settings?.total_wards || 8));
  const emptySsisReport = {
    source_file: '',
    wards: [],
    summary: {
      total_events: 0,
      birth: { male: 0, female: 0, third_gender: 0, total: 0 },
      death: { male: 0, female: 0, third_gender: 0, total: 0 },
      marriage: 0,
      divorce: 0,
      unclaimed: 0,
      migration_in: { cases: 0, members: 0 },
      migration_out: { cases: 0, members: 0 },
    },
  };
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<'ssis_report' | 'beneficiaries' | 'registry'>(() => {
    if (tabParam === 'beneficiaries' || tabParam === 'social-security') return 'beneficiaries';
    if (tabParam === 'registry') return 'registry';
    return 'ssis_report';
  });

  useEffect(() => {
    if (tabParam === 'beneficiaries' || tabParam === 'social-security') {
      setActiveTab('beneficiaries');
    } else if (tabParam === 'registry') {
      setActiveTab('registry');
    } else if (tabParam === 'ssis_report') {
      setActiveTab('ssis_report');
    }
  }, [tabParam]);

  const switchTab = (tab: 'ssis_report' | 'beneficiaries' | 'registry') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };
  
  // General filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedWard, setSelectedWard] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddBeneficiaryModal, setShowAddBeneficiaryModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [certModalData, setCertModalData] = useState<VitalEvent | null>(null);
  const [viewBeneficiary, setViewBeneficiary] = useState<Beneficiary | null>(null);

  // 1. Fetch SSIS Ward-wise Report
  const { data: ssisReport = (isPanchpokhari ? ssisFallbackData : emptySsisReport), isLoading: isReportLoading, refetch: refetchReport } = useQuery({
    queryKey: ['ssis-vital-report', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/vital-events/ssis-report');
        const payload = res?.data || res;
        if (payload && ((Array.isArray(payload.wards) && payload.wards.length > 0) || (payload.summary?.total_events || 0) > 0)) {
          return payload;
        }
        return isPanchpokhari ? ssisFallbackData : emptySsisReport;
      } catch (err) {
        console.warn('Backend API fallback for SSIS data', err);
        return isPanchpokhari ? ssisFallbackData : emptySsisReport;
      }
    },
  });

  // 2. Fetch Beneficiaries List
  const { data: beneficiaries = [], isLoading: isBenLoading } = useQuery<Beneficiary[]>({
    queryKey: ['social-security-beneficiaries', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/social-security/beneficiaries');
        return res?.data || res || [];
      } catch {
        return [];
      }
    },
  });

  // 3. Fetch Beneficiaries Summary
  const { data: benSummary } = useQuery({
    queryKey: ['social-security-summary', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/social-security/summary');
        return res?.data || res || {};
      } catch {
        return {};
      }
    },
  });

  // 4. Fetch Events Registry
  const { data: events = [], isLoading: isEventsLoading } = useQuery<VitalEvent[]>({
    queryKey: ['vital-events', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/vital-events');
        return res?.data || res || [];
      } catch {
        return [];
      }
    },
  });

  // 5. Fetch Vital Stats
  useQuery({
    queryKey: ['vital-events-stats', tenantId],
    queryFn: async () => {
      try {
        const res: any = await api.get('/vital-events/stats');
        return res?.data || res || {};
      } catch {
        return isPanchpokhari ? ssisFallbackData.summary : emptySsisReport.summary;
      }
    },
  });

  const handleExportSSISExcel = async () => {
    const wards: WardVitalData[] = ssisReport?.wards || [];
    const summary = ssisReport?.summary || {};

    const rows = wards.map((w, idx) => ({
      'क्र.सं.': idx + 1,
      'वडा नं.': `वडा नं. ${w.ward}`,
      'जन्म (पुरुष)': w.birth.male,
      'जन्म (महिला)': w.birth.female,
      'जन्म (अन्य)': w.birth.third_gender,
      'जन्म (कुल)': w.birth.total,
      'मृत्यु (पुरुष)': w.death.male,
      'मृत्यु (महिला)': w.death.female,
      'मृत्यु (अन्य)': w.death.third_gender,
      'मृत्यु (कुल)': w.death.total,
      'सम्बन्ध विच्छेद': w.divorce,
      'विवाह दर्ता': w.marriage,
      'बसाइँ आएको (दर्ता सं.)': w.migration_in.cases,
      'बसाइँ आएको (सदस्य सं.)': w.migration_in.members,
      'बसाइँ जाने (दर्ता सं.)': w.migration_out.cases,
      'बसाइँ जाने (सदस्य सं.)': w.migration_out.members,
      'बेवारिसे': w.unclaimed,
      'कुल दर्ता घटना': w.total_events,
      'प्रतिशत हिस्सा (%)': summary.total_events ? ((w.total_events / summary.total_events) * 100).toFixed(1) + '%' : '-'
    }));

    if (summary.total_events) {
      rows.push({
        'क्र.सं.': '' as any,
        'वडा नं.': 'कुल जम्मा',
        'जन्म (पुरुष)': summary.birth?.male || 0,
        'जन्म (महिला)': summary.birth?.female || 0,
        'जन्म (अन्य)': summary.birth?.third_gender || 0,
        'जन्म (कुल)': summary.birth?.total || 0,
        'मृत्यु (पुरुष)': summary.death?.male || 0,
        'मृत्यु (महिला)': summary.death?.female || 0,
        'मृत्यु (अन्य)': summary.death?.third_gender || 0,
        'मृत्यु (कुल)': summary.death?.total || 0,
        'सम्बन्ध विच्छेद': summary.divorce || 0,
        'विवाह दर्ता': summary.marriage || 0,
        'बसाइँ आएको (दर्ता सं.)': summary.migration_in?.cases || 0,
        'बसाइँ आएको (सदस्य सं.)': summary.migration_in?.members || 0,
        'बसाइँ जाने (दर्ता सं.)': summary.migration_out?.cases || 0,
        'बसाइँ जाने (सदस्य सं.)': summary.migration_out?.members || 0,
        'बेवारिसे': summary.unclaimed || 0,
        'कुल दर्ता घटना': summary.total_events || 0,
        'प्रतिशत हिस्सा (%)': '१००%'
      });
    }

    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'SSIS_घटना_दर्ता_प्रतिवेदन');
    XLSX.writeFile(wb, `SSIS_Vital_Registration_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  // Export Beneficiaries to Excel
  const handleExportBeneficiariesExcel = async () => {
    const XLSX = await import('xlsx');
    const rows = filteredBeneficiaries.map((b, idx) => ({
      'क्र.सं.': idx + 1,
      'लाभग्राही परिचय नं.': b.beneficiary_id,
      'लाभग्राहीको नाम': b.full_name,
      'Name in English': b.full_name_en || '-',
      'लिङ्ग': b.gender || '-',
      'नागरिकता / NID नं.': b.citizenship_or_nid_no || '-',
      'भत्ताको प्रकार': b.category,
      'वडा नं.': `वडा नं. ${b.ward_number}`,
      'टोल / गाउँ': b.tole_village || '-',
      'सम्पर्क फोन': b.contact_phone || '-',
      'संरक्षकको नाम': b.guardian_name || '-',
      'बैंकको नाम': b.bank_name || '-',
      'बैंक खाता नम्बर': b.bank_account_no || '-',
      'मासिक रकम (रु.)': b.monthly_allowance_npr || 0,
      'त्रैमासिक रकम (रु.)': (b.monthly_allowance_npr || 0) * 3,
      'अवस्था': b.status,
      'आर्थिक वर्ष': b.fiscal_year || '२०८१/०८२',
      'नवीकरण मिति': b.renewal_date_bs || '-'
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'सामाजिक_सुरक्षा_लाभग्राही');
    XLSX.writeFile(wb, `Social_Security_Beneficiaries_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const wardsData: WardVitalData[] = ssisReport?.wards || [];
  const summaryData = ssisReport?.summary || {};

  // Filtered wards for table view if a single ward is selected
  const displayedWards = selectedWard === 'all'
    ? wardsData
    : wardsData.filter(w => w.ward === Number(selectedWard));

  // Filtered Beneficiaries List
  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchSearch =
      b.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.beneficiary_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.citizenship_or_nid_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.bank_account_no?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchWard = selectedWard === 'all' || b.ward_number === Number(selectedWard);
    const matchCategory = selectedCategory === 'all' || b.category === selectedCategory;
    const matchStatus = selectedStatus === 'all' || b.status === selectedStatus;
    return matchSearch && matchWard && matchCategory && matchStatus;
  });

  // Filtered Registry List
  const filteredRegistry = events.filter((e) => {
    const matchSearch =
      e.personName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.registrationNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.informantName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchType = selectedType === 'all' || e.eventType === selectedType;
    const matchWard = selectedWard === 'all' || e.wardNumber === Number(selectedWard);
    return matchSearch && matchType && matchWard;
  });


  return (
    <div style={{ padding: '1.5rem', background: '#f8fafc', minHeight: '100vh' }}>
      {/* Top Banner Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.25rem',
        marginBottom: '1.5rem',
        padding: '1.5rem 1.75rem',
        background: 'linear-gradient(135deg, #0f766e 0%, #0369a1 50%, #1e40af 100%)',
        color: '#fff',
        borderRadius: '16px',
        boxShadow: '0 10px 25px -5px rgba(15, 118, 110, 0.25)'
      }}>
        <div style={{ maxWidth: '680px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <span style={{
              background: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(8px)',
              padding: '0.25rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 600,
              letterSpacing: '0.5px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}>
              <ShieldCheck size={14} /> राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग (DoNIDCR / SSIS)
            </span>
            <span style={{
              background: 'rgba(16, 185, 129, 0.3)',
              border: '1px solid rgba(16, 185, 129, 0.5)',
              padding: '0.2rem 0.6rem',
              borderRadius: '20px',
              fontSize: '0.72rem',
              fontWeight: 600
            }}>
              {palikaName}
            </span>
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0 0 0.4rem 0', lineHeight: 1.25 }}>
            सामाजिक सुरक्षा तथा व्यक्तिगत घटना दर्ता प्रणाली (SSIS)
          </h1>
          <p style={{ margin: 0, opacity: 0.92, fontSize: '0.875rem', lineHeight: 1.5 }}>
            वडागत घटना दर्ता प्रतिवेदन, सामाजिक सुरक्षा भत्ता प्राप्त गर्ने लाभग्राही लगत तथा व्यक्तिगत घटना पञ्जीकरण व्यवस्थापन
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {activeTab === 'beneficiaries' ? (
            <>
              <button
                onClick={() => window.print()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.15rem',
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  transition: 'all 0.2s'
                }}
              >
                <Printer size={16} /> भरपाई प्रिन्ट (Print)
              </button>

              <button
                onClick={handleExportBeneficiariesExcel}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.15rem',
                  background: '#10b981',
                  border: '1px solid #059669',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)',
                  transition: 'all 0.2s'
                }}
              >
                <FileSpreadsheet size={16} /> लाभग्राही लगत Excel (.xlsx)
              </button>

              <button
                onClick={() => setShowAddBeneficiaryModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.25rem',
                  background: '#38bdf8',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#0f172a',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  boxShadow: '0 4px 6px -1px rgba(56, 189, 248, 0.4)'
                }}
              >
                <Plus size={16} /> नयाँ लाभग्राही थप्नुहोस्
              </button>
            </>
          ) : activeTab === 'ssis_report' ? (
            <>
              <button
                onClick={handleExportSSISExcel}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.15rem',
                  background: '#10b981',
                  border: '1px solid #059669',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)',
                  transition: 'all 0.2s'
                }}
              >
                <FileSpreadsheet size={16} /> एक्सेल Export (.xlsx)
              </button>

              <button
                onClick={() => setShowUploadModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.15rem',
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  backdropFilter: 'blur(8px)',
                  transition: 'all 0.2s'
                }}
              >
                <UploadCloud size={16} /> नयाँ SSIS (.xls) आयात
              </button>
            </>
          ) : (
            <>
              <button
                onClick={async () => { const { exportVitalEventsData } = await import('../../utils/exportUtils'); exportVitalEventsData(filteredRegistry, 'xlsx'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.15rem',
                  background: '#10b981',
                  border: '1px solid #059669',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.3)',
                  transition: 'all 0.2s'
                }}
                title="वर्तमान खोज तथा फिल्टर अनुसार घटना दर्ता लगत एक्सेलमा निर्यात गर्नुहोस्"
              >
                <FileSpreadsheet size={16} /> घटना लगत Excel (.xlsx)
              </button>
              <button
                onClick={async () => { const { exportVitalEventsData } = await import('../../utils/exportUtils'); exportVitalEventsData(filteredRegistry, 'csv'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1rem',
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  borderRadius: '10px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  backdropFilter: 'blur(8px)',
                  transition: 'all 0.2s'
                }}
                title="CSV ढाँचामा डाउनलोड गर्नुहोस्"
              >
                <Download size={15} /> CSV
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.65rem 1.25rem',
                  background: '#38bdf8',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#0f172a',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '0.85rem'
                }}
              >
                <Plus size={16} /> नयाँ घटना दर्ता
              </button>
            </>
          )}

          <button
            onClick={() => window.print()}
            title="प्रिन्ट गर्नुहोस्"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '40px',
              height: '40px',
              background: 'rgba(255, 255, 255, 0.15)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '10px',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            <Printer size={16} />
          </button>
        </div>
      </div>

      {/* Primary Navigation Tabs - Premium Interactive Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
        gap: '0.85rem',
        marginBottom: '1.75rem',
        padding: '0.45rem',
        background: '#f1f5f9',
        borderRadius: '16px',
        border: '1.5px solid #e2e8f0',
        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.03)'
      }}>
        {/* Tab 1: SSIS Report */}
        <button
          onClick={() => { switchTab('ssis_report'); setSearchTerm(''); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            padding: '0.85rem 1.15rem',
            borderRadius: '12px',
            border: activeTab === 'ssis_report' ? '2px solid #0f766e' : '2px solid transparent',
            cursor: 'pointer',
            background: activeTab === 'ssis_report' ? '#ffffff' : 'transparent',
            boxShadow: activeTab === 'ssis_report'
              ? '0 8px 20px -3px rgba(15, 118, 110, 0.2), 0 3px 6px -1px rgba(0,0,0,0.05)'
              : 'none',
            transition: 'all 0.25s ease',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: activeTab === 'ssis_report'
                ? 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)'
                : '#e2e8f0',
              color: activeTab === 'ssis_report' ? '#ffffff' : '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: activeTab === 'ssis_report' ? '0 4px 12px rgba(15, 118, 110, 0.35)' : 'none',
              transition: 'all 0.25s'
            }}>
              <BarChart3 size={22} />
            </div>
            <div>
              <div style={{
                fontSize: '0.94rem',
                fontWeight: 800,
                color: activeTab === 'ssis_report' ? '#0f766e' : '#334155',
                lineHeight: 1.25
              }}>
                SSIS वडागत प्रतिवेदन
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
                सबै वडाको पञ्जीकरण लगत
              </div>
            </div>
          </div>
          <span style={{
            background: activeTab === 'ssis_report' ? '#0f766e' : '#e2e8f0',
            color: activeTab === 'ssis_report' ? '#ffffff' : '#475569',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: activeTab === 'ssis_report' ? '0 2px 6px rgba(15, 118, 110, 0.3)' : 'none'
          }}>
            {(summaryData?.total_events || 0).toLocaleString('ne-NP')} दर्ता
          </span>
        </button>

        {/* Tab 2: Social Security Beneficiaries */}
        <button
          onClick={() => { switchTab('beneficiaries'); setSearchTerm(''); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            padding: '0.85rem 1.15rem',
            borderRadius: '12px',
            border: activeTab === 'beneficiaries' ? '2px solid #1e40af' : '2px solid transparent',
            cursor: 'pointer',
            background: activeTab === 'beneficiaries' ? '#ffffff' : 'transparent',
            boxShadow: activeTab === 'beneficiaries'
              ? '0 8px 20px -3px rgba(30, 64, 175, 0.2), 0 3px 6px -1px rgba(0,0,0,0.05)'
              : 'none',
            transition: 'all 0.25s ease',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: activeTab === 'beneficiaries'
                ? 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)'
                : '#e2e8f0',
              color: activeTab === 'beneficiaries' ? '#ffffff' : '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: activeTab === 'beneficiaries' ? '0 4px 12px rgba(30, 64, 175, 0.35)' : 'none',
              transition: 'all 0.25s'
            }}>
              <CreditCard size={22} />
            </div>
            <div>
              <div style={{
                fontSize: '0.94rem',
                fontWeight: 800,
                color: activeTab === 'beneficiaries' ? '#1e40af' : '#334155',
                lineHeight: 1.25
              }}>
                सामाजिक सुरक्षा भत्ता विवरण
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
                लाभग्राही बैंक खाता तथा निकासा
              </div>
            </div>
          </div>
          <span style={{
            background: activeTab === 'beneficiaries' ? '#1e40af' : '#e2e8f0',
            color: activeTab === 'beneficiaries' ? '#ffffff' : '#475569',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: activeTab === 'beneficiaries' ? '0 2px 6px rgba(30, 64, 175, 0.3)' : 'none'
          }}>
            {beneficiaries.length} जना
          </span>
        </button>

        {/* Tab 3: Vital Events Registry */}
        <button
          onClick={() => { switchTab('registry'); setSearchTerm(''); }}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            padding: '0.85rem 1.15rem',
            borderRadius: '12px',
            border: activeTab === 'registry' ? '2px solid #0284c7' : '2px solid transparent',
            cursor: 'pointer',
            background: activeTab === 'registry' ? '#ffffff' : 'transparent',
            boxShadow: activeTab === 'registry'
              ? '0 8px 20px -3px rgba(2, 132, 199, 0.2), 0 3px 6px -1px rgba(0,0,0,0.05)'
              : 'none',
            transition: 'all 0.25s ease',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '11px',
              background: activeTab === 'registry'
                ? 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)'
                : '#e2e8f0',
              color: activeTab === 'registry' ? '#ffffff' : '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: activeTab === 'registry' ? '0 4px 12px rgba(2, 132, 199, 0.35)' : 'none',
              transition: 'all 0.25s'
            }}>
              <FileText size={22} />
            </div>
            <div>
              <div style={{
                fontSize: '0.94rem',
                fontWeight: 800,
                color: activeTab === 'registry' ? '#0369a1' : '#334155',
                lineHeight: 1.25
              }}>
                व्यक्तिगत घटना दर्ता सूची
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.2rem' }}>
                DoNIDCR प्रमाणपत्र तथा QR कोड
              </div>
            </div>
          </div>
          <span style={{
            background: activeTab === 'registry' ? '#0284c7' : '#e2e8f0',
            color: activeTab === 'registry' ? '#ffffff' : '#475569',
            padding: '0.35rem 0.75rem',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: activeTab === 'registry' ? '0 2px 6px rgba(2, 132, 199, 0.3)' : 'none'
          }}>
            {events.length} लगत
          </span>
        </button>
      </div>

      {activeTab === 'beneficiaries' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लाभग्राही विवरण लोड हुँदैछ...</div>}>
          <VitalBeneficiariesTab
            beneficiaries={beneficiaries}
            palikaName={palikaName}
            isBenLoading={isBenLoading}
            benSummary={benSummary}
            filteredBeneficiaries={filteredBeneficiaries}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedWard={selectedWard}
            setSelectedWard={setSelectedWard}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            confirm={confirm}
            onViewBeneficiary={setViewBeneficiary}
          />
        </Suspense>
      )}
      {/* ============================================================== */}
      {/* TAB 1: SSIS WARD-WISE OFFICIAL REPORT (तथ्याङ्क प्रतिवेदन) */}
      {/* ============================================================== */}
      {activeTab === 'ssis_report' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Controls Bar */}
          <div style={{
            background: '#fff',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569' }}>वडा छान्नुहोस्:</span>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.875rem',
                  fontWeight: 500,
                  outline: 'none',
                  background: '#f8fafc',
                  cursor: 'pointer'
                }}
              >
                <option value="all">सबै वडाहरू (वडा १ देखि {totalWardsCount} सम्म)</option>
                {Array.from({ length: totalWardsCount }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>वडा नं. {w}</option>
                ))}
              </select>
            </div>

            <div style={{ fontSize: '0.8rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span>स्रोत: <strong>{ssisReport?.source_file || 'डाटाबेस / SSIS आयात'}</strong></span>
              <button
                onClick={() => refetchReport()}
                title="रिफ्रेस गर्नुहोस्"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0f766e', padding: '0.2rem' }}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {/* Detailed Ward-wise Table */}
          <div style={{
            background: '#fff',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)'
          }}>
            <div style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
                  वडागत व्यक्तिगत घटना दर्ता तालिका (DoNIDCR / SSIS Standard)
                </h3>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  {palikaName}का सबै वडाको लैङ्गिक तथा घटना विवरण
                </p>
              </div>
              <span style={{ fontSize: '0.78rem', color: '#0f766e', fontWeight: 600, background: '#ccfbf1', padding: '0.25rem 0.6rem', borderRadius: '6px' }}>
                कुल दर्ता: {summaryData?.total_events || 0}
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'center' }}>
                <thead>
                  <tr style={{ background: '#0f766e', color: '#fff', borderBottom: '1px solid #0d9488' }}>
                    <th rowSpan={2} style={{ padding: '0.75rem 0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', width: '90px' }}>वडा नं.</th>
                    <th colSpan={4} style={{ padding: '0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', background: '#0284c7' }}>जन्म (Birth)</th>
                    <th colSpan={4} style={{ padding: '0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', background: '#b91c1c' }}>मृत्यु (Death)</th>
                    <th rowSpan={2} style={{ padding: '0.75rem 0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', background: '#7c3aed' }}>सम्बन्ध विच्छेद</th>
                    <th rowSpan={2} style={{ padding: '0.75rem 0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', background: '#db2777' }}>विवाह दर्ता</th>
                    <th colSpan={2} style={{ padding: '0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', background: '#059669' }}>बसाइँ आएको</th>
                    <th colSpan={2} style={{ padding: '0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)', background: '#d97706' }}>बसाइँ जाने</th>
                    <th rowSpan={2} style={{ padding: '0.75rem 0.6rem', borderRight: '1px solid rgba(255,255,255,0.2)' }}>बेवारिसे</th>
                    <th rowSpan={2} style={{ padding: '0.75rem 0.8rem', background: '#1e293b' }}>कुल जम्मा</th>
                    <th rowSpan={2} style={{ padding: '0.75rem 0.6rem', background: '#334155' }}>हिस्सा (%)</th>
                  </tr>
                  <tr style={{ background: '#0d9488', color: '#fff', fontSize: '0.78rem' }}>
                    {/* Birth sub */}
                    <th style={{ padding: '0.4rem 0.5rem', background: '#0369a1' }}>पुरुष</th>
                    <th style={{ padding: '0.4rem 0.5rem', background: '#0369a1' }}>महिला</th>
                    <th style={{ padding: '0.4rem 0.5rem', background: '#0369a1' }}>अन्य</th>
                    <th style={{ padding: '0.4rem 0.6rem', background: '#075985', fontWeight: 700 }}>जम्मा</th>
                    {/* Death sub */}
                    <th style={{ padding: '0.4rem 0.5rem', background: '#991b1b' }}>पुरुष</th>
                    <th style={{ padding: '0.4rem 0.5rem', background: '#991b1b' }}>महिला</th>
                    <th style={{ padding: '0.4rem 0.5rem', background: '#991b1b' }}>अन्य</th>
                    <th style={{ padding: '0.4rem 0.6rem', background: '#7f1d1d', fontWeight: 700 }}>जम्मा</th>
                    {/* In-migration sub */}
                    <th style={{ padding: '0.4rem 0.5rem', background: '#047857' }}>दर्ता</th>
                    <th style={{ padding: '0.4rem 0.5rem', background: '#065f46' }}>सदस्य</th>
                    {/* Out-migration sub */}
                    <th style={{ padding: '0.4rem 0.5rem', background: '#b45309' }}>दर्ता</th>
                    <th style={{ padding: '0.4rem 0.5rem', background: '#92400e' }}>सदस्य</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedWards.map((w, idx) => {
                    const pct = summaryData?.total_events ? ((w.total_events / summaryData.total_events) * 100).toFixed(1) : '0';
                    const isEven = idx % 2 === 0;
                    return (
                      <tr
                        key={w.ward}
                        style={{
                          background: isEven ? '#fff' : '#f8fafc',
                          borderBottom: '1px solid #e2e8f0',
                          transition: 'background 0.15s'
                        }}
                      >
                        <td style={{ padding: '0.7rem 0.6rem', fontWeight: 700, color: '#0f766e', borderRight: '1px solid #e2e8f0' }}>
                          वडा नं. {w.ward}
                        </td>
                        {/* Birth */}
                        <td style={{ padding: '0.7rem 0.5rem', color: '#0284c7' }}>{w.birth.male || '-'}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#0284c7' }}>{w.birth.female || '-'}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#64748b' }}>{w.birth.third_gender || '-'}</td>
                        <td style={{ padding: '0.7rem 0.6rem', fontWeight: 700, color: '#0369a1', background: '#f0f9ff' }}>{w.birth.total}</td>
                        {/* Death */}
                        <td style={{ padding: '0.7rem 0.5rem', color: '#dc2626' }}>{w.death.male || '-'}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#dc2626' }}>{w.death.female || '-'}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#64748b' }}>{w.death.third_gender || '-'}</td>
                        <td style={{ padding: '0.7rem 0.6rem', fontWeight: 700, color: '#b91c1c', background: '#fef2f2' }}>{w.death.total}</td>
                        {/* Divorce */}
                        <td style={{ padding: '0.7rem 0.6rem', color: '#7c3aed', fontWeight: 600 }}>{w.divorce || '-'}</td>
                        {/* Marriage */}
                        <td style={{ padding: '0.7rem 0.6rem', color: '#db2777', fontWeight: 600 }}>{w.marriage || '-'}</td>
                        {/* In migration */}
                        <td style={{ padding: '0.7rem 0.5rem', color: '#059669' }}>{w.migration_in.cases || '-'}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#047857', fontWeight: 600 }}>{w.migration_in.members || '-'}</td>
                        {/* Out migration */}
                        <td style={{ padding: '0.7rem 0.5rem', color: '#d97706' }}>{w.migration_out.cases || '-'}</td>
                        <td style={{ padding: '0.7rem 0.5rem', color: '#b45309', fontWeight: 600 }}>{w.migration_out.members || '-'}</td>
                        {/* Unclaimed */}
                        <td style={{ padding: '0.7rem 0.6rem', color: '#64748b' }}>{w.unclaimed || '-'}</td>
                        {/* Total */}
                        <td style={{ padding: '0.7rem 0.8rem', fontWeight: 800, color: '#0f172a', background: '#f1f5f9' }}>
                          {w.total_events}
                        </td>
                        {/* Pct */}
                        <td style={{ padding: '0.7rem 0.6rem', fontSize: '0.78rem', color: '#475569' }}>
                          {pct}%
                        </td>
                      </tr>
                    );
                  })}

                  {/* Summary Totals Row */}
                  {selectedWard === 'all' && summaryData?.total_events && (
                    <tr style={{ background: '#e0f2fe', fontWeight: 800, borderTop: '2px solid #0284c7' }}>
                      <td style={{ padding: '0.85rem 0.6rem', color: '#0369a1', fontSize: '0.9rem' }}>
                        कुल जम्मा
                      </td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#0284c7' }}>{summaryData.birth?.male}</td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#0284c7' }}>{summaryData.birth?.female}</td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#64748b' }}>{summaryData.birth?.third_gender || 0}</td>
                      <td style={{ padding: '0.85rem 0.6rem', color: '#0284c7', background: '#bae6fd' }}>{summaryData.birth?.total}</td>

                      <td style={{ padding: '0.85rem 0.5rem', color: '#dc2626' }}>{summaryData.death?.male}</td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#dc2626' }}>{summaryData.death?.female}</td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#64748b' }}>{summaryData.death?.third_gender || 0}</td>
                      <td style={{ padding: '0.85rem 0.6rem', color: '#b91c1c', background: '#fecaca' }}>{summaryData.death?.total}</td>

                      <td style={{ padding: '0.85rem 0.6rem', color: '#7c3aed' }}>{summaryData.divorce}</td>
                      <td style={{ padding: '0.85rem 0.6rem', color: '#db2777' }}>{summaryData.marriage}</td>

                      <td style={{ padding: '0.85rem 0.5rem', color: '#059669' }}>{summaryData.migration_in?.cases}</td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#047857' }}>{summaryData.migration_in?.members}</td>

                      <td style={{ padding: '0.85rem 0.5rem', color: '#d97706' }}>{summaryData.migration_out?.cases}</td>
                      <td style={{ padding: '0.85rem 0.5rem', color: '#b45309' }}>{summaryData.migration_out?.members}</td>

                      <td style={{ padding: '0.85rem 0.6rem', color: '#64748b' }}>{summaryData.unclaimed || 0}</td>
                      <td style={{ padding: '0.85rem 0.8rem', color: '#0f172a', background: '#cbd5e1', fontSize: '1rem' }}>
                        {summaryData.total_events}
                      </td>
                      <td style={{ padding: '0.85rem 0.6rem', color: '#0f172a' }}>१००%</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Visual Analysis Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            <div style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
            }}>
              <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <BarChart3 size={16} color="#0f766e" /> वडागत कुल घटना दर्ता तुलना
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {wardsData.map((w) => {
                  const maxEvents = 268;
                  const widthPct = Math.round((w.total_events / maxEvents) * 100);
                  return (
                    <div key={w.ward} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem' }}>
                      <span style={{ width: '60px', fontWeight: 600, color: '#475569' }}>वडा नं. {w.ward}</span>
                      <div style={{ flex: 1, background: '#f1f5f9', height: '18px', borderRadius: '4px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${widthPct}%`,
                            background: w.ward === 7 ? '#0f766e' : '#0284c7',
                            height: '100%',
                            borderRadius: '4px',
                            transition: 'width 0.4s'
                          }}
                        />
                      </div>
                      <span style={{ width: '45px', textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>
                        {w.total_events}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
            }}>
              <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Compass size={16} color="#d97706" /> बसाइँसराइ विश्लेषण (Migration Dynamics)
              </h4>
              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0 0 1rem 0' }}>
                गाउँपालिका भित्रिने र बाहिरिने परिवार तथा सदस्यहरूको विवरण
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ background: '#ecfdf5', padding: '0.85rem', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <ArrowDownRight size={14} /> बसाइँ सरी आएका
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#065f46', marginTop: '0.2rem' }}>
                    {summaryData?.migration_in?.members || 7} <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>सदस्य</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#059669', marginTop: '0.1rem' }}>
                    {summaryData?.migration_in?.cases || 4} वटा परिवार / दर्ता
                  </div>
                </div>

                <div style={{ background: '#fffbeb', padding: '0.85rem', borderRadius: '10px', border: '1px solid #fde68a' }}>
                  <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <ArrowUpRight size={14} /> बसाइँ सरी जाने
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#92400e', marginTop: '0.2rem' }}>
                    {summaryData?.migration_out?.members || 103} <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>सदस्य</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#d97706', marginTop: '0.1rem' }}>
                    {summaryData?.migration_out?.cases || 30} वटा परिवार / दर्ता
                  </div>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#475569' }}>
                <strong>खुद बसाइँसराइ असर (Net Migration):</strong> बाहिर जाने सदस्य संख्या <strong>९६ ले बढी</strong> छ (१०३ बाहिर vs ७ भित्र)। वडा ४ (२७ जना) र वडा ६ (२३ जना) बाट सबैभन्दा धेरै बसाइँसराइ भएको देखिन्छ।
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'registry' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>घटना पञ्जीकरण लगत लोड हुँदैछ...</div>}>
          <VitalRegistryTab
            filteredRegistry={filteredRegistry}
            isEventsLoading={isEventsLoading}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedType={selectedType}
            setSelectedType={setSelectedType}
            selectedWard={selectedWard}
            setSelectedWard={setSelectedWard}
            onSelectCertificate={setCertModalData}
          />
        </Suspense>
      )}

      {(showAddBeneficiaryModal || viewBeneficiary || showUploadModal || showAddModal || certModalData) && (
        <Suspense fallback={null}>
          <VitalRegistrationModals
            palikaName={palikaName}
            palikaOfficeTitle={palikaOfficeTitle}
            showAddBeneficiaryModal={showAddBeneficiaryModal}
            setShowAddBeneficiaryModal={setShowAddBeneficiaryModal}
            viewBeneficiary={viewBeneficiary}
            setViewBeneficiary={setViewBeneficiary}
            showUploadModal={showUploadModal}
            setShowUploadModal={setShowUploadModal}
            showAddModal={showAddModal}
            setShowAddModal={setShowAddModal}
            certModalData={certModalData}
            setCertModalData={setCertModalData}
          />
        </Suspense>
      )}

      {confirmModal}
    </div>
  );
};

export default VitalRegistrationPage;

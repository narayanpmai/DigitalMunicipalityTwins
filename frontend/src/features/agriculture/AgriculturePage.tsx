import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Sprout,
  Milk,
  Coins,
  Warehouse,
  Search,
  Plus,
  Download,
  FileSpreadsheet,
  Volume2,
  Square,
  Loader2,
  Map,
  ClipboardList,
  Store,
  ShieldAlert,
} from 'lucide-react';
import { sectoralApi } from '../../api/sectoral';
import { agricultureApi } from '../../api/agriculture';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { useTenantWards } from '../../hooks/useTenantWards';
import { useLetterheadConfig } from '../../components/common/CentralLetterhead';
import { toNepaliDigits } from '../../utils/nepaliCalendar';
import { AgriMaterialRequisitionTab } from './components/AgriMaterialRequisitionTab';
import './agriculture-pro.css';

const CropModal = lazy(() =>
  import('./components/CropModal').then((m) => ({ default: m.CropModal })),
);
const AgricultureExcelImportModal = lazy(() =>
  import('./components/AgricultureExcelImportModal').then((m) => ({ default: m.AgricultureExcelImportModal })),
);
const FertilizerQuotaTab = lazy(() =>
  import('./components/FertilizerQuotaTab').then((m) => ({ default: m.FertilizerQuotaTab })),
);
const SubsidyManagementTab = lazy(() =>
  import('./components/SubsidyManagementTab').then((m) => ({ default: m.SubsidyManagementTab })),
);

export const AgriculturePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { tenantId } = useTenant();
  const { activeFiscalYear } = useFiscalYear();
  const { wardNumbers, wardRangeLabelNp } = useTenantWards();
  const lh = useLetterheadConfig();

  const [activeTab, setActiveTab] = useState<
    'requisitions' | 'crops' | 'livestock' | 'fertilizer' | 'subsidies'
  >('requisitions');
  const [selectedWard, setSelectedWard] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);

  // Live Requisition Summary KPIs
  const { data: reqData } = useQuery({
    queryKey: ['agri-requisitions-kpis'],
    queryFn: () => agricultureApi.getRequisitions(),
  });

  // Live Farmers & Agriculture KPIs
  const { data: farmerSummary } = useQuery({
    queryKey: ['farmer-summary-kpis'],
    queryFn: () => agricultureApi.getFarmerSummary(),
  });

  // Fertilizer Summary KPIs
  const { data: fertSummary } = useQuery({
    queryKey: ['fertilizer-summary-kpis'],
    queryFn: () => agricultureApi.getFertilizerSummary(),
  });

  // Audio and TTS States
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  const stopAudio = () => {
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
    }
  };

  const { data: crops = [] } = useQuery({
    queryKey: ['agriculture-crops', selectedWard],
    queryFn: () => sectoralApi.getAgricultureRecords(selectedWard),
  });

  const { data: livestock = [] } = useQuery({
    queryKey: ['livestock-data'],
    queryFn: () => sectoralApi.getLivestockRecords(),
  });

  const handlePlayAudio = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    try {
      setIsGeneratingAudio(true);
      const reqTotal = reqData?.summary?.totalRequests ?? 0;
      const summaryText = `नमस्कार! ${lh.palikaName}, कृषि विकास तथा पशु सेवा शाखामा स्वागत छ। आर्थिक वर्ष ${activeFiscalYear} मा कुल ${crops.length} बाली अभिलेख, ${livestock.length} पशुपन्छी विवरण र ${reqTotal} सामग्री तथा पशु औषधि माग अभिलेख दर्ता भएका छन्। धन्यवाद!`;

      const blob = await agricultureApi.generateSpeech(summaryText);
      const url = URL.createObjectURL(blob);
      const newAudio = new Audio(url);
      newAudio.onended = () => setIsPlaying(false);
      setAudio(newAudio);
      newAudio.play();
      setIsPlaying(true);
    } catch (error) {
      console.error('TTS Error:', error);
      toast.error('अडियो बुलेटिन तयार गर्न समस्या भयो।');
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const createCropMutation = useMutation({
    mutationFn: (data: any) => sectoralApi.createAgricultureRecord(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agriculture-crops'] });
      setIsCropModalOpen(false);
    },
  });

  const filteredCrops = useMemo(
    () =>
      crops.filter((c) => {
        if (!searchTerm) return true;
        return c.cropName.toLowerCase().includes(searchTerm.toLowerCase());
      }),
    [crops, searchTerm]
  );

  const filteredLivestock = useMemo(
    () =>
      livestock.filter((l) => {
        if (!searchTerm) return true;
        return l.animalNameNepali.toLowerCase().includes(searchTerm.toLowerCase());
      }),
    [livestock, searchTerm]
  );

  const livestockStats = useMemo(() => {
    const totalAnimals = livestock.reduce((acc, l) => acc + Number(l.count || 0), 0);
    const dailyMilk = livestock.reduce((acc, l) => acc + Number(l.milkProductionLitersPerDay || 0), 0);
    return { totalAnimals, dailyMilk };
  }, [livestock]);

  const handleExportCrops = () => {
    const headers = ['बालीको नाम,वडा नं,वर्ग (Category),खेती क्षेत्रफल (हेक्टर),वार्षिक उत्पादन (मे.टन),उत्पादकत्व (टन/हेक्टर),कृषक परिवार'];
    const rows = filteredCrops.map((c) =>
      `"${c.cropName}","${c.wardNo}","${c.category}","${c.cultivatedAreaHectares}","${c.annualProductionMetricTons}","${c.yieldPerHectare}","${c.farmerHouseholds}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${tenantId || 'municipality'}_agriculture_w${selectedWard || 'all'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const reqSummary = reqData?.summary;
  const totalLandRopani = Number(farmerSummary?.totalLandRopani || 0);
  const totalFertTons = Number(fertSummary?.totalDistributedMetricTons || 0);
  const totalCombinedSubsidyNpr =
    Number(farmerSummary?.totalSubsidiesDisbursedNPR || 0) +
    Number(fertSummary?.totalSubsidyDisbursedNpr || 0) +
    Number(reqSummary?.totalSubsidyNpr || 0);

  return (
    <div className="agri-gov-shell">
      {/* OFFICIAL GOVERNMENT OF NEPAL HEADER BANNER */}
      <div className="agri-gov-header">
        <div className="agri-gov-crimson-bar" />
        <div className="agri-gov-header-body">
          <div className="agri-gov-brand-row">
            <img
              src={lh.emblemUrl || '/emblem-of-nepal.png'}
              alt="नेपाल सरकारको निशान छाप"
              className="agri-gov-emblem"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div>
              <div className="agri-gov-meta-line">
                <span style={{ color: '#DC143C' }}>{lh.provinceCountry || 'नेपाल सरकार'}</span>
                <span style={{ color: '#cbd5e1' }}>•</span>
                <span style={{ color: '#003893' }}>{lh.palikaName}</span>
                <span className="agri-gov-chip">आ.व. {activeFiscalYear}</span>
                <span className="agri-gov-chip agri-gov-chip-blue">वडा {wardRangeLabelNp}</span>
              </div>
              <h1 className="agri-gov-title">कृषि विकास तथा पशु सेवा शाखा व्यवस्थापन पोर्टल</h1>
              <p className="agri-gov-subtitle">
                कृषि सामग्री एवं पशु औषधि माग/वितरण, बाली तथा पशुपालन अभिलेख, अनुदानित मलखाद कोटा र अनुदान व्यवस्थापन प्रणाली
              </p>
            </div>
          </div>

          <div className="agri-gov-actions">
            <button
              type="button"
              onClick={handlePlayAudio}
              disabled={isGeneratingAudio}
              className={`agri-gov-btn ${isPlaying ? 'agri-gov-btn-crimson' : ''}`}
            >
              {isGeneratingAudio ? (
                <Loader2 size={14} className="dt-spin" />
              ) : isPlaying ? (
                <Square size={14} fill="currentColor" />
              ) : (
                <Volume2 size={14} style={{ color: '#003893' }} />
              )}
              <span>{isGeneratingAudio ? 'बन्दैछ...' : isPlaying ? 'रोक्नुहोस्' : 'अडियो सारांश'}</span>
            </button>

            <Link to="/gis-map?filter=agriculture" className="agri-gov-btn">
              <Map size={14} style={{ color: '#059669' }} /> <span>जीआईएस नक्सा</span>
            </Link>

            <Link to="/app/agri-market" className="agri-gov-btn">
              <Store size={14} style={{ color: '#003893' }} /> <span>बजार भाउ</span>
            </Link>

            <Link to="/app/agri-advisory" className="agri-gov-btn">
              <ShieldAlert size={14} style={{ color: '#d97706' }} /> <span>कृषि-मौसम सल्लाह</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsExcelModalOpen(true)}
              className="agri-gov-btn"
            >
              <FileSpreadsheet size={14} style={{ color: '#059669' }} /> <span>एक्सेल आयात</span>
            </button>
          </div>
        </div>
      </div>

      {/* OFFICIAL 4-KPI STRIP */}
      <div className="agri-gov-kpi-grid">
        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#003893' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">सामग्री / पशु औषधि माग</div>
              <div className="agri-gov-kpi-val" style={{ color: '#003893' }}>
                {toNepaliDigits(reqSummary?.totalRequests ?? 0)} <span className="agri-gov-kpi-unit">निवेदन</span>
              </div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#eff6ff', color: '#003893' }}>
              <ClipboardList size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            <span className="agri-gov-chip agri-gov-chip-green">वितरित: {toNepaliDigits(reqSummary?.distributedCount ?? 0)}</span>
            <span>प्रतिक्षारत: {toNepaliDigits(reqSummary?.pendingCount ?? 0)}</span>
          </div>
        </div>

        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#059669' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">कृषियोग्य जमिन र बाली</div>
              <div className="agri-gov-kpi-val" style={{ color: '#065f46' }}>
                {toNepaliDigits(totalLandRopani)} <span className="agri-gov-kpi-unit">रोपनी</span>
              </div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
              <Sprout size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            <span className="agri-gov-chip agri-gov-chip-green">{toNepaliDigits(crops.length)} बाली अभिलेख</span>
            <span>वडा {wardRangeLabelNp}</span>
          </div>
        </div>

        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#DC143C' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">पशुपालन तथा दुग्ध अभिलेख</div>
              <div className="agri-gov-kpi-val" style={{ color: '#0f172a' }}>
                {toNepaliDigits(livestockStats.totalAnimals.toLocaleString())} <span className="agri-gov-kpi-unit">संख्या</span>
              </div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#fef2f2', color: '#DC143C' }}>
              <Milk size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            <span className="agri-gov-chip">{toNepaliDigits(livestock.length)} प्रजाति</span>
            <span>दैनिक दुग्ध: {toNepaliDigits(livestockStats.dailyMilk.toLocaleString())} लि.</span>
          </div>
        </div>

        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#d97706' }}>
          <div className="agri-gov-kpi-top">
            <div>
              <div className="agri-gov-kpi-label">एकीकृत अनुदान र मलखाद</div>
              <div className="agri-gov-kpi-val" style={{ color: '#b45309' }}>
                रु. {toNepaliDigits(Math.round(totalCombinedSubsidyNpr).toLocaleString())}
              </div>
            </div>
            <div className="agri-gov-kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <Coins size={20} />
            </div>
          </div>
          <div className="agri-gov-kpi-foot">
            <span className="agri-gov-chip agri-gov-chip-amber">मल वितरण: {toNepaliDigits(totalFertTons)} मे.टन</span>
            <span>अनुदान अभिलेख</span>
          </div>
        </div>
      </div>

      {/* RECRUITMENT-STYLE CARD TAB GRID */}
      <div className="agri-rec-tabs-grid cols-5">
        {[
          {
            id: 'requisitions',
            title: 'सामग्री / औषधि माग र वितरण',
            subtitle: 'कृषि र पशु सेवा म.ले.प. फारम',
            badge: `${toNepaliDigits(reqSummary?.totalRequests ?? 0)} माग`,
            icon: <ClipboardList size={20} />,
            iconBg: '#eff6ff',
            iconColor: '#003893',
          },
          {
            id: 'crops',
            title: 'बाली तथा फलफूल',
            subtitle: 'उत्पादन, क्षेत्रफल र वडागत रेकर्ड',
            badge: `${toNepaliDigits(crops.length)} बाली`,
            icon: <Sprout size={20} />,
            iconBg: '#ecfdf5',
            iconColor: '#059669',
          },
          {
            id: 'livestock',
            title: 'पशुपालन अभिलेख',
            subtitle: 'पशुपन्छी संख्या र दैनिक दुग्ध उत्पादन',
            badge: `${toNepaliDigits(livestock.length)} प्रजाति`,
            icon: <Milk size={20} />,
            iconBg: '#fef2f2',
            iconColor: '#DC143C',
          },
          {
            id: 'fertilizer',
            title: 'मलखाद कोटा र डिपो',
            subtitle: 'युरिया, डीएपी, पोटास र सहकारी कोटा',
            badge: `${toNepaliDigits(totalFertTons)} मे.टन`,
            icon: <Warehouse size={20} />,
            iconBg: '#f0fdfa',
            iconColor: '#0d9488',
          },
          {
            id: 'subsidies',
            title: 'अनुदान तथा राहत',
            subtitle: 'यन्त्र/उपकरण र किसान अनुदान विवरण',
            badge: 'अनुदान',
            icon: <Coins size={20} />,
            iconBg: '#fffbeb',
            iconColor: '#d97706',
          },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`agri-rec-tab-card ${isActive ? 'is-active' : ''}`}
            >
              <div className="agri-rec-tab-left">
                <div className="agri-rec-tab-icon" style={{ background: tab.iconBg, color: tab.iconColor }}>
                  {tab.icon}
                </div>
                <div className="agri-rec-tab-text">
                  <div className="agri-rec-tab-title">{tab.title}</div>
                  <div className="agri-rec-tab-subtitle">{tab.subtitle}</div>
                </div>
              </div>
              <span className="agri-rec-tab-badge">{tab.badge}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1 (DEFAULT): MATERIAL & VETERINARY MEDICINE REQUISITION WORKFLOW */}
      {activeTab === 'requisitions' && (
        <AgriMaterialRequisitionTab
          onRefreshParent={() => {
            queryClient.invalidateQueries({ queryKey: ['agri-requisitions-kpis'] });
          }}
        />
      )}

      {/* TAB 2: CROPS TABLE */}
      {activeTab === 'crops' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <Sprout size={17} style={{ color: '#059669' }} />
                मुख्य बाली, फलफूल तथा कृषि उत्पादन विवरण
              </h3>
              <p className="agri-gov-panel-desc">वडागत खेती क्षेत्रफल, वार्षिक उत्पादन, उत्पादकत्व र कृषक घरधुरी अभिलेख</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="बाली खोज्नुहोस्..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="agri-gov-input"
                  style={{ paddingLeft: '2rem', width: '185px' }}
                />
              </div>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(Number(e.target.value))}
                className="agri-gov-select"
              >
                <option value={0}>सबै वडाहरू</option>
                {wardNumbers.map((w) => (
                  <option key={w} value={w}>
                    वडा नं. {toNepaliDigits(w)}
                  </option>
                ))}
              </select>
              <button type="button" onClick={handleExportCrops} className="agri-gov-btn">
                <Download size={14} /> <span>CSV निर्यात</span>
              </button>
              <button type="button" onClick={() => setIsCropModalOpen(true)} className="agri-gov-btn agri-gov-btn-primary">
                <Plus size={14} /> <span>नयाँ बाली दर्ता</span>
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>बालीको नाम</th>
                  <th>वडा नं.</th>
                  <th>वर्ग</th>
                  <th>खेती क्षेत्रफल</th>
                  <th>वार्षिक उत्पादन</th>
                  <th>उत्पादकत्व</th>
                  <th>कृषक परिवार</th>
                  <th style={{ textAlign: 'right' }}>अनुदान सहयोग</th>
                </tr>
              </thead>
              <tbody>
                {filteredCrops.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
                      कुनै बाली रेकर्ड फेला परेन। माथिको &quot;+ नयाँ बाली दर्ता&quot; बटनबाट विवरण थप्नुहोस्।
                    </td>
                  </tr>
                ) : (
                  filteredCrops.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 700, color: '#0f172a' }}>{c.cropName}</td>
                      <td>
                        <span className="agri-gov-chip">वडा {toNepaliDigits(c.wardNo)}</span>
                      </td>
                      <td>
                        <span className="agri-gov-chip agri-gov-chip-blue">
                          {c.category === 'cash_crop'
                            ? 'नगदे बाली'
                            : c.category === 'fruit'
                            ? 'फलफूल'
                            : c.category === 'spices'
                            ? 'मसला'
                            : 'अन्नबाली'}
                        </span>
                      </td>
                      <td>{toNepaliDigits(c.cultivatedAreaHectares)} हेक्टर</td>
                      <td style={{ fontWeight: 700, color: '#065f46' }}>
                        {toNepaliDigits(c.annualProductionMetricTons)} मे.टन
                      </td>
                      <td>{toNepaliDigits(c.yieldPerHectare)} टन/हेक्टर</td>
                      <td>{toNepaliDigits(c.farmerHouseholds)} घरधुरी</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: '#b45309' }}>
                        {c.subsidiesProvidedNpr ? `रु. ${toNepaliDigits(c.subsidiesProvidedNpr.toLocaleString())}` : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LIVESTOCK RECORDS */}
      {activeTab === 'livestock' && (
        <div className="agri-gov-panel">
          <div className="agri-gov-panel-head">
            <div>
              <h3 className="agri-gov-panel-title">
                <Milk size={17} style={{ color: '#DC143C' }} />
                पशुपन्छी तथा व्यावसायिक फार्म अभिलेख
              </h3>
              <p className="agri-gov-panel-desc">वडागत पशुपन्छी संख्या, फार्म दर्ता तथा दुग्ध/मासु उत्पादन विवरण</p>
            </div>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="पशु प्रजाति खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="agri-gov-input"
                style={{ paddingLeft: '2rem', width: '210px' }}
              />
            </div>
          </div>
          <div style={{ padding: '1rem' }}>
            {filteredLivestock.length === 0 ? (
              <div style={{ padding: '2.5rem 1rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                कुनै पशुपालन अभिलेख फेला परेन।
              </div>
            ) : (
              <div className="agri-grid-3">
                {filteredLivestock.map((l) => (
                  <div
                    key={l.id}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                        {l.animalNameNepali}
                      </h3>
                      <span className="agri-gov-chip agri-gov-chip-blue">वडा {toNepaliDigits(l.wardNo)}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                      <div>
                        कुल संख्या:{' '}
                        <strong style={{ color: '#0f172a', fontSize: '0.94rem' }}>
                          {toNepaliDigits(l.count.toLocaleString())} वटा
                        </strong>
                      </div>
                      <div>
                        व्यावसायिक फार्म: <strong>{toNepaliDigits(l.farmsCount)} वटा</strong>
                      </div>
                    </div>
                    {l.milkProductionLitersPerDay && (
                      <div className="agri-gov-chip agri-gov-chip-blue" style={{ padding: '0.4rem 0.65rem' }}>
                        दैनिक दुग्ध उत्पादन: {toNepaliDigits(l.milkProductionLitersPerDay.toLocaleString())} लिटर
                      </div>
                    )}
                    {l.meatProductionKg && (
                      <div className="agri-gov-chip agri-gov-chip-red" style={{ padding: '0.4rem 0.65rem' }}>
                        वार्षिक माछा/मासु: {toNepaliDigits(l.meatProductionKg.toLocaleString())} के.जी.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>विवरण लोड हुँदैछ...</div>}>
        {activeTab === 'fertilizer' && <FertilizerQuotaTab />}
        {activeTab === 'subsidies' && <SubsidyManagementTab />}
      </Suspense>

      {isCropModalOpen && (
        <Suspense fallback={null}>
          <CropModal
            isOpen={isCropModalOpen}
            onClose={() => setIsCropModalOpen(false)}
            onSave={async (cropData) => {
              await createCropMutation.mutateAsync(cropData);
            }}
          />
        </Suspense>
      )}

      {isExcelModalOpen && (
        <Suspense fallback={null}>
          <AgricultureExcelImportModal
            isOpen={isExcelModalOpen}
            onClose={() => setIsExcelModalOpen(false)}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['agriculture-crops'] });
            }}
          />
        </Suspense>
      )}
    </div>
  );
};

export default AgriculturePage;

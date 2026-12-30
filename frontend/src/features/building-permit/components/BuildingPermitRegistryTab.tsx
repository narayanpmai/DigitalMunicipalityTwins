import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  Clock,
  Compass,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  Layers,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  BadgeCheck,
} from 'lucide-react';
import { Pagination } from '../../../components/common/Pagination';
import {
  BUILDING_CLASSES,
  WORKFLOW_STAGES,
  type BuildingPermit,
} from '../buildingPermitTypes';

interface BuildingPermitRegistryTabProps {
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  selectedWard: string;
  setSelectedWard: (v: string) => void;
  selectedStatus: string;
  setSelectedStatus: (v: string) => void;
  selectedClass: string;
  setSelectedClass: (v: string) => void;
  exportToCsv: () => void;
  isLoading: boolean;
  filteredList: BuildingPermit[];
  permitPagination: {
    paginatedItems: BuildingPermit[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    startIndex: number;
    endIndex: number;
    setCurrentPage: (page: number) => void;
    setPageSize: (size: number) => void;
  };
  getStageIndex: (status: string) => number;
  onViewPermit: (p: BuildingPermit) => void;
  onReviewDocs: (p: BuildingPermit) => void;
  onReviewObjections: (p: BuildingPermit) => void;
  onInspectPermit: (p: BuildingPermit) => void;
  onPayPermit: (p: BuildingPermit) => void;
  onOpenCad: (p: BuildingPermit) => void;
  onOpenEtabs: (p: BuildingPermit) => void;
  onOpenPartialCompletion: (p: BuildingPermit) => void;
  onPrintPermit: (doc: { permit: BuildingPermit; type: 'completion' | 'dpc' | 'receipt' }) => void;
}

export const BuildingPermitRegistryTab: React.FC<BuildingPermitRegistryTabProps> = ({
  searchTerm,
  setSearchTerm,
  selectedWard,
  setSelectedWard,
  selectedStatus,
  setSelectedStatus,
  selectedClass,
  setSelectedClass,
  exportToCsv,
  isLoading,
  filteredList,
  permitPagination,
  getStageIndex,
  onViewPermit,
  onReviewDocs,
  onReviewObjections,
  onInspectPermit,
  onPayPermit,
  onOpenCad,
  onOpenEtabs,
  onOpenPartialCompletion,
  onPrintPermit,
}) => {
  return (
    <div>
      {/* Filters Bar */}
      <div
        style={{
          background: '#ffffff',
          padding: '1.15rem 1.35rem',
          borderRadius: '14px',
          border: '1.5px solid #e2e8f0',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.9rem',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
        }}
      >
        {/* Search Input */}
        <div style={{ display: 'flex', flex: '1 1 300px', position: 'relative' }}>
          <Search
            size={18}
            color="#64748b"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="कित्ता नं, दरखास्त नं, घरधनीको नाम वा टोलबाट खोज्नुहोस्..."
            style={{
              width: '100%',
              padding: '0.6rem 0.75rem 0.6rem 2.4rem',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.88rem',
              outline: 'none',
            }}
          />
        </div>

        {/* Filter Dropdowns */}
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            style={{
              padding: '0.6rem 0.9rem',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.85rem',
              background: '#ffffff',
              fontWeight: 600,
              color: '#334155',
            }}
          >
            <option value="all">सबै वडाहरू (१-८)</option>
            {getTenantWardNumbers().map((w) => (
              <option key={w} value={w}>वडा नं. {w}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: '0.6rem 0.9rem',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.85rem',
              background: '#ffffff',
              fontWeight: 600,
              color: '#334155',
            }}
          >
            <option value="all">सबै प्रक्रियागत अवस्था</option>
            {WORKFLOW_STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            style={{
              padding: '0.6rem 0.9rem',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.85rem',
              background: '#ffffff',
              fontWeight: 600,
              color: '#334155',
            }}
          >
            {BUILDING_CLASSES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          {(searchTerm || selectedWard !== 'all' || selectedStatus !== 'all' || selectedClass !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedWard('all');
                setSelectedStatus('all');
                setSelectedClass('all');
              }}
              style={{
                padding: '0.6rem 0.9rem',
                borderRadius: '10px',
                border: '1.5px solid #fca5a5',
                background: '#fef2f2',
                color: '#991b1b',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✕ रिसेट
            </button>
          )}

          <button
            type="button"
            onClick={exportToCsv}
            title="अभिलेख सूची एक्सेल / CSV फाइलमा डाउनलोड गर्नुहोस्"
            style={{
              padding: '0.6rem 1rem',
              borderRadius: '10px',
              border: '1.5px solid #bbf7d0',
              background: '#f0fdf4',
              color: '#15803d',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <Download size={15} />
            <span>एक्सेल (CSV) डाउनलोड</span>
          </button>
        </div>
      </div>

      {/* Quick Status Filter Chips */}
      <div
        style={{
          display: 'flex',
          gap: '0.45rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: '1.1rem',
          padding: '0.65rem 1rem',
          background: '#f8fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
        }}
      >
        <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, marginRight: '0.25rem' }}>
          द्रुत फिल्टर:
        </span>
        {[
          { id: 'all', label: 'सबै अभिलेख' },
          { id: 'दरखास्त पेश भएको', label: '📥 पेश भएको' },
          { id: 'कागजात रुजु सम्पन्न', label: '📋 कागजात रुजु' },
          { id: 'स्थलगत नापजाँच सम्पन्न', label: '📐 स्थलगत नापजाँच' },
          { id: 'अस्थायी प्रथम चरण (DPC स्वीकृत)', label: '🧱 १. DPC अस्थायी' },
          { id: 'दोस्रो चरण (Super Structure इजाजत)', label: '🏗️ २. सुपरस्ट्रक्चर' },
          { id: 'आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी', label: '🏢 ३. आंशिक सम्पन्न' },
          { id: 'भवन निर्माण सम्पन्न प्रमाणपत्र जारी', label: '✅ ४. पूर्ण निर्माण सम्पन्न' },
        ].map((chip) => {
          const isActive = selectedStatus === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSelectedStatus(chip.id)}
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '20px',
                border: isActive ? '1.5px solid #312e81' : '1px solid #cbd5e1',
                background: isActive ? '#312e81' : '#ffffff',
                color: isActive ? '#ffffff' : '#334155',
                fontSize: '0.75rem',
                fontWeight: isActive ? 700 : 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 2px 6px rgba(49, 46, 129, 0.25)' : 'none',
              }}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Table Container */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1.5px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <div className="dt-responsive-table-wrapper">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                <tr>
                  <th style={{ padding: '0.85rem 1rem' }}>दरखास्त नं</th>
                  <th style={{ padding: '0.85rem 1rem' }}>घरधनी / दरखास्तवाला</th>
                  <th style={{ padding: '0.85rem 1rem' }}>नापी / कित्ता / वडा</th>
                  <th style={{ padding: '0.85rem 1rem' }}>भवन वर्ग तथा संरचना</th>
                  <th style={{ padding: '0.85rem 1rem' }}>तला / क्षेत्रफल / FAR</th>
                  <th style={{ padding: '0.85rem 1rem' }}>नक्सा दस्तुर</th>
                  <th style={{ padding: '0.85rem 1rem' }}>७-चरण प्रक्रियागत अवस्था (Workflow)</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>कार्य (Actions)</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                      <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', marginBottom: '0.5rem' }} />
                      <div>घर-नक्सा लगत लोड गरिँदैछ...</div>
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                      कुनै घर-नक्सा दरखास्त फेला परेन।
                    </td>
                  </tr>
                ) : (
                  permitPagination.paginatedItems.map((p) => {
                    const curIdx = getStageIndex(p.status);
                    const isCompleted = p.status.includes('सम्पन्न');
                    const isPlinth = p.status.includes('प्लिन्थ') || p.status.includes('DPC');

                    return (
                      <tr
                        key={p.id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          transition: 'background-color 0.15s',
                        }}
                      >
                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: 800, color: '#312e81', fontSize: '0.9rem' }}>
                            {p.applicationNo}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                            मिति: {p.applicationDateBs || '२०८१/०५/१५'}
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {p.landOwnerName || p.applicantName}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                            📞 {p.applicantPhone || 'उपलब्ध छैन'}
                          </div>
                          {p.applicantCitizenship && (
                            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                              ना.नं: {p.applicantCitizenship}
                            </div>
                          )}
                          {p.ownershipType && (
                            <div style={{ marginTop: '4px' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  fontSize: '0.75rem',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  fontWeight: 700,
                                  backgroundColor: p.ownershipType.includes('भाडा') ? '#fef3c7' : p.ownershipType.includes('मन्जुरीनामा') ? '#f3e8ff' : '#f0fdf4',
                                  color: p.ownershipType.includes('भाडा') ? '#92400e' : p.ownershipType.includes('मन्जुरीनामा') ? '#6b21a8' : '#166534',
                                  border: p.ownershipType.includes('भाडा') ? '1px solid #fde68a' : p.ownershipType.includes('मन्जुरीनामा') ? '1px solid #e9d5ff' : '1px solid #bbf7d0',
                                }}
                              >
                                {p.ownershipType.includes('भाडा') ? `📑 लिज (${p.leasePeriodYears || 15} वर्ष)` : p.ownershipType.includes('मन्जुरीनामा') ? '👨‍👩‍👧‍👦 मन्जुरीनामा/नाता' : '🏠 आफ्नै जग्गा'}
                              </span>
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                          <div>
                            वडा नं. <strong>{p.wardNumber}</strong> ({p.toleAddress || 'केन्द्र'})
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 600, marginTop: '2px' }}>
                            कित्ता नं: <strong style={{ fontSize: '0.82rem' }}>{p.kittaNo}</strong>
                            {p.sheetNo && <span> (सिट: {p.sheetNo})</span>}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            क्षेत्रफल: {p.landAreaRopani || p.landArea || '-'}
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: 600, color: '#1e293b' }}>
                            {p.usageType}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                            {p.structureType}
                          </div>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: '0.75rem',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                fontWeight: 700,
                                backgroundColor: p.buildingClass?.includes('क वर्ग') ? '#fee2e2' : p.buildingClass?.includes('ख वर्ग') ? '#e0e7ff' : '#fef3c7',
                                color: p.buildingClass?.includes('क वर्ग') ? '#b91c1c' : p.buildingClass?.includes('ख वर्ग') ? '#3730a3' : '#b45309',
                              }}
                            >
                              {p.buildingClass?.slice(0, 7) || 'ख वर्ग'}
                            </span>
                            {p.cadVersion && (
                              <span style={{ fontSize: '0.75rem', padding: '1px 5px', borderRadius: '4px', background: '#f1f5f9', color: '#334155', fontWeight: 600, border: '1px solid #cbd5e1' }}>
                                📐 {p.cadVersion.split(' ')[0]} {p.cadVersion.split(' ')[1] || ''}
                              </span>
                            )}
                            {p.structuralModelType && (
                              <span style={{ fontSize: '0.75rem', padding: '1px 5px', borderRadius: '4px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, border: '1px solid #bfdbfe' }}>
                                🏢 {p.structuralModelType}
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                          <div>
                            <strong>{p.totalFloors}</strong> तला
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 600, marginTop: '2px' }}>
                            निर्मित: {Number(p.totalBuiltAreaSqFt || 0).toLocaleString()} sq.ft
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                            FAR: {p.farRatio || 1.5} | कभरेज: {p.groundCoveragePct || 55}%
                          </div>
                          <div style={{ marginTop: '4px' }}>
                            {p.scrutinyResults?.overallStatus === 'COMPLIANT' ? (
                              <span style={{ fontSize: '0.75rem', padding: '1px 5px', borderRadius: '4px', background: '#dcfce7', color: '#15803d', fontWeight: 700 }}>
                                ✓ NBC 105:2020 Passed
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.75rem', padding: '1px 5px', borderRadius: '4px', background: '#fef3c7', color: '#b45309', fontWeight: 700 }}>
                                ⚡ NBC स्क्रूटिनी उपलब्ध
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top' }}>
                          <div style={{ fontWeight: 800, color: '#047857', fontSize: '0.92rem' }}>
                            रु. {Number(p.permitFee || 0).toLocaleString('ne-NP')}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                            रसिद: {p.receiptNo || 'REC-BPS-AUTO'}
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              fontSize: '0.75rem',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              backgroundColor: '#dcfce7',
                              color: '#15803d',
                              fontWeight: 700,
                            }}
                          >
                            ✓ भुक्तानी भएको
                          </span>
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', minWidth: '220px' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              padding: '0.3rem 0.65rem',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              backgroundColor: isCompleted ? '#dcfce7' : isPlinth ? '#e0e7ff' : '#fef3c7',
                              color: isCompleted ? '#15803d' : isPlinth ? '#312e81' : '#b45309',
                              marginBottom: '6px',
                            }}
                          >
                            {isCompleted ? <ShieldCheck size={14} /> : isPlinth ? <Compass size={14} /> : <Clock size={14} />}
                            <span>{p.status}</span>
                          </div>

                          <div style={{ display: 'flex', gap: '3px', alignItems: 'center', height: '6px', borderRadius: '3px', overflow: 'hidden', background: '#e2e8f0' }}>
                            {WORKFLOW_STAGES.map((st, i) => (
                              <div
                                key={st}
                                title={`चरण ${i + 1}: ${st}`}
                                style={{
                                  flex: 1,
                                  height: '100%',
                                  backgroundColor: i <= curIdx ? (isCompleted ? '#10b981' : '#4338ca') : 'transparent',
                                }}
                              />
                            ))}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                            चरण {curIdx + 1} / {WORKFLOW_STAGES.length}: {WORKFLOW_STAGES[curIdx]}
                          </div>
                        </td>

                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => onViewPermit(p)}
                              title="पूर्ण विवरण हेर्नुहोस्"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#f8fafc',
                                border: '1.5px solid #cbd5e1',
                                color: '#334155',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <Eye size={14} />
                            </button>

                            <button
                              onClick={() => onReviewDocs(p)}
                              title="डिजिटल ड्रइङ तथा कागजात रिपोजिटोरी (Blueprint Review)"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#f5f3ff',
                                border: '1.5px solid #ddd6fe',
                                color: '#6d28d9',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <Layers size={14} />
                              <span>कागजात</span>
                            </button>

                            <button
                              onClick={() => onReviewObjections(p)}
                              title="१५ दिने सूचना तथा दाबी-विरोध व्यवस्थापन"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: (p.objections?.length || 0) > 0 ? '#fef2f2' : '#f8fafc',
                                border: (p.objections?.length || 0) > 0 ? '1.5px solid #fca5a5' : '1.5px solid #cbd5e1',
                                color: (p.objections?.length || 0) > 0 ? '#991b1b' : '#64748b',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <AlertTriangle size={14} />
                              <span>उजुरी ({p.objections?.length || 0})</span>
                            </button>

                            <button
                              onClick={() => onInspectPermit(p)}
                              title="प्राविधिक स्थलगत निरीक्षण र स्वीकृति"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#eff6ff',
                                border: '1.5px solid #bfdbfe',
                                color: '#1d4ed8',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <CheckSquare size={14} />
                            </button>

                            {p.paymentStatus !== 'PAID' && (
                              <button
                                onClick={() => onPayPermit(p)}
                                title="नक्सा दस्तुर अनलाइन भुक्तानी"
                                style={{
                                  padding: '0.4rem 0.65rem',
                                  background: '#fff1f2',
                                  border: '1.5px solid #fecdd3',
                                  color: '#be123c',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <CreditCard size={14} />
                              </button>
                            )}

                            <button
                              onClick={() => onOpenCad(p)}
                              title="अटोक्याड (.dwg) AI विश्लेषण"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#fdf4ff',
                                border: '1.5px solid #fae8ff',
                                color: '#c026d3',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <BadgeCheck size={14} />
                            </button>

                            <button
                              onClick={() => onOpenEtabs(p)}
                              title="मार्गदर्शन २०८२: ETABS / SAP2000 संरचनात्मक स्क्रूटिनी (NBC 105:2020)"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: p.etabsChecks?.isCompliant ? '#f0fdf4' : '#eff6ff',
                                border: p.etabsChecks?.isCompliant ? '1.5px solid #86efac' : '1.5px solid #bfdbfe',
                                color: p.etabsChecks?.isCompliant ? '#15803d' : '#1d4ed8',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <Building2 size={14} />
                              <span>{p.etabsChecks?.isCompliant ? '✓ ETABS' : 'ETABS'}</span>
                            </button>

                            <button
                              onClick={() => onOpenPartialCompletion(p)}
                              title="मार्गदर्शन २०८२: आंशिक निर्माण सम्पन्न प्रमाणपत्र जारी"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: p.partialCompletionDetails ? '#fef3c7' : '#fffbeb',
                                border: p.partialCompletionDetails ? '1.5px solid #fde68a' : '1.5px solid #fed7aa',
                                color: '#b45309',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <FileCheck2 size={14} />
                              <span>{p.partialCompletionDetails ? '✓ आंशिक' : 'आंशिक'}</span>
                            </button>

                            <button
                              onClick={() => {
                                if (isCompleted) {
                                  onPrintPermit({ permit: p, type: 'completion' });
                                } else if (isPlinth) {
                                  onPrintPermit({ permit: p, type: 'dpc' });
                                } else {
                                  onPrintPermit({ permit: p, type: 'receipt' });
                                }
                              }}
                              title="प्रमाणपत्र तथा रसिद प्रिन्ट"
                              style={{
                                padding: '0.4rem 0.65rem',
                                background: '#f0fdf4',
                                border: '1.5px solid #bbf7d0',
                                color: '#15803d',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <Printer size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={permitPagination.currentPage}
            totalPages={permitPagination.totalPages}
            totalItems={permitPagination.totalItems}
            pageSize={permitPagination.pageSize}
            startIndex={permitPagination.startIndex}
            endIndex={permitPagination.endIndex}
            onPageChange={permitPagination.setCurrentPage}
            onPageSizeChange={permitPagination.setPageSize}
          />
        </div>
      </div>
    </div>
  );
};

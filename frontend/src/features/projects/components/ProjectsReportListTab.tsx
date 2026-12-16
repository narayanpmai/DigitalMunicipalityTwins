import React, { useEffect, useState } from 'react';
import { NepaliDatePicker } from '../../../components/common/NepaliDatePicker';
import type { Project } from '../../../api/projects';
import { Pagination } from '../../../components/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';
import {
  Clock,
  Search,
  QrCode,
  FileSpreadsheet,
  Printer,
  FileText,
  Building,
  Trash2,
  Edit2,
  ShieldCheck,
  Calculator,
  FolderOpen,
  Smartphone,
  LayoutGrid,
  List,
  ChevronDown,
  MoreHorizontal,
} from 'lucide-react';
import { nepaliNumberToWords } from '../../../utils/nepaliNumberWords';
import { APPROVAL_PIPELINE_STAGES, actionBtnStyle, toNepaliNum } from '../projectApprovalConstants';

export interface ProjectsReportListTabProps {
  projects: Project[];
  isLoading: boolean;
  refetch: () => void;
  fiscalYears: Array<{ id: string; name: string; isCurrent?: boolean }>;
  filterFiscalYear: string;
  setFilterFiscalYear: React.Dispatch<React.SetStateAction<string>>;
  setUserPickedFy: React.Dispatch<React.SetStateAction<boolean>>;
  filterLevel: string;
  setFilterLevel: React.Dispatch<React.SetStateAction<string>>;
  filterBudgetSource: string;
  setFilterBudgetSource: React.Dispatch<React.SetStateAction<string>>;
  budgetSourceOptions: string[];
  filterProjectName: string;
  setFilterProjectName: React.Dispatch<React.SetStateAction<string>>;
  filterDate: string;
  setFilterDate: React.Dispatch<React.SetStateAction<string>>;
  totalOfficeCost: number;
  totalCommitteeCost: number;
  canCreateEditProject: boolean;
  canDeleteProject: boolean;
  handleExportExcel: () => void;
  handlePrint: () => void;
  handleOpenEditModal: (p: Project) => void;
  handleOpenPrintModal: (p: Project) => void;
  handleOpenLettersModal: (p: Project, letterType?: string) => void;
  handleOpenMBModal: (p: Project) => void;
  handleOpenDocsModal: (p: Project) => void;
  handleOpenApprovalModal: (p: Project) => void;
  handleOpenHoardingModal: (p: Project) => void;
  handleOpenTimeExtModal: (p: Project) => void;
  handleOpenSmsModal: (p?: Project) => void;
  handleOpenSutraModal: (p?: Project) => void;
  setProjectToDelete: React.Dispatch<React.SetStateAction<Project | null>>;
}

export const ProjectsReportListTab: React.FC<ProjectsReportListTabProps> = ({
  projects,
  isLoading,
  refetch,
  fiscalYears,
  filterFiscalYear,
  setFilterFiscalYear,
  setUserPickedFy,
  filterLevel,
  setFilterLevel,
  filterBudgetSource,
  setFilterBudgetSource,
  budgetSourceOptions,
  filterProjectName,
  setFilterProjectName,
  filterDate,
  setFilterDate,
  totalOfficeCost,
  totalCommitteeCost,
  canCreateEditProject,
  canDeleteProject,
  handleExportExcel,
  handlePrint,
  handleOpenEditModal,
  handleOpenPrintModal,
  handleOpenLettersModal,
  handleOpenMBModal,
  handleOpenDocsModal,
  handleOpenApprovalModal,
  handleOpenHoardingModal,
  handleOpenTimeExtModal,
  handleOpenSmsModal,
  handleOpenSutraModal,
  setProjectToDelete,
}) => {
  const [projectViewMode, setProjectViewMode] = useState<'table' | 'cards'>('table');
  const [actionMenuState, setActionMenuState] = useState<{
    project: Project;
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (!actionMenuState) return;
    const closeMenu = () => setActionMenuState(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [actionMenuState]);

  const projectPagination = usePagination(projects, 20);

  return (
    <>
        <div className="dt-card" style={{ padding: '1.25rem' }}>
          {/* Header Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1rem',
              paddingBottom: '0.75rem',
              borderBottom: '2px solid #e2e8f0',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                योजना तथा सम्झौता व्यवस्थापन
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '3px' }}>
                स्वीकृत आयोजनाहरूको लागत अनुमान, सम्झौता, कार्यादेश तथा प्रगति स्थिति
              </div>
            </div>

            <div className="d-print-none" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {/* View Mode Toggle: Table vs Cards */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#f1f5f9',
                  padding: '3px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                }}
              >
                <button
                  type="button"
                  onClick={() => setProjectViewMode('table')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 11px',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    backgroundColor: projectViewMode === 'table' ? '#0f4c81' : 'transparent',
                    color: projectViewMode === 'table' ? '#ffffff' : '#475569',
                    boxShadow: projectViewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                  title="तालिका ढाँचामा हेर्नुहोस् (MIS Table View)"
                >
                  <List size={14} />
                  <span>तालिका (Table)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProjectViewMode('cards')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 11px',
                    borderRadius: '6px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    backgroundColor: projectViewMode === 'cards' ? '#0f4c81' : 'transparent',
                    color: projectViewMode === 'cards' ? '#ffffff' : '#475569',
                    boxShadow: projectViewMode === 'cards' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                  title="कार्ड ढाँचामा हेर्नुहोस् (Interactive Cards View)"
                >
                  <LayoutGrid size={14} />
                  <span>कार्डहरू (Cards)</span>
                </button>
              </div>

              <button
                onClick={() => handleOpenSutraModal()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '6px',
                  backgroundColor: '#0f4c81',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.825rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(15, 76, 129, 0.25)',
                }}
                title="SuTRA Excel/CSV एक्सपोर्ट तथा महालेखा अडिट ट्रेल प्रतिवेदन"
              >
                <FileSpreadsheet size={15} />
                <span>📊 SuTRA / अडिट</span>
              </button>

              <button
                onClick={handleExportExcel}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '6px',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.825rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(22, 163, 74, 0.25)',
                }}
              >
                <FileSpreadsheet size={15} />
                <span>Excel</span>
              </button>

              <button
                onClick={handlePrint}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '6px',
                  backgroundColor: '#0284c7',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.825rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(2, 132, 199, 0.25)',
                }}
              >
                <Printer size={15} />
                <span>प्रिन्ट</span>
              </button>
            </div>
          </div>

          {/* Executive Filter Bar */}
          <div
            className="d-print-none"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              padding: '1rem 1.25rem',
              marginBottom: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 700, color: '#1e293b' }}>
                <Search size={16} color="#0f4c81" />
                <span>योजना खोज तथा फिल्टर (Search & Filter)</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                कुल <span style={{ color: '#0f4c81', fontWeight: 800 }}>{toNepaliNum(projects.length)}</span> वटा आयोजना फेला परे
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
                gap: '0.75rem',
                alignItems: 'end',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  आर्थिक वर्ष
                </label>
                <select
                  value={filterFiscalYear}
                  onChange={(e) => {
                    setUserPickedFy(true);
                    setFilterFiscalYear(e.target.value);
                  }}
                  style={{ width: '100%', height: '38px', padding: '0 0.6rem', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#0f172a', fontSize: '0.825rem', outline: 'none', boxSizing: 'border-box' }}
                >
                  <option value="all">सबै आर्थिक वर्ष</option>
                  {fiscalYears.map((fy) => (
                    <option key={fy.id} value={fy.name}>
                      {fy.name} {fy.isCurrent ? '(चालु)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  वडा / नगर
                </label>
                <select
                  value={filterLevel}
                  onChange={(e) => setFilterLevel(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 0.6rem', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#0f172a', fontSize: '0.825rem', outline: 'none', boxSizing: 'border-box' }}
                >
                  <option value="all">सबै (गाउँपालिका तथा वडा)</option>
                  <option value="नगर स्तरिय">गाउँपालिका स्तरीय</option>
                  <option value="वडा स्तरिय">वडा स्तरीय</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  बजेट स्रोत
                </label>
                <select
                  value={filterBudgetSource}
                  onChange={(e) => setFilterBudgetSource(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 0.6rem', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#0f172a', fontSize: '0.825rem', outline: 'none', boxSizing: 'border-box' }}
                >
                  <option value="all">सबै बजेट स्रोतहरू</option>
                  {budgetSourceOptions.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  आयोजनाको नाम
                </label>
                <input
                  type="text"
                  placeholder="खोजी गर्नुहोस्..."
                  value={filterProjectName}
                  onChange={(e) => setFilterProjectName(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 0.65rem', borderRadius: '7px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#0f172a', fontSize: '0.825rem', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  मिति (वि.सं.)
                </label>
                <NepaliDatePicker
                  value={filterDate}
                  onChange={(bs) => setFilterDate(bs)}
                  placeholder="मिति छान्नुहोस्"
                  inputStyle={{ height: '38px', padding: '0 0.6rem', fontSize: '0.825rem', border: '1px solid #cbd5e1', borderRadius: '7px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', height: '38px' }}>
                <button
                  onClick={() => refetch()}
                  style={{
                    height: '38px',
                    padding: '0 1rem',
                    borderRadius: '7px',
                    backgroundColor: '#0f4c81',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.825rem',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 4px rgba(15, 76, 129, 0.25)',
                  }}
                >
                  <Search size={14} />
                  <span>खोज्नुहोस्</span>
                </button>

                <button
                  onClick={() => {
                    setUserPickedFy(true);
                    setFilterFiscalYear('all');
                    setFilterLevel('all');
                    setFilterBudgetSource('all');
                    setFilterProjectName('');
                    setFilterDate('');
                  }}
                  style={{
                    height: '38px',
                    padding: '0 0.85rem',
                    borderRadius: '7px',
                    backgroundColor: '#f1f5f9',
                    fontWeight: 600,
                    fontSize: '0.825rem',
                    border: '1px solid #cbd5e1',
                    color: '#475569',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  रिसेट
                </button>
              </div>
            </div>
          </div>

          {/* View Mode: Streamlined 7-Column MIS Table OR Interactive Cards View */}
          {projectViewMode === 'table' ? (
            <div style={{ borderRadius: '10px', border: '1px solid #cbd5e1', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
              <div className="dt-responsive-table-wrapper" style={{ marginBottom: 0 }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '0.815rem',
                    textAlign: 'left',
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        background: 'linear-gradient(135deg, #0f2942 0%, #1e3a8a 100%)',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '0.785rem',
                      }}
                    >
                      <th style={{ padding: '10px 6px', border: '1px solid #1e3a8a', textAlign: 'center', width: '42px', whiteSpace: 'nowrap' }}>क्र.स.</th>
                      <th style={{ padding: '10px 8px', border: '1px solid #1e3a8a', width: '112px', whiteSpace: 'nowrap' }}>आ.व. / वडा</th>
                      <th style={{ padding: '10px 10px', border: '1px solid #1e3a8a', minWidth: '215px' }}>आयोजनाको नाम र स्थिति</th>
                      <th style={{ padding: '10px 9px', border: '1px solid #1e3a8a', minWidth: '160px', maxWidth: '215px' }}>बजेट स्रोत र मार्फत</th>
                      <th style={{ padding: '10px 8px', border: '1px solid #1e3a8a', width: '116px', whiteSpace: 'nowrap' }}>अवधि (वि.सं.)</th>
                      <th style={{ padding: '10px 10px', border: '1px solid #1e3a8a', textAlign: 'right', width: '126px', whiteSpace: 'nowrap' }}>लागत (रु.)</th>
                      <th className="d-print-none" style={{ padding: '10px 6px', border: '1px solid #1e3a8a', textAlign: 'center', width: '204px', minWidth: '204px', whiteSpace: 'nowrap' }}>कार्य</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#475569' }}>
                          डेटा लोड हुँदैछ...
                        </td>
                      </tr>
                    ) : projects.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#475569' }}>
                          कुनै रेकर्ड फेला परेन।
                        </td>
                      </tr>
                    ) : (
                      projectPagination.paginatedItems.map((p: any, idx: number) => {
                        const officeAmt = Number(p.officeCost || p.budget || 0);
                        const committeeAmt = Number(p.committeeCost || 0);
                        const serialNo = (projectPagination.currentPage - 1) * projectPagination.pageSize + idx + 1;
                        const marfatStr = p.marfat || 'उपभोक्ता समिति';
                        const isTenderMethod = /ठेक्का|बोलपत्र|ncb|दरभाउपत्र|sq|contract/i.test(marfatStr);
                        const hasDates = Boolean(p.startDateBs || p.completionDateBs);

                        return (
                          <tr
                            key={p.id}
                            style={{
                              backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                              transition: 'background-color 0.15s ease',
                            }}
                          >
                            <td style={{ padding: '9px 6px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700, color: '#475569', whiteSpace: 'nowrap' }}>
                              {toNepaliNum(serialNo)}
                            </td>

                            <td style={{ padding: '9px 8px', border: '1px solid #e2e8f0', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.78rem' }}>
                                {p.fiscalYear || '—'}
                              </div>
                              <div
                                style={{
                                  display: 'inline-block',
                                  marginTop: '3px',
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  backgroundColor: p.wardNumber ? '#eff6ff' : '#f1f5f9',
                                  color: p.wardNumber ? '#1d4ed8' : '#334155',
                                }}
                              >
                                {p.wardNumber ? `वडा नं. ${toNepaliNum(p.wardNumber)}` : p.level || 'गाउँपालिकास्तरीय'}
                              </div>
                            </td>

                            <td style={{ padding: '9px 10px', border: '1px solid #e2e8f0', fontWeight: 600, color: '#0f172a', verticalAlign: 'top' }}>
                              <div style={{ lineHeight: 1.35 }}>{p.name}</div>
                              {p.committeeName && (
                                <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 400, marginTop: '2px' }}>
                                  {p.committeeName}
                                </div>
                              )}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                                <span
                                  style={{
                                    fontSize: '0.68rem',
                                    backgroundColor: (p.approvalStage || 'draft') === 'completed' ? '#dcfce7' : (p.approvalStage || 'draft') === 'cao_approved' ? '#e0e7ff' : '#f1f5f9',
                                    color: (p.approvalStage || 'draft') === 'completed' ? '#166534' : (p.approvalStage || 'draft') === 'cao_approved' ? '#3730a3' : '#334155',
                                    padding: '1px 6px',
                                    borderRadius: '4px',
                                    fontWeight: 700,
                                  }}
                                >
                                  {APPROVAL_PIPELINE_STAGES.find((s) => s.key === (p.approvalStage || 'draft'))?.labelNp || '१. योजना दर्ता'}
                                </span>
                                {p.budgetId && (
                                  <span style={{ fontSize: '0.68rem', backgroundColor: '#ede9fe', color: '#5b21b6', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                                    रातो किताब आबद्ध
                                  </span>
                                )}
                                {p.procurementNo && (
                                  <span style={{ fontSize: '0.68rem', backgroundColor: '#fef3c7', color: '#92400e', padding: '1px 6px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 600 }}>
                                    ठेक्का: {p.procurementNo}
                                  </span>
                                )}
                                {p.responsibleEngineer && (
                                  <span style={{ fontSize: '0.68rem', backgroundColor: '#e0f2fe', color: '#0369a1', padding: '1px 6px', borderRadius: '4px' }}>
                                    👷 {p.responsibleEngineer}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td style={{ padding: '9px 9px', border: '1px solid #e2e8f0', color: '#334155', verticalAlign: 'top' }}>
                              <div style={{ fontSize: '0.78rem', lineHeight: 1.35, fontWeight: 500 }}>
                                {p.budgetSource || 'संघीय सरकार वित्तीय समानीकरण अनुदान'}
                              </div>
                              <div style={{ marginTop: '4px' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    fontSize: '0.69rem',
                                    fontWeight: 700,
                                    padding: '1px 6px',
                                    borderRadius: '4px',
                                    backgroundColor: isTenderMethod ? '#fef3c7' : '#f0fdfa',
                                    color: isTenderMethod ? '#92400e' : '#0f766e',
                                    border: `1px solid ${isTenderMethod ? '#fde68a' : '#99f6e4'}`,
                                  }}
                                >
                                  {marfatStr}
                                </span>
                              </div>
                            </td>

                            <td style={{ padding: '9px 8px', border: '1px solid #e2e8f0', whiteSpace: 'nowrap', verticalAlign: 'top', fontSize: '0.74rem', color: '#475569' }}>
                              {hasDates ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                  <div>
                                    <span style={{ color: '#64748b' }}>सुरु:</span>{' '}
                                    <strong style={{ color: '#0f172a' }}>{p.startDateBs || '—'}</strong>
                                  </div>
                                  <div>
                                    <span style={{ color: '#64748b' }}>अन्तिम:</span>{' '}
                                    <strong style={{ color: '#0f172a' }}>{p.completionDateBs || '—'}</strong>
                                  </div>
                                </div>
                              ) : (
                                <span
                                  style={{
                                    display: 'inline-block',
                                    fontSize: '0.7rem',
                                    color: '#64748b',
                                    backgroundColor: '#f1f5f9',
                                    padding: '2px 7px',
                                    borderRadius: '4px',
                                    fontWeight: 600,
                                  }}
                                >
                                  मिति तय बाँकी
                                </span>
                              )}
                            </td>

                            <td style={{ padding: '9px 10px', border: '1px solid #e2e8f0', textAlign: 'right', whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}>
                                रु. {officeAmt.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                              </div>
                              {committeeAmt > 0 && (
                                <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600, marginTop: '2px' }}>
                                  समिति: रु. {committeeAmt.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                </div>
                              )}
                            </td>

                            <td className="d-print-none" style={{ padding: '7px 6px', border: '1px solid #e2e8f0', textAlign: 'center', verticalAlign: 'middle', width: '204px', minWidth: '204px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '192px', margin: '0 auto' }}>
                                {/* Row 1: ३ मुख्य कार्य बटन */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '4px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenPrintModal(p)}
                                    title="औपचारिक योजना सम्झौता पत्र प्रिन्ट"
                                    style={actionBtnStyle('#0369a1', '#f0f9ff', '#bae6fd')}
                                  >
                                    <FileText size={11} />
                                    <span>सम्झौता</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenApprovalModal(p)}
                                    title="तहगत स्वीकृति प्रक्रिया (Workflow & RBAC)"
                                    style={actionBtnStyle('#4338ca', '#eef2ff', '#c7d2fe')}
                                  >
                                    <ShieldCheck size={11} />
                                    <span>स्वीकृति</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleOpenDocsModal(p)}
                                    title="कागजात अभिलेख (माइन्युट, नागरिकता, इस्टिमेट)"
                                    style={actionBtnStyle('#0f766e', '#f0fdfa', '#99f6e4')}
                                  >
                                    <FolderOpen size={11} />
                                    <span>कागजात ({toNepaliNum(Array.isArray(p.documents) ? p.documents.length : 0)})</span>
                                  </button>
                                </div>

                                {/* Row 2: बैंक + सम्पादन + अन्य मेनु (Zero Clipping) */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '4px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenLettersModal(p, 'bank_rec')}
                                    title="बैंक खाता सञ्चालन सिफारिस तथा आधिकारिक पत्रहरू"
                                    style={actionBtnStyle('#0f766e', '#f0fdfa', '#99f6e4')}
                                  >
                                    <Building size={11} />
                                    <span>पत्र/बैंक</span>
                                  </button>

                                  {canCreateEditProject ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditModal(p)}
                                      title="आयोजना सम्पादन गर्नुहोस्"
                                      style={actionBtnStyle('#2563eb', '#eff6ff', '#bfdbfe')}
                                    >
                                      <Edit2 size={11} />
                                      <span>सम्पादन</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenHoardingModal(p)}
                                      title="नागरिक सूचना पाटी"
                                      style={actionBtnStyle('#b45309', '#fffbeb', '#fde68a')}
                                    >
                                      <QrCode size={11} />
                                      <span>सूचना</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (actionMenuState?.project.id === p.id) {
                                        setActionMenuState(null);
                                        return;
                                      }
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const menuHeight = 250;
                                      const openUpward = rect.bottom + menuHeight > window.innerHeight - 16;
                                      setActionMenuState({
                                        project: p,
                                        top: openUpward ? Math.max(12, rect.top - menuHeight) : rect.bottom + 4,
                                        left: Math.max(12, rect.right - 205),
                                      });
                                    }}
                                    title="थप कार्यहरू (सूचना पाटी, म्याद थप, किस्ता, SMS, अडिट)"
                                    style={actionBtnStyle('#334155', '#f8fafc', '#cbd5e1')}
                                  >
                                    <MoreHorizontal size={12} />
                                    <span>अन्य</span>
                                    <ChevronDown size={10} />
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  {!isLoading && projects.length > 0 && (
                    <tfoot>
                      <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 800, borderTop: '2px solid #0284c7' }}>
                        <td colSpan={3} style={{ padding: '10px 12px', textAlign: 'left', border: '1px solid #cbd5e1', color: '#0f172a' }}>
                          कुल जम्मा ({toNepaliNum(projects.length)} वटा आयोजना)
                        </td>
                        <td colSpan={2} style={{ padding: '10px 12px', textAlign: 'right', border: '1px solid #cbd5e1', color: '#475569' }}>
                          लागत योगफल:
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', border: '1px solid #cbd5e1', color: '#0369a1', fontSize: '0.88rem', whiteSpace: 'nowrap' }}>
                          <div>रु. {totalOfficeCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                          {totalCommitteeCost > 0 && (
                            <div style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 700 }}>
                              समिति: रु. {totalCommitteeCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </div>
                          )}
                        </td>
                        <td className="d-print-none" style={{ border: '1px solid #cbd5e1' }}></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
                <div style={{ padding: '0 0.75rem' }}>
                  <Pagination
                    currentPage={projectPagination.currentPage}
                    totalPages={projectPagination.totalPages}
                    totalItems={projectPagination.totalItems}
                    pageSize={projectPagination.pageSize}
                    startIndex={projectPagination.startIndex}
                    endIndex={projectPagination.endIndex}
                    onPageChange={projectPagination.setCurrentPage}
                    onPageSizeChange={projectPagination.setPageSize}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Interactive Cards View (अक्षरेपी, प्रगति टाइमलाइन तथा पूर्ण कार्यहरू) */
            <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
              {projects.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>कुनै रेकर्ड फेला परेन।</div>
              ) : (
                projectPagination.paginatedItems.map((p: any) => {
                  const officeAmt = Number(p.officeCost || p.budget || 0);
                  const committeeAmt = Number(p.committeeCost || 0);
                  const stageKey = p.approvalStage || 'draft';
                  const words = nepaliNumberToWords(officeAmt);

                  return (
                    <div
                      key={p.id}
                      className="dt-card"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '0.9rem',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        borderTop: '4px solid #0f4c81',
                        padding: '1.15rem',
                        backgroundColor: '#ffffff',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                      }}
                    >
                      <div>
                        {/* Header Badges */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '4px' }}>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '4px', backgroundColor: '#e0f2fe', color: '#0369a1', fontWeight: 700 }}>
                              {p.fiscalYear || 'चालु'}
                            </span>
                            <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#334155', fontWeight: 600 }}>
                              {p.wardNumber ? `वडा नं. ${toNepaliNum(p.wardNumber)}` : p.level || 'नगर स्तरिय'}
                            </span>
                          </div>
                          <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '4px', backgroundColor: '#f0fdf4', color: '#16a34a', fontWeight: 700 }}>
                            {p.marfat || 'उपभोक्ता समिति'}
                          </span>
                        </div>

                        {/* Title & Committee */}
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem 0', lineHeight: 1.35 }}>
                          {p.name}
                        </h3>
                        {p.committeeName && (
                          <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500, marginBottom: '0.5rem' }}>
                            👥 {p.committeeName}
                          </div>
                        )}

                        {/* Visual 5-Step Lifecycle Stepper */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px', margin: '0.6rem 0', backgroundColor: '#f8fafc', padding: '6px 8px', borderRadius: '6px' }}>
                          {[
                            { label: '१. दर्ता', done: true },
                            { label: '२. सम्झौता', done: stageKey !== 'draft' },
                            { label: '३. किस्ता', done: ['first_installment', 'running_bill', 'final_bill', 'completed'].includes(stageKey) },
                            { label: '४. अनुगमन', done: (p.monitoringRecords?.length > 0) || ['final_bill', 'completed'].includes(stageKey) },
                            { label: '५. फरफारक', done: stageKey === 'completed' || Boolean(p.farfarakDetails?.isFarfarakDone) },
                          ].map((step, sIdx, sArr) => (
                            <React.Fragment key={step.label}>
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 700,
                                  padding: '2px 5px',
                                  borderRadius: '4px',
                                  backgroundColor: step.done ? '#dcfce7' : '#f1f5f9',
                                  color: step.done ? '#166534' : '#94a3b8',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {step.label}
                              </span>
                              {sIdx < sArr.length - 1 && (
                                <span style={{ fontSize: '0.65rem', color: '#cbd5e1' }}>›</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>

                        {/* Financial Box with Amount in Words */}
                        <div style={{ backgroundColor: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '0.65rem' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.35rem' }}>
                            <div>
                              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>कार्यालय लागत (अनुदान):</span>
                              <div style={{ fontWeight: 800, color: '#0f4c81', fontSize: '0.95rem' }}>रु. {officeAmt.toLocaleString('en-IN')}</div>
                            </div>
                            <div>
                              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>उपभोक्ता सहभागिता:</span>
                              <div style={{ fontWeight: 700, color: '#d97706', fontSize: '0.95rem' }}>रु. {committeeAmt.toLocaleString('en-IN')}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 600, borderTop: '1px dashed #cbd5e1', paddingTop: '4px' }}>
                            अक्षरेपी: {words}
                          </div>
                        </div>

                        {/* Duration & Budget Source */}
                        <div style={{ fontSize: '0.75rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <div><strong>बजेट स्रोत:</strong> {p.budgetSource || 'गाउँपालिका आन्तरिक स्रोत'}</div>
                          <div><strong>म्याद:</strong> {p.startDateBs || 'उपलब्ध छैन'} देखि {p.completionDateBs || 'उपलब्ध छैन'}</div>
                        </div>
                      </div>

                      {/* Action buttons grid */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid #e2e8f0', paddingTop: '0.65rem' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                          <button onClick={() => handleOpenPrintModal(p)} style={actionBtnStyle('#0369a1', '#f0f9ff', '#bae6fd')}>
                            <FileText size={11} />
                            <span>सम्झौता</span>
                          </button>
                          <button onClick={() => handleOpenLettersModal(p, 'bank_rec')} style={actionBtnStyle('#0f766e', '#f0fdfa', '#99f6e4')}>
                            <Building size={11} />
                            <span>बैंक खाता</span>
                          </button>
                          <button onClick={() => handleOpenHoardingModal(p)} style={actionBtnStyle('#b45309', '#fffbeb', '#fde68a')}>
                            <QrCode size={11} />
                            <span>सूचना पाटी</span>
                          </button>
                          <button onClick={() => handleOpenTimeExtModal(p)} style={actionBtnStyle('#6d28d9', '#f5f3ff', '#ddd6fe')}>
                            <Clock size={11} />
                            <span>म्याद थप</span>
                          </button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${canCreateEditProject && canDeleteProject ? 6 : canCreateEditProject || canDeleteProject ? 5 : 4}, 1fr)`, gap: '4px' }}>
                          <button onClick={() => handleOpenApprovalModal(p)} style={actionBtnStyle('#4338ca', '#eef2ff', '#c7d2fe')}>
                            <ShieldCheck size={11} />
                            <span>स्वीकृति</span>
                          </button>
                          <button onClick={() => handleOpenSmsModal(p)} style={actionBtnStyle('#0284c7', '#f0f9ff', '#bae6fd')}>
                            <Smartphone size={11} />
                            <span>SMS</span>
                          </button>
                          <button onClick={() => handleOpenSutraModal(p)} style={actionBtnStyle('#0f4c81', '#eff6ff', '#bfdbfe')}>
                            <FileSpreadsheet size={11} />
                            <span>अडिट</span>
                          </button>
                          <button onClick={() => handleOpenDocsModal(p)} style={actionBtnStyle('#0f766e', '#f0fdfa', '#99f6e4')}>
                            <FolderOpen size={11} />
                            <span>कागजात ({toNepaliNum(Array.isArray(p.documents) ? p.documents.length : 0)})</span>
                          </button>
                          {canCreateEditProject && (
                            <button onClick={() => handleOpenEditModal(p)} style={actionBtnStyle('#2563eb', '#eff6ff', '#bfdbfe')}>
                              <Edit2 size={11} />
                            </button>
                          )}
                          {canDeleteProject && (
                            <button onClick={() => setProjectToDelete(p)} style={actionBtnStyle('#dc2626', '#fef2f2', '#fecaca')}>
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div style={{ marginTop: '1rem', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              <Pagination
                currentPage={projectPagination.currentPage}
                totalPages={projectPagination.totalPages}
                totalItems={projectPagination.totalItems}
                pageSize={projectPagination.pageSize}
                startIndex={projectPagination.startIndex}
                endIndex={projectPagination.endIndex}
                onPageChange={projectPagination.setCurrentPage}
                onPageSizeChange={projectPagination.setPageSize}
              />
            </div>
            </>
          )}
        </div>

      {/* Floating Row Actions Menu (Zero Table Clipping) */}
      {actionMenuState && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: `${actionMenuState.top}px`,
            left: `${actionMenuState.left}px`,
            width: '205px',
            backgroundColor: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.18)',
            padding: '0.35rem',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              const p = actionMenuState.project;
              setActionMenuState(null);
              handleOpenHoardingModal(p);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '0.45rem 0.65rem',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: 'transparent',
              color: '#b45309',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <QrCode size={14} /> नागरिक सूचना पाटी
          </button>

          <button
            type="button"
            onClick={() => {
              const p = actionMenuState.project;
              setActionMenuState(null);
              handleOpenTimeExtModal(p);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '0.45rem 0.65rem',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: 'transparent',
              color: '#6d28d9',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Clock size={14} /> योजना म्याद थप
          </button>

          <button
            type="button"
            onClick={() => {
              const p = actionMenuState.project;
              setActionMenuState(null);
              handleOpenMBModal(p);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '0.45rem 0.65rem',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: 'transparent',
              color: '#0369a1',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Calculator size={14} /> नापी किताब (MB) र किस्ता
          </button>

          <button
            type="button"
            onClick={() => {
              const p = actionMenuState.project;
              setActionMenuState(null);
              handleOpenSmsModal(p);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '0.45rem 0.65rem',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: 'transparent',
              color: '#0284c7',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Smartphone size={14} /> SMS सूचना पठाउनुहोस्
          </button>

          <button
            type="button"
            onClick={() => {
              const p = actionMenuState.project;
              setActionMenuState(null);
              handleOpenSutraModal(p);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '0.45rem 0.65rem',
              border: 'none',
              borderRadius: '6px',
              backgroundColor: 'transparent',
              color: '#0f4c81',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <FileSpreadsheet size={14} /> SuTRA अडिट ट्रेल
          </button>

          {canDeleteProject && (
            <>
              <div style={{ height: '1px', backgroundColor: '#e2e8f0', margin: '2px 0' }} />
              <button
                type="button"
                onClick={() => {
                  const p = actionMenuState.project;
                  setActionMenuState(null);
                  setProjectToDelete(p);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '0.45rem 0.65rem',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: '#fef2f2',
                  color: '#dc2626',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Trash2 size={14} /> आयोजना मेटाउनुहोस्
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
};

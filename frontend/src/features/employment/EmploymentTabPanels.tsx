import React from 'react';
import toast from 'react-hot-toast';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  Clock,
  MapPin,
  Phone,
  Plus,
  Printer,
  QrCode,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { Pagination } from '../../components/common/Pagination';
import {
  SKILL_CATEGORIES,
  type AllocationFormState,
  type LabourDemand,
  type Project,
  type WorkLog,
  type Worker,
} from './employmentTypes';

interface WorkersTabPanelProps {
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  selectedSkill: string;
  setSelectedSkill: (v: string) => void;
  selectedWard: string;
  setSelectedWard: (v: string) => void;
  selectedStatus: string;
  setSelectedStatus: (v: string) => void;
  isWorkersLoading: boolean;
  filteredWorkers: Worker[];
  workerPagination: {
    paginatedItems: Worker[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    startIndex: number;
    endIndex: number;
    setCurrentPage: (p: number) => void;
    setPageSize: (s: number) => void;
  };
  onLogWork: (w: Worker) => void;
  onAllocate: (w: Worker, form: AllocationFormState) => void;
  onOpenCard: (w: Worker) => void;
  onDeleteWorker: (w: Worker) => void;
}

export const WorkersTabPanel: React.FC<WorkersTabPanelProps> = ({
  searchTerm,
  setSearchTerm,
  selectedSkill,
  setSelectedSkill,
  selectedWard,
  setSelectedWard,
  selectedStatus,
  setSelectedStatus,
  isWorkersLoading,
  filteredWorkers,
  workerPagination,
  onLogWork,
  onAllocate,
  onOpenCard,
  onDeleteWorker,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        style={{
          background: '#fff',
          padding: '1rem 1.25rem',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flex: 1, minWidth: '280px', position: 'relative' }}>
          <Search
            size={18}
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
          />
          <input
            type="text"
            placeholder="श्रमिक संकेत, नाम, नागरिकता वा फोन खोज्नुहोस्..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '0.6rem 1rem 0.6rem 2.4rem',
              borderRadius: '8px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <select
            value={selectedSkill}
            onChange={(e) => setSelectedSkill(e.target.value)}
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '8px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.85rem',
              background: '#fff',
              outline: 'none',
            }}
          >
            <option value="all">सबै सीप वर्ग (All Skills)</option>
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '8px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.85rem',
              background: '#fff',
              outline: 'none',
            }}
          >
            <option value="all">सबै वडा (All Wards)</option>
            {getTenantWardNumbers().map((w) => (
              <option key={w} value={w}>
                वडा नं. {w}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '8px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.85rem',
              background: '#fff',
              outline: 'none',
            }}
          >
            <option value="all">सबै अवस्था (Status)</option>
            <option value="सूचीकृत">सूचीकृत (Registered)</option>
            <option value="परिचालित">परिचालित (Deployed)</option>
            <option value="१०० दिन">१०० दिन सम्पन्न (Completed)</option>
          </select>
        </div>
      </div>

      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
        }}
      >
        <div className="dt-responsive-table-wrapper">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
              <tr>
                <th style={{ padding: '0.85rem 1rem' }}>संकेत नं</th>
                <th style={{ padding: '0.85rem 1rem' }}>श्रमिकको नाम / सम्पर्क</th>
                <th style={{ padding: '0.85rem 1rem' }}>सीप वर्ग र तह</th>
                <th style={{ padding: '0.85rem 1rem' }}>वडा / टोल</th>
                <th style={{ padding: '0.85rem 1rem' }}>दैनिक ज्याला</th>
                <th style={{ padding: '0.85rem 1rem' }}>परिचालित आयोजना</th>
                <th style={{ padding: '0.85rem 1rem' }}>१०० दिने कार्य दिन प्रगति</th>
                <th style={{ padding: '0.85rem 1rem' }}>कुल भुक्तानी</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>अवस्था</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>कार्य (Actions)</th>
              </tr>
            </thead>
            <tbody>
              {isWorkersLoading ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                    श्रम बैंक डेटा लोड हुँदैछ...
                  </td>
                </tr>
              ) : filteredWorkers.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8' }}>
                    कुनै श्रमिक फेला परेन।
                  </td>
                </tr>
              ) : (
                workerPagination.paginatedItems.map((w) => {
                  const daysWorked = w.totalDaysWorked || w.total_days_worked || 0;
                  const progressPct = Math.min(Math.round((daysWorked / 100) * 100), 100);
                  const dailyWage = w.dailyWageRate || w.daily_wage_rate || 850;
                  const totalPaid = w.totalWagePaid || w.total_wage_paid || 0;

                  return (
                    <tr key={w.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                      <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#047857' }}>
                        {w.workerId || w.worker_id}
                      </td>

                      <td style={{ padding: '0.8rem 1rem' }}>
                        <div style={{ fontWeight: 700, color: '#1e293b' }}>{w.fullName || w.full_name}</div>
                        <div
                          style={{
                            fontSize: '0.72rem',
                            color: '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginTop: '0.15rem',
                          }}
                        >
                          <Phone size={12} /> {w.phone || w.contactPhone || w.contact_phone || w.citizenshipNo || w.citizenship_no}
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 1rem' }}>
                        <span
                          style={{
                            background: '#ecfdf5',
                            color: '#065f46',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            display: 'inline-block',
                          }}
                        >
                          {w.skillCategory || w.skill_category}
                        </span>
                        <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.15rem' }}>
                          {w.skillLevel || w.skill_level || 'सामान्य'}
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 1rem' }}>
                        <div style={{ fontWeight: 600, color: '#334155' }}>वडा नं. {w.wardNumber || w.ward_number}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          {w.tole || w.toleVillage || w.tole_village || 'गाम्चेत'}
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#1e293b' }}>
                        रु. {dailyWage.toLocaleString('ne-NP')}/दिन
                      </td>

                      <td style={{ padding: '0.8rem 1rem', maxWidth: '200px' }}>
                        {w.allocatedProject || w.allocated_project ? (
                          <div style={{ color: '#1e40af', fontWeight: 600, fontSize: '0.8rem', lineHeight: 1.3 }}>
                            {w.allocatedProject || w.allocated_project}
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.8rem' }}>खटाउन बाँकी</span>
                        )}
                      </td>

                      <td style={{ padding: '0.8rem 1rem', minWidth: '150px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                          <strong style={{ color: daysWorked >= 100 ? '#10b981' : '#d97706' }}>{daysWorked} दिन</strong>
                          <span style={{ color: '#64748b' }}>१०० दिन लक्ष्य</span>
                        </div>
                        <div style={{ width: '100%', height: '7px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${progressPct}%`,
                              height: '100%',
                              background: daysWorked >= 100 ? '#10b981' : progressPct > 50 ? '#3b82f6' : '#f59e0b',
                              transition: 'width 0.3s ease',
                            }}
                          />
                        </div>
                      </td>

                      <td style={{ padding: '0.8rem 1rem', fontWeight: 800, color: '#0f766e' }}>
                        रु. {totalPaid.toLocaleString('ne-NP')}
                      </td>

                      <td style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>
                        <span
                          style={{
                            background: (w.status || '').includes('१०० दिन')
                              ? '#dcfce7'
                              : (w.status || '').includes('परिचालित')
                              ? '#dbeafe'
                              : '#fef3c7',
                            color: (w.status || '').includes('१०० दिन')
                              ? '#15803d'
                              : (w.status || '').includes('परिचालित')
                              ? '#1e40af'
                              : '#b45309',
                            padding: '0.25rem 0.6rem',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {w.status || 'सूचीकृत'}
                        </span>
                      </td>

                      <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            onClick={() => onLogWork(w)}
                            title="कार्य दिन हाजिरी लग थप्नुहोस्"
                            style={{
                              padding: '0.35rem 0.55rem',
                              background: '#fffbeb',
                              border: '1px solid #fde68a',
                              color: '#b45309',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '2px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            <Clock size={12} /> हाजिरी
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onAllocate(w, {
                                projectTitle: w.allocatedProject || w.allocated_project || '',
                                days: 30,
                                dailyWageRate: dailyWage,
                              })
                            }
                            title="आयोजनामा परिचालन गर्नुहोस्"
                            style={{
                              padding: '0.35rem 0.55rem',
                              background: '#eff6ff',
                              border: '1px solid #bfdbfe',
                              color: '#1e40af',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '2px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            <Send size={12} /> परिचालन
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenCard(w)}
                            title="श्रम कार्ड हेर्नुहोस्"
                            style={{
                              padding: '0.35rem 0.5rem',
                              background: '#ecfdf5',
                              border: '1px solid #a7f3d0',
                              color: '#047857',
                              borderRadius: '6px',
                              cursor: 'pointer',
                            }}
                          >
                            <QrCode size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteWorker(w)}
                            title="हटाउनुहोस्"
                            style={{
                              padding: '0.35rem 0.5rem',
                              background: '#fef2f2',
                              border: '1px solid #fecaca',
                              color: '#dc2626',
                              borderRadius: '6px',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={14} />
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
          currentPage={workerPagination.currentPage}
          totalPages={workerPagination.totalPages}
          totalItems={workerPagination.totalItems}
          pageSize={workerPagination.pageSize}
          startIndex={workerPagination.startIndex}
          endIndex={workerPagination.endIndex}
          onPageChange={workerPagination.setCurrentPage}
          onPageSizeChange={workerPagination.setPageSize}
        />
      </div>
    </div>
  );
};

interface ProjectsTabPanelProps {
  projects: Project[];
  onOpenAddProject: () => void;
}

export const ProjectsTabPanel: React.FC<ProjectsTabPanelProps> = ({ projects, onOpenAddProject }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
            प्रधानमन्त्री रोजगार कार्यक्रम (PMEP) पूर्वाधार आयोजनाहरू
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            वडास्तरमा सञ्चालित श्रममूलक सामुदायिक आयोजना, बजेट र मानव-दिन प्रगति
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddProject}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.65rem 1.25rem',
            background: '#1e40af',
            border: 'none',
            borderRadius: '10px',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.85rem',
            boxShadow: '0 4px 10px rgba(30, 64, 175, 0.3)',
          }}
        >
          <Plus size={16} /> नयाँ आयोजना थप्नुहोस्
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        {projects.map((p) => {
          const targetDays = p.target_person_days || 100;
          const completedDays = p.completed_person_days || 0;
          const pct = Math.min(Math.round((completedDays / targetDays) * 100), 100);

          return (
            <div
              key={p.id}
              style={{
                background: '#fff',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                padding: '1.35rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span
                    style={{
                      background: '#eff6ff',
                      color: '#1e40af',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {p.project_code}
                  </span>
                  <span
                    style={{
                      background: p.status.includes('सम्पन्न') ? '#dcfce7' : '#dbeafe',
                      color: p.status.includes('सम्पन्न') ? '#15803d' : '#1e40af',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '12px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {p.status}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: '#0f172a', lineHeight: 1.35 }}>
                  {p.title}
                </h3>

                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <MapPin size={14} color="#059669" /> वडा नं. {p.ward_number} ({p.tole_village || 'गाउँ'})
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Users size={14} color="#2563eb" /> {p.workers_count || 0} जना परिचालित
                  </span>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.3rem' }}>
                    <span style={{ fontWeight: 600, color: '#334155' }}>
                      सम्पन्न श्रम-दिन: <strong style={{ color: '#059669' }}>{completedDays}</strong> / {targetDays} दिन
                    </span>
                    <strong style={{ color: pct >= 100 ? '#10b981' : '#2563eb' }}>{pct}%</strong>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: pct >= 100 ? '#10b981' : 'linear-gradient(90deg, #3b82f6 0%, #1d4ed8 100%)',
                        borderRadius: '4px',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div
                style={{
                  paddingTop: '0.85rem',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.82rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>विनियोजित बजेट</div>
                  <div style={{ fontWeight: 800, color: '#0f766e', fontSize: '0.95rem' }}>
                    रु. {Number(p.allocated_budget || 0).toLocaleString('ne-NP')}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>सुपरभाइजर</div>
                  <div style={{ fontWeight: 600, color: '#334155' }}>{p.supervisor_name || 'प्राविधिक अधिकृत'}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AttendanceTabPanelProps {
  workLogs: WorkLog[];
  isLogsLoading: boolean;
  onAddLog: () => void;
  onDisburse: (logId: string) => void;
}

export const AttendanceTabPanel: React.FC<AttendanceTabPanelProps> = ({
  workLogs,
  isLogsLoading,
  onAddLog,
  onDisburse,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
            कार्य दिन तथा दैनिक हाजिरी ट्र्याकिङ लग
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            रोजगारीको हक सम्बन्धी ऐन बमोजिम प्रत्येक श्रमिकको कार्य दिन प्रविष्टि, आयोजना खटनपटन र ज्याला गणना
          </p>
        </div>
        <button
          type="button"
          onClick={onAddLog}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.65rem 1.25rem',
            background: '#d97706',
            border: 'none',
            borderRadius: '10px',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.85rem',
            boxShadow: '0 4px 10px rgba(217, 119, 6, 0.3)',
          }}
        >
          <Plus size={16} /> हाजिरी लग थप्नुहोस्
        </button>
      </div>

      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
        }}
      >
        <div className="dt-responsive-table-wrapper">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
              <tr>
                <th style={{ padding: '0.85rem 1rem' }}>मिति (वि.सं.)</th>
                <th style={{ padding: '0.85rem 1rem' }}>श्रमिक संकेत नं</th>
                <th style={{ padding: '0.85rem 1rem' }}>श्रमिकको नाम</th>
                <th style={{ padding: '0.85rem 1rem' }}>कार्यरत आयोजना</th>
                <th style={{ padding: '0.85rem 1rem' }}>वडा नं</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>काम गरेको दिन</th>
                <th style={{ padding: '0.85rem 1rem' }}>दैनिक ज्याला</th>
                <th style={{ padding: '0.85rem 1rem' }}>कुल ज्याला रकम</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>निकासा अवस्था</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>कार्य</th>
              </tr>
            </thead>
            <tbody>
              {isLogsLoading ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                    हाजिरी लग डेटा लोड हुँदैछ...
                  </td>
                </tr>
              ) : workLogs.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '2.5rem', color: '#94a3b8' }}>
                    कुनै कार्य लग फेला परेन।
                  </td>
                </tr>
              ) : (
                workLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 600, color: '#334155' }}>{log.work_date_bs}</td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#047857' }}>{log.worker_id}</td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#0f172a' }}>{log.worker_name}</td>
                    <td style={{ padding: '0.8rem 1rem', color: '#1e40af', fontWeight: 600, maxWidth: '240px' }}>
                      {log.project_title}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', color: '#475569' }}>वडा नं. {log.ward_number}</td>
                    <td style={{ padding: '0.8rem 1rem', textAlign: 'center', fontWeight: 800, color: '#d97706' }}>
                      {log.days_worked} दिन
                    </td>
                    <td style={{ padding: '0.8rem 1rem', color: '#475569' }}>
                      रु. {Number(log.daily_wage_rate || 850).toLocaleString('ne-NP')}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 800, color: '#0f766e' }}>
                      रु. {Number(log.wage_amount || 0).toLocaleString('ne-NP')}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>
                      <span
                        style={{
                          background: log.payout_status.includes('सम्पन्न') ? '#dcfce7' : '#fef3c7',
                          color: log.payout_status.includes('सम्पन्न') ? '#15803d' : '#b45309',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '12px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      >
                        {log.payout_status}
                      </span>
                    </td>
                    <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                      {!log.payout_status.includes('सम्पन्न') ? (
                        <button
                          type="button"
                          onClick={() => onDisburse(log.id)}
                          style={{
                            padding: '0.35rem 0.65rem',
                            background: '#10b981',
                            border: 'none',
                            borderRadius: '6px',
                            color: '#fff',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          निकासा प्रमाणित
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>
                          {log.voucher_no || 'सम्पन्न'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface PayrollTabPanelProps {
  workers: Worker[];
}

export const PayrollTabPanel: React.FC<PayrollTabPanelProps> = ({ workers }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
            श्रम बैंक प्रत्यक्ष बैंक खाता ज्याला निकासा भरपाई
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            पारदर्शी ई-भुक्तानी: राष्ट्रिय वाणिज्य बैंक तथा नेपाल बैंक लि. मार्फत श्रमिकको खातामा सिधै रकम निकासा
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.65rem 1.25rem',
            background: '#0f766e',
            border: 'none',
            borderRadius: '10px',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.85rem',
            boxShadow: '0 4px 10px rgba(15, 118, 110, 0.3)',
          }}
        >
          <Printer size={16} /> बैंक निकासा भरपाई प्रिन्ट (Print Payroll)
        </button>
      </div>

      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
        }}
      >
        <div className="dt-responsive-table-wrapper">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead style={{ background: '#f0fdfa', borderBottom: '2px solid #ccfbf1', color: '#134e4a' }}>
              <tr>
                <th style={{ padding: '0.85rem 1rem' }}>क्र.सं.</th>
                <th style={{ padding: '0.85rem 1rem' }}>श्रमिक संकेत नं</th>
                <th style={{ padding: '0.85rem 1rem' }}>श्रमिकको नाम</th>
                <th style={{ padding: '0.85rem 1rem' }}>वडा नं</th>
                <th style={{ padding: '0.85rem 1rem' }}>बैंकको नाम</th>
                <th style={{ padding: '0.85rem 1rem' }}>बैंक खाता नम्बर</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>काम गरेको दिन</th>
                <th style={{ padding: '0.85rem 1rem' }}>दैनिक दर</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>कुल निकासा रकम</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>भुक्तानी स्थिति</th>
              </tr>
            </thead>
            <tbody>
              {workers.map((w, idx) => {
                const daysWorked = w.totalDaysWorked || w.total_days_worked || 0;
                const dailyWage = w.dailyWageRate || w.daily_wage_rate || 850;
                const totalWage = w.totalWagePaid || w.total_wage_paid || daysWorked * dailyWage;

                return (
                  <tr key={w.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.8rem 1rem', color: '#64748b' }}>{idx + 1}</td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#047857' }}>
                      {w.workerId || w.worker_id}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                      {w.fullName || w.full_name}
                    </td>
                    <td style={{ padding: '0.8rem 1rem' }}>वडा नं. {w.wardNumber || w.ward_number}</td>
                    <td style={{ padding: '0.8rem 1rem', color: '#0f766e', fontWeight: 600 }}>
                      {w.bankName || w.bank_name || 'नेपाल बैंक लि.'}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', fontFamily: 'monospace', fontWeight: 600, color: '#334155' }}>
                      {w.bankAccountNo || w.bank_account_no || 'खाता विवरण प्राप्त हुन बाँकी'}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', textAlign: 'center', fontWeight: 700 }}>{daysWorked} दिन</td>
                    <td style={{ padding: '0.8rem 1rem' }}>रु. {dailyWage.toLocaleString('ne-NP')}</td>
                    <td style={{ padding: '0.8rem 1rem', textAlign: 'right', fontWeight: 800, color: '#0f766e', fontSize: '0.95rem' }}>
                      रु. {totalWage.toLocaleString('ne-NP')}
                    </td>
                    <td style={{ padding: '0.8rem 1rem', textAlign: 'center' }}>
                      <span
                        style={{
                          background: daysWorked > 0 ? '#dcfce7' : '#f1f5f9',
                          color: daysWorked > 0 ? '#15803d' : '#64748b',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '12px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}
                      >
                        {daysWorked > 0 ? 'बैंक निकासा प्रमाणित' : 'प्रक्रियामा'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface DemandsTabPanelProps {
  demands: LabourDemand[];
  onOpenAddDemand: () => void;
}

export const DemandsTabPanel: React.FC<DemandsTabPanelProps> = ({ demands, onOpenAddDemand }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
            निजी क्षेत्र तथा स्थानीय रोजगार माग र श्रमिक मिलान (Job Matching)
          </h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            स्थानीय कृषि फार्म, उद्योग, निर्माण व्यवसायी तथा होटलबाट आएका जनशक्ति माग र श्रम बैंकबाट सिफारिस
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddDemand}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.65rem 1.25rem',
            background: '#7c3aed',
            border: 'none',
            borderRadius: '10px',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '0.85rem',
            boxShadow: '0 4px 10px rgba(124, 58, 237, 0.3)',
          }}
        >
          <Plus size={16} /> नयाँ रोजगार माग दर्ता
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
        {demands.map((d) => (
          <div
            key={d.id}
            style={{
              background: '#fff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '1.35rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span
                  style={{
                    background: '#f5f3ff',
                    color: '#6d28d9',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  वडा नं. {d.ward_number}
                </span>
                <span
                  style={{
                    background: d.status.includes('सम्पन्न')
                      ? '#dcfce7'
                      : d.status.includes('सिफारिस')
                      ? '#dbeafe'
                      : '#fef3c7',
                    color: d.status.includes('सम्पन्न')
                      ? '#15803d'
                      : d.status.includes('सिफारिस')
                      ? '#1e40af'
                      : '#b45309',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '12px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  {d.status}
                </span>
              </div>

              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0 0 0.4rem 0', color: '#0f172a' }}>
                {d.employer_name}
              </h3>

              <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.75rem' }}>
                <strong>आवश्यक सीप:</strong> <span style={{ color: '#065f46', fontWeight: 600 }}>{d.skill_required}</span>
              </div>

              <div
                style={{
                  background: '#f8fafc',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  color: '#334155',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  माग संख्या: <strong>{d.required_count} जना</strong>
                </div>
                <div>
                  प्रस्तावित ज्याला: <strong>रु. {Number(d.daily_wage_offered || 1000).toLocaleString('ne-NP')}/दिन</strong>
                </div>
                <div>
                  कार्य अवधि: <strong>{d.work_duration_days} दिन</strong>
                </div>
              </div>
            </div>

            <div
              style={{
                paddingTop: '0.75rem',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.8rem',
                color: '#64748b',
              }}
            >
              <div>
                सम्पर्क: <strong>{d.contact_person || 'रोजगारदाता'}</strong> ({d.contact_phone || '-'})
              </div>
              <button
                type="button"
                onClick={() => {
                  toast.success(`${d.employer_name} को लागि श्रम बैंकबाट श्रमिक सिफारिस प्रक्रिया सुरु गरियो।`);
                }}
                style={{
                  padding: '0.35rem 0.65rem',
                  background: '#7c3aed',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                श्रमिक सिफारिस
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

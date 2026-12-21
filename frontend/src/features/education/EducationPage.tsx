import React, { Suspense, lazy, useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { sectoralApi } from '../../api/sectoral';
import {
  GraduationCap,
  Users,
  School as SchoolIcon,
  Laptop,
  BookOpen,
  Utensils,
  Search,
  MapPin,
  Phone,
  Plus,
  Download,
  Award,
  ExternalLink,
  Edit,
  BarChart3,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import { Pagination } from '../../components/common/Pagination';
import { usePagination } from '../../hooks/usePagination';

const SchoolModal = lazy(() =>
  import('./components/SchoolModal').then((m) => ({ default: m.SchoolModal }))
);
const StudentModal = lazy(() =>
  import('./components/StudentModal').then((m) => ({ default: m.StudentModal }))
);
const TeacherModal = lazy(() =>
  import('./components/TeacherModal').then((m) => ({ default: m.TeacherModal }))
);
const EducationExcelImportModal = lazy(() =>
  import('./components/EducationExcelImportModal').then((m) => ({
    default: m.EducationExcelImportModal,
  }))
);
const SchoolDetailModal = lazy(() =>
  import('./components/SchoolDetailModal').then((m) => ({ default: m.SchoolDetailModal }))
);
const AssessmentsTab = lazy(() =>
  import('./components/AssessmentsTab').then((m) => ({ default: m.AssessmentsTab }))
);
const EducationSecondaryTabs = lazy(() =>
  import('./components/EducationSecondaryTabs').then((m) => ({
    default: m.EducationSecondaryTabs,
  }))
);
import type { School, Student, Teacher } from '../../types/education';

export const EducationPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'schools' | 'students' | 'teachers' | 'nutrition' | 'analytics' | 'assessments'>('schools');
  const [selectedWard, setSelectedWard] = useState<number>(0);
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<Partial<School> | null>(null);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [isEducationExcelModalOpen, setIsEducationExcelModalOpen] = useState(false);
  const [educationExcelInitialTab, setEducationExcelInitialTab] = useState<'schools' | 'students' | 'teachers'>('schools');
  const [selectedReportSchool, setSelectedReportSchool] = useState<School | null>(null);

  // Queries
  const { data: schools = [], isLoading: isSchoolsLoading } = useQuery({
    queryKey: ['education-schools', selectedWard],
    queryFn: () => sectoralApi.getSchools(selectedWard),
  });

  const { data: stats } = useQuery({
    queryKey: ['education-overview'],
    queryFn: () => sectoralApi.getEducationOverview(),
  });

  const { data: students = [], isLoading: isStudentsLoading } = useQuery({
    queryKey: ['education-students'],
    queryFn: () => sectoralApi.getStudents(),
  });

  const { data: teachers = [], isLoading: isTeachersLoading } = useQuery({
    queryKey: ['education-teachers'],
    queryFn: () => sectoralApi.getTeachers(),
  });

  // Mutations
  const createSchoolMutation = useMutation({
    mutationFn: (data: Partial<School>) => sectoralApi.createSchool(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education-schools'] });
      queryClient.invalidateQueries({ queryKey: ['education-overview'] });
      queryClient.invalidateQueries({ queryKey: ['gis-facilities'] });
    },
  });

  const updateSchoolMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<School> }) => sectoralApi.updateSchool(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education-schools'] });
      queryClient.invalidateQueries({ queryKey: ['education-overview'] });
      queryClient.invalidateQueries({ queryKey: ['gis-facilities'] });
    },
  });

  const createStudentMutation = useMutation({
    mutationFn: (data: Partial<Student>) => sectoralApi.createStudent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education-students'] });
      queryClient.invalidateQueries({ queryKey: ['education-overview'] });
    },
  });

  const createTeacherMutation = useMutation({
    mutationFn: (data: Partial<Teacher>) => sectoralApi.createTeacher(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education-teachers'] });
      queryClient.invalidateQueries({ queryKey: ['education-overview'] });
    },
  });

  const safeSchools = Array.isArray(schools) ? schools : [];
  const filteredSchools = safeSchools.filter((s) => {
    const term = (searchTerm || '').toLowerCase();
    const nameNep = (s.nameNepali || s.name || '').toLowerCase();
    const loc = (s.location || s.tole || '').toLowerCase();
    const principal = (s.principalName || '').toLowerCase();
    const emis = (s.code || s.emisCode || '').toLowerCase();

    const matchesSearch =
      !term ||
      nameNep.includes(term) ||
      loc.includes(term) ||
      principal.includes(term) ||
      emis.includes(term);

    const matchesLevel = selectedLevel === 'all' || s.level === selectedLevel;

    return matchesSearch && matchesLevel;
  });

  const schoolPagination = usePagination(filteredSchools, 20, `${searchTerm}-${selectedLevel}`);

  // Export to CSV
  const handleExportSchools = () => {
    const headers = ['EMIS कोड,विद्यालयको नाम,वडा,टोल,तह,प्रकार,प्रधानाध्यापक,सम्पर्क,विद्यार्थी संख्या,शिक्षक संख्या,ICT ल्याब,पुस्तकालय'];
    const rows = filteredSchools.map((s) =>
      `"${s.emisCode || s.code}","${s.nameNepali || s.name}","${s.wardNumber}","${s.tole || s.location || ''}","${s.level}","${s.type || 'सामुदायिक'}","${s.principalName || ''}","${s.contactNumber || s.contactPhone || ''}","${s.totalStudents}","${s.totalTeachers}","${s.hasIctLab ? 'छ' : 'छैन'}","${s.hasLibrary ? 'छ' : 'छैन'}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Panchpokhari_Schools_W${selectedWard || 'All'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              शिक्षा सूचना व्यवस्थापन प्रणाली (MunSMS)
            </h1>
            <span
              style={{
                fontSize: '0.75rem',
                backgroundColor: '#dbeafe',
                color: '#1e40af',
                padding: '0.2rem 0.5rem',
                borderRadius: '9999px',
                fontWeight: 600,
              }}
            >
              EduQSMS Integrated
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', margin: 0 }}>
            पाँचपोखरी थाङपालका २५ वटै सामुदायिक तथा संस्थागत विद्यालयहरू, विद्यार्थी भर्ना, शिक्षक दरबन्दी र दिवा खाजा कार्यक्रम
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => window.open('/gis-map?filter=education', '_blank')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.85rem',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(15, 23, 42, 0.25)',
            }}
          >
            🗺️ GIS नक्सामा विद्यालयहरू
          </button>
          <button
            type="button"
            onClick={() => {
              setEducationExcelInitialTab(activeTab === 'students' ? 'students' : activeTab === 'teachers' ? 'teachers' : 'schools');
              setIsEducationExcelModalOpen(true);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.85rem',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              padding: '0.55rem 1rem',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
            }}
            title="शिक्षा प्रणाली Excel / CSV एकमुष्ट डेटा अपलोड"
          >
            <FileSpreadsheet size={16} /> Excel फाइल अपलोड
          </button>
          <button
            onClick={() => {
              setEditingSchool(null);
              setIsSchoolModalOpen(true);
            }}
            className="dt-btn dt-btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <Plus size={16} /> नयाँ विद्यालय दर्ता
          </button>
          <button
            onClick={() => setIsStudentModalOpen(true)}
            className="dt-btn dt-btn-outline"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <GraduationCap size={16} /> विद्यार्थी भर्ना
          </button>
          <button
            onClick={() => setIsTeacherModalOpen(true)}
            className="dt-btn dt-btn-outline"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
          >
            <Users size={16} /> शिक्षक दर्ता
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/gon-sync')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              backgroundColor: '#1e3a8a',
              color: '#ffffff',
              padding: '0.52rem 0.9rem',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={15} /> IEMIS GoN Hub
          </button>
          <button
            type="button"
            onClick={async () => {
              await api.post('/education/iemis/recalculate-counts', {});
              queryClient.invalidateQueries({ queryKey: ['education-schools'] });
              queryClient.invalidateQueries({ queryKey: ['education-overview'] });
            }}
            className="dt-btn dt-btn-outline"
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem' }}
            title="विद्यार्थी/शिक्षक दर्ता अनुसार विद्यालय संख्या स्वतः मिलान गर्नुहोस्"
          >
            <RefreshCw size={14} /> IEMIS मिलान
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#2563eb' }}>
            <SchoolIcon size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>कुल विद्यालयहरू</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{stats?.totalSchools ?? schools.length} वटा</div>
            <div style={{ fontSize: '0.7rem', color: '#16a34a' }}>
              {schools.filter((s) => String(s.type || '').includes('सामुदायिक')).length} सामुदायिक / {schools.filter((s) => String(s.type || '').includes('संस्थागत')).length} संस्थागत
            </div>
          </div>
        </div>

        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
            <GraduationCap size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>कुल विद्यार्थी</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{stats?.totalStudents ?? students.length} जना</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              IEMIS दर्ता रोस्टर: {students.length} जना
            </div>
          </div>
        </div>

        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#7c3aed' }}>
            <Users size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>शिक्षक दरबन्दी</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{stats?.totalTeachers ?? teachers.length} जना</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>अनुपात {stats?.ptr || 'N/A'}</div>
          </div>
        </div>

        <div className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#d97706' }}>
            <Utensils size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>दिवा खाजा लाभान्वित</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{stats?.mealsBeneficiaries ?? 0} बालबालिका</div>
            <div style={{ fontSize: '0.7rem', color: '#16a34a' }}>दैनिक ताजा पौष्टिक खाजा</div>
          </div>
        </div>
      </div>

      {/* Official Nepal Gov Balanced 3×2 Tab Dock */}
      <div className="gov-tab-dock gov-tab-dock--3" role="tablist" aria-label="शिक्षा व्यवस्थापन खण्डहरू">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'schools'}
          onClick={() => setActiveTab('schools')}
          className={`gov-tab-btn${activeTab === 'schools' ? ' active' : ''}`}
        >
          <SchoolIcon size={16} />
          <span>१. विद्यालय निर्देशिका (Schools)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'students'}
          onClick={() => setActiveTab('students')}
          className={`gov-tab-btn${activeTab === 'students' ? ' active' : ''}`}
        >
          <GraduationCap size={16} />
          <span>२. विद्यार्थी तथा IEMIS (Students)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'teachers'}
          onClick={() => setActiveTab('teachers')}
          className={`gov-tab-btn${activeTab === 'teachers' ? ' active' : ''}`}
        >
          <Users size={16} />
          <span>३. शिक्षक तथा कर्मचारी (Teachers)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'nutrition'}
          onClick={() => setActiveTab('nutrition')}
          className={`gov-tab-btn${activeTab === 'nutrition' ? ' active' : ''}`}
        >
          <Utensils size={16} />
          <span>४. दिवा खाजा अनुगमन (Meals)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'analytics'}
          onClick={() => setActiveTab('analytics')}
          className={`gov-tab-btn${activeTab === 'analytics' ? ' active' : ''}`}
        >
          <BarChart3 size={16} />
          <span>५. शैक्षिक नतिजा र पूर्वाधार (Analytics)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'assessments'}
          onClick={() => setActiveTab('assessments')}
          className={`gov-tab-btn${activeTab === 'assessments' ? ' active' : ''}`}
        >
          <Award size={16} />
          <span>६. परीक्षा मूल्याङ्कन तथा लब्धाङ्क</span>
        </button>
      </div>

      {/* Tab Content: Schools Directory */}
      {activeTab === 'schools' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Filter Bar */}
          <div
            className="dt-card"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 1rem',
            }}
          >
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(Number(e.target.value))}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  fontSize: '0.875rem',
                  backgroundColor: 'white',
                }}
              >
                <option value={0}>सबै वडाहरू (All Wards)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>
                    वडा नं. {w}
                  </option>
                ))}
              </select>

              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  fontSize: '0.875rem',
                  backgroundColor: 'white',
                }}
              >
                <option value="all">सबै तहहरू (All Levels)</option>
                <option value="secondary">माध्यमिक (१-१० / १-१२)</option>
                <option value="basic">आधारभूत (१-८)</option>
              </select>

              <button
                onClick={handleExportSchools}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  backgroundColor: 'white',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                <Download size={15} /> CSV डाउनलोड
              </button>
            </div>

            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                placeholder="विद्यालय वा EMIS कोड खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem 0.45rem 2rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  fontSize: '0.875rem',
                  outline: 'none',
                  minWidth: '240px',
                }}
              />
            </div>
          </div>

          {/* School Directory Table */}
          <div className="dt-card">
            {isSchoolsLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>तथ्याङ्क लोड हुँदैछ...</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.75rem' }}>EMIS / कोड</th>
                      <th style={{ padding: '0.75rem' }}>विद्यालयको नाम</th>
                      <th style={{ padding: '0.75rem' }}>तह तथा प्रकार</th>
                      <th style={{ padding: '0.75rem' }}>वडा / स्थान</th>
                      <th style={{ padding: '0.75rem' }}>प्रधानाध्यापक</th>
                      <th style={{ padding: '0.75rem' }}>विद्यार्थी / शिक्षक</th>
                      <th style={{ padding: '0.75rem' }}>भौतिक पूर्वाधार</th>
                      <th style={{ padding: '0.75rem' }}>सम्पर्क / पोर्टल</th>
                      <th style={{ padding: '0.75rem' }}>कार्य</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schoolPagination.paginatedItems.map((s) => (
                      <tr key={s.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.75rem' }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              backgroundColor: '#f1f5f9',
                              padding: '0.2rem 0.4rem',
                              borderRadius: '4px',
                              fontSize: '0.8rem',
                            }}
                          >
                            {s.emisCode || s.code}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem', fontWeight: 600, color: 'var(--text-main)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <SchoolIcon size={16} color="var(--primary)" />
                            <span>{s.nameNepali || s.name}</span>
                          </div>
                          {s.nameEnglish && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                              {s.nameEnglish}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <span
                              style={{
                                padding: '0.15rem 0.45rem',
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                display: 'inline-block',
                                width: 'fit-content',
                                backgroundColor:
                                  s.level === 'secondary'
                                    ? 'rgba(37, 99, 235, 0.1)'
                                    : 'rgba(16, 185, 129, 0.1)',
                                color:
                                  s.level === 'secondary'
                                    ? '#2563eb'
                                    : '#10b981',
                              }}
                            >
                              {s.levelDetails || (s.level === 'secondary' ? 'माध्यमिक' : 'आधारभूत')}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {s.type === 'private' ? 'संस्थागत (Private)' : 'सामुदायिक (Community)'}
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <MapPin size={14} color="var(--text-muted)" />
                            <span>वडा {s.wardNumber} {s.tole ? `(${s.tole})` : ''}</span>
                          </div>
                          {s.latitude && s.longitude && (
                            <span style={{ fontSize: '0.7rem', color: '#0284c7', fontFamily: 'monospace', display: 'block', marginTop: '0.15rem' }}>
                              📍 {s.latitude.toFixed(4)}, {s.longitude.toFixed(4)}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem' }}>{s.principalName || 'प्र.अ.'}</td>
                        <td style={{ padding: '0.75rem' }}>
                          <div>
                            <strong>{s.totalStudents}</strong> विद्यार्थी
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
                              ({s.femaleStudents || Math.round(s.totalStudents * 0.5)} छात्रा / {s.totalTeachers} शिक्षक)
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <span
                              title={s.hasIctLab ? 'कम्प्युटर ल्याब उपलब्ध' : 'कम्प्युटर ल्याब छैन'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.2rem',
                                padding: '0.15rem 0.35rem',
                                borderRadius: '4px',
                                fontSize: '0.7rem',
                                backgroundColor: s.hasIctLab ? '#dcfce7' : '#f1f5f9',
                                color: s.hasIctLab ? '#166534' : '#94a3b8',
                              }}
                            >
                              <Laptop size={12} /> ICT
                            </span>
                            <span
                              title={s.hasLibrary ? 'पुस्तकालय उपलब्ध' : 'पुस्तकालय छैन'}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.2rem',
                                padding: '0.15rem 0.35rem',
                                borderRadius: '4px',
                                fontSize: '0.7rem',
                                backgroundColor: s.hasLibrary ? '#dcfce7' : '#f1f5f9',
                                color: s.hasLibrary ? '#166534' : '#94a3b8',
                              }}
                            >
                              <BookOpen size={12} /> Library
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <a
                              href={`tel:${s.contactNumber || s.contactPhone}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                color: 'var(--primary)',
                                textDecoration: 'none',
                                fontSize: '0.8rem',
                                fontWeight: 500,
                              }}
                            >
                              <Phone size={12} />
                              <span>{s.contactNumber || s.contactPhone || '९८...'}</span>
                            </a>
                            {s.portalUrl && (
                              <a
                                href={s.portalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem',
                                  color: '#059669',
                                  textDecoration: 'none',
                                  fontSize: '0.75rem',
                                }}
                              >
                                <ExternalLink size={11} /> पोर्टल
                              </a>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem', display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => setSelectedReportSchool(s)}
                            title="आधिकारिक विद्यालय रिपोर्ट कार्ड हेर्नुहोस् र प्रिन्ट गर्नुहोस्"
                            style={{
                              background: '#ecfdf5',
                              border: '1px solid #a7f3d0',
                              borderRadius: '4px',
                              padding: '0.25rem 0.5rem',
                              cursor: 'pointer',
                              color: '#065f46',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                            }}
                          >
                            📄 रिपोर्ट / विवरण
                          </button>
                          <button
                            onClick={() => window.open(`/schools/${s.id || s.emisCode}`, '_blank')}
                            title="विस्तृत प्रोफाइल / SMEPMS"
                            style={{
                              background: '#e0e7ff',
                              border: '1px solid #c7d2fe',
                              borderRadius: '4px',
                              padding: '0.25rem 0.5rem',
                              cursor: 'pointer',
                              color: '#4338ca',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                            }}
                          >
                            🌐 विस्तृत प्रोफाइल / SMEPMS
                          </button>
                          <button
                            onClick={() => {
                              setEditingSchool(s);
                              setIsSchoolModalOpen(true);
                            }}
                            title="सम्पादन गर्नुहोस्"
                            style={{
                              background: 'none',
                              border: '1px solid #cbd5e1',
                              borderRadius: '4px',
                              padding: '0.25rem 0.4rem',
                              cursor: 'pointer',
                              color: 'var(--text-muted)',
                            }}
                          >
                            <Edit size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
</div>
              <Pagination
                currentPage={schoolPagination.currentPage}
                totalPages={schoolPagination.totalPages}
                totalItems={schoolPagination.totalItems}
                pageSize={schoolPagination.pageSize}
                startIndex={schoolPagination.startIndex}
                endIndex={schoolPagination.endIndex}
                onPageChange={schoolPagination.setCurrentPage}
                onPageSizeChange={schoolPagination.setPageSize}
              />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content: Students & IEMIS */}

      {/* Lazy Secondary Tabs: Students, Teachers, Nutrition, Analytics */}
      {(activeTab === 'students' ||
        activeTab === 'teachers' ||
        activeTab === 'nutrition' ||
        activeTab === 'analytics') && (
        <Suspense fallback={null}>
          <EducationSecondaryTabs
            activeTab={activeTab}
            students={students}
            isStudentsLoading={isStudentsLoading}
            teachers={teachers}
            isTeachersLoading={isTeachersLoading}
            onOpenStudentModal={() => setIsStudentModalOpen(true)}
            onOpenTeacherModal={() => setIsTeacherModalOpen(true)}
            onOpenExcelImport={(tab) => {
              setEducationExcelInitialTab(tab);
              setIsEducationExcelModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Tab Content: Student Exam Assessments */}
      {activeTab === 'assessments' && (
        <Suspense fallback={null}>
          <AssessmentsTab schools={safeSchools} />
        </Suspense>
      )}

      {/* Lazy Modals */}
      {isSchoolModalOpen && (
        <Suspense fallback={null}>
          <SchoolModal
            isOpen={isSchoolModalOpen}
            onClose={() => {
              setIsSchoolModalOpen(false);
              setEditingSchool(null);
            }}
            initialData={editingSchool}
            onSave={async (schoolData) => {
              if (editingSchool?.id) {
                await updateSchoolMutation.mutateAsync({ id: editingSchool.id, data: schoolData });
              } else {
                await createSchoolMutation.mutateAsync(schoolData);
              }
            }}
          />
        </Suspense>
      )}

      {isStudentModalOpen && (
        <Suspense fallback={null}>
          <StudentModal
            isOpen={isStudentModalOpen}
            onClose={() => setIsStudentModalOpen(false)}
            schools={safeSchools}
            onSave={async (studentData) => {
              await createStudentMutation.mutateAsync(studentData);
            }}
          />
        </Suspense>
      )}

      {isTeacherModalOpen && (
        <Suspense fallback={null}>
          <TeacherModal
            isOpen={isTeacherModalOpen}
            onClose={() => setIsTeacherModalOpen(false)}
            schools={safeSchools}
            onSave={async (teacherData) => {
              await createTeacherMutation.mutateAsync(teacherData);
            }}
          />
        </Suspense>
      )}

      {isEducationExcelModalOpen && (
        <Suspense fallback={null}>
          <EducationExcelImportModal
            isOpen={isEducationExcelModalOpen}
            onClose={() => setIsEducationExcelModalOpen(false)}
            initialTab={educationExcelInitialTab}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['education-schools'] });
              queryClient.invalidateQueries({ queryKey: ['education-students'] });
              queryClient.invalidateQueries({ queryKey: ['education-teachers'] });
              queryClient.invalidateQueries({ queryKey: ['education-overview'] });
            }}
          />
        </Suspense>
      )}

      {selectedReportSchool && (
        <Suspense fallback={null}>
          <SchoolDetailModal
            isOpen={!!selectedReportSchool}
            school={selectedReportSchool}
            onClose={() => setSelectedReportSchool(null)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default EducationPage;

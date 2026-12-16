import React from 'react';
import {
  GraduationCap,
  Users,
  Laptop,
  Utensils,
  Plus,
  Award,
  FileSpreadsheet,
} from 'lucide-react';
import type { Student, Teacher } from '../../../types/education';

export interface EducationSecondaryTabsProps {
  activeTab: 'students' | 'teachers' | 'nutrition' | 'analytics';
  students: Student[];
  isStudentsLoading: boolean;
  teachers: Teacher[];
  isTeachersLoading: boolean;
  onOpenStudentModal: () => void;
  onOpenTeacherModal: () => void;
  onOpenExcelImport: (tab: 'students' | 'teachers') => void;
}

export const EducationSecondaryTabs: React.FC<EducationSecondaryTabsProps> = ({
  activeTab,
  students,
  isStudentsLoading,
  teachers,
  isTeachersLoading,
  onOpenStudentModal,
  onOpenTeacherModal,
  onOpenExcelImport,
}) => {
  return (
    <>
      {activeTab === 'students' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="dt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>विद्यार्थी भर्ना विवरण तथा IEMIS रेकर्ड</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                गाउँपालिका स्तरिय विद्यार्थी दर्ता, रोल नं, छात्रवृत्ति र अभिभावक सम्पर्क
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  onOpenExcelImport('students');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.82rem',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(22, 163, 74, 0.2)',
                }}
              >
                <FileSpreadsheet size={15} /> Excel बाट विद्यार्थी भर्ना
              </button>
              <button
                onClick={() => onOpenStudentModal()}
                className="dt-btn dt-btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
              >
                <Plus size={16} /> नयाँ विद्यार्थी भर्ना
              </button>
            </div>
          </div>

          <div className="dt-card">
            {isStudentsLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>विद्यार्थी विवरण लोड हुँदैछ...</div>
            ) : students.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                <GraduationCap size={48} style={{ color: '#cbd5e1', margin: '0 auto 1rem' }} />
                <h4 style={{ margin: '0 0 0.5rem', color: 'var(--text-main)' }}>कुनै विद्यार्थी विवरण भेटिएन</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                  नयाँ शैक्षिक सत्रको विद्यार्थी भर्ना सुरु गर्न 'नयाँ विद्यार्थी भर्ना' बटन थिच्नुहोस्।
                </p>
                <button onClick={() => onOpenStudentModal()} className="dt-btn dt-btn-primary">
                  <Plus size={16} /> पहिलो विद्यार्थी भर्ना गर्नुहोस्
                </button>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.75rem' }}>रोल / भर्ना नं</th>
                      <th style={{ padding: '0.75rem' }}>विद्यार्थीको नाम</th>
                      <th style={{ padding: '0.75rem' }}>कक्षा</th>
                      <th style={{ padding: '0.75rem' }}>लिङ्ग</th>
                      <th style={{ padding: '0.75rem' }}>जातीय समूह</th>
                      <th style={{ padding: '0.75rem' }}>छात्रवृत्ति</th>
                      <th style={{ padding: '0.75rem' }}>अभिभावक</th>
                      <th style={{ padding: '0.75rem' }}>सम्पर्क</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((st) => (
                      <tr key={st.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.75rem', fontFamily: 'monospace' }}>#{st.rollNumber}</td>
                        <td style={{ padding: '0.75rem', fontWeight: 600 }}>{st.fullName}</td>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{ backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                            {st.classGrade || 'कक्षा १'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>{st.gender}</td>
                        <td style={{ padding: '0.75rem' }}>{st.casteCategory}</td>
                        <td style={{ padding: '0.75rem' }}>
                          {st.scholarshipType && st.scholarshipType !== 'छैन' ? (
                            <span style={{ backgroundColor: '#dcfce7', color: '#15803d', padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                              {st.scholarshipType}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>-</span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem' }}>{st.parentName || '-'}</td>
                        <td style={{ padding: '0.75rem' }}>{st.contactPhone || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content: Teachers & Staff */}
      {activeTab === 'teachers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="dt-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>शिक्षक तथा विद्यालय कर्मचारी निर्देशिका</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                स्थायी, राहत, पालिका अनुदान र करार दरबन्दी विवरण
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  onOpenExcelImport('teachers');
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.82rem',
                  backgroundColor: '#16a34a',
                  color: '#ffffff',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(22, 163, 74, 0.2)',
                }}
              >
                <FileSpreadsheet size={15} /> Excel बाट शिक्षक दर्ता
              </button>
              <button
                onClick={() => onOpenTeacherModal()}
                className="dt-btn dt-btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
              >
                <Plus size={16} /> नयाँ शिक्षक दर्ता
              </button>
            </div>
          </div>

          <div className="dt-card">
            {isTeachersLoading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>शिक्षक विवरण लोड हुँदैछ...</div>
            ) : teachers.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                <Users size={48} style={{ color: '#cbd5e1', margin: '0 auto 1rem' }} />
                <h4 style={{ margin: '0 0 0.5rem', color: 'var(--text-main)' }}>कुनै शिक्षक विवरण भेटिएन</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                  विद्यालयका शिक्षक तथा कर्मचारी विवरण थप्न 'नयाँ शिक्षक दर्ता' गर्नुहोस्।
                </p>
                <button onClick={() => onOpenTeacherModal()} className="dt-btn dt-btn-primary">
                  <Plus size={16} /> पहिलो शिक्षक दर्ता गर्नुहोस्
                </button>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '0.75rem' }}>शिक्षकको नाम</th>
                      <th style={{ padding: '0.75rem' }}>विद्यालय</th>
                      <th style={{ padding: '0.75rem' }}>पद</th>
                      <th style={{ padding: '0.75rem' }}>दरबन्दी प्रकार</th>
                      <th style={{ padding: '0.75rem' }}>मुख्य विषय</th>
                      <th style={{ padding: '0.75rem' }}>योग्यता</th>
                      <th style={{ padding: '0.75rem' }}>सम्पर्क</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((t) => (
                      <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '0.75rem', fontWeight: 600 }}>{t.fullName}</td>
                        <td style={{ padding: '0.75rem' }}>{t.schoolName || 'विद्यालय'}</td>
                        <td style={{ padding: '0.75rem' }}>{t.designation}</td>
                        <td style={{ padding: '0.75rem' }}>
                          <span style={{ backgroundColor: '#fef3c7', color: '#92400e', padding: '0.15rem 0.4rem', borderRadius: '4px', fontSize: '0.75rem' }}>
                            {t.serviceType || 'स्थायी'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem' }}>{t.mainSubject || t.subject || '-'}</td>
                        <td style={{ padding: '0.75rem' }}>{t.qualification || '-'}</td>
                        <td style={{ padding: '0.75rem' }}>{t.contactPhone || t.contactNumber || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content: Nutrition & Mid-day Meals */}
      {activeTab === 'nutrition' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="dt-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <Utensils size={24} color="#d97706" />
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 600, margin: 0 }}>दिवा खाजा कार्यक्रम (Daily Nutritious Meal Tracker)</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
                  आधारभूत तहका (कक्षा १-५ र बालविकास) ३,८५०+ बालबालिकालाई दैनिक १५ रुपैयाँ दरले पौष्टिक स्थानीय परिकार
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ padding: '1rem', backgroundColor: '#fef3c7', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.8rem', color: '#92400e' }}>दैनिक लाभान्वित संख्या</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#78350f' }}>३,८५० बालबालिका</div>
              </div>
              <div style={{ padding: '1rem', backgroundColor: '#dcfce7', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.8rem', color: '#166534' }}>स्थानीय उत्पादन उपयोग</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#14532d' }}>८५% स्थानीय खाद्यान्न</div>
              </div>
              <div style={{ padding: '1rem', backgroundColor: '#e0f2fe', borderRadius: '8px' }}>
                <div style={{ fontSize: '0.8rem', color: '#0369a1' }}>वार्षिक अनुदान रकम</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0c4a6e' }}>रु. १ करोड १५ लाख</div>
              </div>
            </div>

            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem' }}>
              पालिका स्वीकृत साप्ताहिक दिवा खाजा मेनु (Standard Nutritious Menu):
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>आइतबार</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>जाउलो / खिचडी (दाल, चामल, स्थानीय तरकारी)</div>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>सोमबार</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>चना-अण्डा वा सिमीको तरकारी र चिउरा</div>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>मंगलबार</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>हलुवा (सुजी/मकैको पीठो, दूध, घ्यू)</div>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>बुधबार</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>क्वार्टी / गेडागुडीको झोल र रोटी</div>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>बिहीबार</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>स्थानीय मकै, भटमास, आलुको परिकार</div>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', padding: '0.75rem' }}>
                <div style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.85rem' }}>शुक्रबार</div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>मौसम अनुसारको फलफूल र उमालेको अण्डा</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Analytics & Facilities */}
      {activeTab === 'analytics' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
          <div className="dt-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Laptop size={18} color="#2563eb" /> ICT ल्याब तथा डिजिटल कक्षा पूर्वाधार
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                  <span>कम्प्युटर ल्याब सम्पन्न विद्यालयहरू</span>
                  <strong>१२ / २५ विद्यालय (४८%)</strong>
                </div>
                <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ width: '48%', height: '100%', backgroundColor: '#2563eb' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                  <span>इन्टरनेट तथा डिजिटल स्मार्ट बोर्ड</span>
                  <strong>१० / २५ विद्यालय (४०%)</strong>
                </div>
                <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ width: '40%', height: '100%', backgroundColor: '#10b981' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                  <span>पुस्तकालय (Library) सम्पन्न</span>
                  <strong>१५ / २५ विद्यालय (६०%)</strong>
                </div>
                <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ width: '60%', height: '100%', backgroundColor: '#f59e0b' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                  <span>विज्ञान प्रयोगशाला (Science Lab)</span>
                  <strong>७ / २५ विद्यालय (२८%)</strong>
                </div>
                <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ width: '28%', height: '100%', backgroundColor: '#8b5cf6' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="dt-card">
            <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={18} color="#16a34a" /> शैक्षिक उपलब्धि तथा SEE नतिजा (२०८०/२०८१)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>SEE उत्तीर्ण दर (Pass Rate)</span>
                <strong style={{ color: '#16a34a', fontSize: '1.1rem' }}>६८.४%</strong>
              </div>
              <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>कक्षा ८ (BLE) उत्तीर्ण दर</span>
                <strong style={{ color: '#2563eb', fontSize: '1.1rem' }}>८२.६%</strong>
              </div>
              <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>कक्षा छाड्ने दर (Dropout Rate)</span>
                <strong style={{ color: '#dc2626', fontSize: '1.1rem' }}>२.१%</strong>
              </div>
              <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>छात्रा सहभागिता अनुपात</span>
                <strong style={{ color: '#7c3aed', fontSize: '1.1rem' }}>५०.५%</strong>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

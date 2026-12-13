/**
 * ClinicalEhrTab — extracted from the HealthPage monolith.
 *
 * Presentational tab group only. All state, data and handlers are supplied by
 * HealthPage through a flat view-model, so behaviour is identical to the
 * original inline JSX while keeping the page file maintainable.
 */
import { Users, FileSpreadsheet, Plus, Repeat, ShieldCheck, Pill, Activity, Printer, Tag, Building2, HeartPulse, CheckCircle2, FileText, TestTube } from 'lucide-react';
import { MONTHS_NEPALI, toNepaliNumber } from '../healthDisplay';
import { useHealthTenant } from '../healthTenant';

export const ClinicalEhrTab = (props: any) => {
  const tenant = useHealthTenant();
  const {
    activeTab,
    departmentsList,
    filteredIpdAdmissions,
    filteredLabTests,
    filteredPatients,
    ipdStatusFilter,
    isLabLoading,
    isPatientsLoading,
    labStatusFilter,
    opdDepartmentFilter,
    safeIpdAdmissions,
    setHealthExcelInitialTab,
    setIpdStatusFilter,
    setLabStatusFilter,
    setOpdDepartmentFilter,
    setPatientModalMode,
    setSelectedDischargeAdmission,
    setSelectedEhrPatientNo,
    setSelectedIpdBed,
    setSelectedLabForResults,
    setSelectedRxPatient,
    setSelectedStickerLabTest,
    setSelectedStickerPatient,
    setSelectedTicketPatient,
    setShowDischargeSummaryModal,
    setShowEhrModal,
    setShowHealthExcelModal,
    setShowIpdModal,
    setShowLabOrderModal,
    setShowPatientModal,
    setShowPatientStickerModal,
    setShowPrescriptionModal,
  } = props;

  return (
    <>
            {activeTab === 'opd' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={20} color="#dc2626" />
                      <span>{tenant.hospitalName}: बहिरङ्ग बिरामी दर्ता तथा ओपिडी (OPD Register)</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      नेपाल सरकार स्वास्थ्य बीमा कार्यक्रम (NIB/HIB), दर्ता पुर्जी, प्रारम्भिक जाँच (Triage) र कन्सल्टेशन रेकर्ड
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      className="dt-input"
                      value={opdDepartmentFilter}
                      onChange={(e: any) => setOpdDepartmentFilter(e.target.value)}
                      style={{ width: 'auto', padding: '6px 12px', fontSize: '0.82rem' }}
                    >
                      <option value="all">सबै ओपिडी विभागहरू (All Departments)</option>
                      {departmentsList.map((dept: any) => (
                        <option key={dept.id} value={dept.name}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
      
                    <button
                      type="button"
                      onClick={() => {
                        setHealthExcelInitialTab('opd');
                        setShowHealthExcelModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(22, 163, 74, 0.2)',
                      }}
                      title="Excel बाट बिरामीहरूको विवरण एकमुष्ट अपलोड गर्नुहोस्"
                    >
                      <FileSpreadsheet size={15} />
                      <span>Excel बाट दर्ता</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => {
                        setPatientModalMode('new');
                        setShowPatientModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(220, 38, 38, 0.2)',
                      }}
                    >
                      <Plus size={15} />
                      <span>+ नयाँ बिरामी दर्ता</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => {
                        setPatientModalMode('existing');
                        setShowPatientModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(5, 150, 105, 0.2)',
                      }}
                    >
                      <Repeat size={15} />
                      <span>🔁 पुराना बिरामी पुर्जी (Re-visit)</span>
                    </button>
                  </div>
                </div>
      
                {isPatientsLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#475569' }}>बिरामी रेकर्ड लोड हुँदैछ...</div>
                ) : filteredPatients.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                    <Users size={36} color="#94a3b8" style={{ margin: '0 auto 8px auto' }} />
                    <div style={{ fontWeight: 700, color: '#334155', fontSize: '0.95rem' }}>कुनै बिरामी रेकर्ड फेला परेन</div>
                    <p style={{ fontSize: '0.82rem', color: '#475569', margin: '4px 0 12px 0' }}>
                      नयाँ बिरामी दर्ता गर्न माथिको '+ नयाँ बिरामी दर्ता' बटन थिच्नुहोस् ।
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPatientModal(true)}
                      style={{
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      + नयाँ बिरामी दर्ता फारम खोल्नुहोस्
                    </button>
                  </div>
                ) : (
                  <div style={{ flexWrap: 'wrap' }}>
                    <div className="dt-responsive-table-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>दर्ता नं (MRN)</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>बिरामीको नाम</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>उमेर / लिङ्ग</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>सम्पर्क / वडा</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>स्वास्थ्य बीमा स्थिति</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>विभाग / चिकित्सक</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>भाइटल (BP/Pulse/Temp/SpO2)</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>शुल्क</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center' }}>कार्य</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPatients.map((p: any) => (
                          <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 800, color: '#dc2626', fontFamily: 'monospace' }}>
                              {p.patientNo}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{p.fullName}</span>
                                {p.bloodGroup && (
                                  <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', fontSize: '0.68rem', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>
                                    {p.bloodGroup}
                                  </span>
                                )}
                                {p.triagePriority === 'emergency' && (
                                  <span style={{ backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.65rem', padding: '1px 5px', borderRadius: '4px', fontWeight: 800, border: '1px solid #fca5a5' }}>
                                    EMERGENCY
                                  </span>
                                )}
                              </div>
                              {p.knownAllergies && (
                                <div style={{ fontSize: '0.7rem', color: '#dc2626', fontWeight: 700, marginTop: '2px' }}>
                                  ⚠️ एलर्जी: {p.knownAllergies}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#334155' }}>
                              {p.age} वर्ष / {p.gender === 'female' ? 'महिला' : p.gender === 'male' ? 'पुरुष' : 'अन्य'}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>
                              <div>वडा नं. {p.wardNumber}</div>
                              {p.phone && <small style={{ color: '#475569' }}>{p.phone}</small>}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {p.hasHealthInsurance ? (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '6px', backgroundColor: '#dcfce7', color: '#166534', fontWeight: 700, fontSize: '0.74rem' }}>
                                  <ShieldCheck size={13} />
                                  <span>बीमित ({p.insuranceNumber || 'NIB'})</span>
                                </div>
                              ) : (
                                <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: '#f1f5f9', color: '#475569', fontSize: '0.74rem' }}>
                                  गैर-बीमित
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ fontWeight: 600, color: '#0284c7' }}>{p.department}</div>
                              <small style={{ color: '#475569' }}>{p.attendingDoctor || tenant.hospitalHead || '—'}</small>
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', fontSize: '0.72rem' }}>
                                <span style={{ padding: '1px 5px', backgroundColor: '#f1f5f9', borderRadius: '4px', fontWeight: 600 }}>
                                  BP: {p.bloodPressure || '-'}
                                </span>
                                <span style={{ padding: '1px 5px', backgroundColor: '#f1f5f9', borderRadius: '4px' }}>
                                  P: {p.pulseRate || '-'}
                                </span>
                                <span style={{ padding: '1px 5px', backgroundColor: '#f1f5f9', borderRadius: '4px' }}>
                                  T: {p.temperatureF ? `${p.temperatureF}°F` : '-'}
                                </span>
                                <span style={{ padding: '1px 5px', backgroundColor: '#f1f5f9', borderRadius: '4px' }}>
                                  SpO2: {p.spo2Percent ? `${p.spo2Percent}%` : '-'}
                                </span>
                                {p.bmi && (
                                  <span style={{ padding: '1px 5px', backgroundColor: '#e0f2fe', color: '#0369a1', borderRadius: '4px', fontWeight: 700 }}>
                                    BMI: {p.bmi}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                              {p.ticketFee === 0 ? (
                                <span style={{ color: '#16a34a' }}>निशुल्क</span>
                              ) : (
                                <span>रु. {p.ticketFee}</span>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedRxPatient(p);
                                    setShowPrescriptionModal(true);
                                  }}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    backgroundColor: '#ecfdf5',
                                    border: '1px solid #a7f3d0',
                                    color: '#065f46',
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    cursor: 'pointer',
                                  }}
                                  title="चिकित्सक ई-प्रेस्क्रिप्सन लेख्नुहोस्"
                                >
                                  <Pill size={13} color="#059669" />
                                  <span>Rx औषधि</span>
                                </button>
      
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedEhrPatientNo(p.patientNo);
                                    setShowEhrModal(true);
                                  }}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    backgroundColor: '#eff6ff',
                                    border: '1px solid #bfdbfe',
                                    color: '#1d4ed8',
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    cursor: 'pointer',
                                  }}
                                  title="बिरामीको पूर्ण EHR एकीकृत इतिहास हेर्नुहोस्"
                                >
                                  <Activity size={13} color="#2563eb" />
                                  <span>EHR</span>
                                </button>
      
                                <button
                                  type="button"
                                  onClick={() => setSelectedTicketPatient(p)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    backgroundColor: '#f8fafc',
                                    border: '1.5px solid #cbd5e1',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                                    outline: 'none',
                                    color: '#0f172a',
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    fontWeight: 600,
                                    fontSize: '0.74rem',
                                    cursor: 'pointer',
                                  }}
                                  title="ओपिडी पुर्जी प्रिन्ट गर्नुहोस्"
                                >
                                  <Printer size={13} color="#dc2626" />
                                  <span>पुर्जी</span>
                                </button>
      
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedStickerPatient(p);
                                    setSelectedStickerLabTest(null);
                                    setShowPatientStickerModal(true);
                                  }}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    backgroundColor: '#f0f9ff',
                                    border: '1.5px solid #7dd3fc',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                                    outline: 'none',
                                    color: '#0369a1',
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    cursor: 'pointer',
                                  }}
                                  title="थर्मल स्टिकर (50x30mm) प्रिन्ट गर्नुहोस्"
                                >
                                  <Tag size={13} color="#0284c7" />
                                  <span>🏷️ स्टिकर</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
      </div>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'ipd' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Bed Statistics Overview */}
                {(() => {
                  const admittedList = safeIpdAdmissions.filter((a: any) => a.status === 'admitted');
                  const occupiedCount = admittedList.length;
                  const totalBeds = Math.max(tenant.bedCount, 1);
                  const vacantCount = Math.max(0, totalBeds - occupiedCount);
                  const occupancyRate = Math.round((occupiedCount / totalBeds) * 100);
      
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                      <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#e0f2fe', color: '#0284c7' }}>
                          <Building2 size={24} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>कुल अस्पताल शैय्या</div>
                          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>{tenant.bedLabel || '—'}</div>
                        </div>
                      </div>
      
                      <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#fee2e2', color: '#dc2626' }}>
                          <HeartPulse size={24} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>उपचाररत बिरामी (भर्ना)</div>
                          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#dc2626' }}>
                            {occupiedCount} जना
                          </div>
                        </div>
                      </div>
      
                      <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#dcfce7', color: '#16a34a' }}>
                          <CheckCircle2 size={24} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>खाली शैय्या (Available)</div>
                          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#16a34a' }}>
                            {vacantCount} शैय्या
                          </div>
                        </div>
                      </div>
      
                      <div className="dt-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: '#fef3c7', color: '#d97706' }}>
                          <Activity size={24} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>शैय्या उपयोग दर (Occupancy)</div>
                          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#d97706' }}>
                            {occupancyRate}%
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
      
                {/* Bed Visual Matrix by Wards */}
                <div className="dt-card" style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {tenant.bedLabel ? `${tenant.bedLabel} ` : ''}प्रत्यक्ष वार्ड नक्सा (Visual Bed Matrix)
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: '#475569', margin: '2px 0 0 0' }}>
                        {tenant.hospitalName}: पुरुष वार्ड, महिला वार्ड, प्रसूति तथा आकस्मिक अब्जर्भेसन
                      </p>
                    </div>
      
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIpdBed('Bed-01');
                        setShowIpdModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={15} />
                      <span>+ नयाँ शैय्या भर्ना</span>
                    </button>
                  </div>
      
                  {/* Ward Groups */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {[
                      { title: 'पुरुष अन्तरङ्ग वार्ड (Male Ward)', beds: ['Bed-01', 'Bed-02', 'Bed-03', 'Bed-04'], color: '#0284c7', bg: '#f0f9ff' },
                      { title: 'महिला अन्तरङ्ग वार्ड (Female Ward)', beds: ['Bed-05', 'Bed-06', 'Bed-07', 'Bed-08'], color: '#db2777', bg: '#fdf2f8' },
                      { title: 'प्रसूति तथा सुत्केरी वार्ड (Maternity & Postpartum)', beds: ['Bed-09', 'Bed-10', 'Bed-11', 'Bed-12'], color: '#7c3aed', bg: '#f5f3ff' },
                      { title: 'आकस्मिक अब्जर्भेसन वार्ड (Emergency Observation)', beds: ['Bed-13', 'Bed-14', 'Bed-15'], color: '#dc2626', bg: '#fef2f2' },
                    ].map((ward: any) => (
                      <div key={ward.title} style={{ border: '1.5px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                        <div style={{ backgroundColor: ward.bg, padding: '8px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.86rem', color: ward.color }}>{ward.title}</span>
                          <span style={{ fontSize: '0.74rem', color: '#475569' }}>४ शैय्या क्षमता</span>
                        </div>
      
                        <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                          {ward.beds.map((bId: any) => {
                            const activeAdmission = safeIpdAdmissions.find(
                              (a: any) => a.bedNumber === bId && a.status === 'admitted'
                            );
      
                            return (
                              <div
                                key={bId}
                                style={{
                                  border: `1.5px solid ${activeAdmission ? '#fca5a5' : '#86efac'}`,
                                  borderRadius: '10px',
                                  backgroundColor: activeAdmission ? '#fff1f2' : '#f0fdf4',
                                  padding: '12px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  minHeight: '140px',
                                }}
                              >
                                <div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>{bId}</strong>
                                    <span
                                      style={{
                                        fontSize: '0.7rem',
                                        fontWeight: 800,
                                        padding: '2px 8px',
                                        borderRadius: '20px',
                                        backgroundColor: activeAdmission ? '#dc2626' : '#16a34a',
                                        color: '#ffffff',
                                      }}
                                    >
                                      {activeAdmission ? 'बिरामी भर्ना (Occupied)' : 'खाली (Available)'}
                                    </span>
                                  </div>
      
                                  {activeAdmission ? (
                                    <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                                      <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.86rem' }}>
                                        {activeAdmission.patientName} ({activeAdmission.age} वर्ष)
                                      </div>
                                      <div style={{ color: '#dc2626', fontWeight: 600, marginTop: '2px' }}>
                                        {activeAdmission.diagnosis}
                                      </div>
                                      <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                                        भर्ना: {activeAdmission.admissionDate} | {activeAdmission.admittingDoctor}
                                      </div>
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: '0.75rem', color: '#15803d', marginTop: '8px' }}>
                                      शैय्या तयार र सफा गरिएको छ । नयाँ बिरामी भर्ना लिन सकिने ।
                                    </div>
                                  )}
                                </div>
      
                                <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed rgba(0,0,0,0.1)' }}>
                                  {activeAdmission ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedDischargeAdmission(activeAdmission);
                                        setShowDischargeSummaryModal(true);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '5px 8px',
                                        borderRadius: '6px',
                                        border: 'none',
                                        backgroundColor: '#dc2626',
                                        color: '#ffffff',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ✓ डिस्चार्ज स्लिप जारी गर्नुहोस्
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedIpdBed(bId);
                                        setShowIpdModal(true);
                                      }}
                                      style={{
                                        width: '100%',
                                        padding: '5px 8px',
                                        borderRadius: '6px',
                                        border: '1px solid #16a34a',
                                        backgroundColor: '#ffffff',
                                        color: '#16a34a',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      + यहाँ भर्ना गर्नुहोस्
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
      
                {/* Admission Records Table */}
                <div className="dt-card" style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      अन्तरङ्ग (IPD) भर्ना तथा डिस्चार्ज अभिलेख
                    </h3>
      
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setIpdStatusFilter('all')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          backgroundColor: ipdStatusFilter === 'all' ? '#0f172a' : '#ffffff',
                          color: ipdStatusFilter === 'all' ? '#ffffff' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        सबै ({safeIpdAdmissions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setIpdStatusFilter('admitted')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          backgroundColor: ipdStatusFilter === 'admitted' ? '#dc2626' : '#ffffff',
                          color: ipdStatusFilter === 'admitted' ? '#ffffff' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        उपचाररत ({safeIpdAdmissions.filter((a: any) => a.status === 'admitted').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setIpdStatusFilter('discharged')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          backgroundColor: ipdStatusFilter === 'discharged' ? '#16a34a' : '#ffffff',
                          color: ipdStatusFilter === 'discharged' ? '#ffffff' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        डिस्चार्ज भएका ({safeIpdAdmissions.filter((a: any) => a.status === 'discharged').length})
                      </button>
                    </div>
                  </div>
      
                  <div style={{ flexWrap: 'wrap' }}>
                    <div className="dt-responsive-table-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>भर्ना नं</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>बिरामीको नाम</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>शैय्या तथा वार्ड</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>रोग निदान (Diagnosis)</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>चिकित्सक</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>भर्ना मिति</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>डिस्चार्ज मिति</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>स्थिति</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center' }}>कार्य (Action)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredIpdAdmissions.map((a: any) => (
                          <tr key={a.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 800, color: '#0284c7', fontFamily: 'monospace' }}>
                              {a.admissionNo}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>
                              {a.patientName} ({a.age} वर्ष)
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span style={{ fontWeight: 700, color: '#0f172a' }}>{a.bedNumber}</span>
                              <div style={{ fontSize: '0.72rem', color: '#475569' }}>{a.departmentWard}</div>
                            </td>
                            <td style={{ padding: '10px 12px', color: '#dc2626', fontWeight: 600 }}>
                              {a.diagnosis}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#334155' }}>
                              {a.admittingDoctor}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>
                              {a.admissionDate}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>
                              {a.dischargeDate || '-'}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 800,
                                  backgroundColor: a.status === 'admitted' ? '#fee2e2' : '#dcfce7',
                                  color: a.status === 'admitted' ? '#b91c1c' : '#166534',
                                }}
                              >
                                {a.status === 'admitted' ? 'उपचाररत' : 'डिस्चार्ज'}
                              </span>
                            </td>
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDischargeAdmission(a);
                                  setShowDischargeSummaryModal(true);
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  backgroundColor: a.status === 'admitted' ? '#eff6ff' : '#f0fdf4',
                                  border: `1px solid ${a.status === 'admitted' ? '#bfdbfe' : '#bbf7d0'}`,
                                  color: a.status === 'admitted' ? '#1d4ed8' : '#15803d',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  fontWeight: 700,
                                  fontSize: '0.74rem',
                                  cursor: 'pointer',
                                }}
                                title={a.status === 'admitted' ? 'क्लिनिकल डिस्चार्ज सारांश बनाउनुहोस्' : 'डिस्चार्ज स्लिप हेर्नुहोस् र प्रिन्ट गर्नुहोस्'}
                              >
                                <FileText size={13} />
                                <span>{a.status === 'admitted' ? 'डिस्चार्ज गर्नुहोस्' : 'डिस्चार्ज स्लिप'}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
      </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'lab' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Activity size={20} color="#059669" />
                      <span>{tenant.hospitalName}: रोग निदान प्रयोगशाला (Pathology Lab)</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      हेमाटोलोजी (CBC), बायोकेमिस्ट्री (RBS/LFT/RFT), सेरोलोजी (Widal/Dengue) तथा पिसाब/खकार जाँच
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <select
                      className="dt-input"
                      value={labStatusFilter}
                      onChange={(e: any) => setLabStatusFilter(e.target.value)}
                      style={{ width: 'auto', padding: '6px 12px', fontSize: '0.82rem' }}
                    >
                      <option value="all">सबै स्थिति (All Status)</option>
                      <option value="pending">नतिजा विचाराधीन (Pending)</option>
                      <option value="completed">नतिजा सम्पन्न (Completed)</option>
                    </select>
      
                    <button
                      type="button"
                      onClick={() => setShowLabOrderModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(5, 150, 105, 0.2)',
                      }}
                    >
                      <Plus size={15} />
                      <span>+ नयाँ ल्याब अर्डर</span>
                    </button>
                  </div>
                </div>
      
                {isLabLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#475569' }}>ल्याब परीक्षण रेकर्ड लोड हुँदैछ...</div>
                ) : filteredLabTests.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                    <Activity size={36} color="#94a3b8" style={{ margin: '0 auto 8px auto' }} />
                    <div style={{ fontWeight: 700, color: '#334155', fontSize: '0.95rem' }}>कुनै ल्याब परीक्षण अर्डर फेला परेन</div>
                    <p style={{ fontSize: '0.82rem', color: '#475569', margin: '4px 0 12px 0' }}>
                      नयाँ ल्याब परीक्षण अर्डर गर्न '+ नयाँ ल्याब अर्डर' बटन थिच्नुहोस् ।
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowLabOrderModal(true)}
                      style={{
                        backgroundColor: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      + नयाँ ल्याब परीक्षण अर्डर गर्नुहोस्
                    </button>
                  </div>
                ) : (
                  <div style={{ flexWrap: 'wrap' }}>
                    <div className="dt-responsive-table-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>अर्डर नं</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>बिरामीको नाम</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>परीक्षणको नाम (Test)</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>वर्ग तथा नमुना</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>सिफारिस चिकित्सक</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>शुल्क / बीमा</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>नतिजा (Findings)</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700 }}>स्थिति</th>
                          <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center' }}>कार्य</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLabTests.map((l: any) => (
                          <tr key={l.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 800, color: '#059669', fontFamily: 'monospace' }}>
                              {l.testOrderNo}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>
                              {l.patientName}
                              <div style={{ fontSize: '0.72rem', color: '#475569' }}>{l.age} वर्ष / {l.gender}</div>
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#1e293b' }}>
                              {l.testName}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>
                              <div>{l.testCategory}</div>
                              <small style={{ color: '#475569' }}>{l.sampleType}</small>
                            </td>
                            <td style={{ padding: '10px 12px', color: '#334155' }}>
                              {l.orderedBy || tenant.hospitalHead || '—'}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {l.isCoveredByInsurance ? (
                                <span style={{ color: '#16a34a', fontWeight: 700 }}>निशुल्क (बीमा)</span>
                              ) : (
                                <span style={{ fontWeight: 600 }}>रु. {l.fee}</span>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {l.results?.findings ? (
                                <div style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#0f172a', fontWeight: 600 }}>
                                  {l.results.findings}
                                </div>
                              ) : (
                                <span style={{ color: '#64748b', fontStyle: 'italic' }}>प्रविष्टि हुन बाँकी</span>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                  backgroundColor: l.status === 'completed' ? '#dcfce7' : '#fef3c7',
                                  color: l.status === 'completed' ? '#166534' : '#b45309',
                                }}
                              >
                                {l.status === 'completed' ? 'सम्पन्न' : 'विचाराधीन'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedStickerLabTest(l);
                                    setSelectedStickerPatient(null);
                                    setShowPatientStickerModal(true);
                                  }}
                                  title="ल्याब टेस्ट ट्युब बारकोड स्टिकर (३०x२० मिमी) र २D QR कोड प्रिन्ट"
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    border: '1.5px solid #c4b5fd',
                                    boxShadow: '0 1px 3px rgba(124, 58, 237, 0.1)',
                                    outline: 'none',
                                    backgroundColor: '#f5f3ff',
                                    color: '#7c3aed',
                                    fontWeight: 700,
                                    fontSize: '0.73rem',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <TestTube size={13} />
                                  <span>ट्युब स्टिकर</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedLabForResults(l)}
                                  style={{
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid #cbd5e1',
                                    backgroundColor: '#ffffff',
                                    color: '#059669',
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {l.status === 'completed' ? 'नतिजा हेर्नुहोस्' : 'नतिजा प्रविष्टि'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
      </div>
                  </div>
                )}
              </div>
            )}
    </>
  );
};

export default ClinicalEhrTab;

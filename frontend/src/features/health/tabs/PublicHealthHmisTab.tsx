/**
 * PublicHealthHmisTab — extracted from the HealthPage monolith.
 *
 * Presentational tab group only. All state, data and handlers are supplied by
 * HealthPage through a flat view-model, so behaviour is identical to the
 * original inline JSX while keeping the page file maintainable.
 */
import { HeartPulse, FileSpreadsheet, Plus, MapPin, Phone, Edit3, FileCheck2, Eye, RefreshCw, Download, Trash2, Truck, CalendarCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { sectoralApi } from '../../../api/sectoral';
import { MONTHS_NEPALI, toNepaliNumber } from '../healthDisplay';
import { useHealthTenant } from '../healthTenant';

export const PublicHealthHmisTab = (props: any) => {
  const tenant = useHealthTenant();
  const { confirm, confirmModal } = useConfirm();
  const {
    activeTab,
    ambulances,
    bloodStock,
    deleteDhis2Mutation,
    dhis2MonthFilter,
    dhis2PendingCount,
    dhis2SyncFilter,
    dhis2SyncedCount,
    dhis2TotalCount,
    dhis2TotalDeliveriesSum,
    dhis2TotalImmunizedSum,
    dhis2TotalOpdSum,
    exportDhis2Json,
    facilities,
    filteredAmbulances,
    filteredDhis2Reports,
    filteredFacilities,
    immunization,
    isFacilitiesLoading,
    queryClient,
    setAmbulanceToEdit,
    setDhis2MonthFilter,
    setDhis2SyncFilter,
    setFacilityToEdit,
    setHealthExcelInitialTab,
    setSelectedDhis2Report,
    setShowAmbulanceModal,
    setShowDhis2DetailModal,
    setShowDhis2Modal,
    setShowFacilityModal,
    setShowHealthExcelModal,
    syncDhis2Mutation,
  } = props;

  return (
    <>
            {activeTab === 'facilities' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <HeartPulse size={20} color="#dc2626" />
                      <span>{tenant.palikaName} — स्वास्थ्य संस्थाहरूको आधिकारिक विवरण</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      गाउँपालिका अन्तर्गतका स्वास्थ्य चौकी तथा सामुदायिक स्वास्थ्य ईकाइहरूको विवरण र सम्पर्क
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => window.open('/gis-map?filter=health', '_blank')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#0f172a',
                        color: '#ffffff',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(15, 23, 42, 0.25)',
                      }}
                    >
                      <span>🗺️ GIS नक्सामा स्वास्थ्य संस्थाहरू</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => {
                        setHealthExcelInitialTab('facilities');
                        setShowHealthExcelModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(22, 163, 74, 0.25)',
                      }}
                    >
                      <FileSpreadsheet size={15} />
                      <span>Excel अपलोड</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => {
                        setFacilityToEdit(null);
                        setShowFacilityModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(220, 38, 38, 0.25)',
                      }}
                    >
                      <Plus size={15} />
                      <span>+ नयाँ स्वास्थ्य संस्था थप्नुहोस्</span>
                    </button>
                  </div>
                </div>
      
                {isFacilitiesLoading ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#475569' }}>तथ्याङ्क लोड हुँदैछ...</div>
                ) : filteredFacilities.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#475569' }}>कुनै स्वास्थ्य संस्था फेला परेन।</div>
                ) : (
                  <div style={{ flexWrap: 'wrap', border: '1.5px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', outline: 'none', color: '#0f172a', borderRadius: '10px' }}>
                    <div className="dt-responsive-table-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #cbd5e1', color: '#1e293b' }}>
                          <th style={{ padding: '10px 10px', fontWeight: 800, textAlign: 'center', width: '45px', borderRight: '1px solid #e2e8f0' }}>सि.</th>
                          <th style={{ padding: '10px 12px', fontWeight: 800, width: '160px', borderRight: '1px solid #e2e8f0' }}>ठेगाना</th>
                          <th style={{ padding: '10px 10px', fontWeight: 800, textAlign: 'center', width: '50px', borderRight: '1px solid #e2e8f0' }}>वडा</th>
                          <th style={{ padding: '10px 12px', fontWeight: 800, width: '110px', borderRight: '1px solid #e2e8f0' }}>स्थान</th>
                          <th style={{ padding: '10px 12px', fontWeight: 800, minWidth: '190px', borderRight: '1px solid #e2e8f0' }}>संस्थाको नाम</th>
                          <th style={{ padding: '10px 12px', fontWeight: 800, width: '150px', borderRight: '1px solid #e2e8f0' }}>प्रकार</th>
                          <th style={{ padding: '10px 10px', fontWeight: 800, textAlign: 'center', width: '60px', borderRight: '1px solid #e2e8f0' }}>दर्जा</th>
                          <th style={{ padding: '10px 12px', fontWeight: 800, width: '140px', borderRight: '1px solid #e2e8f0' }}>प्रमुखको नामथर</th>
                          <th style={{ padding: '10px 12px', fontWeight: 800, width: '120px', borderRight: '1px solid #e2e8f0' }}>मोबाइल नं.</th>
                          <th style={{ padding: '10px 10px', fontWeight: 800, textAlign: 'center', width: '90px' }}>कार्य</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredFacilities.map((f: any, index: any) => {
                          const snNepali = f.orderNo ? toNepaliNumber(f.orderNo) : toNepaliNumber(index + 1);
                          return (
                            <tr
                              key={f.id}
                              style={{
                                borderBottom: '1px solid #e2e8f0',
                                backgroundColor: index % 2 === 0 ? '#ffffff' : '#f8fafc',
                                transition: 'background-color 0.15s ease',
                              }}
                            >
                              <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 700, color: '#334155', borderRight: '1px solid #e2e8f0' }}>
                                {snNepali}
                              </td>
                              <td style={{ padding: '10px 12px', color: '#1e293b', fontWeight: 600, borderRight: '1px solid #e2e8f0' }}>
                                {f.address || tenant.address || tenant.palikaName}
                              </td>
                              <td style={{ padding: '10px 10px', textAlign: 'center', fontWeight: 700, color: '#0f172a', borderRight: '1px solid #e2e8f0' }}>
                                <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '2px 8px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 800 }}>
                                  {toNepaliNumber(f.wardNumber)}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px', color: '#334155', fontWeight: 600, borderRight: '1px solid #e2e8f0' }}>
                                <div>{f.location || '-'}</div>
                                {f.latitude && f.longitude ? (
                                  <a
                                    href={`https://maps.google.com/?q=${f.latitude},${f.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Google Maps मा स्थान हेर्नुहोस्"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                      backgroundColor: '#ecfdf5',
                                      color: '#059669',
                                      padding: '1px 6px',
                                      borderRadius: '4px',
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      textDecoration: 'none',
                                      border: '1px solid #a7f3d0',
                                      marginTop: '3px',
                                    }}
                                  >
                                    <MapPin size={10} color="#059669" />
                                    <span>{Number(f.latitude).toFixed(4)}, {Number(f.longitude).toFixed(4)}</span>
                                  </a>
                                ) : (
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      backgroundColor: '#fef2f2',
                                      color: '#dc2626',
                                      padding: '1px 5px',
                                      borderRadius: '4px',
                                      fontSize: '0.66rem',
                                      fontWeight: 600,
                                      border: '1px solid #fecaca',
                                      marginTop: '3px',
                                    }}
                                  >
                                    GPS खाली
                                  </span>
                                )}
                              </td>
                              <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a', borderRight: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <HeartPulse size={15} color="#dc2626" />
                                  <span>{f.nameNepali || f.name}</span>
                                </div>
                                {f.nameEn && <small style={{ color: '#475569', fontSize: '0.72rem', display: 'block', marginLeft: '21px' }}>{f.nameEn}</small>}
                              </td>
                              <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0' }}>
                                <span
                                  style={{
                                    display: 'inline-block',
                                    padding: '3px 9px',
                                    borderRadius: '6px',
                                    fontSize: '0.76rem',
                                    fontWeight: 700,
                                    backgroundColor: f.categoryNepali?.includes('सामुदायिक') ? '#fef3c7' : f.type === 'hospital' ? '#fee2e2' : '#eff6ff',
                                    color: f.categoryNepali?.includes('सामुदायिक') ? '#92400e' : f.type === 'hospital' ? '#dc2626' : '#1d4ed8',
                                    border: `1px solid ${f.categoryNepali?.includes('सामुदायिक') ? '#fde68a' : f.type === 'hospital' ? '#fecaca' : '#bfdbfe'}`,
                                  }}
                                >
                                  {f.categoryNepali || (f.type === 'hospital' ? 'आधारभूत अस्पताल' : 'स्वास्थ्य चौकी')}
                                </span>
                              </td>
                              <td style={{ padding: '10px 10px', textAlign: 'center', color: '#475569', borderRight: '1px solid #e2e8f0' }}>
                                {f.designation || '-'}
                              </td>
                              <td style={{ padding: '10px 12px', fontWeight: 700, color: '#1e293b', borderRight: '1px solid #e2e8f0' }}>
                                {f.chiefName || f.inChargeName || '-'}
                              </td>
                              <td style={{ padding: '10px 12px', borderRight: '1px solid #e2e8f0' }}>
                                {f.phone || f.contactNumber ? (
                                  <a
                                    href={`tel:${f.phone || f.contactNumber}`}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px',
                                      color: '#0369a1',
                                      textDecoration: 'none',
                                      fontWeight: 700,
                                      fontFamily: 'monospace',
                                      fontSize: '0.85rem',
                                    }}
                                  >
                                    <Phone size={13} color="#0284c7" />
                                    <span>{f.phone || f.contactNumber}</span>
                                  </a>
                                ) : (
                                  '-'
                                )}
                              </td>
                              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => window.open(`/facilities/${f.id}`, '_blank')}
                                    title="विस्तृत प्रोफाइल र नक्सा हेर्नुहोस्"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      border: '1px solid #c7d2fe',
                                      backgroundColor: '#e0e7ff',
                                      color: '#4338ca',
                                      cursor: 'pointer',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      transition: 'all 0.15s ease',
                                    }}
                                  >
                                    <span>🌐 विस्तृत प्रोफाइल / नक्सा</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFacilityToEdit(f);
                                      setShowFacilityModal(true);
                                    }}
                                    title="सम्पादन गर्नुहोस् र GPS कोर्डिनेट अद्यावधिक गर्नुहोस्"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '5px 10px',
                                      borderRadius: '6px',
                                      border: '1px solid #bae6fd',
                                      backgroundColor: '#f0f9ff',
                                      color: '#0284c7',
                                      cursor: 'pointer',
                                      fontSize: '0.74rem',
                                      fontWeight: 700,
                                      transition: 'all 0.15s ease',
                                    }}
                                  >
                                    <Edit3 size={13} color="#0284c7" />
                                    <span>सम्पादन</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
      </div>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'dhis2' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileCheck2 size={20} color="#dc2626" />
                      <span>नेपाल सरकार DHIS2 / HMIS मासिक स्वास्थ्य प्रतिवेदन</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      स्वास्थ्य तथा जनसंख्या मन्त्रालय (MoHP) मानक अनुसार OPD, खोप, मातृ-शिशु र महामारी रोग प्रतिवेदन
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setHealthExcelInitialTab('dhis2');
                        setShowHealthExcelModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
                        transition: 'all 0.15s ease',
                      }}
                      title="DHIS2 / HMIS मासिक स्वास्थ्य प्रतिवेदन Excel फाइलबाट एकमुष्ट अपलोड गर्नुहोस्"
                    >
                      <FileSpreadsheet size={16} />
                      <span>Excel फाइल अपलोड</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => setShowDhis2Modal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={16} />
                      <span>+ नयाँ मासिक प्रतिवेदन भर्नुहोस्</span>
                    </button>
                  </div>
                </div>
      
                {/* DHIS2 Aggregate KPI Cards */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '12px',
                  marginBottom: '1.25rem',
                }}>
                  <div style={{
                    background: 'linear-gradient(135deg, #f8fafc 0%, #ffffff 100%)',
                    padding: '14px 16px',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 600 }}>कुल मासिक प्रतिवेदनहरू (Total)</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
                      {dhis2TotalCount} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: '#64748b' }}>वटा</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '4px' }}>
                      ✓ {dhis2SyncedCount} सिङ्क | ⏳ {dhis2PendingCount} पेन्डिङ
                    </div>
                  </div>
      
                  <div style={{
                    background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 100%)',
                    padding: '14px 16px',
                    borderRadius: '10px',
                    border: '1px solid #a7f3d0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}>
                    <div style={{ fontSize: '0.76rem', color: '#065f46', fontWeight: 600 }}>DHIS2 सिङ्क स्थिति (Sync Rate)</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
                      {dhis2TotalCount > 0 ? Math.round((dhis2SyncedCount / dhis2TotalCount) * 100) : 0}%
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#047857', marginTop: '4px' }}>
                      MoHP केन्द्रीय सर्भरमा अद्यावधिक
                    </div>
                  </div>
      
                  <div style={{
                    background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
                    padding: '14px 16px',
                    borderRadius: '10px',
                    border: '1px solid #bfdbfe',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}>
                    <div style={{ fontSize: '0.76rem', color: '#1e40af', fontWeight: 600 }}>कुल OPD बिरामी (Aggregated OPD)</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>
                      {dhis2TotalOpdSum.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: '#64748b' }}>जना</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#1d4ed8', marginTop: '4px' }}>
                      प्रतिवेदन गरिएका सबै संस्थाबाट
                    </div>
                  </div>
      
                  <div style={{
                    background: 'linear-gradient(135deg, #fdf4ff 0%, #ffffff 100%)',
                    padding: '14px 16px',
                    borderRadius: '10px',
                    border: '1px solid #f5d0fe',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  }}>
                    <div style={{ fontSize: '0.76rem', color: '#86198f', fontWeight: 600 }}>मातृ तथा बाल स्वास्थ्य (MCH & Imm.)</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#9333ea', marginTop: '4px' }}>
                      {dhis2TotalDeliveriesSum} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>सुत्केरी</span> / {dhis2TotalImmunizedSum} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>पूर्ण खोप</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#7e22ce', marginTop: '4px' }}>
                      संस्थागत सुत्केरी र पूर्ण खोप बालबालिका
                    </div>
                  </div>
                </div>
      
                {/* DHIS2 Filter Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  backgroundColor: '#f8fafc',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '1rem',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>प्रतिवेदन फिल्टर:</span>
                    <select
                      className="dt-input"
                      value={dhis2MonthFilter}
                      onChange={(e: any) => setDhis2MonthFilter(e.target.value)}
                      style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem' }}
                    >
                      <option value="all">सबै महिना (All Months)</option>
                      <option value="बैशाख">बैशाख (Baishakh)</option>
                      <option value="जेठ">जेठ (Jestha)</option>
                      <option value="असार">असार (Ashadh)</option>
                      <option value="श्रावण">श्रावण (Shrawan)</option>
                      <option value="भदौ">भदौ (Bhadra)</option>
                      <option value="असोज">असोज (Ashwin)</option>
                      <option value="कार्तिक">कार्तिक (Kartik)</option>
                      <option value="मंसिर">मंसिर (Mangsir)</option>
                      <option value="पौष">पौष (Poush)</option>
                      <option value="माघ">माघ (Magh)</option>
                      <option value="फाल्गुन">फाल्गुन (Falgun)</option>
                      <option value="चैत्र">चैत्र (Chaitra)</option>
                    </select>
      
                    <select
                      className="dt-input"
                      value={dhis2SyncFilter}
                      onChange={(e: any) => setDhis2SyncFilter(e.target.value)}
                      style={{ width: 'auto', padding: '5px 10px', fontSize: '0.8rem' }}
                    >
                      <option value="all">सबै सिङ्क स्थिति (All Status)</option>
                      <option value="synced">सिङ्क भएको (Synced)</option>
                      <option value="pending">पेन्डिङ (Pending)</option>
                    </select>
                  </div>
      
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    जम्मा <strong>{filteredDhis2Reports.length}</strong> प्रतिवेदनहरू फेला परे
                  </div>
                </div>
      
                <div style={{ flexWrap: 'wrap' }}>
                  <div className="dt-responsive-table-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>संस्था / वडा</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>आर्थिक वर्ष / महिना</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>OPD बिरामी</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>संस्थागत सुत्केरी</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>पूर्ण खोप बालबालिका</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>प्रमुख रोग प्रकोप</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>DHIS2 सिङ्क स्थिति</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'center' }}>कार्य</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDhis2Reports.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                            कुनै DHIS2 प्रतिवेदन फेला परेन।
                          </td>
                        </tr>
                      ) : (
                        filteredDhis2Reports.map((r: any) => {
                          const isSynced = r.syncStatus === 'synced';
      
                          return (
                            <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 700, color: '#0f172a' }}>{r.healthFacilityName}</div>
                                <small style={{ color: '#475569' }}>वडा नं. {r.wardNumber} | कोड: {r.dhis2OrgUnitId || '-'}</small>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 700, color: '#1e40af' }}>{r.monthNepali}</div>
                                <small style={{ color: '#475569' }}>आ.व. {r.fiscalYear}</small>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <strong style={{ color: '#0f172a' }}>{r.totalOpdVisits}</strong> जना
                                <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                                  (पु: {r.maleOpdVisits} / म: {r.femaleOpdVisits})
                                </div>
                              </td>
                              <td style={{ padding: '10px 12px', color: '#15803d', fontWeight: 700 }}>
                                {r.institutionalDeliveries} जना
                              </td>
                              <td style={{ padding: '10px 12px', color: '#0369a1', fontWeight: 700 }}>
                                {r.fullyImmunizedChildren} जना
                              </td>
                              <td style={{ padding: '10px 12px', fontSize: '0.78rem' }}>
                                <div>झाडापखाला: <strong>{r.diarrheaCases}</strong></div>
                                <div>निमोनिया: <strong>{r.ariPneumoniaCases}</strong></div>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <span
                                  style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    backgroundColor: isSynced ? '#dcfce7' : '#fef3c7',
                                    color: isSynced ? '#15803d' : '#b45309',
                                    border: `1px solid ${isSynced ? '#bbf7d0' : '#fde68a'}`,
                                  }}
                                >
                                  {isSynced ? '✓ सिङ्क भएको (Synced)' : '⏳ पेन्डिङ (Pending)'}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedDhis2Report(r);
                                      setShowDhis2DetailModal(true);
                                    }}
                                    title="HMIS ९.३ विस्तृत फाराम हेर्नुहोस् तथा प्रिन्ट गर्नुहोस्"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      backgroundColor: '#eff6ff',
                                      color: '#1d4ed8',
                                      border: '1px solid #bfdbfe',
                                      fontSize: '0.74rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Eye size={12} />
                                    <span>विवरण</span>
                                  </button>
      
                                  {!isSynced && (
                                    <button
                                      type="button"
                                      onClick={() => syncDhis2Mutation.mutate(r.id)}
                                      disabled={syncDhis2Mutation.isPending}
                                      title="DHIS2 सर्भरमा सिङ्क गर्नुहोस्"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '4px 8px',
                                        borderRadius: '6px',
                                        backgroundColor: '#10b981',
                                        color: '#ffffff',
                                        border: 'none',
                                        fontSize: '0.74rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <RefreshCw size={12} className={syncDhis2Mutation.isPending ? 'spin' : ''} />
                                      <span>सिङ्क</span>
                                    </button>
                                  )}
      
                                  <button
                                    type="button"
                                    onClick={() => exportDhis2Json(r)}
                                    title="DHIS2 JSON फाइल डाउनलोड"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      backgroundColor: '#f1f5f9',
                                      color: '#334155',
                                      border: '1px solid #cbd5e1',
                                      fontSize: '0.74rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Download size={12} />
                                    <span>JSON</span>
                                  </button>
      
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (await confirm({ title: 'DHIS2 प्रतिवेदन मेटाउने पुष्टि', message: `के तपाईं निश्चित हुनुहुन्छ? "${r.healthFacilityName}" को महिना "${r.monthNepali}" को DHIS2 प्रतिवेदन मेटिनेछ।`, tone: 'danger', confirmText: 'मेटाउनुहोस्' })) {
                                        deleteDhis2Mutation.mutate(r.id);
                                      }
                                    }}
                                    disabled={deleteDhis2Mutation.isPending}
                                    title="प्रतिवेदन मेटाउनुहोस्"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      backgroundColor: '#fee2e2',
                                      color: '#b91c1c',
                                      border: '1px solid #fecaca',
                                      fontSize: '0.74rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Trash2 size={12} />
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
                </div>
              </div>
            )}
            {activeTab === 'ambulances' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Header Action Bar */}
                <div
                  className="dt-card"
                  style={{
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Truck size={22} color="#0284c7" />
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                        {tenant.palikaName} एम्बुलेन्स सेवा व्यवस्थापन
                      </h3>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px', fontSize: '0.78rem', color: '#64748b' }}>
                      <span>कुल: <strong style={{ color: '#0f172a' }}>{filteredAmbulances.length} वटा</strong></span>
                      <span>•</span>
                      <span style={{ color: '#166534' }}>
                        सञ्चालनमा: <strong>{filteredAmbulances.filter((a: any) => a.isAvailable).length} वटा</strong>
                      </span>
                      <span>•</span>
                      <span style={{ color: '#991b1b' }}>
                        व्यस्त/मर्मतमा: <strong>{filteredAmbulances.filter((a: any) => !a.isAvailable).length} वटा</strong>
                      </span>
                    </div>
                  </div>
      
                  <button
                    onClick={() => {
                      setAmbulanceToEdit(null);
                      setShowAmbulanceModal(true);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 16px',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Plus size={16} />
                    <span>नयाँ एम्बुलेन्स थप्नुहोस्</span>
                  </button>
                </div>
      
                {/* Ambulances Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
                  {filteredAmbulances.map((a: any) => (
                    <div
                      key={a.id}
                      className="dt-card"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '0.85rem',
                        padding: '1.25rem',
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '14px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                        position: 'relative',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                      }}
                    >
                      <div>
                        {/* Top Bar: Vehicle Number & Status Badge */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                backgroundColor: '#e0f2fe',
                                color: '#0284c7',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Truck size={18} />
                            </div>
                            <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                              {a.vehicleNumber}
                            </span>
                          </div>
      
                          <span
                            style={{
                              padding: '0.25rem 0.65rem',
                              borderRadius: '50px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              backgroundColor: a.isAvailable ? '#dcfce7' : '#fee2e2',
                              color: a.isAvailable ? '#166534' : '#991b1b',
                              border: `1px solid ${a.isAvailable ? '#bbf7d0' : '#fecaca'}`,
                            }}
                          >
                            {a.isAvailable ? 'सञ्चालनमा' : 'व्यस्त / मर्मत'}
                          </span>
                        </div>
      
                        {/* Driver & Station Details */}
                        <div style={{ fontSize: '0.85rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: '#94a3b8', minWidth: '65px' }}>चालक:</span>
                            <strong style={{ color: '#1e293b' }}>{a.driverName}</strong>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: '#94a3b8', minWidth: '65px' }}>स्टेशन:</span>
                            <span>{a.stationLocation} (वडा नं. {a.wardNumber})</span>
                          </div>
                          {a.notes && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: '#0369a1', marginTop: '2px' }}>
                              <span style={{ color: '#94a3b8', minWidth: '65px' }}>कैफियत:</span>
                              <span>{a.notes}</span>
                            </div>
                          )}
                        </div>
                      </div>
      
                      {/* Bottom Actions */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '10px' }}>
                        {/* Phone Call Button */}
                        <a
                          href={`tel:${a.contactNumber}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            padding: '0.6rem',
                            borderRadius: '8px',
                            backgroundColor: '#dc2626',
                            color: 'white',
                            textDecoration: 'none',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            boxShadow: '0 2px 6px rgba(220, 38, 38, 0.25)',
                          }}
                        >
                          <Phone size={15} />
                          <span>तुरुन्त सम्पर्क गर्नुहोस् ({a.contactNumber})</span>
                        </a>
      
                        {/* Edit / Status Toggle / Delete Toolbar */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '6px' }}>
                          {/* Edit Button */}
                          <button
                            onClick={() => {
                              setAmbulanceToEdit(a);
                              setShowAmbulanceModal(true);
                            }}
                            style={{
                              padding: '6px 10px',
                              backgroundColor: '#f8fafc',
                              border: '1px solid #cbd5e1',
                              borderRadius: '6px',
                              color: '#0284c7',
                              fontWeight: 600,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                            }}
                            title="एम्बुलेन्स तथा चालकको विवरण सच्याउनुहोस्"
                          >
                            <Edit3 size={13} />
                            <span>सच्याउनुहोस्</span>
                          </button>
      
                          {/* Toggle Status Button */}
                          <button
                            onClick={async () => {
                              try {
                                await sectoralApi.toggleAmbulanceAvailability(a.id);
                                queryClient.invalidateQueries({ queryKey: ['ambulance-contacts'] });
                              } catch (err: any) {
                                toast.error('स्थिति परिवर्तन गर्न सकिएन: ' + err.message);
                              }
                            }}
                            style={{
                              padding: '6px 10px',
                              backgroundColor: a.isAvailable ? '#fef2f2' : '#f0fdf4',
                              border: `1px solid ${a.isAvailable ? '#fecaca' : '#bbf7d0'}`,
                              borderRadius: '6px',
                              color: a.isAvailable ? '#dc2626' : '#16a34a',
                              fontWeight: 600,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                            }}
                            title="सञ्चालन वा व्यस्त अवस्था फेर्नुहोस्"
                          >
                            <RefreshCw size={12} />
                            <span>{a.isAvailable ? 'व्यस्त बनाउने' : 'उपलब्ध गराउने'}</span>
                          </button>
      
                          {/* Delete Button */}
                          <button
                            onClick={async () => {
                              if (await confirm({ title: 'एम्बुलेन्स हटाउने पुष्टि', message: `के तपाईं निश्चित हुनुहुन्छ? ${a.vehicleNumber} लाई हटाउन चाहनुहुन्छ?`, tone: 'danger', confirmText: 'हटाउनुहोस्' })) {
                                try {
                                  await sectoralApi.deleteAmbulanceContact(a.id);
                                  queryClient.invalidateQueries({ queryKey: ['ambulance-contacts'] });
                                } catch (err: any) {
                                  toast.error('हटाउन सकिएन: ' + err.message);
                                }
                              }
                            }}
                            style={{
                              padding: '6px 8px',
                              backgroundColor: '#f8fafc',
                              border: '1px solid #cbd5e1',
                              borderRadius: '6px',
                              color: '#94a3b8',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            title="एम्बुलेन्स सूचीबाट हटाउनुहोस्"
                          >
                            <Trash2 size={14} color="#ef4444" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
      
                {filteredAmbulances.length === 0 && (
                  <div
                    style={{
                      padding: '3rem',
                      textAlign: 'center',
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      border: '1px dashed #cbd5e1',
                      color: '#64748b',
                    }}
                  >
                    <Truck size={36} color="#94a3b8" style={{ marginBottom: '8px' }} />
                    <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>कुनै एम्बुलेन्स फेला परेन</div>
                    <p style={{ fontSize: '0.8rem', margin: '4px 0 12px 0' }}>खोजिएको शब्द वा वडामा कुनै एम्बुलेन्स दर्ता छैन।</p>
                    <button
                      onClick={() => {
                        setAmbulanceToEdit(null);
                        setShowAmbulanceModal(true);
                      }}
                      style={{
                        padding: '7px 14px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      + नयाँ एम्बुलेन्स थप्नुहोस्
                    </button>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'blood' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: '#0f172a' }}>
                  रक्त सञ्चार सेवा तथा आकस्मिक मौज्दात स्थिति
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
                  {bloodStock.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '1.75rem', color: '#64748b', backgroundColor: '#f8fafc', borderRadius: '10px' }}>
                      रक्त सञ्चार केन्द्रको हालको मौज्दात विवरण प्रविष्ट हुन बाँकी छ।
                    </div>
                  ) : bloodStock.map((b: any) => (
                    <div
                      key={b.bloodGroup}
                      style={{
                        padding: '1rem',
                        borderRadius: '10px',
                        border: '1.5px solid #e2e8f0',
                        textAlign: 'center',
                        backgroundColor: b.status === 'critical' ? '#fef2f2' : b.status === 'moderate' ? '#fffbeb' : '#f0fdf4',
                      }}
                    >
                      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626' }}>{b.bloodGroup}</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0.25rem 0' }}>{b.unitsAvailable} पिन्ट</div>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: b.status === 'critical' ? '#fee2e2' : b.status === 'moderate' ? '#fef3c7' : '#dcfce7',
                          color: b.status === 'critical' ? '#991b1b' : b.status === 'moderate' ? '#92400e' : '#166534',
                        }}
                      >
                        {b.status === 'critical' ? 'अति न्यून' : b.status === 'moderate' ? 'मध्यम' : 'पर्याप्त'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {activeTab === 'immunization' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: '#0f172a' }}>
                  नियमित खोप क्यालेन्डर तथा अभियान तालिका
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {immunization.map((imm: any) => (
                    <div
                      key={imm.id}
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        border: '1.5px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{imm.vaccineName}</div>
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                          लक्षित समूह: <strong>{imm.targetGroup}</strong> | स्थान: {imm.location}
                        </div>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          padding: '0.35rem 0.75rem',
                          borderRadius: '50px',
                          backgroundColor: '#e0f2fe',
                          color: '#0369a1',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                        }}
                      >
                        <CalendarCheck size={14} />
                        <span>{imm.scheduledDay}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
      {confirmModal}
    </>
  );
};

export default PublicHealthHmisTab;

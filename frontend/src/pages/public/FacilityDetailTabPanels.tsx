import React from 'react';
import { formatNepaliBudget, toNp } from './facilityDetailHelpers';

interface FacilityDetailTabPanelsProps {
  activeTab: number;
  facilityType: string;
  data: any;
  charterSearch: string;
  setCharterSearch: (v: string) => void;
  charterCategory: string;
  setCharterCategory: (v: string) => void;
  selectedMapLayer: 'streets' | 'satellite' | 'terrain';
  changeTileLayer: (layer: 'streets' | 'satellite' | 'terrain') => void;
  mapContainerRef: React.RefObject<HTMLDivElement | null>;
}

export const FacilityDetailTabPanels: React.FC<FacilityDetailTabPanelsProps> = ({
  activeTab,
  facilityType,
  data,
  charterSearch,
  setCharterSearch,
  charterCategory,
  setCharterCategory,
  selectedMapLayer,
  changeTileLayer,
  mapContainerRef,
}) => (
  <>
        {/* TAB 0: परिचय (About / Overview) */}
        {activeTab === 0 && (
          <div className="facility-tab-content">
            <div className="facility-card-box">
              <div className="facility-card-header">
                <span style={{ fontSize: '22px' }}>📖</span>
                <h3 className="facility-card-title">
                  {facilityType === 'ward_office' ? 'वडाको विस्तृत परिचय तथा ऐतिहासिक पृष्ठभूमि' : 'संस्थाको विस्तृत पृष्ठभूमि तथा परिचय'}
                </h3>
              </div>
              <p className="facility-paragraph" style={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}>
                {data.aboutSchool?.schoolOverview || data.aboutHealth?.overview || data.aboutWard?.overview || data.aboutTourism?.overview ||
                 `${data.name}, ${data.municipality}को एक प्रमुख सार्वजनिक पूर्वाधार हो।`}
              </p>
            </div>

            {facilityType === 'ward_office' && (
              <>
                {/* भौगोलिक विवरण तथा चारकिल्ला सिमाना */}
                <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                  <div className="facility-card-header">
                    <span style={{ fontSize: '20px' }}>🧭</span>
                    <h3 className="facility-card-title">भौगोलिक विवरण, जनसाङ्ख्यिक सार तथा चारकिल्ला सिमाना</h3>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>कुल क्षेत्रफल</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#003893', marginTop: '2px' }}>
                        {data.aboutWard?.areaSqKm ? `${toNp(data.aboutWard.areaSqKm)} वर्ग कि.मि.` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>महिला जनसंख्या (२०७८)</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#DC143C', marginTop: '2px' }}>
                        {data.aboutWard?.femalePopulation ? `${toNp(Number(data.aboutWard.femalePopulation).toLocaleString('en-IN'))} जना` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>पुरुष जनसंख्या (२०७८)</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#059669', marginTop: '2px' }}>
                        {data.aboutWard?.malePopulation ? `${toNp(Number(data.aboutWard.malePopulation).toLocaleString('en-IN'))} जना` : '—'}
                      </div>
                    </div>
                    <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '12px' }}>
                      <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>वडा कार्यालय स्थान</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#92400E', marginTop: '4px' }}>
                        {data.aboutWard?.address || data.name}
                      </div>
                    </div>
                  </div>

                  {data.aboutWard?.boundaries && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                      {[
                        { dir: 'पूर्व (East)', val: data.aboutWard.boundaries.east },
                        { dir: 'पश्चिम (West)', val: data.aboutWard.boundaries.west },
                        { dir: 'उत्तर (North)', val: data.aboutWard.boundaries.north },
                        { dir: 'दक्षिण (South)', val: data.aboutWard.boundaries.south },
                      ].map((b) => (
                        <div key={b.dir} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderLeft: '3px solid #DC143C', borderRadius: '8px', padding: '10px 12px' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#003893' }}>{b.dir}</div>
                          <div style={{ fontSize: '0.86rem', color: '#334155', marginTop: '3px' }}>{b.val || '—'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* मुख्य बस्ती तथा टोलहरू */}
                {Array.isArray(data.aboutWard?.mainSettlements) && data.aboutWard.mainSettlements.length > 0 && (
                  <div className="facility-card-box">
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>🏘️</span>
                      <h3 className="facility-card-title">वडाका मुख्य बस्ती तथा टोलहरू</h3>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {data.aboutWard.mainSettlements.map((s: string, idx: number) => (
                        <span
                          key={idx}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '999px',
                            background: '#EFF6FF',
                            border: '1px solid #BFDBFE',
                            color: '#1E40AF',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                          }}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* यस वडाका प्रमुख धार्मिक तथा पर्यटकीय गन्तव्यहरू */}
                {Array.isArray(data.wardTourismSites) && data.wardTourismSites.length > 0 && (
                  <div className="facility-card-box" style={{ borderTop: '3px solid #DC143C' }}>
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>🏔️</span>
                      <h3 className="facility-card-title">यस वडाका प्रमुख धार्मिक तथा पर्यटकीय स्थलहरू ({toNp(data.wardTourismSites.length)})</h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                      {data.wardTourismSites.map((site: any) => (
                        <div
                          key={site.id}
                          style={{
                            border: '1px solid #E2E8F0',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            background: '#FFFFFF',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          {site.imageUrl && (
                            <img
                              src={site.imageUrl}
                              alt={site.name}
                              loading="lazy"
                              style={{ width: '100%', height: '130px', objectFit: 'cover', display: 'block' }}
                            />
                          )}
                          <div style={{ padding: '10px 12px', flex: 1 }}>
                            <div style={{ fontWeight: 700, color: '#003893', fontSize: '0.9rem' }}>{site.name}</div>
                            {site.altitudeMeters ? (
                              <div style={{ fontSize: '0.74rem', color: '#DC143C', fontWeight: 600, marginTop: '2px' }}>
                                उचाइ: {toNp(site.altitudeMeters)} मिटर
                              </div>
                            ) : null}
                            <p style={{ fontSize: '0.78rem', color: '#475569', margin: '6px 0 0', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {site.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* वडा कार्यालयको काम, कर्तव्य र अधिकार (Branch SSOT) */}
                {Array.isArray(data.branchInfo?.rolesAndResponsibilities) && data.branchInfo.rolesAndResponsibilities.length > 0 && (
                  <div className="facility-card-box">
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>⚖️</span>
                      <h3 className="facility-card-title">वडा कार्यालयको प्रमुख काम, कर्तव्य र सेवा क्षेत्र</h3>
                    </div>
                    <ul className="objective-list">
                      {data.branchInfo.rolesAndResponsibilities.map((role: string, idx: number) => (
                        <li key={idx} className="objective-item" style={{ borderLeftColor: '#003893' }}>
                          <span style={{ color: '#003893', fontWeight: 800 }}>✓</span>
                          <span>{role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* यस वडाका सामुदायिक विद्यालय तथा स्वास्थ्य संस्थाहरू */}
                {((Array.isArray(data.wardSchools) && data.wardSchools.length > 0) || (Array.isArray(data.wardHealthFacilities) && data.wardHealthFacilities.length > 0)) && (
                  <div className="facility-card-box">
                    <div className="facility-card-header">
                      <span style={{ fontSize: '20px' }}>🏫</span>
                      <h3 className="facility-card-title">
                        वडाभित्रका सार्वजनिक संस्थाहरू (विद्यालय: {toNp(data.wardSchools?.length || 0)}, स्वास्थ्य संस्था: {toNp(data.wardHealthFacilities?.length || 0)})
                      </h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                      {(data.wardSchools || []).map((s: any) => (
                        <div key={`sch-${s.id}`} style={{ border: '1px solid #DBEAFE', borderLeft: '3px solid #1D4ED8', borderRadius: '10px', padding: '12px', background: '#F8FAFC' }}>
                          <div style={{ fontWeight: 700, color: '#1E3A8A', fontSize: '0.9rem' }}>🏫 {s.name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px' }}>
                            {s.level ? `तह: ${s.level} • ` : ''}विद्यार्थी: {toNp(s.totalStudents || 0)} • शिक्षक: {toNp(s.totalTeachers || 0)}
                          </div>
                          {s.principalName && (
                            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>प्र.अ.: {s.principalName}{s.contactPhone ? ` (${s.contactPhone})` : ''}</div>
                          )}
                        </div>
                      ))}
                      {(data.wardHealthFacilities || []).map((h: any) => (
                        <div key={`hp-${h.id}`} style={{ border: '1px solid #FECDD3', borderLeft: '3px solid #E11D48', borderRadius: '10px', padding: '12px', background: '#FFF1F2' }}>
                          <div style={{ fontWeight: 700, color: '#9F1239', fontSize: '0.9rem' }}>🏥 {h.name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px' }}>
                            {h.category || 'स्वास्थ्य संस्था'}{h.totalBeds ? ` • शय्या: ${toNp(h.totalBeds)}` : ''}{h.hasAmbulance ? ' • 🚑 एम्बुलेन्स' : ''}
                          </div>
                          {h.phone && (
                            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>सम्पर्क: {h.phone}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* वडाका ताजा सूचना तथा गतिविधिहरू */}
                {Array.isArray(data.notices) && data.notices.length > 0 && (
                  <div className="facility-card-box" style={{ borderTop: '3px solid #059669' }}>
                    <div className="facility-card-header" style={{ justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>📢</span>
                        <h3 className="facility-card-title">वडा तथा पालिकासँग सम्बन्धित सूचना र गतिविधिहरू</h3>
                      </div>
                      <a href="/notices" style={{ fontSize: '0.8rem', fontWeight: 700, color: '#003893', textDecoration: 'none' }}>
                        सबै सूचना हेर्नुहोस् →
                      </a>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {data.notices.slice(0, 6).map((n: any) => (
                        <div key={n.id} style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px 14px', background: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: '220px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '3px' }}>
                              <span style={{
                                fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px',
                                background: n.scope === 'ward' ? '#DCFCE7' : '#EFF6FF',
                                color: n.scope === 'ward' ? '#166534' : '#1E40AF',
                              }}>
                                {n.scope === 'ward' ? `वडा नं. ${toNp(data.wardNo)}` : 'पालिकास्तरीय'}
                              </span>
                              {n.publishedDateBs && <span style={{ fontSize: '0.74rem', color: '#64748B' }}>📅 {n.publishedDateBs}</span>}
                              {n.referenceNo && <span style={{ fontSize: '0.74rem', color: '#64748B' }}>च.नं.: {n.referenceNo}</span>}
                            </div>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>{n.title}</div>
                            {n.summary && <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>{n.summary}</div>}
                          </div>
                          {n.attachmentUrl && (
                            <a href={n.attachmentUrl} target="_blank" rel="noopener noreferrer" className="btn-action-pill" style={{ fontSize: '0.76rem', padding: '5px 10px' }}>
                              📎 फाइल हेर्नुहोस्
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* वडासँग सम्बन्धित अन्य डिजिटल सेवा तथा विवरण */}
                <div className="facility-card-box" style={{ background: '#F8FAFC', border: '1px solid #CBD5E1' }}>
                  <div className="facility-card-header">
                    <span style={{ fontSize: '20px' }}>🔗</span>
                    <h3 className="facility-card-title">यस वडासँग सम्बन्धित अन्य डिजिटल सेवा तथा विवरण</h3>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    <a
                      href={`/gis-map?ward=${data.wardNo}`}
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#003893', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      🗺️ GIS डिजिटल ट्विन नक्सा (वडा {toNp(data.wardNo)})
                    </a>
                    <a
                      href="/citizen-portal"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#DC143C', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      📄 अनलाइन ई-सिफारिस आवेदन
                    </a>
                    <a
                      href="/badapatra"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#FFFFFF', color: '#003893', border: '1px solid #003893', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      📜 नागरिक बडापत्र
                    </a>
                    <a
                      href="/grievance"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#FFFFFF', color: '#B45309', border: '1px solid #F59E0B', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      📣 गुनासो तथा सुझाव दर्ता
                    </a>
                    <a
                      href="/tourism"
                      style={{ padding: '8px 14px', borderRadius: '8px', background: '#FFFFFF', color: '#334155', border: '1px solid #CBD5E1', textDecoration: 'none', fontWeight: 700, fontSize: '0.83rem' }}
                    >
                      🏔️ पर्यटन तथा सम्पदा पोर्टल
                    </a>
                  </div>
                </div>
              </>
            )}

            {(data.aboutSchool?.vision || data.aboutHealth?.vision) && (
              <div className="facility-card-box" style={{ borderLeft: '4px solid #3b82f6' }}>
                <div className="facility-card-header">
                  <span style={{ fontSize: '20px' }}>🎯</span>
                  <h3 className="facility-card-title">दृष्टि (Vision) तथा ध्येय (Mission)</h3>
                </div>
                <p className="facility-paragraph" style={{ fontWeight: 600 }}>
                  {data.aboutSchool?.vision || data.aboutHealth?.vision}
                </p>
                <p className="facility-paragraph" style={{ color: '#475569' }}>
                  {data.aboutSchool?.mission || data.aboutHealth?.mission}
                </p>
              </div>
            )}

            {data.aboutSchool?.objectives && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '20px' }}>🎯</span>
                  <h3 className="facility-card-title">मुख्य उद्देश्यहरू</h3>
                </div>
                <ul className="objective-list">
                  {data.aboutSchool.objectives.map((obj: string, i: number) => (
                    <li key={i} className="objective-item">
                      <span>✓</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {data.aboutTourism?.culturalSignificance && (
              <div className="facility-card-box" style={{ borderLeft: '4px solid #d97706' }}>
                <div className="facility-card-header">
                  <span style={{ fontSize: '20px' }}>🕉️</span>
                  <h3 className="facility-card-title">धार्मिक तथा ऐतिहासिक मान्यता</h3>
                </div>
                <p className="facility-paragraph">
                  {data.aboutTourism.culturalSignificance}
                </p>
              </div>
            )}
          </div>
        )}
        
        {/* TAB 1: पूर्वाधार / सेवाहरू (Ward Office 360 View) */}
        {activeTab === 0 && facilityType === 'ward_office' && data.panoramaUrl && (
          <div className="facility-tab-content">
            <div className="facility-card-box">
              <div className="facility-card-header">
                <span style={{ fontSize: '22px' }}>🌐</span>
                <h3 className="facility-card-title">वडा कार्यालय (360° View)</h3>
              </div>
              <div style={{ width: '100%', height: '400px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
                <iframe 
                  width="100%" 
                  height="100%" 
                  frameBorder="0" 
                  allow="xr-spatial-tracking; gyroscope; accelerometer" 
                  allowFullScreen 
                  scrolling="no" 
                  src={data.panoramaUrl}
                  title="360 Degree View"
                ></iframe>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: पूर्वाधार / सेवाहरू */}
        {activeTab === 1 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🏗️</span>
                  <h3 className="facility-card-title">भौतिक पूर्वाधार तथा शैक्षिक सुविधाहरू</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginTop: 12 }}>
                  <div className="objective-item" style={{ borderLeftColor: '#10b981' }}>
                    <span>💻</span>
                    <div>
                      <strong>कम्प्युटर तथा आईसीटी ल्याब:</strong> {data.infrastructure?.hasIctLab ? `उपलब्ध (${data.infrastructure?.ictComputersCount || 24} थान कम्प्युटर)` : 'प्रक्रियामा'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#3b82f6' }}>
                    <span>📚</span>
                    <div>
                      <strong>पुस्तकालय तथा ई-लाइब्रेरी:</strong> {data.infrastructure?.hasLibrary ? `सञ्चालित (${data.infrastructure?.libraryBooksCount || 1450} पुस्तकहरू)` : 'स्थापना हुँदै'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#8b5cf6' }}>
                    <span>🔬</span>
                    <div>
                      <strong>विज्ञान प्रयोगशाला:</strong> {data.infrastructure?.hasScienceLab ? 'पूर्ण सुसज्जित प्रयोगशाला उपलब्ध' : 'आधारभूत उपकरण मात्र'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#06b6d4' }}>
                    <span>🚰</span>
                    <div>
                      <strong>स्वच्छ खानेपानी:</strong> {data.infrastructure?.hasDrinkingWater ? 'युरोगार्ड / फिल्टर सहित नियमित आपूर्ति' : 'धारा उपलब्ध'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#f59e0b' }}>
                    <span>⚡</span>
                    <div>
                      <strong>विद्युत तथा सोलार ब्याकअप:</strong> {data.infrastructure?.hasSolarBackup ? '२४ सै घण्टा निर्वाध विद्युत आपूर्ति' : 'राष्ट्रिय प्रसारण लाइन'}
                    </div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#ec4899' }}>
                    <span>🚻</span>
                    <div>
                      <strong>बालमैत्री शौचालय:</strong> {data.infrastructure?.girlsSeparateToilet ? `छात्र र छात्राका लागि छुट्टाछुट्टै (${data.infrastructure?.totalToilets || 8} वटा)` : 'उपलब्ध'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {facilityType === 'health_post' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🩺</span>
                  <h3 className="facility-card-title">उपलब्ध स्वास्थ्य तथा उपचार सेवाहरू</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
                  {data.services?.map((srv: any, idx: number) => (
                    <div key={idx} className="objective-item" style={{ borderLeftColor: '#e11d48' }}>
                      <span style={{ fontSize: '20px' }}>⚕️</span>
                      <div>
                        <strong>{srv.name}</strong>
                        <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>{srv.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (
              <>
                {/* खण्ड १: निर्वाचित जनप्रतिनिधिहरू */}
                <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                  <div className="facility-card-header" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '22px' }}>🏛️</span>
                      <h3 className="facility-card-title">निर्वाचित जनप्रतिनिधि नामावली ({toNp(data.representatives?.length || 0)})</h3>
                    </div>
                  </div>
                  {data.representatives && data.representatives.length > 0 ? (
                    <div className="facility-table-wrapper">
                      <table className="facility-table">
                        <thead>
                          <tr>
                            <th>क्र.सं.</th>
                            <th>नाम थर</th>
                            <th>पद</th>
                            <th>सम्पर्क फोन</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.representatives.map((rep: any, idx: number) => (
                            <tr key={rep.id || idx}>
                              <td>{toNp(idx + 1)}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {rep.photoUrl ? (
                                    <img src={rep.photoUrl} alt={rep.name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                                  ) : (
                                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#EFF6FF', color: '#003893', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem' }}>
                                      {(rep.name || '?').charAt(0)}
                                    </div>
                                  )}
                                  <strong>{rep.name}</strong>
                                </div>
                              </td>
                              <td><span className="badge-tag light" style={{ color: '#0f172a' }}>{rep.designation}</span></td>
                              <td>
                                {rep.contact ? (
                                  <a href={`tel:${rep.contact}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>📞 {rep.contact}</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>यस वडाको जनप्रतिनिधि विवरण अद्यावधिक हुन बाँकी छ।</p>
                  )}
                </div>

                {/* खण्ड २: वडा कार्यालयमा कार्यरत कर्मचारीहरू (HRMS बाट स्वतः जोडिएको) */}
                <div className="facility-card-box" style={{ borderTop: '3px solid #059669' }}>
                  <div className="facility-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '22px' }}>👥</span>
                      <h3 className="facility-card-title">
                        वडा कार्यालयमा कार्यरत कर्मचारीहरू ({toNp(data.employees?.length || 0)})
                      </h3>
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
                      ✓ कर्मचारी अभिलेख (HRMS) सँग स्वतः जोडिएको
                    </span>
                  </div>

                  {Array.isArray(data.employees) && data.employees.length > 0 ? (
                    <div className="facility-table-wrapper">
                      <table className="facility-table">
                        <thead>
                          <tr>
                            <th>क्र.सं.</th>
                            <th>कर्मचारीको नाम</th>
                            <th>पद तथा तह</th>
                            <th>सेवा प्रकार</th>
                            <th>सम्पर्क फोन</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.employees.map((emp: any, idx: number) => (
                            <tr key={emp.id || idx}>
                              <td>{toNp(idx + 1)}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {emp.photoUrl ? (
                                    <img src={emp.photoUrl} alt={emp.fullName} style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                                  ) : (
                                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#ECFDF5', color: '#047857', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.88rem' }}>
                                      {(emp.fullName || '?').charAt(0)}
                                    </div>
                                  )}
                                  <div>
                                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{emp.fullName}</div>
                                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                                      {emp.isDepartmentHead && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: '#DBEAFE', color: '#1E40AF' }}>शाखा प्रमुख</span>
                                      )}
                                      {emp.isInformationOfficer && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: '#FEF3C7', color: '#92400E' }}>सूचना अधिकारी</span>
                                      )}
                                      {emp.isGrievanceOfficer && (
                                        <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: '#FCE7F3', color: '#9D174D' }}>गुनासो अधिकारी</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: '#0f172a' }}>{emp.designation || '—'}</div>
                                {emp.levelGrade && <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{emp.levelGrade}</div>}
                              </td>
                              <td>
                                <span className="badge-tag light" style={{ color: '#0f172a', fontSize: '0.75rem' }}>
                                  {emp.employmentType || 'कार्यरत'}
                                </span>
                              </td>
                              <td>
                                {emp.contactPhone ? (
                                  <a href={`tel:${emp.contactPhone}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>📞 {emp.contactPhone}</a>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div style={{ padding: '16px', background: '#F8FAFC', borderRadius: '8px', border: '1px dashed #CBD5E1', color: '#475569', fontSize: '0.88rem' }}>
                      {data.aboutWard?.secretaryName ? (
                        <div>
                          <strong>वडा सचिव:</strong> {data.aboutWard.secretaryName}
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '4px' }}>
                            HRMS मा यस वडा शाखामा अन्य कार्यरत कर्मचारी थपिएपछि यहाँ स्वतः देखिनेछन्।
                          </div>
                        </div>
                      ) : (
                        'HRMS मा यस वडा शाखामा कार्यरत कर्मचारी प्रविष्ट भएपछि यहाँ स्वतः देखिनेछन्।'
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🌟</span>
                  <h3 className="facility-card-title">गन्तव्यका मुख्य आकर्षणहरू</h3>
                </div>
                <ul className="objective-list">
                  {data.aboutTourism?.highlights?.map((h: string, idx: number) => (
                    <li key={idx} className="objective-item" style={{ borderLeftColor: '#d97706' }}>
                      <span>✨</span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: तथ्याङ्क / बडापत्र / पदमार्ग */}
        {activeTab === 2 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>📊</span>
                  <h3 className="facility-card-title">कक्षागत विद्यार्थी भर्ना तथा उपस्थिति विवरण</h3>
                </div>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>तह / कक्षा</th>
                        <th>छात्र (Boys)</th>
                        <th>छात्रा (Girls)</th>
                        <th>जम्मा (Total)</th>
                        <th>प्रतिशत</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.academics?.classes?.map((cls: any, i: number) => (
                        <tr key={i}>
                          <td><strong>{cls.grade}</strong></td>
                          <td>{cls.boys} जना</td>
                          <td>{cls.girls} जना</td>
                          <td><strong>{cls.total} जना</strong></td>
                          <td><span style={{ color: '#059669', fontWeight: 700 }}>१००%</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {facilityType === 'health_post' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🏢</span>
                  <h3 className="facility-card-title">शय्या तथा मेडिकल पूर्वाधार</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  <div className="objective-item" style={{ borderLeftColor: '#e11d48' }}>
                    <span>🛏️</span>
                    <div><strong>इन्डोर शय्या क्षमता:</strong> {data.infrastructure?.totalBeds || 15} शय्या</div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#0284c7' }}>
                    <span>❄️</span>
                    <div><strong>खोप कोल्डचेन:</strong> {data.infrastructure?.coldChainType || 'Solar ILR रेफ्रिजरेटर'}</div>
                  </div>
                  <div className="objective-item" style={{ borderLeftColor: '#10b981' }}>
                    <span>👶</span>
                    <div><strong>सुरक्षित प्रसूति कक्ष:</strong> SBA उपकरण सहित २४ घण्टा सञ्चालित</div>
                  </div>
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (() => {
              const allServices: any[] = Array.isArray(data.citizenCharter) ? data.citizenCharter : [];
              const categories = Array.from(new Set(allServices.map((s) => s.category).filter(Boolean)));
              const filteredServices = allServices.filter((srv) => {
                const matchCat = charterCategory === 'all' || srv.category === charterCategory;
                const q = charterSearch.trim().toLowerCase();
                if (!q) return matchCat;
                return matchCat && (
                  String(srv.service || '').toLowerCase().includes(q) ||
                  String(srv.category || '').toLowerCase().includes(q) ||
                  String(srv.docs || '').toLowerCase().includes(q) ||
                  String(srv.official || '').toLowerCase().includes(q)
                );
              });
              return (
                <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                  <div className="facility-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '22px' }}>📜</span>
                      <h3 className="facility-card-title">
                        वडास्तरीय नागरिक बडापत्र ({toNp(filteredServices.length)} / {toNp(allServices.length)} सेवा)
                      </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <a href="/citizen-portal" className="btn-action-pill primary" style={{ fontSize: '0.78rem', padding: '5px 12px', textDecoration: 'none' }}>
                        📄 अनलाइन सिफारिस आवेदन
                      </a>
                      <a href="/badapatra" className="btn-action-pill" style={{ fontSize: '0.78rem', padding: '5px 12px', textDecoration: 'none' }}>
                        पूर्ण बडापत्र पोर्टल →
                      </a>
                    </div>
                  </div>

                  {/* Search & Category Filter */}
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={charterSearch}
                      onChange={(e) => setCharterSearch(e.target.value)}
                      placeholder="सेवा, कागजात वा जिम्मेवार अधिकारी खोज्नुहोस्..."
                      style={{
                        flex: '1 1 240px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.86rem',
                        outline: 'none',
                      }}
                    />
                    {categories.length > 1 && (
                      <select
                        value={charterCategory}
                        onChange={(e) => setCharterCategory(e.target.value)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.84rem',
                          background: '#fff',
                        }}
                      >
                        <option value="all">सबै सेवा वर्ग ({toNp(allServices.length)})</option>
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="facility-table-wrapper">
                    <table className="facility-table">
                      <thead>
                        <tr>
                          <th>क्र.सं.</th>
                          <th>सेवाको नाम</th>
                          <th>लाग्ने समय</th>
                          <th>दस्तुर / शुल्क</th>
                          <th>जिम्मेवार अधिकारी / कक्ष</th>
                          <th>आवश्यक कागजात</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredServices.length > 0 ? filteredServices.map((srv: any, i: number) => (
                          <tr key={srv.id || i}>
                            <td>{toNp(i + 1)}</td>
                            <td>
                              <strong>{srv.service}</strong>
                              {srv.category && (
                                <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>{srv.category}</div>
                              )}
                            </td>
                            <td><span style={{ color: '#059669', fontWeight: 600 }}>{srv.timeline}</span></td>
                            <td>{srv.fee}</td>
                            <td style={{ fontSize: '12.5px' }}>
                              <div style={{ fontWeight: 600, color: '#0f172a' }}>{srv.official || 'वडा सचिव / वडा अध्यक्ष'}</div>
                              {srv.room && <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{srv.room}</div>}
                            </td>
                            <td style={{ fontSize: '12.5px', color: '#475569', maxWidth: '300px' }}>
                              {Array.isArray(srv.requiredDocuments) && srv.requiredDocuments.length > 1 ? (
                                <ul style={{ margin: 0, paddingLeft: '16px', lineHeight: 1.5 }}>
                                  {srv.requiredDocuments.slice(0, 5).map((doc: string, di: number) => (
                                    <li key={di}>{doc}</li>
                                  ))}
                                </ul>
                              ) : (
                                srv.docs
                              )}
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
                              खोजिएको सेवा फेला परेन।
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🥾</span>
                  <h3 className="facility-card-title">पदमार्ग तथा दैनिक यात्रा तालिका (Trek Itinerary)</h3>
                </div>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>दिन</th>
                        <th>पदमार्ग खण्ड</th>
                        <th>उचाइ</th>
                        <th>हिँड्ने समय</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.itinerary?.map((it: any, i: number) => (
                        <tr key={i}>
                          <td><strong>{it.day}</strong></td>
                          <td>{it.route}</td>
                          <td><span style={{ color: '#d97706', fontWeight: 700 }}>{it.altitude}</span></td>
                          <td>{it.hours}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: शिक्षक / बजेट / होमस्टे */}
        {activeTab === 3 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>👨‍🏫</span>
                  <h3 className="facility-card-title">शिक्षक तथा कर्मचारी दरबन्दी विवरण</h3>
                </div>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>क्र.सं.</th>
                        <th>शिक्षकको नाम</th>
                        <th>पद / विषय</th>
                        <th>शैक्षिक योग्यता</th>
                        <th>दरबन्दी प्रकार</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.teachers?.map((t: any, i: number) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td><strong>{t.name}</strong></td>
                          <td>{t.role}</td>
                          <td>{t.qualification}</td>
                          <td><span className="badge-tag light" style={{ color: '#0f172a' }}>{t.type}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (
              <div className="facility-card-box" style={{ borderTop: '3px solid #D97706' }}>
                <div className="facility-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '22px' }}>🏗️</span>
                    <h3 className="facility-card-title">चालु विकास बजेट तथा योजनाहरू ({toNp(data.developmentProjects?.length || 0)})</h3>
                  </div>
                  {data.projectSummary && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700 }}>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E' }}>
                        कुल बजेट: {toNp(formatNepaliBudget(data.projectSummary.totalBudget))}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#DCFCE7', color: '#166534' }}>
                        सम्पन्न: {toNp(data.projectSummary.completedCount)}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '999px', background: '#DBEAFE', color: '#1E40AF' }}>
                        औसत प्रगति: {toNp(data.projectSummary.avgProgress)}%
                      </span>
                    </div>
                  )}
                </div>
                {Array.isArray(data.developmentProjects) && data.developmentProjects.length > 0 ? (
                  <div className="facility-table-wrapper">
                    <table className="facility-table">
                      <thead>
                        <tr>
                          <th>क्र.सं.</th>
                          <th>योजनाको नाम</th>
                          <th>क्षेत्र / आ.व.</th>
                          <th>विनियोजित बजेट</th>
                          <th>भौतिक प्रगति</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.developmentProjects.map((p: any, i: number) => {
                          const pct = Math.min(100, Math.max(0, Number(p.progressPercentage ?? 0)));
                          return (
                            <tr key={p.id || i}>
                              <td>{toNp(i + 1)}</td>
                              <td>
                                <strong>{p.name}</strong>
                                {(p.location || p.marfat) && (
                                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                                    {[p.location, p.marfat].filter(Boolean).join(' • ')}
                                  </div>
                                )}
                              </td>
                              <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                                <div>{p.sector || 'पूर्वाधार'}</div>
                                {p.fiscalYear && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>आ.व. {toNp(p.fiscalYear)}</div>}
                              </td>
                              <td><span style={{ color: '#059669', fontWeight: 700 }}>{toNp(p.budget)}</span></td>
                              <td style={{ minWidth: '140px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#10b981' : '#2563eb', borderRadius: '999px' }} />
                                  </div>
                                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: pct >= 100 ? '#059669' : '#1d4ed8' }}>
                                    {toNp(p.progress || `${pct}%`)}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>यस वडामा हाल सार्वजनिक योजना प्रविष्ट गरिएको छैन।</p>
                )}
              </div>
            )}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>🏡</span>
                  <h3 className="facility-card-title">होटल, होमस्टे तथा स्थानीय सेवा</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                  {data.homestays?.map((h: any, i: number) => (
                    <div key={i} className="objective-item" style={{ borderLeftColor: '#059669' }}>
                      <span>🏨</span>
                      <div>
                        <strong>{h.name}</strong>
                        <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: 4 }}>
                          क्षमता: {h.capacity} | दर: {h.rateAvg} | 📞 {h.contact}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: मूल्याङ्कन स्थिति (SMEPMS / Health Indicators / Demographics / Safety) */}
        {activeTab === 4 && (
          <div className="facility-tab-content">
            {facilityType === 'school' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>📈</span>
                  <h3 className="facility-card-title">समग्र विद्यालय मूल्याङ्कन स्थिति (SMEPMS Score)</h3>
                </div>

                <div style={{ background: '#eff6ff', padding: '16px 20px', borderRadius: '10px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '13px', color: '#1e40af', fontWeight: 700 }}>वर्तमान स्कोर (Current Score)</span>
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#1d4ed8' }}>{data.assessment?.currentScore || 84.5}%</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '13px', color: '#64748b' }}>लक्ष्य स्कोर: {data.assessment?.targetScore || 90}%</span>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: '#059669' }}>वर्गीकरण: {data.assessment?.classification || 'उत्कृष्ट'}</div>
                  </div>
                </div>

                {/* 5-tier classification scale bar */}
                <div className="assessment-scale-bar">
                  {data.assessment?.scale?.map((tier: any, i: number) => (
                    <div key={i} className={`scale-tier ${tier.current ? 'active' : ''}`} style={tier.current ? { background: tier.color, borderColor: tier.color } : {}}>
                      <div style={{ fontWeight: 800 }}>{tier.level}</div>
                      <div style={{ fontSize: '10.5px', opacity: 0.9 }}>{tier.range}</div>
                    </div>
                  ))}
                </div>

                {/* Indicator-wise Marks Breakdown Table */}
                <h4 style={{ margin: '20px 0 10px', fontSize: '16px' }}>सूचकहरूको प्राप्तांक तथा वर्गीकरण</h4>
                <div className="facility-table-wrapper">
                  <table className="facility-table">
                    <thead>
                      <tr>
                        <th>क्र.सं.</th>
                        <th>मूल्याङ्कन सूचक</th>
                        <th>पूर्णांक</th>
                        <th>प्राप्तांक</th>
                        <th>प्रतिशत</th>
                        <th>वर्गीकरण</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.assessment?.indicators?.map((ind: any, i: number) => (
                        <tr key={i}>
                          <td>{ind.sn}</td>
                          <td><strong>{ind.title}</strong></td>
                          <td>{ind.fullMarks}</td>
                          <td><strong>{ind.obtainedMarks}</strong></td>
                          <td><span style={{ color: '#059669', fontWeight: 700 }}>{ind.percentage}%</span></td>
                          <td><span className="badge-tag light" style={{ color: '#1d4ed8' }}>{ind.classification}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {facilityType === 'health_post' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>💊</span>
                  <h3 className="facility-card-title">अत्यावश्यक औषधि तथा स्वास्थ्य सूचक स्थिति</h3>
                </div>
                <p className="facility-paragraph">
                  नेपाल सरकारले निःशुल्क वितरणका लागि तोकेका ९८ प्रकारका अत्यावश्यक औषधिहरूको मौज्दात १००% पूर्ण रहेको छ।
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                  {data.medicineStock?.criticalStockList?.map((med: string, i: number) => (
                    <div key={i} className="objective-item" style={{ borderLeftColor: '#10b981', fontSize: '13px' }}>
                      <span>💊</span>
                      <span><strong>{med}</strong> (पर्याप्त)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {facilityType === 'ward_office' && (
              <div className="facility-card-box" style={{ borderTop: '3px solid #003893' }}>
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>📊</span>
                  <h3 className="facility-card-title">वडाको जनसाङ्ख्यिक तथा बस्ती विवरण</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                  <div style={{ background: '#EFF6FF', borderRadius: '10px', padding: '12px', border: '1px solid #BFDBFE' }}>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>कुल जनसंख्या</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#003893' }}>{toNp(Number(data.kpis?.totalPopulation || 0).toLocaleString('en-IN'))}</div>
                  </div>
                  <div style={{ background: '#ECFDF5', borderRadius: '10px', padding: '12px', border: '1px solid #A7F3D0' }}>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>कुल साक्षरता दर</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#059669' }}>{toNp(data.demographics?.literacyRate || 0)}%</div>
                  </div>
                  <div style={{ background: '#FEF2F2', borderRadius: '10px', padding: '12px', border: '1px solid #FECACA' }}>
                    <div style={{ fontSize: '0.76rem', color: '#475569' }}>कुल घरधुरी</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#DC143C' }}>{toNp(Number(data.kpis?.totalHouseholds || 0).toLocaleString('en-IN'))}</div>
                  </div>
                </div>

                {Array.isArray(data.demographics?.ethnicDistribution) && data.demographics.ethnicDistribution.length > 0 && (
                  <div style={{ marginBottom: '18px' }}>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a' }}>जातजातिगत वितरण</h4>
                    <div className="facility-table-wrapper">
                      <table className="facility-table">
                        <thead>
                          <tr>
                            <th>जातजाति समूह</th>
                            <th>जनसंख्या हिस्सा (%)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.demographics.ethnicDistribution.map((eth: any, i: number) => (
                            <tr key={i}>
                              <td><strong>{eth.group}</strong></td>
                              <td style={{ minWidth: '160px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ flex: 1, height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ width: `${Math.min(100, Number(eth.percentage || 0))}%`, height: '100%', background: '#003893', borderRadius: '999px' }} />
                                  </div>
                                  <strong>{toNp(eth.percentage)}%</strong>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {Array.isArray(data.demographics?.motherTongues) && data.demographics.motherTongues.length > 0 && (
                  <div style={{ marginBottom: '18px' }}>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a' }}>मातृभाषागत विवरण</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {data.demographics.motherTongues.map((mt: any, i: number) => (
                        <span key={i} style={{ padding: '6px 12px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #CBD5E1', fontSize: '0.83rem', fontWeight: 600 }}>
                          {mt.group}: <strong style={{ color: '#003893' }}>{toNp(mt.percentage)}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(data.demographics?.ageDistribution) && data.demographics.ageDistribution.length > 0 && (
                  <div>
                    <h4 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: '#0f172a' }}>उमेर समूहगत विवरण</h4>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {data.demographics.ageDistribution.map((ag: any, i: number) => (
                        <span key={i} style={{ padding: '6px 12px', borderRadius: '8px', background: '#EFF6FF', border: '1px solid #BFDBFE', fontSize: '0.83rem', fontWeight: 600 }}>
                          {ag.group}: <strong style={{ color: '#1E40AF' }}>{toNp(ag.percentage)}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {facilityType === 'viewpoint' && (
              <div className="facility-card-box">
                <div className="facility-card-header">
                  <span style={{ fontSize: '22px' }}>⚠️</span>
                  <h3 className="facility-card-title">मौसम, लेक लाग्ने (AMS) सुरक्षा तथा पूर्वतयारी</h3>
                </div>
                <ul className="objective-list">
                  {data.safetyTips?.map((tip: string, i: number) => (
                    <li key={i} className="objective-item" style={{ borderLeftColor: '#ef4444' }}>
                      <span>⚠️</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: स्थान तथा इन्टिग्रेटेड नक्सा */}
        {activeTab === 5 && (
          <div className="facility-tab-content">
            <div className="facility-card-box">
              <div className="facility-card-header" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '22px' }}>🗺️</span>
                  <h3 className="facility-card-title">भौगोलिक अवस्थिति तथा Shapely बफर विश्लेषण</h3>
                </div>

                {/* Map Layer Switcher */}
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    onClick={() => changeTileLayer('satellite')}
                    className={`btn-action-pill ${selectedMapLayer === 'satellite' ? 'primary' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    🛰️ स्याटेलाइट
                  </button>
                  <button
                    onClick={() => changeTileLayer('streets')}
                    className={`btn-action-pill ${selectedMapLayer === 'streets' ? 'primary' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    🗺️ सडक
                  </button>
                  <button
                    onClick={() => changeTileLayer('terrain')}
                    className={`btn-action-pill ${selectedMapLayer === 'terrain' ? 'primary' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    ⛰️ टोपो
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 12px', fontSize: '13px', color: '#475569' }}>
                <span>
                  📍 GPS अक्षांश: <strong>{data.lat?.toFixed(5)}° N</strong> | देशान्तर: <strong>{data.lng?.toFixed(5)}° E</strong>
                </span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-action-pill"
                  style={{ color: '#0284c7', borderColor: '#0284c7' }}
                >
                  🗺️ Google Map मा नेभिगेट गर्नुहोस्
                </a>
              </div>

              {/* Leaflet Map Canvas */}
              <div ref={mapContainerRef} className="facility-map-box" />

              {facilityType === 'ward_office' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '10px', fontSize: '0.8rem', color: '#475569' }}>
                  <span>🏛️ वडा कार्यालय</span>
                  <span>🏫 विद्यालय ({toNp(data.wardSchools?.length || 0)})</span>
                  <span>🏥 स्वास्थ्य संस्था ({toNp(data.wardHealthFacilities?.length || 0)})</span>
                  <span>🏔️ पर्यटकीय स्थल ({toNp(data.wardTourismSites?.length || 0)})</span>
                  {data.wardGeoJson && <span style={{ color: '#DC143C', fontWeight: 700 }}>▭ वास्तविक वडा सिमाना (GeoJSON)</span>}
                </div>
              )}

              {/* Contact Info Box below map */}
              <div style={{ marginTop: 20, padding: 16, background: '#f8fafc', borderRadius: 8, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>📞 आधिकारिक सम्पर्क</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{data.contact || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>✉️ इमेल ठेगाना</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{data.email || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>📍 प्रशासनिक ठेगाना</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{data.municipality || '-'}</div>
                </div>
              </div>
            </div>
          </div>
        )}
  </>
);

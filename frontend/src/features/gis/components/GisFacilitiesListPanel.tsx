import React from 'react';
import { MapPin, Search, Phone, Eye } from 'lucide-react';

interface GisFacilitiesListPanelProps {
  isLoadingFacilities: boolean;
  filteredFacilities: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedLocation: { lat: number; lng: number; name?: string };
  isPublic: boolean;
  handleSelectFacility: (fac: { lat: number; lng: number; name: string }) => void;
  handleStartEditPoint: (point: { id: string; name: string; categoryNepali?: string; lat: number; lng: number }) => void;
  setActiveSideTab: (tab: 'facilities' | 'simulation' | 'sensors') => void;
}

export const GisFacilitiesListPanel: React.FC<GisFacilitiesListPanelProps> = ({
  isLoadingFacilities,
  filteredFacilities,
  searchQuery,
  setSearchQuery,
  selectedLocation,
  isPublic,
  handleSelectFacility,
  handleStartEditPoint,
  setActiveSideTab,
}) => {
  return (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', gap: '0.5rem' }}>
              {/* Search Bar */}
              <div style={{ position: 'relative', padding: '0 0.25rem' }}>
                <Search size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="पूर्वाधार, स्वास्थ्य चौकी, विद्यालय खोज्नुहोस्..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.45rem 0.75rem 0.45rem 2.2rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                    fontSize: '0.82rem',
                    outline: 'none',
                  }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={{
                      position: 'absolute',
                      right: '0.85rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Facility Cards List */}
              <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.55rem', flex: 1, paddingRight: '0.2rem' }}>
                {isLoadingFacilities ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    GPS डाटा लोड हुँदैछ...
                  </div>
                ) : filteredFacilities.length === 0 ? (
                  <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔍</div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>कुनै पूर्वाधार भेटिएन</div>
                    <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>खोज शब्द वा फिल्टर परिवर्तन गरी पुनः प्रयास गर्नुहोस्।</div>
                  </div>
                ) : (
                  filteredFacilities.map((fac) => {
                    const isSelected = selectedLocation.lat === fac.lat && selectedLocation.lng === fac.lng;
                    const isHealth = fac.type === 'health_post' || fac.type === 'hospital';
                    const isSchool = fac.type === 'school';
                    const isWardOffice = fac.type === 'ward_office';
                    const isTourism = fac.type === 'viewpoint';
                    const isHotel = fac.type === 'hotel';
                    const isShelter = fac.type === 'shelter';
                    const isAgri = fac.type === 'agriculture';

                    const badgeColor = isHealth
                      ? '#ef4444'
                      : isSchool
                      ? '#10b981'
                      : isWardOffice
                      ? '#0284c7'
                      : isShelter
                      ? '#059669'
                      : isAgri
                      ? '#15803d'
                      : isHotel
                      ? '#8b5cf6'
                      : '#f59e0b';

                    const badgeBg = isHealth
                      ? '#fee2e2'
                      : isSchool
                      ? '#dcfce7'
                      : isWardOffice
                      ? '#e0f2fe'
                      : isShelter
                      ? '#ecfdf5'
                      : isAgri
                      ? '#dcfce7'
                      : isHotel
                      ? '#f3e8ff'
                      : '#fef3c7';

                    const iconEmoji = isHealth
                      ? '🏥'
                      : isSchool
                      ? '🎓'
                      : isWardOffice
                      ? '🏛️'
                      : isShelter
                      ? '⛺'
                      : isAgri
                      ? '🌾'
                      : isHotel
                      ? '🏨'
                      : '🏔️';


                    return (
                      <div
                        key={fac.id}
                        onClick={() => handleSelectFacility(fac)}
                        style={{
                          padding: '0.7rem 0.8rem',
                          borderRadius: '8px',
                          border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                          backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.35rem',
                          boxShadow: isSelected ? '0 2px 6px rgba(2, 132, 199, 0.15)' : 'none',
                        }}
                      >
                        {/* Header: Badge & Ward */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: badgeColor,
                              backgroundColor: badgeBg,
                              padding: '0.15rem 0.5rem',
                              borderRadius: '9999px',
                            }}
                          >
                            {iconEmoji} {fac.categoryNepali || (isHealth ? 'स्वास्थ्य सेवा' : isSchool ? 'विद्यालय' : isWardOffice ? 'वडा कार्यालय' : 'पर्यटन')}
                          </span>

                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: '#475569',
                              backgroundColor: '#f1f5f9',
                              padding: '0.15rem 0.5rem',
                              borderRadius: '9999px',
                            }}
                          >
                            वडा नं. {fac.wardNo}
                          </span>
                        </div>

                        {/* Facility Name */}
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.35 }}>
                          {fac.name}
                        </div>

                        {/* GPS Coordinates & Contact */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', fontFamily: 'monospace' }}>
                            <MapPin size={12} color="#64748b" />
                            {fac.lat.toFixed(4)}, {fac.lng.toFixed(4)}
                          </span>

                          {fac.contact && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#0284c7', fontWeight: 600 }}>
                              <Phone size={11} />
                              {fac.contact}
                            </span>
                          )}
                        </div>

                        {/* Quick action footer */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.15rem', paddingTop: '0.35rem', borderTop: '1px dashed #f1f5f9' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectFacility(fac);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#0284c7',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                              padding: 0,
                            }}
                          >
                            <Eye size={12} />
                            <span>नक्सामा हेर्नुहोस्</span>
                          </button>

                          {!isPublic && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEditPoint({
                                  id: fac.id,
                                  name: fac.name,
                                  categoryNepali: fac.categoryNepali,
                                  lat: fac.lat,
                                  lng: fac.lng,
                                });
                              }}
                              style={{
                                background: '#fef3c7',
                                border: '1px solid #f59e0b',
                                color: '#92400e',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                borderRadius: '4px',
                                padding: '0.2rem 0.48rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.2rem',
                              }}
                            >
                              <span>✏️ स्थान सार्नुहोस्</span>
                            </button>
                          )}

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectFacility(fac);
                              setActiveSideTab('simulation');
                            }}
                            style={{
                              background: '#e0f2fe',
                              border: '1px solid #bae6fd',
                              color: '#0369a1',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              borderRadius: '4px',
                              padding: '0.2rem 0.5rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                            }}
                          >
                            <span>बफर विश्लेषण &rarr;</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

  );
};

export default GisFacilitiesListPanel;

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  Home,
  MapPin,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { type HouseholdRecord } from '../../../../api/demographics';
import { toNepaliDigits } from '../../../../utils/nepaliCalendar';
import { useVirtualWindow } from '../../../../hooks/useVirtualWindow';

interface HouseholdRegistryTableProps {
  households: HouseholdRecord[];
  filteredList: HouseholdRecord[];
  paginatedList: HouseholdRecord[];
  isLoading: boolean;
  isHouseholdsAuthRequired: boolean;
  isHouseholdsError: boolean;
  refetchHouseholds: () => void;
  isPublicMode: boolean;
  isWardScopedUser: boolean;
  tmpCodesRemaining: number;
  isStandardizing: boolean;
  onStandardizeCodes: () => void;
  totalRegistryCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  onSelectDrawerHouse: (house: HouseholdRecord) => void;
  onSelectPlateHouse: (house: HouseholdRecord) => void;
  onOpenVerifyHouse: (house: HouseholdRecord) => void;
  onOpenEditHouse: (house: HouseholdRecord) => void;
  onRelocateHouseGps: (house: HouseholdRecord) => void;
}

/**
 * Paginated Household Master Records table with column toggle, auth/error states, and row actions.
 */
export const HouseholdRegistryTable: React.FC<HouseholdRegistryTableProps> = ({
  households,
  filteredList,
  paginatedList,
  isLoading,
  isHouseholdsAuthRequired,
  isHouseholdsError,
  refetchHouseholds,
  isPublicMode,
  isWardScopedUser,
  tmpCodesRemaining,
  isStandardizing,
  onStandardizeCodes,
  totalRegistryCount,
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onSelectDrawerHouse,
  onSelectPlateHouse,
  onOpenVerifyHouse,
  onOpenEditHouse,
  onRelocateHouseGps,
}) => {
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const vw = useVirtualWindow<HTMLDivElement>({
    itemCount: paginatedList.length,
    estimateRowHeight: 58,
    overscan: 10,
    enabled: paginatedList.length > 60,
    defaultContainerHeight: 600,
  });
  const renderedRows = vw.isVirtualized
    ? paginatedList.slice(vw.startIndex, vw.endIndex)
    : paginatedList;
  const [visibleCols, setVisibleCols] = useState({
    matrix: true,
    plusCode: true,
    ward: true,
    head: true,
    gps: true,
    risk: true,
    members: true,
    plate: true,
  });

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div
        style={{
          padding: '0.85rem 1.15rem',
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div>
          <div
            style={{
              fontWeight: 800,
              color: '#0f172a',
              fontSize: '0.98rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Home size={18} color="#2563eb" />
            <span>दर्ता भएका घरधुरीहरूको आधिकारिक विवरण</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
            {isHouseholdsAuthRequired
              ? `सार्वजनिक अभिलेख: ${totalRegistryCount.toLocaleString('ne-NP')} घरधुरी (व्यक्तिगत तालिका लगइन पछि खुल्छ)`
              : `कुल ${filteredList.length.toLocaleString('ne-NP')} घरधुरीहरू`}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', position: 'relative' }}>
          {!isPublicMode && !isWardScopedUser && tmpCodesRemaining > 0 && (
            <button
              type="button"
              onClick={onStandardizeCodes}
              disabled={isStandardizing}
              style={{
                backgroundColor: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #93c5fd',
                borderRadius: '8px',
                padding: '0.38rem 0.75rem',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isStandardizing ? 'सिङ्क हुँदैछ...' : `TMP → सरकारी म्याट्रिक्स (${tmpCodesRemaining})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setColMenuOpen((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              backgroundColor: '#f8fafc',
              border: '1px solid #cbd5e1',
              color: '#334155',
              padding: '0.38rem 0.75rem',
              borderRadius: '8px',
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <SlidersHorizontal size={13} /> स्तम्भ छनोट ({Object.values(visibleCols).filter(Boolean).length}/८)
          </button>

          {colMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                right: 0,
                width: '210px',
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                boxShadow: '0 10px 25px rgba(15, 23, 42, 0.14)',
                padding: '0.5rem',
                zIndex: 50,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
              }}
            >
              {[
                { key: 'matrix', label: 'सरकारी म्याट्रिक्स नम्बर' },
                { key: 'plusCode', label: 'गुगल प्लस कोड' },
                { key: 'ward', label: 'वडा' },
                { key: 'head', label: 'घरमूली / परिवार' },
                { key: 'gps', label: 'जीपीएस स्थान' },
                { key: 'risk', label: 'विपद् जोखिम' },
                { key: 'members', label: 'परिवार सदस्य / नागरिक' },
                { key: 'plate', label: 'क्यूआर प्लेट' },
              ].map((c) => (
                <label
                  key={c.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.76rem',
                    color: '#0f172a',
                    padding: '0.2rem 0.35rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={(visibleCols as any)[c.key]}
                    onChange={(e) => setVisibleCols((prev) => ({ ...prev, [c.key]: e.target.checked }))}
                  />
                  <span>{c.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <div
          ref={vw.scrollRef}
          onScroll={vw.onScroll}
          className="dt-responsive-table-wrapper"
          style={vw.isVirtualized ? { maxHeight: '600px', overflowY: 'auto' } : undefined}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', color: '#0f172a' }}>
            <thead style={vw.isVirtualized ? { position: 'sticky', top: 0, zIndex: 5 } : undefined}>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#5B8EE0' }}>
                {visibleCols.matrix && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>सरकारी म्याट्रिक्स नम्बर</th>}
                {visibleCols.plusCode && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>गुगल प्लस कोड</th>}
                {visibleCols.ward && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>वडा</th>}
                {visibleCols.head && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>घरमूली / परिवार</th>}
                {visibleCols.gps && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>जीपीएस स्थान</th>}
                {visibleCols.risk && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>विपद् जोखिम</th>}
                {visibleCols.members && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>परिवार सदस्य / नागरिक</th>}
                {visibleCols.plate && <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700 }}>क्यूआर प्लेट</th>}
                <th style={{ padding: '0.72rem 0.85rem', fontWeight: 700, textAlign: 'right' }}>कार्यहरू</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                    घरधुरी लगत लोड हुँदैछ...
                  </td>
                </tr>
              ) : isHouseholdsAuthRequired ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: '#334155', backgroundColor: '#f8fafc' }}>
                    <div style={{ maxWidth: '580px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                      <ShieldCheck size={28} color="#2563eb" />
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                        व्यक्तिगत घरधुरी तालिका हेर्न कर्मचारी लगइन आवश्यक छ
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.55 }}>
                        व्यक्तिगत घरधुरी विवरण (घरमूली नाम, सम्पर्क नम्बर, परिवार सदस्य) सुरक्षा र गोपनीयताका लागि पालिका कर्मचारी लगइन पछि मात्र खुल्छ। माथिको GIS नक्सा तथा वडा तथ्याङ्क सार्वजनिक रूपमा उपलब्ध छन्।
                      </div>
                      <Link
                        to="/login"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          padding: '0.48rem 1rem',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          textDecoration: 'none',
                        }}
                      >
                        कर्मचारी लगइन गर्नुहोस्
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : isHouseholdsError ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: '#991b1b', backgroundColor: '#fef2f2' }}>
                    <div style={{ maxWidth: '560px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem' }}>
                      <AlertTriangle size={26} color="#dc2626" />
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        घरधुरी लगत सर्भरबाट लोड हुन सकेन
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#7f1d1d' }}>
                        ब्याकएन्ड API वा डेटाबेस जडान उपलब्ध नभएको हुन सक्छ। सर्भर चालू गरेर पुनः प्रयास गर्नुहोस्।
                      </div>
                      <button
                        type="button"
                        onClick={refetchHouseholds}
                        style={{
                          backgroundColor: '#dc2626',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '0.45rem 0.95rem',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        पुनः प्रयास गर्नुहोस्
                      </button>
                    </div>
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                    {households.length === 0 && isPublicMode
                      ? 'यस पालिकामा हाल प्रमाणित (Approved) घरधुरी अभिलेख उपलब्ध छैन।'
                      : 'कुनै घरधुरी फेला परेन। खोज वा फिल्टर सच्याउनुहोस्।'}
                  </td>
                </tr>
              ) : (
                <>
                  {vw.isVirtualized && vw.topSpacerHeight > 0 && (
                    <tr aria-hidden="true">
                      <td colSpan={9} style={{ height: `${vw.topSpacerHeight}px`, padding: 0, border: 0 }} />
                    </tr>
                  )}
                  {renderedRows.map((h, localIdx) => {
                  const idx = vw.startIndex + localIdx;
                  const isRisky = Boolean(h.isAtRisk || h.riskLevel === 'high' || h.riskLevel === 'medium');
                  const lat = h.gpsLat || h.latitude;
                  const lon = h.gpsLon || h.longitude;
                  const familyCount =
                    Array.isArray(h.familyMembers) && h.familyMembers.length > 1
                      ? h.familyMembers.length
                      : h.familySize || h.meta?.familySize || (Array.isArray(h.familyMembers) ? h.familyMembers.length : 1) || 1;
                  const plusCode = h.googlePlusCode || h.meta?.googlePlusCode || '';

                  return (
                    <tr
                      key={h.id || idx}
                      style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: '#ffffff' }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                    >
                      {visibleCols.matrix && (
                        <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => onSelectDrawerHouse(h)}
                            style={{
                              backgroundColor: '#eff6ff',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                              borderRadius: '6px',
                              padding: '0.25rem 0.55rem',
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: '0.76rem',
                              cursor: 'pointer',
                            }}
                          >
                            {h.matrixHouseNo}
                          </button>
                        </td>
                      )}

                      {visibleCols.plusCode && (
                        <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                          {plusCode ? (
                            <a
                              href={lat && lon ? `https://maps.google.com/?q=${lat},${lon}` : `https://plus.codes/${encodeURIComponent(plusCode)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                backgroundColor: '#ecfdf5',
                                color: '#059669',
                                border: '1px solid #a7f3d0',
                                borderRadius: '6px',
                                padding: '0.2rem 0.5rem',
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                fontSize: '0.74rem',
                                textDecoration: 'none',
                              }}
                            >
                              <span>{plusCode}</span>
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>—</span>
                          )}
                        </td>
                      )}

                      {visibleCols.ward && (
                        <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>वडा नं {toNepaliDigits(h.wardNumber)}</div>
                          {h.tole && <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{h.tole}</div>}
                        </td>
                      )}

                      {visibleCols.head && (
                        <td style={{ padding: '0.68rem 0.85rem' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{h.householdName || 'निजी घरधुरी'}</div>
                          {h.contactPhone && (
                            <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace' }}>{h.contactPhone}</div>
                          )}
                        </td>
                      )}

                      {visibleCols.gps && (
                        <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                          {lat && lon ? (
                            <a
                              href={`https://maps.google.com/?q=${lat},${lon}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#0284c7',
                                textDecoration: 'none',
                                fontSize: '0.74rem',
                                fontFamily: 'monospace',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                              }}
                            >
                              <MapPin size={12} /> {Number(lat).toFixed(4)}, {Number(lon).toFixed(4)}
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                      )}

                      {visibleCols.risk && (
                        <td style={{ padding: '0.68rem 0.85rem' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              backgroundColor: isRisky ? '#fef2f2' : '#f0fdf4',
                              color: isRisky ? '#dc2626' : '#16a34a',
                              border: `1px solid ${isRisky ? '#fecaca' : '#bbf7d0'}`,
                              padding: '0.18rem 0.55rem',
                              borderRadius: '999px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isRisky ? <AlertTriangle size={11} /> : <CheckCircle size={11} />}
                            {isRisky ? 'जोखिममा' : 'सुरक्षित'}
                          </span>
                          {isRisky && h.riskDetails && (
                            <div
                              style={{
                                fontSize: '0.68rem',
                                color: '#dc2626',
                                marginTop: '2px',
                                maxWidth: '170px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={h.riskDetails}
                            >
                              {h.riskDetails}
                            </div>
                          )}
                        </td>
                      )}

                      {visibleCols.members && (
                        <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => onSelectDrawerHouse(h)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              backgroundColor: '#eef2ff',
                              color: '#4338ca',
                              border: '1px solid #c7d2fe',
                              padding: '0.28rem 0.65rem',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Users size={13} /> सदस्यहरू ({toNepaliDigits(familyCount)})
                          </button>
                        </td>
                      )}

                      {visibleCols.plate && (
                        <td style={{ padding: '0.68rem 0.85rem', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => onSelectPlateHouse(h)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              backgroundColor: '#ffffff',
                              color: '#1d4ed8',
                              border: '1px solid #cbd5e1',
                              padding: '0.26rem 0.6rem',
                              borderRadius: '7px',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <QrCode size={13} /> प्लेट हेर्नुहोस्
                          </button>
                        </td>
                      )}

                      <td style={{ padding: '0.68rem 0.85rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          {!isPublicMode && h.verificationStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() => onOpenVerifyHouse(h)}
                              style={{
                                backgroundColor: '#fef3c7',
                                color: '#b45309',
                                border: '1px solid #fde68a',
                                padding: '0.25rem 0.5rem',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                              }}
                            >
                              समीक्षा
                            </button>
                          )}
                          {!isPublicMode && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenEditHouse(h)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  backgroundColor: '#fffbeb',
                                  color: '#d97706',
                                  border: '1px solid #fde68a',
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                }}
                              >
                                <Edit3 size={12} /> सम्पादन
                              </button>
                              <button
                                type="button"
                                onClick={() => onRelocateHouseGps(h)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  backgroundColor: '#eff6ff',
                                  color: '#2563eb',
                                  border: '1px solid #bfdbfe',
                                  padding: '0.25rem 0.5rem',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                }}
                              >
                                <MapPin size={12} /> GPS
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectPlateHouse(h)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              backgroundColor: '#ecfdf5',
                              color: '#059669',
                              border: '1px solid #a7f3d0',
                              padding: '0.25rem 0.5rem',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            <QrCode size={12} /> प्लेट
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                  {vw.isVirtualized && vw.bottomSpacerHeight > 0 && (
                    <tr aria-hidden="true">
                      <td colSpan={9} style={{ height: `${vw.bottomSpacerHeight}px`, padding: 0, border: 0 }} />
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div
        style={{
          padding: '0.75rem 1rem',
          borderTop: '1px solid #e2e8f0',
          backgroundColor: '#f8fafc',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          fontSize: '0.8rem',
          color: '#475569',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span>
            {pageSize === 0
              ? `देखाउँदै: १ - ${filteredList.length.toLocaleString('ne-NP')} / कुल ${filteredList.length.toLocaleString('ne-NP')} घरधुरी`
              : `देखाउँदै: ${((currentPage - 1) * pageSize + 1).toLocaleString('ne-NP')} - ${Math.min(currentPage * pageSize, filteredList.length).toLocaleString('ne-NP')} / कुल ${filteredList.length.toLocaleString('ne-NP')} घरधुरी`}
          </span>
          {onPageSizeChange && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem' }}>
              <span>प्रति पृष्ठ:</span>
              <select
                aria-label="प्रति पृष्ठ संख्या"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                style={{
                  padding: '0.2rem 0.45rem',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                <option value={50}>५०</option>
                <option value={100}>१००</option>
                <option value={250}>२५०</option>
                <option value={0}>सबै ({filteredList.length.toLocaleString('ne-NP')})</option>
              </select>
            </label>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.2rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              backgroundColor: currentPage <= 1 ? '#f1f5f9' : '#ffffff',
              color: currentPage <= 1 ? '#94a3b8' : '#0f172a',
              cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
              fontSize: '0.8rem',
            }}
          >
            <ChevronLeft size={14} /> अघिल्लो
          </button>

          <span style={{ fontWeight: 700, color: '#0f172a', padding: '0 0.5rem' }}>
            पृष्ठ {currentPage.toLocaleString('ne-NP')} / {totalPages.toLocaleString('ne-NP')}
          </span>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.2rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              backgroundColor: currentPage >= totalPages ? '#f1f5f9' : '#ffffff',
              color: currentPage >= totalPages ? '#94a3b8' : '#0f172a',
              cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
              fontSize: '0.8rem',
            }}
          >
            पछिल्लो <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

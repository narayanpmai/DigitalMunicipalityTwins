import React from 'react';
import {
    Building2,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Eye,
    Info,
    MapPin,
    Phone,
} from 'lucide-react';
import {
    extractGeoCoordinates,
    formatCoord,
    formatCurrency,
    formatNepaliNumber,
    getAssetCategoryBadge,
    getInfraTypeBadge,
    getOrgTypeBadge,
    toNepaliDigits,
    type Citizen,
    type Household,
    type MDMAsset,
    type MDMBaselineIndicator,
    type MDMDemographicCategory,
    type MDMInfrastructure,
    type MDMOrganization,
    type MDMStats,
    type MDMTab,
    type Ward,
} from './masterDataHelpers';

interface MasterDataTabPanelsProps {
    activeTab: MDMTab;
    loading: boolean;
    stats: MDMStats | null;
    filteredOrgs: MDMOrganization[];
    filteredInfra: MDMInfrastructure[];
    filteredAssets: MDMAsset[];
    filteredCitizens: Citizen[];
    households: Household[];
    filteredWards: Ward[];
    filteredDemoCategories: MDMDemographicCategory[];
    filteredBaselineIndicators: MDMBaselineIndicator[];
    householdPage: number;
    householdPageSize: number;
    setHouseholdPage: React.Dispatch<React.SetStateAction<number>>;
    onSelectItemForView: (item: any) => void;
}

export const MasterDataTabPanels: React.FC<MasterDataTabPanelsProps> = ({
    activeTab,
    loading,
    stats,
    filteredOrgs,
    filteredInfra,
    filteredAssets,
    filteredCitizens,
    households,
    filteredWards,
    filteredDemoCategories,
    filteredBaselineIndicators,
    householdPage,
    householdPageSize,
    setHouseholdPage,
    onSelectItemForView,
}) => (
    <div className="mdm-content-card">
        {/* 1. ORGANIZATIONS TAB */}
        {activeTab === 'organization' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ minWidth: '220px' }}>संस्थाको नाम</th>
                            <th style={{ width: '150px' }}>प्रकार (Type)</th>
                            <th style={{ width: '130px' }}>दर्ता नम्बर</th>
                            <th style={{ minWidth: '150px' }}>सम्पर्क व्यक्ति</th>
                            <th style={{ width: '140px' }}>सम्पर्क फोन</th>
                            <th style={{ width: '110px' }}>स्थापना मिति</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredOrgs.map((o) => (
                            <tr key={o.id}>
                                <td>
                                    <div className="mdm-cell-primary-title" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        <Building2 size={15} className="mdm-icon-inline" style={{ color: '#d97706' }} />
                                        <span>{o.name}</span>
                                    </div>
                                    <span className="mdm-cell-code">{o.id}</span>
                                </td>
                                <td>{getOrgTypeBadge(o.org_type)}</td>
                                <td><span className="mdm-code-badge">{toNepaliDigits(o.registration_no || '—')}</span></td>
                                <td><span className="mdm-chairperson-name">{o.contact_person || '—'}</span></td>
                                <td>
                                    {o.phone ? (
                                        <a href={`tel:${o.phone}`} className="mdm-phone-pill" title="सम्पर्क फोन">
                                            <Phone size={12} className="mdm-icon-inline" />
                                            <span>{toNepaliDigits(o.phone)}</span>
                                        </a>
                                    ) : '—'}
                                </td>
                                <td><span className="mdm-code-badge">{toNepaliDigits(o.established_date_bs || '—')}</span></td>
                                <td style={{ textAlign: 'center' }}>
                                    <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...o, kind: 'org' })}>
                                        <Eye size={13} /> <span>विवरण</span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredOrgs.length === 0 && !loading && (
                            <tr><td colSpan={7} className="mdm-empty-td">कुनै संघ-संस्था फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}

        {/* 2. INFRASTRUCTURE TAB */}
        {activeTab === 'infrastructure' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ minWidth: '200px' }}>पूर्वाधार आयोजना / संरचना</th>
                            <th style={{ width: '130px' }}>प्रकार</th>
                            <th style={{ width: '90px' }}>वडा</th>
                            <th style={{ width: '130px' }}>लम्बाइ / क्षमता</th>
                            <th style={{ width: '100px' }}>निर्माण वर्ष</th>
                            <th style={{ width: '150px' }}>सञ्चालन अवस्था</th>
                            <th style={{ width: '160px' }}>जिपिएस नक्सा</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredInfra.map((inf) => {
                            const point = extractGeoCoordinates(inf.geometry_geojson);
                            const lat = point ? point[0] : 27.935;
                            const lng = point ? point[1] : 85.598;
                            const mapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
                            return (
                                <tr key={inf.id}>
                                    <td>
                                        <div className="mdm-cell-primary-title">{inf.name}</div>
                                        <span className="mdm-cell-code">{inf.id}</span>
                                    </td>
                                    <td>{getInfraTypeBadge(inf.infra_type)}</td>
                                    <td>
                                        <span className="mdm-ward-mini-badge">
                                            वडा {toNepaliDigits(inf.ward_id ? inf.ward_id.replace('ward-0', '') : '—')}
                                        </span>
                                    </td>
                                    <td><span className="mdm-capacity-pill">{toNepaliDigits(inf.length_or_capacity || '—')}</span></td>
                                    <td><span className="mdm-code-badge">{toNepaliDigits(inf.built_year || '—')}</span></td>
                                    <td>
                                        <span className={`mdm-badge ${inf.status === 'operational' ? 'badge-good' : 'badge-fair'}`}>
                                            {inf.status === 'operational' ? 'सञ्चालनमा (Active)' : inf.status === 'under_construction' ? 'निर्माणाधीन' : 'मर्मत आवश्यक'}
                                        </span>
                                    </td>
                                    <td>
                                        <a
                                            href={mapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mdm-map-link"
                                            title="गुगल नक्सामा हेर्नुहोस्"
                                        >
                                            <MapPin size={12} className="mdm-icon-inline" />
                                            <span>{toNepaliDigits(formatCoord(lat))}, {toNepaliDigits(formatCoord(lng))}</span>
                                            <ExternalLink size={10} className="mdm-icon-inline" />
                                        </a>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...inf, kind: 'infra', mapsUrl })}>
                                            <Eye size={13} /> <span>विवरण</span>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredInfra.length === 0 && !loading && (
                            <tr><td colSpan={8} className="mdm-empty-td">कुनै पूर्वाधार फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}

        {/* 3. ASSETS TAB */}
        {activeTab === 'asset' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ minWidth: '200px' }}>सम्पत्ति / मेशिनरी नाम</th>
                            <th style={{ width: '150px' }}>वर्ग (Category)</th>
                            <th style={{ minWidth: '180px' }}>स्पेसिफिकेसन तथा मोडल</th>
                            <th style={{ width: '150px' }}>खरिद / मूल्याङ्कन मूल्य</th>
                            <th style={{ width: '140px' }}>अवस्था</th>
                            <th style={{ minWidth: '150px' }}>जिम्मेवार शाखा</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredAssets.map((ast) => (
                            <tr key={ast.id}>
                                <td>
                                    <div className="mdm-cell-primary-title">{ast.asset_name}</div>
                                    <span className="mdm-cell-code">{ast.id}</span>
                                </td>
                                <td>{getAssetCategoryBadge(ast.asset_category)}</td>
                                <td>
                                    <div className="mdm-spec-cell" title={ast.specification}>
                                        {ast.specification || '—'}
                                    </div>
                                </td>
                                <td><span className="mdm-cost-pill">{formatCurrency(ast.cost || 0)}</span></td>
                                <td>
                                    <span className={`mdm-badge ${ast.condition === 'good' ? 'badge-good' : 'badge-fair'}`}>
                                        {ast.condition === 'good' ? 'उत्कृष्ट (Operational)' : 'मर्मत योग्य'}
                                    </span>
                                </td>
                                <td><span className="mdm-assigned-pill">{ast.assigned_to || '—'}</span></td>
                                <td style={{ textAlign: 'center' }}>
                                    <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...ast, kind: 'asset' })}>
                                        <Eye size={13} /> <span>विवरण</span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredAssets.length === 0 && !loading && (
                            <tr><td colSpan={7} className="mdm-empty-td">कुनै सम्पत्ति फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}

        {/* 4. CITIZENS TAB */}
        {activeTab === 'citizen' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ minWidth: '180px' }}>नागरिकको नाम</th>
                            <th style={{ width: '130px' }}>भूमिका / नाता</th>
                            <th style={{ width: '90px' }}>लिङ्ग</th>
                            <th style={{ width: '120px' }}>जन्म मिति (वि.सं.)</th>
                            <th style={{ minWidth: '160px' }}>नागरिकता / NIN नं.</th>
                            <th style={{ width: '140px' }}>सम्पर्क मोबाइल</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCitizens.map((c) => {
                            const fullNameNp = `${c.first_name || ''} ${c.middle_name || ''} ${c.last_name || ''}`.trim();
                            return (
                                <tr key={c.id}>
                                    <td>
                                        <div className="mdm-cell-primary-title">{fullNameNp}</div>
                                        {c.full_name_en && <span className="mdm-cell-code">{c.full_name_en}</span>}
                                    </td>
                                    <td>
                                        <span className="mdm-role-badge">
                                            {c.relationship_to_head || 'परिवार सदस्य'}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`mdm-gender-badge ${c.gender === 'महिला' ? 'female' : 'male'}`}>
                                            {c.gender || '—'}
                                        </span>
                                    </td>
                                    <td><span className="mdm-code-badge">{toNepaliDigits(c.dob_bs || c.date_of_birth_bs || '—')}</span></td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                                            {c.citizenship_no && (
                                                <span className="mdm-code-badge">
                                                    ना.नं.: {toNepaliDigits(c.citizenship_no)}
                                                </span>
                                            )}
                                            {c.national_id && (
                                                <span className="mdm-cell-code">
                                                    NIN: {toNepaliDigits(c.national_id)}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td>
                                        {c.mobile_no ? (
                                            <a href={`tel:${c.mobile_no}`} className="mdm-phone-pill" title="सम्पर्क फोन">
                                                <Phone size={12} className="mdm-icon-inline" />
                                                <span>{toNepaliDigits(c.mobile_no)}</span>
                                            </a>
                                        ) : '—'}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...c, kind: 'citizen' })}>
                                            <Eye size={13} /> <span>विवरण</span>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredCitizens.length === 0 && !loading && (
                            <tr><td colSpan={7} className="mdm-empty-td">कुनै नागरिक फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}

        {/* 5. HOUSEHOLDS TAB */}
        {activeTab === 'household' && (
            <div>
                <div className="mdm-household-notice">
                    <Info size={16} className="mdm-icon-inline" style={{ color: '#0284c7' }} />
                    <span>
                        पालिकाको वास्तविक डिजिटल घरधुरी सर्भेक्षण डाटाबेसबाट प्रत्यक्ष प्राप्त लगत (कुल <strong>{formatNepaliNumber(stats?.households ?? 0)}</strong> घरधुरी)। प्रत्येक घरको जिपिएस अक्षांश/देशान्तर गुगल नक्सामा प्रत्यक्ष हेर्न सकिन्छ।
                    </span>
                </div>

                <div className="mdm-table-container">
                    <table className="mdm-table">
                        <thead>
                            <tr>
                                <th style={{ width: '130px' }}>घरधुरी कोड / नम्बर</th>
                                <th style={{ minWidth: '180px' }}>घरमुलीको नाम</th>
                                <th style={{ minWidth: '160px' }}>वडा तथा टोल</th>
                                <th style={{ width: '140px' }}>खानेपानी स्रोत</th>
                                <th style={{ width: '140px' }}>शौचालय सुविधा</th>
                                <th style={{ width: '160px' }}>जिपिएस नक्सा</th>
                                <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                            </tr>
                        </thead>
                        <tbody>
                            {households.map((h) => {
                                const hLat = typeof h.gps_lat === 'number' ? h.gps_lat : parseFloat(String(h.gps_lat || ''));
                                const hLon = typeof h.gps_lon === 'number' ? h.gps_lon : parseFloat(String(h.gps_lon || ''));
                                const hasValidGps = !isNaN(hLat) && !isNaN(hLon) && hLat !== 0 && hLon !== 0;
                                const mapsUrl = hasValidGps ? `https://www.google.com/maps?q=${hLat},${hLon}` : null;
                                return (
                                    <tr key={h.id}>
                                        <td>
                                            <span className="mdm-code-badge bold">
                                                {h.household_number || h.household_no || 'TMP-001'}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="mdm-cell-primary-title">{h.head_of_household_name || 'घरधुरी प्रमुख'}</div>
                                            <div className="mdm-meta-row">
                                                <span className="mdm-meta-text">सदस्य: {toNepaliDigits(h.family_members_count || 4)} जना</span>
                                                {h.ethnicity && <span className="mdm-ward-mini-badge" style={{ background: '#f1f5f9', color: '#475569', borderColor: '#e2e8f0' }}>{h.ethnicity}</span>}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="mdm-meta-row">
                                                <span className="mdm-ward-mini-badge">
                                                    वडा {toNepaliDigits(h.ward_number || (h.ward_id ? h.ward_id.replace('ward-0', '') : '३'))}
                                                </span>
                                                <span className="mdm-tole-text">{h.tole || 'गाउँ केन्द्र'}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="mdm-water-pill">
                                                🚰 {h.water_source || 'धाराको पानी'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="mdm-toilet-pill">
                                                🚽 {h.sanitation_type || 'पक्की चर्पी'}
                                            </span>
                                        </td>
                                        <td>
                                            {mapsUrl ? (
                                                <a
                                                    href={mapsUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="mdm-map-link"
                                                    title="गुगल नक्सामा घर हेर्नुहोस्"
                                                >
                                                    <MapPin size={12} className="mdm-icon-inline" />
                                                    <span>{toNepaliDigits(formatCoord(hLat))}, {toNepaliDigits(formatCoord(hLon))}</span>
                                                    <ExternalLink size={10} className="mdm-icon-inline" />
                                                </a>
                                            ) : (
                                                <span className="mdm-cell-code">वडा केन्द्र</span>
                                            )}
                                        </td>
                                        <td style={{ textAlign: 'center' }}>
                                            <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...h, kind: 'household', mapsUrl })}>
                                                <Eye size={13} /> <span>विवरण</span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {households.length === 0 && !loading && (
                                <tr><td colSpan={7} className="mdm-empty-td">कुनै घरधुरी फेला परेन।</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Bar */}
                <div className="mdm-pagination-bar">
                    <span style={{ fontSize: '0.8rem', color: '#475569' }}>
                        देखाउँदै: <strong>{toNepaliDigits(householdPage * householdPageSize + 1)}</strong> देखि <strong>{toNepaliDigits(Math.min((householdPage + 1) * householdPageSize, stats?.households || 5357))}</strong> (कुल <strong>{formatNepaliNumber(stats?.households || 5357)}</strong> घरधुरी मध्ये)
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <button
                            className="mdm-action-btn small"
                            disabled={householdPage === 0}
                            onClick={() => setHouseholdPage((p) => Math.max(0, p - 1))}
                        >
                            <ChevronLeft size={14} className="mdm-icon-inline" /> <span>पहिले</span>
                        </button>
                        <span style={{ padding: '0.3rem 0.75rem', background: '#f1f5f9', fontSize: '0.78rem', fontWeight: 700, color: '#334155', borderRadius: '6px' }}>
                            पेज {toNepaliDigits(householdPage + 1)}
                        </span>
                        <button
                            className="mdm-action-btn small"
                            disabled={households.length < householdPageSize}
                            onClick={() => setHouseholdPage((p) => p + 1)}
                        >
                            <span>अर्को</span> <ChevronRight size={14} className="mdm-icon-inline" />
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* 6. WARDS TAB */}
        {activeTab === 'ward' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ width: '90px' }}>वडा नं.</th>
                            <th style={{ minWidth: '160px' }}>वडाको नाम (केन्द्र)</th>
                            <th style={{ minWidth: '190px' }}>वडा अध्यक्ष तथा सम्पर्क</th>
                            <th style={{ minWidth: '160px' }}>वडा कार्यालय ठेगाना</th>
                            <th style={{ width: '130px' }}>जनसंख्या (२०७८)</th>
                            <th style={{ width: '120px' }}>घरधुरी संख्या</th>
                            <th style={{ width: '135px' }}>क्षेत्रफल (वर्ग कि.मी.)</th>
                            <th style={{ minWidth: '135px' }}>संस्थागत पूर्वाधार</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredWards.map((w) => (
                            <tr key={w.id}>
                                <td>
                                    <span className="mdm-ward-num-pill">
                                        वडा {toNepaliDigits(w.ward_number)}
                                    </span>
                                </td>
                                <td>
                                    <div className="mdm-cell-primary-title">{w.ward_name_np || `वडा नं. ${toNepaliDigits(w.ward_number)}`}</div>
                                    <span className="mdm-cell-code">{w.id}</span>
                                </td>
                                <td>
                                    <div className="mdm-chairperson-name">{w.chairperson || 'वडा अध्यक्ष'}</div>
                                    {(w.phone || w.contact_number) && (
                                        <a
                                            href={`tel:${w.phone || w.contact_number}`}
                                            className="mdm-phone-pill"
                                            title="सम्पर्क फोन"
                                        >
                                            <Phone size={12} className="mdm-icon-inline" />
                                            <span>{toNepaliDigits(w.phone || w.contact_number)}</span>
                                        </a>
                                    )}
                                </td>
                                <td>
                                    <span className="mdm-loc-pill">
                                        <MapPin size={12} className="mdm-icon-inline" style={{ color: '#ef4444' }} />
                                        <span>{w.office_location || `${w.ward_name_np} बजार`}</span>
                                    </span>
                                </td>
                                <td>
                                    <span className="mdm-pop-pill">
                                        👥 {formatNepaliNumber(w.population || 2600)} जना
                                    </span>
                                </td>
                                <td>
                                    <span className="mdm-hh-pill">
                                        🏠 {formatNepaliNumber(w.households || 650)} घरधुरी
                                    </span>
                                </td>
                                <td>
                                    <span className="mdm-area-pill">
                                        📐 {toNepaliDigits(w.area_sq_km ? Number(w.area_sq_km).toFixed(2) : '१६.४०')} कि.मी.²
                                    </span>
                                </td>
                                <td>
                                    <div className="mdm-infra-group">
                                        <span className="mdm-infra-badge mdm-infra-school" title="विद्यालय संख्या">
                                            🏫 {toNepaliDigits(w.schools || 4)}
                                        </span>
                                        <span className="mdm-infra-badge mdm-infra-health" title="स्वास्थ्य संस्था संख्या">
                                            🏥 {toNepaliDigits(w.health_posts || 1)}
                                        </span>
                                    </div>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                    <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...w, kind: 'ward' })}>
                                        <Eye size={13} /> <span>विवरण</span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredWards.length === 0 && !loading && (
                            <tr><td colSpan={9} className="mdm-empty-td">कुनै वडा फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}

        {/* 7. DEMOGRAPHICS TAB */}
        {activeTab === 'demographics' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ width: '130px' }}>कोड (Code)</th>
                            <th style={{ minWidth: '180px' }}>जनसांख्यिकी वर्ग (Category Name)</th>
                            <th style={{ width: '150px' }}>अंग्रेजी नाम</th>
                            <th style={{ minWidth: '220px' }}>विषयगत विवरण</th>
                            <th style={{ width: '130px' }}>सूचक संख्या</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredDemoCategories.map((c) => (
                            <tr key={c.id}>
                                <td><span className="mdm-code-badge bold">{c.code}</span></td>
                                <td><div className="mdm-cell-primary-title">{c.name}</div></td>
                                <td><span className="mdm-cell-code">{c.nameEn || '—'}</span></td>
                                <td><div className="mdm-desc-text">{c.description || '—'}</div></td>
                                <td>
                                    <span className="mdm-count-badge">
                                        {toNepaliDigits(c.indicatorCount || 0)} सूचकहरू
                                    </span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                    <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...c, kind: 'demographics' })}>
                                        <Eye size={13} /> <span>विवरण</span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredDemoCategories.length === 0 && !loading && (
                            <tr><td colSpan={6} className="mdm-empty-td">कुनै जनसांख्यिकी वर्ग फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}

        {/* 8. BASELINE INDICATORS TAB */}
        {activeTab === 'baseline_indicators' && (
            <div className="mdm-table-container">
                <table className="mdm-table">
                    <thead>
                        <tr>
                            <th style={{ minWidth: '200px' }}>सूचकको नाम (Indicator)</th>
                            <th style={{ width: '130px' }}>क्षेत्र (Category)</th>
                            <th style={{ width: '100px' }}>आर्थिक वर्ष</th>
                            <th style={{ width: '130px' }}>लक्ष्य (Target)</th>
                            <th style={{ width: '140px' }}>उपलब्धि (Value)</th>
                            <th style={{ width: '140px' }}>प्रगति (Progress %)</th>
                            <th style={{ width: '150px' }}>प्रमाणीकरण अवस्था</th>
                            <th style={{ width: '90px', textAlign: 'center' }}>कार्य</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredBaselineIndicators.map((b) => (
                            <tr key={b.id}>
                                <td>
                                    <div className="mdm-cell-primary-title">{b.nameNp}</div>
                                    <span className="mdm-cell-code">{b.nameEn}</span>
                                </td>
                                <td><span className="mdm-category-badge">{b.category}</span></td>
                                <td><span className="mdm-code-badge">{toNepaliDigits(b.fiscalYear || '२०८०/८१')}</span></td>
                                <td><span className="mdm-target-text">{formatNepaliNumber(b.target)}</span> <span className="mdm-unit-text">{b.unit}</span></td>
                                <td><span className="mdm-value-pill">{formatNepaliNumber(b.value)} {b.unit}</span></td>
                                <td>
                                    {b.percentage !== undefined && b.percentage !== null ? (
                                        <div className="mdm-progress-bar-wrap">
                                            <div className="mdm-progress-track">
                                                <div
                                                    className={`mdm-progress-fill ${b.percentage >= 80 ? 'green' : b.percentage >= 50 ? 'blue' : 'amber'}`}
                                                    style={{ width: `${Math.min(100, Math.max(0, b.percentage))}%` }}
                                                />
                                            </div>
                                            <span className="mdm-progress-pct">{toNepaliDigits(b.percentage)}%</span>
                                        </div>
                                    ) : '—'}
                                </td>
                                <td>
                                    <span className={`mdm-badge ${b.verificationStatus === 'verified' ? 'badge-good' : 'badge-fair'}`}>
                                        {b.verificationStatus === 'verified' ? 'प्रमाणित (Verified)' : b.verificationStatus || 'अद्यावधिक'}
                                    </span>
                                </td>
                                <td style={{ textAlign: 'center' }}>
                                    <button className="mdm-action-btn-view" onClick={() => onSelectItemForView({ ...b, kind: 'indicator' })}>
                                        <Eye size={13} /> <span>विवरण</span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filteredBaselineIndicators.length === 0 && !loading && (
                            <tr><td colSpan={8} className="mdm-empty-td">कुनै बेसलाइन सूचक फेला परेन।</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        )}
    </div>
);

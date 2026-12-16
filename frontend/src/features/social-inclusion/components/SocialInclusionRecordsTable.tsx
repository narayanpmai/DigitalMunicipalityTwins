import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { Plus, Search, MapPin, Phone, Edit3, Trash2, Filter } from 'lucide-react';
import type { SocialInclusionRecord, SocialInclusionCategory } from '../../../types/social-inclusion';
import { toNepaliNumber, WARD_NAMES } from '../socialInclusionUtils';

interface SocialInclusionRecordsTableProps {
  activeTab: SocialInclusionCategory;
  safeRecords: SocialInclusionRecord[];
  filteredRecords: SocialInclusionRecord[];
  isLoading: boolean;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  disabilityFilter: string;
  setDisabilityFilter: (v: string) => void;
  selectedWard: number;
  setSelectedWard: (v: number) => void;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  onAdd: () => void;
  onEdit: (record: SocialInclusionRecord) => void;
  onDelete: (record: SocialInclusionRecord) => void;
}

export const SocialInclusionRecordsTable: React.FC<SocialInclusionRecordsTableProps> = ({
  activeTab,
  safeRecords,
  filteredRecords,
  isLoading,
  statusFilter,
  setStatusFilter,
  disabilityFilter,
  setDisabilityFilter,
  selectedWard,
  setSelectedWard,
  searchTerm,
  setSearchTerm,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const setRecordToEdit = (r: SocialInclusionRecord | null) => {
    if (r) onEdit(r);
    else onAdd();
  };
  const setShowModal = (open: boolean) => {
    if (open && !safeRecords.length) { /* handled via callbacks below */ }
  };
  void setShowModal;

  const handleDelete = onDelete;

  return (
      <div className="dt-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        
        {/* Table Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              {activeTab === 'women_children' && 'महिला तथा बालबालिका कार्यक्रम एवं समूह विवरण'}
              {activeTab === 'senior' && 'ज्येष्ठ नागरिक सुरक्षा तथा सेवा विवरण'}
              {activeTab === 'disability' && 'अपाङ्गता सशक्तीकरण तथा परिचयपत्र विवरण'}
              {activeTab === 'economic' && 'आर्थिक तथा सीप विकास कार्यक्रम विवरण'}
              {activeTab === 'marginalized' && 'दलित, जनजाति तथा लक्षित वर्ग उत्थान विवरण'}
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '2px 0 0 0' }}>
              देखाउन छानिएका रेकर्ड: {filteredRecords.length} वटा {selectedWard ? `(वडा नं. ${toNepaliNumber(selectedWard)} मात्र)` : ''}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Status Filter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>स्थिति:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: '7px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.82rem',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="all">सबै स्थिति</option>
                <option value="regular">नियमित</option>
                <option value="ongoing">सञ्चालित</option>
                <option value="completed">सम्पन्न</option>
              </select>
            </div>

            {/* Ward Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>वडा:</span>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(parseInt(e.target.value, 10))}
                style={{
                  padding: '7px 10px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.82rem',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value={0}>सबै वडा (All)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>
                    वडा नं. {w} ({WARD_NAMES[w]})
                  </option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="शीर्षक, स्थान खोज्नुहोस्..."
                style={{
                  padding: '7px 10px 7px 28px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.82rem',
                  width: '180px',
                }}
              />
              <Search size={14} color="#64748b" style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)' }} />
            </div>

            {/* Add Button */}
            <button
              type="button"
              onClick={() => {
                setRecordToEdit(null);
                setShowModal(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 14px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <Plus size={15} />
              <span>+ थप्नुहोस्</span>
            </button>
          </div>
        </div>

        {/* Table Render */}
        {isLoading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>तथ्याङ्क लोड हुँदैछ...</div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            कुनै विवरण फेला परेन। '+ थप्नुहोस्' मा क्लिक गरी नयाँ विवरण प्रविष्ट गर्नुहोस् वा फिल्टर परिवर्तन गर्नुहोस्।
          </div>
        ) : (
          <div style={{ overflowX: 'auto', border: '1px solid #cbd5e1', borderRadius: '10px' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #cbd5e1', color: '#1e293b' }}>
                    <th style={{ padding: '9px 10px', textAlign: 'center', width: '45px', borderRight: '1px solid #e2e8f0' }}>सि.</th>
                    <th style={{ padding: '9px 10px', textAlign: 'center', width: '70px', borderRight: '1px solid #e2e8f0' }}>वडा</th>
                    <th style={{ padding: '9px 12px', minWidth: '150px', borderRight: '1px solid #e2e8f0' }}>स्थान / टोल</th>
                    <th style={{ padding: '9px 14px', minWidth: '240px', borderRight: '1px solid #e2e8f0' }}>कार्यक्रम / समूहको नाम</th>
                    <th style={{ padding: '9px 12px', minWidth: '130px', borderRight: '1px solid #e2e8f0' }}>प्रकार / वर्ग</th>
                    <th style={{ padding: '9px 12px', width: '110px', textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>लाभान्वित</th>
                    <th style={{ padding: '9px 12px', minWidth: '140px', borderRight: '1px solid #e2e8f0' }}>विनियोजित बजेट</th>
                    <th style={{ padding: '9px 12px', minWidth: '140px', borderRight: '1px solid #e2e8f0' }}>सम्पर्क व्यक्ति</th>
                    <th style={{ padding: '9px 10px', textAlign: 'center', width: '80px', borderRight: '1px solid #e2e8f0' }}>स्थिति</th>
                    <th style={{ padding: '9px 10px', textAlign: 'center', width: '110px' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((r, idx) => (
                    <tr
                      key={r.id}
                      style={{
                        borderBottom: '1px solid #e2e8f0',
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                      }}
                    >
                      <td style={{ padding: '9px 10px', textAlign: 'center', fontWeight: 700, color: '#334155', borderRight: '1px solid #e2e8f0' }}>
                        {toNepaliNumber(idx + 1)}
                      </td>

                      <td style={{ padding: '9px 10px', textAlign: 'center', fontWeight: 800, borderRight: '1px solid #e2e8f0' }}>
                        <span style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '2px 7px', borderRadius: '5px', fontSize: '0.78rem' }}>
                          वडा {toNepaliNumber(r.wardNumber)}
                        </span>
                      </td>

                      <td style={{ padding: '9px 12px', color: '#334155', fontWeight: 600, borderRight: '1px solid #e2e8f0' }}>
                        <div>{r.location || '-'}</div>
                        {r.latitude && r.longitude ? (
                          <a
                            href={`https://maps.google.com/?q=${r.latitude},${r.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Google Maps मा हेर्नुहोस्"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              backgroundColor: '#ecfdf5',
                              color: '#059669',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              textDecoration: 'none',
                              border: '1px solid #a7f3d0',
                              marginTop: '2px',
                            }}
                          >
                            <MapPin size={10} color="#059669" />
                            <span>{Number(r.latitude).toFixed(4)}, {Number(r.longitude).toFixed(4)}</span>
                          </a>
                        ) : (
                          <span style={{ fontSize: '0.66rem', color: '#94a3b8' }}>GPS छैन</span>
                        )}
                      </td>

                      <td style={{ padding: '9px 14px', fontWeight: 700, color: '#0f172a', borderRight: '1px solid #e2e8f0' }}>
                        {r.title}
                        {r.remarks && <small style={{ display: 'block', color: '#64748b', fontSize: '0.72rem', fontWeight: 500, marginTop: '2px' }}>{r.remarks}</small>}
                      </td>

                      <td style={{ padding: '9px 12px', borderRight: '1px solid #e2e8f0' }}>
                        {r.disabilityCardType && r.disabilityCardType !== 'none' ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '5px',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              backgroundColor:
                                r.disabilityCardType === 'ka' ? '#fee2e2' : r.disabilityCardType === 'kha' ? '#eff6ff' : r.disabilityCardType === 'ga' ? '#fef9c3' : '#f1f5f9',
                              color:
                                r.disabilityCardType === 'ka' ? '#b91c1c' : r.disabilityCardType === 'kha' ? '#1d4ed8' : r.disabilityCardType === 'ga' ? '#854d0e' : '#334155',
                              border: `1px solid ${
                                r.disabilityCardType === 'ka' ? '#fecaca' : r.disabilityCardType === 'kha' ? '#bfdbfe' : r.disabilityCardType === 'ga' ? '#fef08a' : '#cbd5e1'
                              }`,
                            }}
                          >
                            {r.disabilityCardType === 'ka' ? "'क' वर्ग (रातो)" : r.disabilityCardType === 'kha' ? "'ख' वर्ग (नीलो)" : r.disabilityCardType === 'ga' ? "'ग' वर्ग (पहेँलो)" : "'घ' वर्ग (सेतो)"}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 600 }}>
                            {r.serviceType || '-'}
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '9px 12px', textAlign: 'center', fontWeight: 700, color: '#0f172a', borderRight: '1px solid #e2e8f0' }}>
                        <div>{toNepaliNumber(r.beneficiariesCount)} जना</div>
                        {(r.femaleBeneficiaries !== undefined && r.femaleBeneficiaries > 0) && (
                          <span style={{ fontSize: '0.68rem', color: '#db2777' }}>
                            (म: {toNepaliNumber(r.femaleBeneficiaries)})
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '9px 12px', borderRight: '1px solid #e2e8f0', color: '#166534', fontWeight: 700 }}>
                        {r.budgetAllocated ? `रु. ${r.budgetAllocated.toLocaleString()}` : '-'}
                        {r.budgetSpent ? (
                          <small style={{ display: 'block', color: '#64748b', fontSize: '0.70rem', fontWeight: 500 }}>
                            खर्च: रु. {r.budgetSpent.toLocaleString()}
                          </small>
                        ) : null}
                      </td>

                      <td style={{ padding: '9px 12px', borderRight: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: 600, color: '#1e293b' }}>{r.coordinatorName || '-'}</div>
                        {r.coordinatorPhone && (
                          <a
                            href={`tel:${r.coordinatorPhone}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              color: '#0284c7',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              textDecoration: 'none',
                            }}
                          >
                            <Phone size={10} />
                            <span>{r.coordinatorPhone}</span>
                          </a>
                        )}
                      </td>

                      <td style={{ padding: '9px 10px', textAlign: 'center', borderRight: '1px solid #e2e8f0' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '0.70rem',
                            fontWeight: 700,
                            backgroundColor: r.status === 'completed' ? '#dcfce7' : r.status === 'ongoing' ? '#eff6ff' : '#f8fafc',
                            color: r.status === 'completed' ? '#15803d' : r.status === 'ongoing' ? '#1d4ed8' : '#475569',
                            border: `1px solid ${r.status === 'completed' ? '#bbf7d0' : r.status === 'ongoing' ? '#bfdbfe' : '#e2e8f0'}`,
                          }}
                        >
                          {r.status === 'completed' ? 'सम्पन्न' : r.status === 'ongoing' ? 'सञ्चालित' : 'नियमित'}
                        </span>
                      </td>

                      <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '5px', justifyContent: 'center' }}>
                          <button
                            type="button"
                            onClick={() => {
                              onEdit(r);
                            }}
                            title="सम्पादन गर्नुहोस्"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              padding: '4px 8px',
                              borderRadius: '5px',
                              border: '1px solid #bae6fd',
                              backgroundColor: '#f0f9ff',
                              color: '#0284c7',
                              cursor: 'pointer',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            <Edit3 size={12} />
                            <span>सम्पादन</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            title="हटाउनुहोस्"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '4px 6px',
                              borderRadius: '5px',
                              border: '1px solid #fecaca',
                              backgroundColor: '#fef2f2',
                              color: '#dc2626',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={12} />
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

  );
};

export default SocialInclusionRecordsTable;

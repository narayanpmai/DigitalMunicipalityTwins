import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { Pagination } from '../../../components/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';
import { Search, QrCode } from 'lucide-react';
import { type VitalEvent, EVENT_TYPES } from '../vitalRegistrationTypes';

interface VitalRegistryTabProps {
  filteredRegistry: VitalEvent[];
  isEventsLoading: boolean;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  selectedType: string;
  setSelectedType: (v: string) => void;
  selectedWard: string;
  setSelectedWard: (v: string) => void;
  onSelectCertificate: (e: VitalEvent) => void;
}

export const VitalRegistryTab: React.FC<VitalRegistryTabProps> = ({
  filteredRegistry,
  isEventsLoading,
  searchTerm,
  setSearchTerm,
  selectedType,
  setSelectedType,
  selectedWard,
  setSelectedWard,
  onSelectCertificate,
}) => {
  const regPagination = usePagination(filteredRegistry);
  const setCertModalData = onSelectCertificate;

  return (
        <div>
          {/* Filter and Search Bar */}
          <div style={{
            background: '#fff',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            border: '1.5px solid #e2e8f0',
            marginBottom: '1.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', flex: 1, minWidth: '280px', position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                placeholder="दर्ता नं, व्यक्तिको नाम वा सूचकको नाम खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.5rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  outline: 'none',
                  color: '#0f172a',
                  fontSize: '0.875rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.875rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै घटना प्रकार (All Event Types)</option>
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>

              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.875rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै वडा (All Wards)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>वडा नं. {w}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Main Registry Table */}
          <div style={{
            background: '#fff',
            borderRadius: '12px',
            border: '1.5px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                  <tr>
                    <th style={{ padding: '0.75rem 1rem' }}>दर्ता नम्बर</th>
                    <th style={{ padding: '0.75rem 1rem' }}>घटनाको प्रकार</th>
                    <th style={{ padding: '0.75rem 1rem' }}>सम्बन्धित व्यक्तिको नाम</th>
                    <th style={{ padding: '0.75rem 1rem' }}>घटना मिति (वि.सं.)</th>
                    <th style={{ padding: '0.75rem 1rem' }}>वडा नं</th>
                    <th style={{ padding: '0.75rem 1rem' }}>सूचना दिने व्यक्ति (सूचक)</th>
                    <th style={{ padding: '0.75rem 1rem' }}>अवस्था</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {isEventsLoading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#475569' }}>
                        पञ्जीकरण लगत लोड हुँदैछ...
                      </td>
                    </tr>
                  ) : filteredRegistry.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        कुनै घटना दर्ता फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    regPagination.paginatedItems.map((e) => (
                      <tr key={e.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#0284c7' }}>
                          {e.registrationNumber}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span style={{
                            background: '#f0f9ff',
                            color: '#0369a1',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}>
                            {e.eventType}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#1e293b' }}>{e.personName}</div>
                          {e.personNameEn && <div style={{ fontSize: '0.75rem', color: '#475569' }}>{e.personNameEn}</div>}
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: '#475569' }}>
                          {e.eventDateBs}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          वडा नं. {e.wardNumber}
                        </td>
                        <td style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>
                          {e.informantName}
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span style={{
                            background: '#dcfce7',
                            color: '#15803d',
                            padding: '0.25rem 0.6rem',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}>
                            {e.status || 'प्रमाणपत्र जारी'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                          <button
                            onClick={() => setCertModalData(e)}
                            title="आधिकारिक प्रमाणपत्र प्रिन्ट गर्नुहोस्"
                            style={{
                              padding: '0.35rem 0.75rem',
                              background: '#f0f9ff',
                              border: '1px solid #bae6fd',
                              color: '#0284c7',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontWeight: 500
                            }}
                          >
                            <QrCode size={14} /> प्रमाणपत्र
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={regPagination.currentPage}
              totalPages={regPagination.totalPages}
              totalItems={regPagination.totalItems}
              pageSize={regPagination.pageSize}
              startIndex={regPagination.startIndex}
              endIndex={regPagination.endIndex}
              onPageChange={regPagination.setCurrentPage}
              onPageSizeChange={regPagination.setPageSize}
            />
          </div>
        </div>

  );
};

export default VitalRegistryTab;

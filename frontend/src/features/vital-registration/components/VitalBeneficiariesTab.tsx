import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { api } from '../../../api/client';
import { Pagination } from '../../../components/common/Pagination';
import { usePagination } from '../../../hooks/usePagination';
import { type ConfirmOptions } from '../../../components/common/ConfirmDialog';
import {
  Users,
  Search,
  RefreshCw,
  Layers,
  CreditCard,
  Trash2,
  Eye,
  Landmark,
} from 'lucide-react';
import { type Beneficiary, BENEFICIARY_CATEGORIES } from '../vitalRegistrationTypes';

interface VitalBeneficiariesTabProps {
  beneficiaries: Beneficiary[];
  palikaName: string;
  isBenLoading: boolean;
  benSummary: any;
  filteredBeneficiaries: Beneficiary[];
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  selectedWard: string;
  setSelectedWard: (v: string) => void;
  selectedCategory: string;
  setSelectedCategory: (v: string) => void;
  selectedStatus: string;
  setSelectedStatus: (v: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  onViewBeneficiary: (b: Beneficiary) => void;
}

export const VitalBeneficiariesTab: React.FC<VitalBeneficiariesTabProps> = ({
  beneficiaries,
  palikaName,
  isBenLoading,
  benSummary,
  filteredBeneficiaries,
  searchTerm,
  setSearchTerm,
  selectedWard,
  setSelectedWard,
  selectedCategory,
  setSelectedCategory,
  selectedStatus,
  setSelectedStatus,
  confirm,
  onViewBeneficiary,
}) => {
  const queryClient = useQueryClient();
  const benPagination = usePagination(filteredBeneficiaries);
  const setViewBeneficiary = onViewBeneficiary;

  // Delete Beneficiary Mutation
  const deleteBeneficiaryMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/social-security/beneficiaries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-security-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['social-security-summary'] });
    },
  });

  // Renew Beneficiary Mutation
  const renewBeneficiaryMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.put(`/social-security/beneficiaries/${id}/renew`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-security-beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['social-security-summary'] });
    },
  });

  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Beneficiaries Summary Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1rem'
          }}>
            <div style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>कुल लाभग्राही संख्या</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1e40af', marginTop: '0.2rem' }}>
                  {beneficiaries.length} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>जना</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600, marginTop: '0.15rem' }}>
                  सक्रिय / नवीकृत: {beneficiaries.filter(b => b.status !== 'स्थगित' && b.status !== 'कट्टा').length} जना
                </div>
              </div>
              <div style={{ background: '#eff6ff', color: '#1e40af', padding: '0.75rem', borderRadius: '12px' }}>
                <Users size={24} />
              </div>
            </div>

            <div style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>मासिक भत्ता निकासा</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f766e', marginTop: '0.2rem' }}>
                  रु. {(benSummary?.totalMonthlyPayout || beneficiaries.reduce((acc, b) => acc + (b.monthly_allowance_npr || 0), 0)).toLocaleString('ne-NP')}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#0f766e', marginTop: '0.15rem' }}>
                  प्रत्यक्ष बैंक खाता भुक्तानी
                </div>
              </div>
              <div style={{ background: '#f0fdfa', color: '#0f766e', padding: '0.75rem', borderRadius: '12px' }}>
                <CreditCard size={24} />
              </div>
            </div>

            <div style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>त्रैमासिक बजेट (Quarterly)</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#d97706', marginTop: '0.2rem' }}>
                  रु. {(benSummary?.totalQuarterlyPayout || beneficiaries.reduce((acc, b) => acc + ((b.monthly_allowance_npr || 0) * 3), 0)).toLocaleString('ne-NP')}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#b45309', marginTop: '0.15rem' }}>
                  चालु आ.व. २०८१/०८२
                </div>
              </div>
              <div style={{ background: '#fffbeb', color: '#d97706', padding: '0.75rem', borderRadius: '12px' }}>
                <Landmark size={24} />
              </div>
            </div>

            <div style={{
              background: '#fff',
              padding: '1.25rem',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 2px 5px rgba(0,0,0,0.03)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>भत्ताका प्रकारहरू</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#7c3aed', marginTop: '0.2rem' }}>
                  ७ <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>समूह</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#7c3aed', marginTop: '0.15rem' }}>
                  जेष्ठ, एकल, अपाङ्ग, पोषण, लोपोन्मुख
                </div>
              </div>
              <div style={{ background: '#f5f3ff', color: '#7c3aed', padding: '0.75rem', borderRadius: '12px' }}>
                <Layers size={24} />
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div style={{
            background: '#fff',
            padding: '1rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.85rem',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', flex: 1, minWidth: '280px', position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                placeholder="लाभग्राहीको नाम, परिचयपत्र नं, बैंक खाता वा नागरिकता नं खोज्नुहोस्..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 1rem 0.55rem 2.5rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.875rem',
                  background: '#f8fafc'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                style={{
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.85rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै वडा (All Wards)</option>
                {getTenantWardNumbers().map((w) => (
                  <option key={w} value={w}>वडा नं. {w}</option>
                ))}
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.85rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै भत्ताका प्रकार (All Categories)</option>
                {BENEFICIARY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  outline: 'none',
                  fontSize: '0.85rem',
                  background: '#fff'
                }}
              >
                <option value="all">सबै अवस्था (Status)</option>
                <option value="सक्रिय">सक्रिय (Active)</option>
                <option value="नवीकृत">नवीकृत (Renewed)</option>
                <option value="स्थगित">स्थगित (Suspended)</option>
              </select>
            </div>
          </div>

          {/* Beneficiaries Table */}
          <div style={{
            background: '#fff',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.03)'
          }}>
            <div style={{
              padding: '1rem 1.25rem',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
                  सामाजिक सुरक्षा भत्ता प्राप्त गर्ने लाभग्राही व्यक्तिहरूको सूची
                </h3>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  {palikaName}का सबै वडाका लाभग्राहीहरूको बैंक खाता तथा निकासा विवरण
                </p>
              </div>
              <span style={{ fontSize: '0.78rem', color: '#1e40af', fontWeight: 600, background: '#dbeafe', padding: '0.25rem 0.65rem', borderRadius: '6px' }}>
                देखाएको लगत: {filteredBeneficiaries.length} जना
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', color: '#334155' }}>
                  <tr>
                    <th style={{ padding: '0.75rem 1rem' }}>परिचय नं. (SSIS ID)</th>
                    <th style={{ padding: '0.75rem 1rem' }}>लाभग्राहीको नाम</th>
                    <th style={{ padding: '0.75rem 1rem' }}>भत्ताको प्रकार (Category)</th>
                    <th style={{ padding: '0.75rem 1rem' }}>वडा / टोल</th>
                    <th style={{ padding: '0.75rem 1rem' }}>नागरिकता / NID नं.</th>
                    <th style={{ padding: '0.75rem 1rem' }}>बैंक तथा खाता नम्बर</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>मासिक रकम</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>अवस्था</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {isBenLoading ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                        लाभग्राही लगत लोड हुँदैछ...
                      </td>
                    </tr>
                  ) : filteredBeneficiaries.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>
                        कुनै लाभग्राही लगत फेला परेन।
                      </td>
                    </tr>
                  ) : (
                    benPagination.paginatedItems.map((b) => (
                      <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                        {/* ID */}
                        <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#1e40af' }}>
                          {b.beneficiary_id}
                        </td>

                        {/* Name */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>{b.full_name}</div>
                          {b.full_name_en && (
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{b.full_name_en}</div>
                          )}
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.1rem' }}>
                            {b.gender || '-'} {b.date_of_birth_bs ? `| जन्म: ${b.date_of_birth_bs}` : ''}
                          </div>
                        </td>

                        {/* Category */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span style={{
                            background: b.category?.includes('जेष्ठ') ? '#fef3c7' :
                              b.category?.includes('एकल') ? '#fce7f3' :
                              b.category?.includes('अपाङ्गता') ? '#ede9fe' :
                              b.category?.includes('पोषण') ? '#ecfdf5' : '#f1f5f9',
                            color: b.category?.includes('जेष्ठ') ? '#92400e' :
                              b.category?.includes('एकल') ? '#9d174d' :
                              b.category?.includes('अपाङ्गता') ? '#6b21a8' :
                              b.category?.includes('पोषण') ? '#065f46' : '#334155',
                            padding: '0.25rem 0.6rem',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            display: 'inline-block'
                          }}>
                            {b.category}
                          </span>
                        </td>

                        {/* Ward / Tole */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#334155' }}>वडा नं. {b.ward_number}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{b.tole_village || 'पाँचपोखरी'}</div>
                        </td>

                        {/* Citizenship */}
                        <td style={{ padding: '0.75rem 1rem', color: '#475569', fontSize: '0.8rem' }}>
                          {b.citizenship_or_nid_no || '-'}
                        </td>

                        {/* Bank Details */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#0f766e', fontSize: '0.8rem' }}>
                            {b.bank_name || '-'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#475569', fontFamily: 'monospace' }}>
                            {b.bank_account_no || 'खाता उपलब्ध छैन'}
                          </div>
                        </td>

                        {/* Monthly Allowance */}
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right', fontWeight: 800, color: '#0f766e', fontSize: '0.9rem' }}>
                          रु. {(b.monthly_allowance_npr || 0).toLocaleString('ne-NP')}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                          <span style={{
                            background: b.status === 'सक्रिय' ? '#dcfce7' :
                              b.status === 'नवीकृत' ? '#dbeafe' : '#fef2f2',
                            color: b.status === 'सक्रिय' ? '#15803d' :
                              b.status === 'नवीकृत' ? '#1e40af' : '#b91c1c',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}>
                            {b.status || 'सक्रिय'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              onClick={() => {
                                renewBeneficiaryMutation.mutate(b.id);
                              }}
                              title="चालु आ.व. नवीकरण गर्नुहोस्"
                              style={{
                                padding: '0.35rem 0.55rem',
                                background: '#f0fdf4',
                                border: '1px solid #bbf7d0',
                                borderRadius: '6px',
                                color: '#16a34a',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                fontSize: '0.72rem',
                                fontWeight: 700
                              }}
                            >
                              <RefreshCw size={12} /> नवीकरण
                            </button>
                            <button
                              onClick={() => setViewBeneficiary(b)}
                              title="कार्ड हेर्नुहोस्"
                              style={{
                                padding: '0.35rem 0.5rem',
                                background: '#f0fdfa',
                                border: '1px solid #99f6e4',
                                borderRadius: '6px',
                                color: '#0f766e',
                                cursor: 'pointer'
                              }}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={async () => {
                                if (await confirm({ title: 'लाभग्राही लगत मेटाउने पुष्टि', message: `${b.full_name} को लाभग्राही लगत मेटाउन निश्चित हुनुहुन्छ?`, tone: 'danger', confirmText: 'मेटाउनुहोस्' })) {
                                  deleteBeneficiaryMutation.mutate(b.id);
                                }
                              }}
                              title="हटाउनुहोस्"
                              style={{
                                padding: '0.35rem 0.5rem',
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                borderRadius: '6px',
                                color: '#dc2626',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={benPagination.currentPage}
              totalPages={benPagination.totalPages}
              totalItems={benPagination.totalItems}
              pageSize={benPagination.pageSize}
              startIndex={benPagination.startIndex}
              endIndex={benPagination.endIndex}
              onPageChange={benPagination.setCurrentPage}
              onPageSizeChange={benPagination.setPageSize}
            />
          </div>
        </div>

  );
};

export default VitalBeneficiariesTab;

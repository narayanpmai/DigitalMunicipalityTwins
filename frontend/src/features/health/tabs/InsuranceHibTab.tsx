/**
 * InsuranceHibTab — extracted from the HealthPage monolith.
 *
 * Presentational tab group only. All state, data and handlers are supplied by
 * HealthPage through a flat view-model, so behaviour is identical to the
 * original inline JSX while keeping the page file maintainable.
 */
import { ShieldCheck, FileText } from 'lucide-react';
import { MONTHS_NEPALI, toNepaliNumber } from '../healthDisplay';
import { useHealthTenant } from '../healthTenant';

export const InsuranceHibTab = (props: any) => {
  const tenant = useHealthTenant();
  const {
    activeTab,
    insuranceClaims,
    insuranceSummary,
    setSelectedInsuranceClaim,
    setShowInsuranceModal,
  } = props;

  return (
    <>
            {activeTab === 'insurance' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ShieldCheck size={22} color="#16a34a" />
                      <span>स्वास्थ्य बीमा बोर्ड (Health Insurance Board - HIB) व्यवस्थापन</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      प्रथम सेवा बिन्दु व्यवस्थापन, सह-भुक्तानी (Co-Pay १०%/२०%), दावी फारम (Claim Sheet) र प्रेषण पुर्जी (Referral)
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedInsuranceClaim(insuranceClaims[0] || null);
                        setShowInsuranceModal(true);
                      }}
                      disabled={insuranceClaims.length === 0}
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
                        cursor: insuranceClaims.length === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <FileText size={15} />
                      <span>दावी सिट तथा सिफारिस हेर्नुहोस्</span>
                    </button>
                  </div>
                </div>
      
                {/* Insurance KPI Indicator Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div style={{ padding: '14px', backgroundColor: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                    <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 600 }}>कुल बीमा दावी संख्या</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#14532d' }}>
                      {insuranceSummary?.totalClaims || insuranceClaims.length} वटा दावी
                    </div>
                  </div>
                  <div style={{ padding: '14px', backgroundColor: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                    <div style={{ fontSize: '0.78rem', color: '#1e40af', fontWeight: 600 }}>कुल दावी पेश रकम (Claimed)</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1e3a8a' }}>
                      रु. {(insuranceSummary?.totalClaimedAmount || 0).toLocaleString('ne-NP')}
                    </div>
                  </div>
                  <div style={{ padding: '14px', backgroundColor: '#fffbeb', borderRadius: '10px', border: '1px solid #fde68a' }}>
                    <div style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 600 }}>सह-भुक्तानी संकलन (Co-Pay)</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#78350f' }}>
                      रु. {(insuranceSummary?.totalCopayAmount || 0).toLocaleString('ne-NP')}
                    </div>
                  </div>
                  <div style={{ padding: '14px', backgroundColor: '#ecfdf5', borderRadius: '10px', border: '1px solid #a7f3d0' }}>
                    <div style={{ fontSize: '0.78rem', color: '#047857', fontWeight: 600 }}>भुक्तानी प्राप्त (Reimbursed)</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#064e3b' }}>
                      रु. {(insuranceSummary?.totalReimbursedAmount || 0).toLocaleString('ne-NP')}
                    </div>
                  </div>
                </div>
      
                {/* Insurance Claims Table */}
                <div className="dt-responsive-table-wrapper">
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                        <th style={{ padding: '10px 12px' }}>दावी नं (Claim No)</th>
                        <th style={{ padding: '10px 12px' }}>बीमा कार्ड नं</th>
                        <th style={{ padding: '10px 12px' }}>बिरामीको नाम</th>
                        <th style={{ padding: '10px 12px' }}>मिति</th>
                        <th style={{ padding: '10px 12px' }}>सेवा प्रकार</th>
                        <th style={{ padding: '10px 12px' }}>निदान / ICD कोड</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>कुल बिल</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>सह-भुक्तानी</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>दावी रकम</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center' }}>स्थिति</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center' }}>कार्य</th>
                      </tr>
                    </thead>
                    <tbody>
                      {insuranceClaims.length === 0 ? (
                        <tr>
                          <td colSpan={11} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                            कुनै बीमा दावी फेला परेन। फार्मेसी वा ओपिडीबाट बीमा टिकट काट्दा दावी स्वतः सिर्जना हुन्छ।
                          </td>
                        </tr>
                      ) : (
                        insuranceClaims.map((c: any) => (
                          <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 800, color: '#16a34a', fontFamily: 'monospace' }}>
                              {c.claimNo}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700, fontFamily: 'monospace' }}>
                              {c.policyNumber}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                              {c.patientName}
                              {c.patientNo && <div style={{ fontSize: '0.7rem', color: '#64748b' }}>MRN: {c.patientNo}</div>}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#64748b' }}>{c.claimDateBs}</td>
                            <td style={{ padding: '10px 12px', textTransform: 'uppercase', fontSize: '0.74rem' }}>
                              {c.serviceType}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {c.diagnosisName || 'सामान्य परामर्श'}
                              {c.diagnosisCode && <span style={{ marginLeft: '4px', color: '#0284c7' }}>({c.diagnosisCode})</span>}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                              रु. {Number(c.totalBillAmount).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', color: '#dc2626', fontWeight: 700 }}>
                              रु. {Number(c.copayAmount).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', color: '#16a34a', fontWeight: 800 }}>
                              रु. {Number(c.claimedAmount).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '9999px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  backgroundColor:
                                    c.claimStatus === 'approved' ? '#dcfce7' : c.claimStatus === 'rejected' ? '#fee2e2' : '#fef3c7',
                                  color:
                                    c.claimStatus === 'approved' ? '#15803d' : c.claimStatus === 'rejected' ? '#991b1b' : '#92400e',
                                }}
                              >
                                {c.claimStatus === 'approved' ? '✓ स्वीकृत' : c.claimStatus === 'rejected' ? '✗ अस्वीकृत' : '⏳ पेश गरिएको'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedInsuranceClaim(c);
                                  setShowInsuranceModal(true);
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid #bbf7d0',
                                  backgroundColor: '#f0fdf4',
                                  color: '#15803d',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <FileText size={13} />
                                <span>दावी पत्र</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
    </>
  );
};

export default InsuranceHibTab;

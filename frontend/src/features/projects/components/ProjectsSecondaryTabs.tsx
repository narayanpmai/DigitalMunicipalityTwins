import React from 'react';
import type { Project } from '../../../api/projects';
import {
  ArrowRightLeft,
  Eye,
} from 'lucide-react';
import { toNepaliNum } from '../projectApprovalConstants';

export interface ProjectsSecondaryTabsProps {
  activeTab:
    | 'committees_list'
    | 'mb_installments'
    | 'monitoring_audit'
    | 'farfarak_clearance'
    | 'budget_virement';
  projects: Project[];
  canTransferBudget: boolean;
  handleOpenCommitteeModal: (p: Project) => void;
  handleOpenMBModal: (p: Project) => void;
  handleOpenMonitoringModal: (p: Project) => void;
  handleOpenFarfarakModal: (p: Project) => void;
  onOpenVirementModal: (p?: Project) => void;
}

export const ProjectsSecondaryTabs: React.FC<ProjectsSecondaryTabsProps> = ({
  activeTab,
  projects,
  canTransferBudget,
  handleOpenCommitteeModal,
  handleOpenMBModal,
  handleOpenMonitoringModal,
  handleOpenFarfarakModal,
  onOpenVirementModal,
}) => {
  return (
    <>
      {/* TAB 2: उपभोक्ता समिति व्यवस्थापन (CONSUMER COMMITTEES ROSTER) */}
      {/* ========================================================================= */}
      {activeTab === 'committees_list' && (
        <div className="dt-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                उपभोक्ता समिति तथा सरोकारवाला रोष्टर
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0' }}>
                कार्यविधि बमोजिम गठन भएका उपभोक्ता समिति, पदाधिकारीहरू (अध्यक्ष, सचिव, कोषाध्यक्ष) र बैंक खाता विवरण
              </p>
            </div>
          </div>

          <div style={{ borderRadius: '10px', border: '1px solid #cbd5e1', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                <thead>
                  <tr style={{ background: 'linear-gradient(135deg, #0f2942 0%, #1e3a8a 100%)', color: '#ffffff' }}>
                    <th style={{ padding: '11px 8px', border: '1px solid #1e3a8a', textAlign: 'center' }}>क्र.स.</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>आयोजना तथा वडा</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>उपभोक्ता समितिको नाम</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>अध्यक्ष</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>सचिव</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>कोषाध्यक्ष</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>बैंक खाता विवरण</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p: any, idx: number) => (
                    <tr key={p.id} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                      <td style={{ padding: '9px 8px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', fontWeight: 600 }}>
                        <div>{p.name}</div>
                        <span style={{ fontSize: '0.725rem', color: '#0284c7' }}>वडा नं. {toNepaliNum(p.wardNumber)}</span>
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0' }}>
                        {p.committeeName || <span style={{ color: '#94a3b8' }}>दर्ता बाँकी</span>}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', fontWeight: 600 }}>
                        {p.committeeChair || <span style={{ color: '#94a3b8', fontWeight: 400 }}>तोकिएको छैन</span>}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0' }}>
                        {p.committeeSecretary || <span style={{ color: '#94a3b8' }}>तोकिएको छैन</span>}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', color: '#0f766e', fontWeight: 600 }}>
                        {p.committeeTreasurer || <span style={{ color: '#94a3b8', fontWeight: 400 }}>तोकिएको छैन</span>}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', fontSize: '0.75rem' }}>
                        {p.consumerCommittee?.bankName ? (
                          <div>
                            <strong>{p.consumerCommittee.bankName}</strong>
                            <div>खाता नं: {p.consumerCommittee.bankAccountNumber || '-'}</div>
                          </div>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>खाता प्रविष्टि बाँकी</span>
                        )}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                        <button
                          onClick={() => handleOpenCommitteeModal(p)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#0f4c81',
                            color: '#ffffff',
                            border: 'none',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          समिति हेर्नुहोस् / सम्पादन
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: नापी किताब (MB) तथा किस्ता भुक्तानी ट्रयाकर */}
      {/* ========================================================================= */}
      {activeTab === 'mb_installments' && (
        <div className="dt-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                नापी किताब (Measurement Book) तथा किस्ता भुक्तानी ट्रयाकर
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0' }}>
                प्राविधिक नापजाँच (MB), प्रगति मूल्याङ्कन र वैधानिक कट्टीहरू (कन्टिन्जेन्सी, मर्मत कोष, धरौटी) सहितको किस्ता निकासा
              </p>
            </div>
          </div>

          <div style={{ borderRadius: '10px', border: '1px solid #cbd5e1', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                <thead>
                  <tr style={{ background: 'linear-gradient(135deg, #0f2942 0%, #1e3a8a 100%)', color: '#ffffff' }}>
                    <th style={{ padding: '11px 8px', border: '1px solid #1e3a8a', textAlign: 'center' }}>क्र.स.</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>आयोजनाको नाम</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'right' }}>कार्यालय लागत</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'right' }}>हालसम्म भुक्तानी</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'right' }}>बाँकी बजेट</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>वित्तीय प्रगति</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>नापी किताब (MB)</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p: any, idx: number) => {
                    const agreed = Number(p.officeCost || p.budget || 0);
                    const paid = Number(p.paidAmount || 0);
                    const remaining = agreed - paid;
                    const pct = agreed > 0 ? ((paid / agreed) * 100).toFixed(1) : '0';
                    const mbCount = p.measurementBooks?.length || 0;

                    return (
                      <tr key={p.id} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                        <td style={{ padding: '9px 8px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', fontWeight: 600 }}>
                          <div>{p.name}</div>
                          <span style={{ fontSize: '0.725rem', color: '#0284c7' }}>वडा नं. {toNepaliNum(p.wardNumber)}</span>
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'right', fontWeight: 600 }}>
                          रु. {agreed.toLocaleString()}
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'right', color: '#16a34a', fontWeight: 600 }}>
                          रु. {paid.toLocaleString()}
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'right', color: remaining < 0 ? '#dc2626' : '#d97706', fontWeight: 600 }}>
                          रु. {remaining.toLocaleString()}
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                          <span style={{ padding: '2px 8px', borderRadius: '12px', backgroundColor: '#e0f2fe', color: '#0369a1', fontWeight: 700, fontSize: '0.75rem' }}>
                            {toNepaliNum(pct)}%
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                          <span style={{ fontSize: '0.775rem', color: mbCount > 0 ? '#0f766e' : '#94a3b8', fontWeight: 600 }}>
                            {mbCount > 0 ? `${toNepaliNum(mbCount)} प्रविष्टि` : 'बाँकी'}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                          <button
                            onClick={() => handleOpenMBModal(p)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#0284c7',
                              color: '#ffffff',
                              border: 'none',
                              fontWeight: 600,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                            }}
                          >
                            MB तथा किस्ता व्यवस्थापन
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: अनुगमन तथा सामाजिक परीक्षण (MONITORING & SOCIAL AUDIT) */}
      {/* ========================================================================= */}
      {activeTab === 'monitoring_audit' && (
        <div className="dt-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                वडा/पालिकास्तरीय अनुगमन तथा सामाजिक परीक्षण
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0' }}>
                अनुगमन समितिको प्रतिवेदन, गुणस्तर ग्रेड (A/B/C/D), Geotagged फोटोहरू र सार्वजनिक सुनुवाइ
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
            {projects.map((p: any) => {
              const lastMon = p.monitoringRecords?.[0] || null;
              const physPct = Number(p.progressPercentage ?? p.physicalProgressPercent ?? 0);

              return (
                <div
                  key={p.id}
                  className="dt-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    borderLeft: '4px solid #0f4c81',
                    borderRadius: '10px',
                    padding: '1rem',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f4c81' }}>वडा नं. {toNepaliNum(p.wardNumber)}</span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '12px',
                          backgroundColor: lastMon ? '#dcfce7' : '#fef3c7',
                          color: lastMon ? '#166534' : '#92400e',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                        }}
                      >
                        {lastMon ? `गुणस्तर ग्रेड: ${lastMon.rating || 'A'}` : 'अनुगमन बाँकी'}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.5rem' }}>{p.name}</h3>

                    <div style={{ backgroundColor: '#f8fafc', padding: '0.6rem', borderRadius: '6px', fontSize: '0.775rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div>
                        <strong>अन्तिम अनुगमन:</strong>{' '}
                        {lastMon ? `${toNepaliNum(lastMon.date)} (${lastMon.monitorName})` : 'दर्ता भएको छैन'}
                      </div>
                      <div><strong>भौतिक प्रगति:</strong> {toNepaliNum(physPct)}%</div>
                      <div>
                        <strong>सामाजिक परीक्षण:</strong>{' '}
                        {p.socialAudit?.date
                          ? `सम्पन्न (${toNepaliNum(p.socialAudit.date)} • ${p.socialAudit.publicSatisfaction || 'सन्तोषजनक'})`
                          : 'सम्पन्न गर्न बाँकी'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenMonitoringModal(p)}
                    style={{
                      width: '100%',
                      padding: '0.55rem',
                      borderRadius: '7px',
                      backgroundColor: '#0f4c81',
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 600,
                      fontSize: '0.775rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <Eye size={14} />
                    <span>अनुगमन, फोटो तथा सामाजिक परीक्षण</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: योजना फरफारक तथा सम्पन्नता (PROJECT CLEARANCE & FARFARAK) */}
      {/* ========================================================================= */}
      {activeTab === 'farfarak_clearance' && (
        <div className="dt-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                योजना निर्माण सम्पन्नता तथा अन्तिम फरफारक (Farfarak)
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0' }}>
                निर्माण सम्पन्न प्रमाणपत्र, मर्मत सम्भार कोष (३%) दाखिला, धरौटी मिलान र समुदायलाई आयोजना हस्तान्तरण
              </p>
            </div>
          </div>

          <div style={{ borderRadius: '10px', border: '1px solid #cbd5e1', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                <thead>
                  <tr style={{ background: 'linear-gradient(135deg, #0f2942 0%, #1e3a8a 100%)', color: '#ffffff' }}>
                    <th style={{ padding: '11px 8px', border: '1px solid #1e3a8a', textAlign: 'center' }}>क्र.स.</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>आयोजनाको नाम</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'right' }}>कुल लागत अनुमान</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'right' }}>मर्मत सम्भार कोष (३%)</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>सम्पन्नता प्रमाणपत्र</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>फरफारक स्थिति</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p: any, idx: number) => {
                    const cost = Number(p.officeCost || p.budget || 0);
                    const isFarfarak = Boolean(p.farfarakDetails?.isFarfarakDone);
                    const certNo = p.farfarakDetails?.completionCertificateNo || `PPK-CMP-${(p.projectCode || p.id || '').slice(-6)}`;

                    return (
                      <tr key={p.id} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                        <td style={{ padding: '9px 8px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', fontWeight: 600 }}>{p.name}</td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'right', fontWeight: 600 }}>
                          रु. {cost.toLocaleString()}
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'right', color: '#0f766e', fontWeight: 600 }}>
                          रु. {Math.round(cost * 0.03).toLocaleString()}
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center', fontFamily: 'monospace' }}>
                          {certNo}
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: '12px',
                              backgroundColor: isFarfarak ? '#dcfce7' : '#fef3c7',
                              color: isFarfarak ? '#166534' : '#92400e',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                            }}
                          >
                            {isFarfarak ? 'फरफारक सम्पन्न' : 'फरफारक बाँकी'}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                          <button
                            onClick={() => handleOpenFarfarakModal(p)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              backgroundColor: '#0f4c81',
                              color: '#ffffff',
                              border: 'none',
                              fontWeight: 600,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                            }}
                          >
                            फरफारक फारम
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: बजेट रकमान्तर (BUDGET VIREMENT) */}
      {/* ========================================================================= */}
      {activeTab === 'budget_virement' && (
        <div className="dt-card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.75rem' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                बजेट रकमान्तर तथा भेरियसन व्यवस्थापन
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0' }}>
                कार्यपालिकाको निर्णय अनुसार बजेट रकमान्तर (Virement) तथा योजना संशोधन अभिलेख
              </p>
            </div>
            {canTransferBudget && (
              <button
                onClick={() => onOpenVirementModal()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.5rem 0.9rem',
                  borderRadius: '6px',
                  backgroundColor: '#0f4c81',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.825rem',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <ArrowRightLeft size={15} />
                <span>+ नयाँ रकमान्तर सिफारिस</span>
              </button>
            )}
          </div>

          <div style={{ borderRadius: '10px', border: '1px solid #cbd5e1', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                <thead>
                  <tr style={{ background: 'linear-gradient(135deg, #0f2942 0%, #1e3a8a 100%)', color: '#ffffff' }}>
                    <th style={{ padding: '11px 8px', border: '1px solid #1e3a8a', textAlign: 'center' }}>क्र.स.</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>आयोजनाको नाम</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>बजेट स्रोत</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'right' }}>हालको कुल बजेट</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a' }}>रकमान्तर स्थिति / विवरण</th>
                    <th style={{ padding: '11px 10px', border: '1px solid #1e3a8a', textAlign: 'center' }}>कार्य</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p: any, idx: number) => (
                    <tr key={p.id} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                      <td style={{ padding: '9px 8px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', fontWeight: 600 }}>{p.name}</td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0' }}>{p.budgetSource || 'गाउँपालिका आन्तरिक स्रोत'}</td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'right', fontWeight: 600 }}>
                        रु. {Number(p.officeCost || p.budget || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0' }}>
                        {p.virementRecords?.length ? (
                          <span style={{ fontSize: '0.75rem', color: '#0f766e', fontWeight: 600 }}>
                            {toNepaliNum(p.virementRecords.length)} पटक रकमान्तर भएको
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>रकमान्तर भएको छैन</span>
                        )}
                      </td>
                      <td style={{ padding: '9px 10px', border: '1.5px solid #e2e8f0', textAlign: 'center' }}>
                        <button
                          onClick={() => {
                            onOpenVirementModal(p);
                          }}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#0f4c81',
                            color: '#ffffff',
                            border: 'none',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          रकमान्तर गर्नुहोस्
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

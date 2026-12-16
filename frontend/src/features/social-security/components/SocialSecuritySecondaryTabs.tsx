import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Plus,
  Printer,
  CheckCircle,
  Users,
  ShieldCheck,
  Send,
  MapPin,
} from 'lucide-react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  socialSecurityApi,
  Beneficiary,
  QuarterlyPayroll,
  LifeVerificationRecord,
  VitalEventLinkage,
  CATEGORY_RATES,
} from '../../../api/social-security';

export interface SocialSecuritySecondaryTabsProps {
  activeTab: 'payroll' | 'life_verification' | 'vital_linkage' | 'analytics';
  beneficiaries: Beneficiary[];
  payrolls: QuarterlyPayroll[];
  lifeVerifications: LifeVerificationRecord[];
  vitalEvents: VitalEventLinkage[];
  totalBeneficiaries: number;
  quarterlyBudget: number;
  onOpenPayrollModal: (payroll: QuarterlyPayroll) => void;
  onOpenLifeVerifModal: () => void;
}

export const SocialSecuritySecondaryTabs: React.FC<SocialSecuritySecondaryTabsProps> = ({
  activeTab,
  beneficiaries,
  payrolls,
  lifeVerifications,
  vitalEvents,
  totalBeneficiaries,
  quarterlyBudget,
  onOpenPayrollModal,
  onOpenLifeVerifModal,
}) => {
  const queryClient = useQueryClient();

  const updatePayrollMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: QuarterlyPayroll['status'] }) =>
      socialSecurityApi.updatePayrollStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis-payrolls'] });
      toast.success('पेरोल निकासा अवस्था अद्यावधिक गरियो!');
    },
  });

  const vitalActionMutation = useMutation({
    mutationFn: (id: string) => socialSecurityApi.applyVitalEventAction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ssis-vital-events'] });
      toast.success('घटना दर्ता कारबाही सम्पन्न भयो!');
    },
  });

  return (
    <>
      {/* TAB 2: QUARTERLY DBT PAYROLL & BANK ADVICE */}
      {activeTab === 'payroll' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#1e293b' }}>
                आर्थिक वर्ष २०८१/०८२ त्रैमासिक भत्ता निकासा पेरोल
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                प्रत्यक्ष बैंक खाता (Direct Benefit Transfer - DBT) निकासा आदेश पत्र तथा लाभग्राही सूची
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.25rem',
              marginBottom: '1.5rem',
            }}
          >
            {payrolls.map((p) => {
              const isApproved = p.status.includes('Approved') || p.status.includes('निकासा आदेश जारी');
              const isTransferred = p.status.includes('Transferred') || p.status.includes('बैंकमा पठाइएको');
              return (
                <div
                  key={p.id}
                  style={{
                    background: '#fff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                      <span
                        style={{
                          background: isTransferred ? '#ecfdf5' : isApproved ? '#eff6ff' : '#fef3c7',
                          color: isTransferred ? '#047857' : isApproved ? '#1d4ed8' : '#b45309',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {p.status}
                      </span>
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b' }}>
                        आव {p.fiscalYear}
                      </span>
                    </div>

                    <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 800, color: '#1e3a8a' }}>
                      {p.quarter}
                    </h3>

                    <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '1rem', lineHeight: '1.6' }}>
                      <div><strong>पत्र चलानी नं:</strong> {p.adviceLetterNo}</div>
                      <div><strong>भुक्तानी बैंक:</strong> {p.bankName} ({p.bankBranch})</div>
                      <div><strong>निकासा मिति:</strong> {p.disbursementDateBs}</div>
                    </div>

                    <div
                      style={{
                        background: '#f8fafc',
                        borderRadius: '10px',
                        padding: '1rem',
                        marginBottom: '1rem',
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '0.75rem',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>लाभग्राही संख्या</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                          {p.totalBeneficiaries.toLocaleString('ne-NP')} जना
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>कुल निकासा रकम</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#047857' }}>
                          रु. {p.totalAmountNPR.toLocaleString('ne-NP')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <button
                      onClick={() => onOpenPayrollModal(p)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                        padding: '0.65rem 1rem',
                        background: '#1e3a8a',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Printer size={15} /> भरपाई सिट प्रिन्ट
                    </button>

                    {!isTransferred && (
                      <button
                        onClick={() => {
                          const nextStatus: QuarterlyPayroll['status'] = isApproved
                            ? 'बैंकमा पठाइएको (Transferred)'
                            : 'निकासा आदेश जारी (Approved)';
                          updatePayrollMutation.mutate({ id: p.id, status: nextStatus });
                        }}
                        style={{
                          padding: '0.65rem 0.9rem',
                          background: isApproved ? '#10b981' : '#2563eb',
                          border: 'none',
                          borderRadius: '8px',
                          color: '#fff',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                        title={isApproved ? 'बैंकमा पठाइएको चिन्ह लगाउनुहोस्' : 'निकासा आदेश जारी गर्नुहोस्'}
                      >
                        <Send size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: LIFE VERIFICATION & BIOMETRIC RENEWAL */}
      {activeTab === 'life_verification' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#1e293b' }}>
                वार्षिक जीवन प्रमाणीकरण तथा बायोमेट्रिक नवीकरण अभिलेख (Life Verification Audit)
              </h2>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                सामाजिक सुरक्षा नियमावली २०७७ बमोजिम प्रत्येक वर्ष साउन-भदौ महिनामा लाभग्राहीको जीवित रहेको प्रमाणीकरण
              </p>
            </div>
            <button
              onClick={() => onOpenLifeVerifModal()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.25rem',
                background: '#047857',
                border: 'none',
                borderRadius: '10px',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: 'pointer',
                boxShadow: '0 4px 6px rgba(4, 120, 87, 0.25)',
              }}
            >
              <Plus size={16} /> नयाँ प्रमाणीकरण दर्ता
            </button>
          </div>

          <div
            style={{
              background: '#fff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)',
            }}
          >
            <div className="dt-responsive-table-wrapper">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                <thead style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
                  <tr>
                    <th style={{ padding: '0.9rem 1rem' }}>प्रमाणीकरण मिति</th>
                    <th style={{ padding: '0.9rem 1rem' }}>लाभग्राही संकेत</th>
                    <th style={{ padding: '0.9rem 1rem' }}>लाभग्राहीको नाम</th>
                    <th style={{ padding: '0.9rem 1rem' }}>वडा नं.</th>
                    <th style={{ padding: '0.9rem 1rem' }}>भत्ताको वर्ग</th>
                    <th style={{ padding: '0.9rem 1rem' }}>प्रमाणीकरण विधि</th>
                    <th style={{ padding: '0.9rem 1rem' }}>रुजु गर्ने अधिकारी</th>
                    <th style={{ padding: '0.9rem 1rem' }}>अवस्था</th>
                    <th style={{ padding: '0.9rem 1rem' }}>कैफियत</th>
                  </tr>
                </thead>
                <tbody>
                  {lifeVerifications.map((lv) => (
                    <tr key={lv.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: '#334155' }}>
                        {lv.verificationDateBs}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#1e40af' }}>
                        {lv.beneficiaryId}
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                        {lv.fullName}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>वडा नं. {lv.wardNumber}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span
                          style={{
                            background: '#e0f2fe',
                            color: '#0369a1',
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                          }}
                        >
                          {lv.category}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: '#334155',
                          }}
                        >
                          <ShieldCheck size={14} color="#059669" />
                          {lv.verificationMethod}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', color: '#475569' }}>
                        {lv.verifiedByOfficer}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span
                          style={{
                            background: lv.verificationStatus.includes('Verified') ? '#ecfdf5' : '#fef3c7',
                            color: lv.verificationStatus.includes('Verified') ? '#059669' : '#b45309',
                            padding: '0.25rem 0.6rem',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          {lv.verificationStatus}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', color: '#64748b' }}>
                        {lv.remarks || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VITAL EVENT LINKAGE & ALERTS */}
      {activeTab === 'vital_linkage' && (
        <div>
          <div style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#1e293b' }}>
              व्यक्तिगत घटना दर्ता प्रणाली (CRVS) सँग प्रत्यक्ष अन्तरआबद्धता
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              जन्म दर्ताबाट पोषण भत्ता स्वतः दर्ता, मृत्यु दर्ताबाट लगत कट्टा अलर्ट, विवाह दर्ताबाट वर्ग अद्यावधिक
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.25rem',
              marginBottom: '1.5rem',
            }}
          >
            {vitalEvents.map((ve) => {
              const isApplied = ve.appliedStatus === 'कारबाही सम्पन्न';
              return (
                <div
                  key={ve.id}
                  style={{
                    background: '#fff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <span
                        style={{
                          background: ve.eventType.includes('Birth')
                            ? '#ecfdf5'
                            : ve.eventType.includes('Death')
                            ? '#fee2e2'
                            : '#eff6ff',
                          color: ve.eventType.includes('Birth')
                            ? '#047857'
                            : ve.eventType.includes('Death')
                            ? '#b91c1c'
                            : '#1d4ed8',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {ve.eventType}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        दर्ता मिति: {ve.eventDateBs}
                      </span>
                    </div>

                    <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                      {ve.personName}
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: '#475569', lineHeight: '1.6', marginBottom: '1rem' }}>
                      <div><strong>घटना दर्ता नं:</strong> {ve.registrationNo}</div>
                      <div><strong>सम्बन्धित वडा:</strong> वडा नं. {ve.wardNumber}</div>
                      <div>
                        <strong>प्रणाली सिफारिस कार्य:</strong>{' '}
                        <span style={{ color: '#2563eb', fontWeight: 700 }}>{ve.ssisAction}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem' }}>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: isApplied ? '#059669' : '#d97706',
                      }}
                    >
                      {ve.appliedStatus}
                    </span>
                    {!isApplied ? (
                      <button
                        onClick={() => vitalActionMutation.mutate(ve.id)}
                        style={{
                          padding: '0.45rem 1rem',
                          background: '#2563eb',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        कारबाही स्वीकृत गर्नुहोस्
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#059669', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                        <CheckCircle size={14} /> समायोजन सम्पन्न
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: ANALYTICS & BUDGET OVERVIEW */}
      {activeTab === 'analytics' && (
        <div>
          <div style={{ marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#1e293b' }}>
              वडागत तथा वर्गगत सामाजिक सुरक्षा बजेट विश्लेषण
            </h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              वार्षिक कुल बजेट दायित्व रु. {Number(quarterlyBudget * 4).toLocaleString('ne-NP')} को विस्तृत वितरण
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
              gap: '1.5rem',
              marginBottom: '1.5rem',
            }}
          >
            {/* Ward Breakdown Card */}
            <div
              style={{
                background: '#fff',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                padding: '1.5rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)',
              }}
            >
              <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={18} color="#2563eb" /> वडागत लाभग्राही संख्या वितरण
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {getTenantWardNumbers().map((w) => {
                  const count = beneficiaries.filter((b) => b.wardNumber === w).length;
                  const pct = totalBeneficiaries > 0 ? Math.round((count / totalBeneficiaries) * 100) : 0;
                  return (
                    <div key={w}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontWeight: 600 }}>वडा नं. {w}</span>
                        <span style={{ color: '#64748b' }}>
                          {count} जना ({pct}%)
                        </span>
                      </div>
                      <div style={{ background: '#f1f5f9', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                        <div
                          style={{
                            background: '#2563eb',
                            height: '100%',
                            width: `${pct || 5}%`,
                            borderRadius: '4px',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category Breakdown Card */}
            <div
              style={{
                background: '#fff',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                padding: '1.5rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)',
              }}
            >
              <h3 style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={18} color="#059669" /> भत्ताका ७ वर्ग अनुसार वितरण
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {Object.keys(CATEGORY_RATES).map((cat) => {
                  const count = beneficiaries.filter((b) => b.category === cat).length;
                  const rate = CATEGORY_RATES[cat];
                  return (
                    <div
                      key={cat}
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: '#f8fafc',
                        borderRadius: '8px',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#1e293b' }}>{cat}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          मासिक दर: रु. {rate.toLocaleString('ne-NP')}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            padding: '0.2rem 0.6rem',
                            borderRadius: '12px',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                          }}
                        >
                          {count} जना
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
};

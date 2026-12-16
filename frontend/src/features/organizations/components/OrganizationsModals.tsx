import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { CheckCircle2, Printer, X, ArrowRight } from 'lucide-react';
import { organizationsApi } from '../../../api/organizations';
import type { Organization, OrgType, OrgRenewal, OrgAgreement } from '../../../types/organization';
import { getTypeLabel, getStatusBadge } from '../organizationHelpers';

interface OrganizationsModalsProps {
  safeOrganizations: Organization[];
  queryKey: readonly unknown[];
  selectedOrgForView: Organization | null;
  setSelectedOrgForView: React.Dispatch<React.SetStateAction<Organization | null>>;
  modalSubTab: 'profile' | 'members' | 'renewals' | 'agreements' | 'audits';
  setModalSubTab: React.Dispatch<React.SetStateAction<'profile' | 'members' | 'renewals' | 'agreements' | 'audits'>>;
  showAddOrgModal: boolean;
  setShowAddOrgModal: React.Dispatch<React.SetStateAction<boolean>>;
  showAddRenewalModal: boolean;
  setShowAddRenewalModal: React.Dispatch<React.SetStateAction<boolean>>;
  showAddAgreementModal: boolean;
  setShowAddAgreementModal: React.Dispatch<React.SetStateAction<boolean>>;
}

export const OrganizationsModals: React.FC<OrganizationsModalsProps> = ({
  safeOrganizations,
  queryKey,
  selectedOrgForView,
  setSelectedOrgForView,
  modalSubTab,
  setModalSubTab,
  showAddOrgModal,
  setShowAddOrgModal,
  showAddRenewalModal,
  setShowAddRenewalModal,
  showAddAgreementModal,
  setShowAddAgreementModal,
}) => {
  const queryClient = useQueryClient();
  const [addOrgStep, setAddOrgStep] = useState<1 | 2>(1);
  useEffect(() => {
    if (showAddOrgModal) {
      setAddOrgStep(1);
    }
  }, [showAddOrgModal]);
  // New Organization Form State
  const [newOrgForm, setNewOrgForm] = useState({
    name: '',
    nameEn: '',
    type: 'ngo' as OrgType,
    wardNo: 3,
    address: '',
    executiveHead: '',
    phone: '',
    email: '',
    registrationNo: '',
    registrationDate: '२०८०/०१/१५',
    suchikritMiti: '२०८०/०६/०१',
    registrationNikaya: 'गाउँपालिका सामाजिक विकास शाखा',
    panNo: '',
    sector: 'सामाजिक विकास',
    objectives: '',
  });

  // New Renewal Form State
  const [newRenewalForm, setNewRenewalForm] = useState({
    orgId: '',
    fiscalYear: '2080/081',
    renewalDate: '२०८०/०६/०१',
    fee: 1500,
    receiptNo: `PTRM-RN-${Math.floor(100 + Math.random() * 900)}`,
    remarks: 'नियमित नवीकरण',
  });

  // New Agreement Form State
  const [newAgreementForm, setNewAgreementForm] = useState({
    orgId: '',
    subject: '',
    fiscalYear: '2080/081',
    totalBudget: 1000000,
    palikaBudget: 700000,
    orgBudget: 300000,
    donorAgency: 'गाउँपालिका योजना शाखा',
    agreementDate: '२०८०/०६/०१',
    endDate: '२०८१/०३/३०',
    terms: '',
  });

  // Submit Handler: Add Organization
  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgForm.name.trim()) return;

    const newOrg: any = {
      id: `org-${Date.now()}`,
      name: newOrgForm.name.trim(),
      nameEn: newOrgForm.nameEn.trim(),
      type: newOrgForm.type,
      wardNo: Number(newOrgForm.wardNo) || 3,
      wardNumber: Number(newOrgForm.wardNo) || 3,
      address: newOrgForm.address.trim(),
      executiveHead: newOrgForm.executiveHead.trim(),
      chairperson: newOrgForm.executiveHead.trim(),
      phone: newOrgForm.phone.trim(),
      email: newOrgForm.email.trim(),
      registrationNo: newOrgForm.registrationNo.trim() || `${Math.floor(10 + Math.random() * 90)}/२०८०`,
      registrationDate: newOrgForm.registrationDate,
      suchikritMiti: newOrgForm.suchikritMiti,
      registrationNikaya: newOrgForm.registrationNikaya,
      panNo: newOrgForm.panNo.trim(),
      pan: newOrgForm.panNo.trim(),
      sector: newOrgForm.sector,
      objectives: newOrgForm.objectives.trim(),
      status: 'active',
      isActive: true,
      committeeMembers: [],
      renewals: [
        {
          id: `rn-${Date.now()}`,
          fiscalYear: '2080/081',
          renewalDate: '२०८०/०६/०१',
          fee: 1500,
          receiptNo: `PTRM-RN-${Math.floor(100 + Math.random() * 900)}`,
          validUntil: '२०८१/०३/३२',
          remarks: 'नयाँ दर्ता तथा सूचीकरण',
        },
      ],
      agreements: [],
      programs: [],
      audits: [],
    };

    try {
      await organizationsApi.create(newOrg);
    } catch (err) {
      console.warn('API save warning:', err);
    }

    queryClient.setQueryData(
      queryKey,
      (prev: any) => [newOrg, ...(Array.isArray(prev) ? prev : safeOrganizations)]
    );

    toast.success(`संस्था "${newOrg.name}" सफलतापूर्वक दर्ता भयो!`);
    setShowAddOrgModal(false);
    setAddOrgStep(1);
    setNewOrgForm({
      name: '',
      nameEn: '',
      type: 'ngo',
      wardNo: 3,
      address: '',
      executiveHead: '',
      phone: '',
      email: '',
      registrationNo: '',
      registrationDate: '२०८०/०१/१५',
      suchikritMiti: '२०८०/०६/०१',
      registrationNikaya: 'गाउँपालिका सामाजिक विकास शाखा',
      panNo: '',
      sector: 'सामाजिक विकास',
      objectives: '',
    });
  };

  // Submit Handler: Add Renewal
  const handleCreateRenewal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRenewalForm.orgId) {
      toast.error('कृपया सम्बन्धित संस्था छनोट गर्नुहोस्।');
      return;
    }

    const org = safeOrganizations.find((o) => o.id === newRenewalForm.orgId);
    if (!org) return;

    const newRenewal: OrgRenewal = {
      id: `rn-${Date.now()}`,
      fiscalYear: newRenewalForm.fiscalYear,
      renewalDate: newRenewalForm.renewalDate,
      fee: Number(newRenewalForm.fee) || 1500,
      receiptNo: newRenewalForm.receiptNo,
      validUntil: '२०८१/०३/३२',
      remarks: newRenewalForm.remarks,
    };

    if (!org.renewals) org.renewals = [];
    org.renewals.unshift(newRenewal);

    queryClient.setQueryData(
      queryKey,
      [...safeOrganizations]
    );

    toast.success(`संस्था "${org.name}" को आ.व. ${newRenewal.fiscalYear} को नवीकरण दर्ता भयो!`);
    setShowAddRenewalModal(false);
  };

  // Submit Handler: Add Agreement
  const handleCreateAgreement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgreementForm.orgId || !newAgreementForm.subject.trim()) {
      toast.error('कृपया संस्था र सम्झौताको विषय प्रविष्ट गर्नुहोस्।');
      return;
    }

    const org = safeOrganizations.find((o) => o.id === newAgreementForm.orgId);
    if (!org) return;

    const newAgreement: OrgAgreement = {
      id: `agr-${Date.now()}`,
      subject: newAgreementForm.subject.trim(),
      fiscalYear: newAgreementForm.fiscalYear,
      totalBudget: Number(newAgreementForm.totalBudget) || 1000000,
      palikaBudget: Number(newAgreementForm.palikaBudget) || 700000,
      orgBudget: Number(newAgreementForm.orgBudget) || 300000,
      donorAgency: newAgreementForm.donorAgency.trim(),
      agreementDate: newAgreementForm.agreementDate,
      endDate: newAgreementForm.endDate,
      status: 'active',
      terms: newAgreementForm.terms.trim(),
    };

    if (!org.agreements) org.agreements = [];
    org.agreements.unshift(newAgreement);

    queryClient.setQueryData(
      queryKey,
      [...safeOrganizations]
    );

    toast.success(`नयाँ योजना सम्झौता "${newAgreement.subject}" दर्ता भयो!`);
    setShowAddAgreementModal(false);
  };

  return (
    <>
      {selectedOrgForView && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            className="dt-card"
            style={{
              width: '100%',
              maxWidth: '860px',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
              padding: '1.75rem',
              borderRadius: '16px',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <span className={`dt-badge ${getTypeLabel(selectedOrgForView.type).badge}`}>
                    {getTypeLabel(selectedOrgForView.type).label}
                  </span>
                  <span className="dt-badge dt-badge-info">वडा नं. {selectedOrgForView.wardNo}</span>
                  {getStatusBadge(selectedOrgForView.status)}
                </div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                  {selectedOrgForView.name}
                </h2>
                {selectedOrgForView.nameEn && (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                    {selectedOrgForView.nameEn}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedOrgForView(null)}
                className="dt-btn dt-btn-outline"
                style={{ padding: '0.4rem', borderRadius: '50%' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Sub-Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <button
                onClick={() => setModalSubTab('profile')}
                className={`dt-btn ${modalSubTab === 'profile' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              >
                सामान्य परिचय
              </button>
              <button
                onClick={() => setModalSubTab('members')}
                className={`dt-btn ${modalSubTab === 'members' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              >
                कार्यसमिति ({selectedOrgForView.committeeMembers?.length || 0})
              </button>
              <button
                onClick={() => setModalSubTab('renewals')}
                className={`dt-btn ${modalSubTab === 'renewals' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              >
                नवीकरण इतिहास ({selectedOrgForView.renewals?.length || 0})
              </button>
              <button
                onClick={() => setModalSubTab('agreements')}
                className={`dt-btn ${modalSubTab === 'agreements' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              >
                सम्झौता तथा कार्यक्रम ({selectedOrgForView.agreements?.length || 0})
              </button>
              <button
                onClick={() => setModalSubTab('audits')}
                className={`dt-btn ${modalSubTab === 'audits' ? 'dt-btn-primary' : 'dt-btn-outline'}`}
                style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
              >
                लेखापरीक्षण
              </button>
            </div>

            {/* Sub-tab 1: Profile */}
            {modalSubTab === 'profile' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>दर्ता नम्बर</div>
                  <div style={{ fontWeight: 700 }}>{selectedOrgForView.registrationNo}</div>
                </div>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>दर्ता मिति (B.S.)</div>
                  <div style={{ fontWeight: 700 }}>{selectedOrgForView.establishedDate || selectedOrgForView.lastRenewalDate || '-'}</div>
                </div>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>प्यान (PAN) नम्बर</div>
                  <div style={{ fontWeight: 700 }}>{selectedOrgForView.panNo || '-'}</div>
                </div>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>अध्यक्ष / नेतृत्व</div>
                  <div style={{ fontWeight: 700 }}>{selectedOrgForView.executiveHead}</div>
                </div>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>सम्पर्क फोन / मोबाइल</div>
                  <div style={{ fontWeight: 700 }}>{selectedOrgForView.phone || '-'}</div>
                </div>
                <div style={{ padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>इमेल ठेगाना</div>
                  <div style={{ fontWeight: 700 }}>{selectedOrgForView.email || '-'}</div>
                </div>
                <div style={{ gridColumn: '1 / -1', padding: '0.75rem', backgroundColor: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>मुख्य उद्देश्य तथा कार्यक्षेत्र</div>
                  <div style={{ fontSize: '0.88rem', lineHeight: 1.6 }}>{selectedOrgForView.category || selectedOrgForView.address || 'विवरण उपलब्ध छैन।'}</div>
                </div>
              </div>
            )}

            {/* Sub-tab 2: Members */}
            {modalSubTab === 'members' && (
              <div className="dt-table-wrapper">
                <div className="dt-responsive-table-wrapper">
<table className="dt-table">
                  <thead>
                    <tr>
                      <th>पद</th>
                      <th>नाम</th>
                      <th>सम्पर्क</th>
                      <th>ठेगाना</th>
                      <th>कार्यकाल</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!selectedOrgForView.committeeMembers || selectedOrgForView.committeeMembers.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                          कुनै पदाधिकारी विवरण छैन।
                        </td>
                      </tr>
                    ) : (
                      selectedOrgForView.committeeMembers.map((m, i) => (
                        <tr key={m.id || i}>
                          <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{m.designation}</td>
                          <td style={{ fontWeight: 600 }}>{m.name}</td>
                          <td>{m.phone || '-'}</td>
                          <td>{m.address || '-'}</td>
                          <td>{m.termEnd || '-'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
</div>
              </div>
            )}

            {/* Sub-tab 3: Renewals */}
            {modalSubTab === 'renewals' && (
              <div className="dt-table-wrapper">
                <div className="dt-responsive-table-wrapper">
<table className="dt-table">
                  <thead>
                    <tr>
                      <th>आर्थिक वर्ष</th>
                      <th>नवीकरण मिति</th>
                      <th>शुल्क (रु.)</th>
                      <th>रसिद नं.</th>
                      <th>म्याद</th>
                      <th>कैफियत</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!selectedOrgForView.renewals || selectedOrgForView.renewals.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                          कुनै नवीकरण इतिहास छैन।
                        </td>
                      </tr>
                    ) : (
                      selectedOrgForView.renewals.map((r, i) => (
                        <tr key={r.id || i}>
                          <td style={{ fontWeight: 700 }}>{r.fiscalYear}</td>
                          <td>{r.renewalDate}</td>
                          <td style={{ fontWeight: 700, color: '#059669' }}>रु. {(r.fee || 0).toLocaleString('en-IN')}</td>
                          <td><code>{r.receiptNo || '-'}</code></td>
                          <td>{r.validUntil || '-'}</td>
                          <td>
                            <span className="dt-badge dt-badge-success">{r.remarks || 'प्रमाणीकृत'}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
</div>
              </div>
            )}

            {/* Sub-tab 4: Agreements & Programs */}
            {modalSubTab === 'agreements' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                    गाउँपालिकासँग भएका सम्झौताहरू (MoU)
                  </h4>
                  <div className="dt-table-wrapper">
                    <div className="dt-responsive-table-wrapper">
<table className="dt-table">
                      <thead>
                        <tr>
                          <th>विषय</th>
                          <th>आ.व.</th>
                          <th>कुल बजेट (रु.)</th>
                          <th>पालिका बजेट</th>
                          <th>अवधि</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!selectedOrgForView.agreements || selectedOrgForView.agreements.length === 0 ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>कुनै सम्झौता छैन</td></tr>
                        ) : (
                          selectedOrgForView.agreements.map((a, i) => (
                            <tr key={a.id || i}>
                              <td style={{ fontWeight: 600 }}>{a.subject}</td>
                              <td>{a.fiscalYear}</td>
                              <td style={{ fontWeight: 700 }}>रु. {(a.totalBudget || 0).toLocaleString('en-IN')}</td>
                              <td style={{ color: '#059669' }}>रु. {(a.palikaBudget || 0).toLocaleString('en-IN')}</td>
                              <td>{a.agreementDate} देखि {a.endDate || '-'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
</div>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                    सञ्चालित कार्यक्रमहरू
                  </h4>
                  <div className="dt-table-wrapper">
                    <div className="dt-responsive-table-wrapper">
<table className="dt-table">
                      <thead>
                        <tr>
                          <th>कार्यक्रम</th>
                          <th>क्षेत्र</th>
                          <th>बजेट (रु.)</th>
                          <th>लाभान्वित</th>
                          <th>स्थिति</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!selectedOrgForView.programs || selectedOrgForView.programs.length === 0 ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>कुनै कार्यक्रम छैन</td></tr>
                        ) : (
                          selectedOrgForView.programs.map((p, i) => (
                            <tr key={p.id || i}>
                              <td style={{ fontWeight: 600 }}>{p.title}</td>
                              <td>{p.sector}</td>
                              <td style={{ fontWeight: 700 }}>रु. {(p.budget || 0).toLocaleString('en-IN')}</td>
                              <td>{p.beneficiariesCount || 0} जना</td>
                              <td>
                                <span className="dt-badge dt-badge-success">{p.status}</span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
</div>
                  </div>
                </div>
              </div>
            )}

            {/* Sub-tab 5: Audits */}
            {modalSubTab === 'audits' && (
              <div className="dt-table-wrapper">
                <div className="dt-responsive-table-wrapper">
<table className="dt-table">
                  <thead>
                    <tr>
                      <th>आर्थिक वर्ष</th>
                      <th>साधारण सभा मिति</th>
                      <th>लेखापरीक्षक</th>
                      <th>स्थिति</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!selectedOrgForView.audits || selectedOrgForView.audits.length === 0 ? (
                      <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>कुनै अडिट छैन</td></tr>
                    ) : (
                      selectedOrgForView.audits.map((au, i) => (
                        <tr key={au.id || i}>
                          <td style={{ fontWeight: 700 }}>{au.fiscalYear}</td>
                          <td>{au.agmDate || '-'}</td>
                          <td>{au.auditorName || '-'}</td>
                          <td><span className="dt-badge dt-badge-success">स्वीकृत</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
</div>
              </div>
            )}

            {/* Modal Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <button
                onClick={() => window.print()}
                className="dt-btn dt-btn-outline"
              >
                <Printer size={15} />
                <span>प्रिन्ट गर्नुहोस्</span>
              </button>
              <button
                onClick={() => setSelectedOrgForView(null)}
                className="dt-btn dt-btn-primary"
              >
                बन्द गर्नुहोस्
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2-STEP REGISTRATION WIZARD MODAL
      ───────────────────────────────────────────────────────────── */}
      {showAddOrgModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            className="dt-card"
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
              padding: '1.75rem',
              borderRadius: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                  नयाँ संघसंस्था दर्ता तथा सूचीकरण (Dolphin-Trap 2-Step Wizard)
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  चरण {addOrgStep} / २: {addOrgStep === 1 ? 'संस्था तथा सम्पर्क विवरण' : 'कानुनी तथा उद्देश्य विवरण'}
                </span>
              </div>
              <button onClick={() => setShowAddOrgModal(false)} className="dt-btn dt-btn-outline" style={{ padding: '0.35rem', borderRadius: '50%' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={addOrgStep === 1 ? (e) => { e.preventDefault(); setAddOrgStep(2); } : handleCreateOrg}>
              {addOrgStep === 1 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>संस्थाको नाम (नेपालीमा) *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="उदा: पाँचपोखरी युवा समाज"
                      value={newOrgForm.name}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, name: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>संस्थाको नाम (अंग्रेजीमा)</label>
                    <input
                      type="text"
                      className="dt-input"
                      placeholder="e.g., Panchpokhari Youth Club"
                      value={newOrgForm.nameEn}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, nameEn: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>संस्थाको प्रकार *</label>
                    <select
                      className="dt-select"
                      value={newOrgForm.type}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, type: e.target.value as OrgType })}
                    >
                      <option value="ngo">गैर-सरकारी संस्था (NGO)</option>
                      <option value="cooperative">सहकारी संस्था (Cooperative)</option>
                      <option value="club">युवा/खेलकुद क्लब (Club)</option>
                      <option value="community">सामुदायिक संस्था (Community)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सम्बन्धित वडा नं. *</label>
                    <select
                      className="dt-select"
                      value={newOrgForm.wardNo}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, wardNo: Number(e.target.value) })}
                    >
                      {getTenantWardNumbers().map((w) => (
                        <option key={w} value={w}>वडा नं. {w}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>कार्यालय ठेगाना *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="टोल / गाउँ"
                      value={newOrgForm.address}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, address: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>अध्यक्ष / नेतृत्वकर्ताको नाम *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="पूरा नाम"
                      value={newOrgForm.executiveHead}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, executiveHead: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सम्पर्क फोन / मोबाइल *</label>
                    <input
                      type="tel"
                      className="dt-input"
                      required
                      placeholder="९८XXXXXXXX"
                      value={newOrgForm.phone}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, phone: e.target.value })}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button type="submit" className="dt-btn dt-btn-primary">
                      <span>अर्को चरण (Step 2)</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>दर्ता नम्बर *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="दर्ता नं."
                      value={newOrgForm.registrationNo}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, registrationNo: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>दर्ता मिति (B.S.) *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="२०७५/०४/१२"
                      value={newOrgForm.registrationDate}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, registrationDate: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>दर्ता निकाय *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="जि.प्र.का. / समाज कल्याण / गाउँपालिका"
                      value={newOrgForm.registrationNikaya}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, registrationNikaya: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>प्यान (PAN) नम्बर *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="९ अङ्कको प्यान"
                      value={newOrgForm.panNo}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, panNo: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>इमेल ठेगाना</label>
                    <input
                      type="email"
                      className="dt-input"
                      placeholder="org@gmail.com"
                      value={newOrgForm.email}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, email: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>मुख्य कार्यक्षेत्र *</label>
                    <input
                      type="text"
                      className="dt-input"
                      required
                      placeholder="शिक्षा, स्वास्थ्य, वातावरण आदि"
                      value={newOrgForm.sector}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, sector: e.target.value })}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>संस्थाको उद्देश्यहरू *</label>
                    <textarea
                      className="dt-input"
                      rows={3}
                      required
                      placeholder="संस्थाका प्रमुख उद्देश्य तथा लक्षित वर्ग..."
                      value={newOrgForm.objectives}
                      onChange={(e) => setNewOrgForm({ ...newOrgForm, objectives: e.target.value })}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
                    <button type="button" onClick={() => setAddOrgStep(1)} className="dt-btn dt-btn-outline">
                      <span>अघिल्लो चरण</span>
                    </button>
                    <button type="submit" className="dt-btn dt-btn-primary">
                      <CheckCircle2 size={16} />
                      <span>संस्था दर्ता सुरक्षित गर्नुहोस्</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          NEW RENEWAL MODAL
      ───────────────────────────────────────────────────────────── */}
      {showAddRenewalModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div className="dt-card" style={{ width: '100%', maxWidth: '520px', padding: '1.5rem', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>वार्षिक संस्था नवीकरण दर्ता</h3>
              <button onClick={() => setShowAddRenewalModal(false)} className="dt-btn dt-btn-outline" style={{ padding: '0.35rem', borderRadius: '50%' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateRenewal} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सम्बन्धित संस्था छनोट *</label>
                <select
                  className="dt-select"
                  required
                  value={newRenewalForm.orgId}
                  onChange={(e) => setNewRenewalForm({ ...newRenewalForm, orgId: e.target.value })}
                >
                  <option value="">-- संस्था चयन गर्नुहोस् --</option>
                  {safeOrganizations.map((o) => (
                    <option key={o.id} value={o.id}>{o.name} (वडा {o.wardNo})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>नवीकरण आर्थिक वर्ष *</label>
                <input
                  type="text"
                  className="dt-input"
                  required
                  value={newRenewalForm.fiscalYear}
                  onChange={(e) => setNewRenewalForm({ ...newRenewalForm, fiscalYear: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>नवीकरण मिति (B.S.) *</label>
                <input
                  type="text"
                  className="dt-input"
                  required
                  value={newRenewalForm.renewalDate}
                  onChange={(e) => setNewRenewalForm({ ...newRenewalForm, renewalDate: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>राजस्व दस्तुर (रु.) *</label>
                <input
                  type="number"
                  className="dt-input"
                  required
                  value={newRenewalForm.fee}
                  onChange={(e) => setNewRenewalForm({ ...newRenewalForm, fee: Number(e.target.value) })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>रसिद नम्बर</label>
                <input
                  type="text"
                  className="dt-input"
                  value={newRenewalForm.receiptNo}
                  onChange={(e) => setNewRenewalForm({ ...newRenewalForm, receiptNo: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" onClick={() => setShowAddRenewalModal(false)} className="dt-btn dt-btn-outline">
                  रद्द
                </button>
                <button type="submit" className="dt-btn dt-btn-primary">
                  नवीकरण सुरक्षित गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          NEW AGREEMENT MODAL
      ───────────────────────────────────────────────────────────── */}
      {showAddAgreementModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div className="dt-card" style={{ width: '100%', maxWidth: '620px', padding: '1.5rem', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>गाउँपालिका र संस्थाबीच द्विपक्षीय सम्झौता (MoU) दर्ता</h3>
              <button onClick={() => setShowAddAgreementModal(false)} className="dt-btn dt-btn-outline" style={{ padding: '0.35rem', borderRadius: '50%' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateAgreement} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>साझेदार संस्था छनोट *</label>
                <select
                  className="dt-select"
                  required
                  value={newAgreementForm.orgId}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, orgId: e.target.value })}
                >
                  <option value="">-- संस्था चयन गर्नुहोस् --</option>
                  {safeOrganizations.map((o) => (
                    <option key={o.id} value={o.id}>{o.name} (वडा {o.wardNo})</option>
                  ))}
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सम्झौताको विषय (Project Title) *</label>
                <input
                  type="text"
                  className="dt-input"
                  required
                  placeholder="उदा: पदमार्ग जैविक फोहोर व्यवस्थापन आयोजना"
                  value={newAgreementForm.subject}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, subject: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>कुल लागत / बजेट (रु.) *</label>
                <input
                  type="number"
                  className="dt-input"
                  required
                  value={newAgreementForm.totalBudget}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, totalBudget: Number(e.target.value) })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>गाउँपालिका साझेदारी बजेट (रु.) *</label>
                <input
                  type="number"
                  className="dt-input"
                  required
                  value={newAgreementForm.palikaBudget}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, palikaBudget: Number(e.target.value) })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सम्बन्धित शाखा / निकाय *</label>
                <input
                  type="text"
                  className="dt-input"
                  required
                  value={newAgreementForm.donorAgency}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, donorAgency: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सम्झौता मिति (B.S.) *</label>
                <input
                  type="text"
                  className="dt-input"
                  required
                  value={newAgreementForm.agreementDate}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, agreementDate: e.target.value })}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>सर्त तथा कार्यक्षेत्र</label>
                <textarea
                  className="dt-input"
                  rows={2}
                  placeholder="सम्झौताका मुख्य बुँदाहरू..."
                  value={newAgreementForm.terms}
                  onChange={(e) => setNewAgreementForm({ ...newAgreementForm, terms: e.target.value })}
                />
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowAddAgreementModal(false)} className="dt-btn dt-btn-outline">
                  रद्द
                </button>
                <button type="submit" className="dt-btn dt-btn-primary">
                  सम्झौता दर्ता गर्नुहोस्
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  );
};

export default OrganizationsModals;

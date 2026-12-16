import React from 'react';
import type {
  OrgRenewal,
  CommitteeMember,
  OrgAgreement,
  OrgProgram,
  OrgAudit,
} from '../../../types/organization';

export type SecondaryOrgTab = 'renewals' | 'members' | 'agreements' | 'programs' | 'audits';

interface OrganizationsSecondaryTabsProps {
  activeTab: SecondaryOrgTab;
  allRenewals: Array<OrgRenewal & { orgName: string; orgId: string; wardNo?: number }>;
  allMembers: Array<CommitteeMember & { orgName: string; orgId: string }>;
  allAgreements: Array<OrgAgreement & { orgName: string; orgId: string; wardNo?: number }>;
  allPrograms: Array<OrgProgram & { orgName: string; orgId: string }>;
  allAudits: Array<OrgAudit & { orgName: string; orgId: string }>;
}

export const OrganizationsSecondaryTabs: React.FC<OrganizationsSecondaryTabsProps> = ({
  activeTab,
  allRenewals,
  allMembers,
  allAgreements,
  allPrograms,
  allAudits,
}) => {
  return (
    <>
      {activeTab === 'renewals' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr>
                <th>संस्थाको नाम</th>
                <th>आर्थिक वर्ष</th>
                <th>नवीकरण मिति (B.S.)</th>
                <th>राजस्व दस्तुर (रु.)</th>
                <th>रसिद नम्बर</th>
                <th>नवीकृत म्याद</th>
                <th>कैफियत / स्थिति</th>
              </tr>
            </thead>
            <tbody>
              {allRenewals.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    कुनै पनि नवीकरण रेकर्ड फेला परेन।
                  </td>
                </tr>
              ) : (
                allRenewals.map((r, i) => (
                  <tr key={r.id || i}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{r.orgName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>वडा नं. {r.wardNo || '-'}</div>
                    </td>
                    <td>
                      <span className="dt-badge dt-badge-info" style={{ fontWeight: 600 }}>{r.fiscalYear}</span>
                    </td>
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

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: COMMITTEE MEMBERS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'members' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr>
                <th>सम्बन्धित संस्था</th>
                <th>पद (Designation)</th>
                <th>पदाधिकारीको नाम</th>
                <th>सम्पर्क फोन</th>
                <th>ठेगाना</th>
                <th>कार्यकाल समाप्त</th>
              </tr>
            </thead>
            <tbody>
              {allMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    कुनै पनि पदाधिकारी फेला परेन।
                  </td>
                </tr>
              ) : (
                allMembers.map((m, i) => (
                  <tr key={m.id || i}>
                    <td style={{ fontWeight: 600 }}>{m.orgName}</td>
                    <td>
                      <span className="dt-badge dt-badge-info" style={{ fontWeight: 700 }}>
                        {m.designation}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{m.name}</td>
                    <td>
                      {m.phone ? (
                        <a href={`tel:${m.phone}`} style={{ textDecoration: 'none', color: 'var(--primary)', fontSize: '0.85rem' }}>
                          {m.phone}
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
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

      {/* ─────────────────────────────────────────────────────────────
          TAB 4: AGREEMENTS (MoU)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'agreements' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr>
                <th>सम्झौताको विषय</th>
                <th>साझेदार संस्था</th>
                <th>आ.व.</th>
                <th>कुल बजेट (रु.)</th>
                <th>पालिका बजेट</th>
                <th>संस्था बजेट</th>
                <th>सम्बन्धित शाखा</th>
                <th>अवधि</th>
                <th>स्थिति</th>
              </tr>
            </thead>
            <tbody>
              {allAgreements.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    कुनै पनि साझेदारी सम्झौता फेला परेन।
                  </td>
                </tr>
              ) : (
                allAgreements.map((a, i) => (
                  <tr key={a.id || i}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{a.subject}</div>
                      {a.terms && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{a.terms}</div>}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{a.orgName}</td>
                    <td>
                      <span className="dt-badge dt-badge-info">{a.fiscalYear}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>रु. {(a.totalBudget || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>रु. {(a.palikaBudget || 0).toLocaleString('en-IN')}</td>
                    <td style={{ color: 'var(--text-muted)' }}>रु. {(a.orgBudget || 0).toLocaleString('en-IN')}</td>
                    <td style={{ fontSize: '0.8rem' }}>{a.donorAgency || 'गाउँपालिका'}</td>
                    <td style={{ fontSize: '0.78rem' }}>{a.agreementDate} देखि {a.endDate || '-'}</td>
                    <td>
                      <span className={`dt-badge ${a.status === 'completed' ? 'dt-badge-warning' : 'dt-badge-success'}`}>
                        {a.status === 'completed' ? 'सम्पन्न' : 'चालु'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
</div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 5: PROGRAMS & BUDGET
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'programs' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr>
                <th>कार्यक्रमको नाम</th>
                <th>सञ्चालक संस्था</th>
                <th>कार्यक्षेत्र (Sector)</th>
                <th>आ.व.</th>
                <th>स्वीकृत बजेट</th>
                <th>खर्च बजेट</th>
                <th>लाभान्वित जनसंख्या</th>
                <th>प्रगति स्थिति</th>
              </tr>
            </thead>
            <tbody>
              {allPrograms.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    कुनै कार्यक्रम फेला परेन।
                  </td>
                </tr>
              ) : (
                allPrograms.map((p, i) => (
                  <tr key={p.id || i}>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>{p.title}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{p.orgName}</td>
                    <td>
                      <span className="dt-badge dt-badge-info">{p.sector || '-'}</span>
                    </td>
                    <td>{p.fiscalYear}</td>
                    <td style={{ fontWeight: 700 }}>रु. {(p.budget || 0).toLocaleString('en-IN')}</td>
                    <td style={{ color: 'var(--text-muted)' }}>रु. {(p.spentBudget || 0).toLocaleString('en-IN')}</td>
                    <td>
                      <span className="dt-badge dt-badge-success">{p.beneficiariesCount || 0} जना</span>
                    </td>
                    <td>
                      <span className={`dt-badge ${p.status === 'completed' ? 'dt-badge-success' : 'dt-badge-warning'}`}>
                        {p.status === 'completed' ? 'सम्पन्न' : 'सञ्चालित'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
</div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 6: AUDITS & AGM
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'audits' && (
        <div className="dt-table-wrapper">
          <div className="dt-responsive-table-wrapper">
<table className="dt-table">
            <thead>
              <tr>
                <th>संस्थाको नाम</th>
                <th>आर्थिक वर्ष</th>
                <th>साधारण सभा मिति</th>
                <th>लेखापरीक्षक (Auditor)</th>
                <th>पेश मिति</th>
                <th>करचुक्ता स्थिति</th>
                <th>कैफियत</th>
              </tr>
            </thead>
            <tbody>
              {allAudits.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    कुनै अडिट रेकर्ड फेला परेन।
                  </td>
                </tr>
              ) : (
                allAudits.map((au, i) => (
                  <tr key={au.id || i}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{au.orgName}</td>
                    <td>
                      <span className="dt-badge dt-badge-info">{au.fiscalYear}</span>
                    </td>
                    <td>{au.agmDate || '-'}</td>
                    <td style={{ fontWeight: 600 }}>{au.auditorName || '-'}</td>
                    <td>{au.submissionDate || '-'}</td>
                    <td>
                      <span className="dt-badge dt-badge-success">नियमित करचुक्ता</span>
                    </td>
                    <td>
                      <small style={{ color: 'var(--text-muted)' }}>{au.remarks || '-'}</small>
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

export default OrganizationsSecondaryTabs;

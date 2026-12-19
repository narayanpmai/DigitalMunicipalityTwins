import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { sectoralApi } from '../../../api/sectoral';
import {
  actionPlansApi,
  type ProactiveDisclosureItem,
  type PublicProactiveDisclosuresResponse,
} from '../../../api/actionPlans';
import { useTenant } from '../../../context/TenantContext';
import { useFiscalYear } from '../../../context/FiscalYearContext';
import { useLetterheadConfig } from '../../../components/common/CentralLetterhead';
import {
  ShieldCheck,
  CheckCircle2,
  FileText,
  Users,
  Clock,
  TrendingUp,
  Printer,
  Phone,
  Mail,
  UserCheck,
  Building2,
  Eye,
  BookOpen,
} from 'lucide-react';
import type { TransparencyOverview } from '../../../types/open-data';
import {
  NEPAL_QUARTERS,
  formatNprNepali,
  printProactiveDisclosurePdf,
  toNepaliDigits,
} from '../../action-plans/proactiveDisclosurePrint';

const DEFAULT_RTI_20_TITLES = [
  'निकायको स्वरूप र प्रकृति',
  'काम, कर्तव्य र अधिकार',
  'कर्मचारी संख्या र कार्य विवरण',
  'प्रदान गरिने सेवाको प्रकार',
  'सेवा प्रदान गर्ने शाखा र जिम्मेवार अधिकारी',
  'सेवा प्राप्त गर्न लाग्ने दस्तुर र अवधि',
  'निर्णय गर्ने प्रक्रिया र अधिकारी',
  'निर्णय उपर उजुरी सुन्ने अधिकारी',
  'सम्पादित कामको विवरण',
  'सूचना अधिकारी र प्रमुखको नाम र पद',
  'ऐन, नियम, विनियम वा निर्देशिकाको सूची',
  'आम्दानी, खर्च तथा आर्थिक कारोबारको अद्यावधिक विवरण',
  'विकास आयोजना तथा कार्यक्रम प्रगति विवरण',
  'सार्वजनिक खरिद, बोलपत्र तथा ठेक्का सम्झौता विवरण',
  'प्रत्यक्ष सेवाग्राही तथा लाभग्राही विवरण',
  'नागरिक बडापत्र तथा गुनासो व्यवस्थापन स्थिति',
  'अघिल्लो अवधिमा माग गरिएका र प्रवाह गरिएका सूचनाको विवरण',
  'सार्वजनिक सूचना, परिपत्र तथा अभिलेख सूची',
  'कार्यपालिका तथा शाखागत प्रमुख निर्णयहरू',
  'अन्य सार्वजनिक महत्वका विवरण र खुला तथ्याङ्क',
];

export const PublicTransparencyView: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();

  const [selectedFy, setSelectedFy] = useState<string>('');
  const [selectedQuarter, setSelectedQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>('Q1');

  const { data: overview } = useQuery<TransparencyOverview>({
    queryKey: ['transparency-overview', tenantId],
    queryFn: () => sectoralApi.getTransparencyOverview() as Promise<TransparencyOverview>,
  });

  const { data: disclosuresRes, isLoading: isDisclosuresLoading } =
    useQuery<PublicProactiveDisclosuresResponse>({
      queryKey: ['public-proactive-disclosures', tenantId, selectedFy],
      queryFn: () =>
        actionPlansApi.listPublicProactiveDisclosures(
          selectedFy ? { fiscalYear: selectedFy } : undefined
        ),
    });

  const publishedItems = disclosuresRes?.items || [];

  // Auto-select latest published quarter whenever list loads
  useEffect(() => {
    if (publishedItems.length > 0) {
      const hasCurrent = publishedItems.some((it) => it.quarter === selectedQuarter);
      if (!hasCurrent) {
        setSelectedQuarter(publishedItems[publishedItems.length - 1].quarter);
      }
    }
  }, [publishedItems.length, disclosuresRes?.fiscalYear]);

  const activeDisclosure: ProactiveDisclosureItem | undefined = publishedItems.find(
    (d) => d.quarter === selectedQuarter
  );

  const palikaName =
    settings?.palika_name ||
    settings?.office_name ||
    disclosuresRes?.municipality?.nameNp ||
    overview?.palika_name ||
    'स्थानीय तह';
  const palikaProvince = settings?.province || disclosuresRes?.municipality?.province || '';
  const palikaAddress =
    settings?.address || disclosuresRes?.municipality?.address || `${palikaName} कार्यपालिकाको कार्यालय`;
  const logoUrl = settings?.logo_url;
  const lhConfig = useLetterheadConfig({
    palikaName,
    address: palikaAddress,
    logoUrl,
  });
  const displayFy =
    selectedFy ||
    disclosuresRes?.fiscalYear ||
    overview?.fiscal_year ||
    activeFiscalYear ||
    currentFiscalYear?.name ||
    '';

  const wardCount =
    disclosuresRes?.municipality?.totalWards || Number(settings?.total_wards || 0);
  const wardCountNp = wardCount > 0 ? toNepaliDigits(wardCount) : 'सबै';

  const infoOfficerName =
    activeDisclosure?.informationOfficerName ||
    disclosuresRes?.municipality?.informationOfficerName ||
    'सूचना अधिकारी';
  const infoOfficerDesig =
    activeDisclosure?.informationOfficerDesignation ||
    disclosuresRes?.municipality?.informationOfficerDesignation ||
    'अधिकृत / सूचना अधिकारी';
  const infoOfficerPhone =
    activeDisclosure?.informationOfficerPhone ||
    settings?.phone ||
    disclosuresRes?.municipality?.phone ||
    '-';
  const infoOfficerEmail =
    activeDisclosure?.informationOfficerEmail ||
    settings?.email ||
    disclosuresRes?.municipality?.email ||
    '-';

  const rti20Items =
    activeDisclosure && activeDisclosure.disclosureItems?.length > 0
      ? activeDisclosure.disclosureItems
      : DEFAULT_RTI_20_TITLES.map((title, idx) => ({
          no: idx + 1,
          title,
          summary: '',
          status: publishedItems.length > 0 ? 'प्रकाशित' : 'प्रकाशन तयारीमा',
        }));

  const availableFys = disclosuresRes?.availableFiscalYears || (displayFy ? [displayFy] : []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Transparency Score Hero Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          borderRadius: '16px',
          padding: '1.75rem 2rem',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem',
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
        }}
      >
        <div style={{ maxWidth: '680px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '20px',
              backgroundColor: 'rgba(56, 189, 248, 0.2)',
              color: '#38bdf8',
              fontSize: '0.8rem',
              fontWeight: 800,
              marginBottom: '0.75rem',
            }}
          >
            <ShieldCheck size={16} />
            <span>सूचनाको हकसम्बन्धी ऐन, २०६४ (दफा ५) • त्रैमासिक स्वतः प्रकाशन तथा सुशासन सूचकाङ्क</span>
          </div>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 900, margin: '0 0 0.5rem 0', color: '#ffffff' }}>
            {palikaName} — पारदर्शिता र स्वतः प्रकाशन पोर्टल
          </h2>
          <p style={{ color: '#cbd5e1', fontSize: '0.88rem', margin: 0, lineHeight: 1.6 }}>
            नेपालको सूचनाको हकसम्बन्धी ऐन, २०६४ (दफा ५) बमोजिम नागरिकले नमागे पनि प्रत्येक ३ महिनामा (त्रैमासिक रूपमा)
            अद्यावधिक गरी सार्वजनिक गर्नुपर्ने सबै शाखाहरूको काम, कारबाही, बजेट, योजना, खरिद र सेवा प्रवाहको विवरण यहाँ सार्वजनिक गरिएको छ।
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '16px',
            padding: '1.15rem 1.8rem',
            textAlign: 'center',
            minWidth: '190px',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#38bdf8', fontWeight: 800 }}>समग्र पारदर्शिता अङ्क</div>
          <div style={{ fontSize: '2.6rem', fontWeight: 900, color: '#4ade80', margin: '0.15rem 0' }}>
            {toNepaliDigits(overview?.transparency_score ?? 88.5)}
            <span style={{ fontSize: '1rem', color: '#94a3b8' }}>/१००</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#cbd5e1', fontWeight: 600 }}>
            आ.व. {displayFy} • {toNepaliDigits(publishedItems.length)}/४ त्रैमासिक प्रकाशित
          </div>
        </div>
      </div>

      {/* LIVE 4-QUARTER PROACTIVE DISCLOSURE HUB (Q1-Q4) */}
      <div className="dt-card" style={{ padding: '1.35rem', borderRadius: '14px', borderTop: '4px solid #0284c7' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <BookOpen size={20} color="#0284c7" />
              त्रैमासिक स्वतः प्रकाशन (Proactive Disclosure — आ.व. अनुसार ४ त्रैमासिक)
            </h3>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#475569' }}>
              कुनै पनि त्रैमासिक अवधिमा क्लिक गरी शाखागत प्रगति, बजेट खर्च र २० बुँदे स्वतः प्रकाशन हेर्नुहोस् वा आधिकारिक PDF प्रिन्ट गर्नुहोस्।
            </p>
          </div>
          {availableFys.length > 0 && (
            <select
              value={displayFy}
              onChange={(e) => setSelectedFy(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: '8px',
                border: '1.5px solid #0284c7',
                backgroundColor: '#f0f9ff',
                color: '#0369a1',
                fontWeight: 800,
                fontSize: '0.82rem',
              }}
            >
              {availableFys.map((fy) => (
                <option key={fy} value={fy}>
                  आ.व. {fy}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* 4 Fiscal Year Quarters Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '0.75rem', marginBottom: '1.15rem' }}>
          {NEPAL_QUARTERS.map((q) => {
            const pub = publishedItems.find((d) => d.quarter === q.code);
            const active = selectedQuarter === q.code;
            return (
              <button
                key={q.code}
                type="button"
                onClick={() => setSelectedQuarter(q.code)}
                style={{
                  textAlign: 'left',
                  padding: '0.85rem 1rem',
                  borderRadius: '11px',
                  border: active ? '2px solid #0284c7' : '1px solid #e2e8f0',
                  backgroundColor: active ? '#f0f9ff' : pub ? '#ffffff' : '#f8fafc',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>{q.titleNp}</span>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: pub ? '#dcfce7' : '#e2e8f0',
                      color: pub ? '#166534' : '#475569',
                    }}
                  >
                    {pub ? '✓ प्रकाशित' : 'प्रकाशन बाँकी'}
                  </span>
                </div>
                <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>{q.monthsNp}</div>
                {pub && (
                  <div style={{ fontSize: '0.7rem', color: '#0369a1', fontWeight: 700, display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                    <span>{toNepaliDigits(pub.branchReports?.length || 0)} शाखा संलग्न</span>
                    <span>{pub.publishedDateBs ? `मिति: ${pub.publishedDateBs}` : ''}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Published Disclosure Detail */}
        {isDisclosuresLoading ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>स्वतः प्रकाशन विवरण लोड हुँदैछ...</div>
        ) : activeDisclosure ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ maxWidth: '760px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0284c7' }}>
                  {activeDisclosure.periodLabelNp} • आ.व. {activeDisclosure.fiscalYear}
                  {activeDisclosure.publishedDateBs ? ` • प्रकाशित मिति: ${activeDisclosure.publishedDateBs}` : ''}
                </div>
                <h4 style={{ margin: '0.2rem 0 0.4rem', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
                  {activeDisclosure.title}
                </h4>
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#334155', lineHeight: 1.6 }}>
                  {activeDisclosure.executiveSummary}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Eye size={14} /> {toNepaliDigits(activeDisclosure.viewCount || 0)} पटक हेरिएको
                </span>
                <button
                  type="button"
                  onClick={() =>
                    printProactiveDisclosurePdf(activeDisclosure, {
                      palikaName: lhConfig.palikaName,
                      palikaNameEn: lhConfig.palikaNameEn,
                      localGovType: lhConfig.localGovType,
                      officeTitle: lhConfig.officeTitle,
                      location: lhConfig.location,
                      palikaProvince,
                      provinceCountry: lhConfig.provinceCountry,
                      palikaAddress: palikaAddress || lhConfig.address,
                      establishedYear: lhConfig.establishedYear,
                      slogan: lhConfig.slogan,
                      website: lhConfig.website,
                      email: lhConfig.email,
                      phone: lhConfig.phone,
                      logoUrl: logoUrl || lhConfig.logoUrl,
                      emblemUrl: lhConfig.emblemUrl,
                      primaryColor: lhConfig.primaryColor,
                    })
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.52rem 0.95rem',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  <Printer size={15} /> आधिकारिक PDF / प्रिन्ट
                </button>
              </div>
            </div>

            {/* Financial & Service Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.65rem' }}>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.7rem 0.85rem' }}>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>प्रतिवेदन संलग्न शाखा</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f4c81' }}>
                  {toNepaliDigits(activeDisclosure.financialSummary?.reportingBranchesCount || activeDisclosure.branchReports?.length || 0)} / {toNepaliDigits(activeDisclosure.financialSummary?.totalBranchesCount || activeDisclosure.serviceGovernance?.totalBranches || 0)} शाखा
                </div>
              </div>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.7rem 0.85rem' }}>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>त्रैमासिक खर्च</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#059669' }}>
                  {formatNprNepali(activeDisclosure.financialSummary?.quarterlyExpenditureNpr || 0)}
                </div>
              </div>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.7rem 0.85rem' }}>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>औसत भौतिक प्रगति</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0284c7' }}>
                  {toNepaliDigits(activeDisclosure.financialSummary?.avgPhysicalProgressPercent || 0)}%
                </div>
              </div>
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.7rem 0.85rem' }}>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>प्रत्यक्ष लाभग्राही</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#7c3aed' }}>
                  {toNepaliDigits(activeDisclosure.financialSummary?.totalBeneficiaries || 0)} जना
                </div>
              </div>
            </div>

            {/* Branch-wise Quarterly Progress Table */}
            {activeDisclosure.branchReports && activeDisclosure.branchReports.length > 0 && (
              <div>
                <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Building2 size={16} color="#0284c7" /> शाखागत त्रैमासिक काम, कारबाही तथा सेवा प्रवाह विवरण
                </h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#0f4c81', color: '#ffffff', textAlign: 'left' }}>
                        <th style={{ padding: '0.55rem' }}>शाखा</th>
                        <th style={{ padding: '0.55rem' }}>सम्पादित मुख्य काम, सेवा र खरिद</th>
                        <th style={{ padding: '0.55rem', textAlign: 'center' }}>लाभग्राही</th>
                        <th style={{ padding: '0.55rem', textAlign: 'right' }}>यथार्थ खर्च</th>
                        <th style={{ padding: '0.55rem', textAlign: 'center' }}>भौतिक %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeDisclosure.branchReports.map((b, i) => (
                        <tr key={`${b.branchName}-${i}`} style={{ borderBottom: '1px solid #e2e8f0', verticalAlign: 'top' }}>
                          <td style={{ padding: '0.55rem', fontWeight: 700, color: '#0f172a', minWidth: '160px' }}>
                            {b.branchName}
                            {b.branchHeadName && (
                              <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>
                                {b.branchHeadName}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.55rem', color: '#334155', lineHeight: 1.5 }}>
                            <div>{b.majorActivitiesSummary || '—'}</div>
                            {b.servicesDeliveredSummary && (
                              <div style={{ fontSize: '0.73rem', color: '#475569', marginTop: '3px' }}>
                                <strong>सेवा प्रवाह:</strong> {b.servicesDeliveredSummary}
                              </div>
                            )}
                            {b.procurementContractsSummary && (
                              <div style={{ fontSize: '0.73rem', color: '#475569', marginTop: '2px' }}>
                                <strong>खरिद/सम्झौता:</strong> {b.procurementContractsSummary}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.55rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            {toNepaliDigits(b.beneficiariesCount || 0)}
                          </td>
                          <td style={{ padding: '0.55rem', textAlign: 'right', fontWeight: 700, color: '#059669', whiteSpace: 'nowrap' }}>
                            {formatNprNepali(b.expenditureNpr || 0)}
                          </td>
                          <td style={{ padding: '0.55rem', textAlign: 'center', fontWeight: 800, color: '#0284c7' }}>
                            {toNepaliDigits(b.physicalProgressPercent || 0)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ padding: '1.5rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '10px', color: '#475569', fontSize: '0.84rem' }}>
            <strong>{NEPAL_QUARTERS.find((q) => q.code === selectedQuarter)?.labelNp}</strong> (आ.व. {displayFy}) को
            त्रैमासिक स्वतः प्रकाशन हाल प्रकाशनको प्रक्रियामा छ। अन्य प्रकाशित त्रैमासिक छान्नुहोस् वा तलको २० बुँदे पारदर्शिता विवरण हेर्नुहोस्।
          </div>
        )}
      </div>

      {/* 4 Governance Pillars Grid (Dynamic from Overview API) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.1rem' }}>
        <div className="dt-card" style={{ padding: '1.15rem', borderRadius: '12px', borderLeft: '4px solid #0284c7' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0284c7', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
            <FileText size={17} />
            <span>सूचनाको हक स्वतः प्रकाशन</span>
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.2rem' }}>
            २० बुँदे त्रैमासिक प्रकाशन
          </div>
          <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 0.65rem 0' }}>
            {overview?.pillars?.proactive_rti_disclosure?.sections_covered ||
              'प्रत्येक ३/३ महिनामा ऐनको दफा ५ बमोजिम २० प्रकारका अनिवार्य सार्वजनिक सूचनाहरू।'}
          </p>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={14} />
            <span>
              {activeDisclosure?.publishedDateBs
                ? `पछिल्लो प्रकाशन: ${activeDisclosure.publishedDateBs}`
                : `आ.व. ${displayFy}`}
            </span>
          </div>
        </div>

        <div className="dt-card" style={{ padding: '1.15rem', borderRadius: '12px', borderLeft: '4px solid #16a34a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#16a34a', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
            <Users size={17} />
            <span>सार्वजनिक सुनुवाइ तथा परीक्षण</span>
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.2rem' }}>
            {overview?.pillars?.public_hearing_audit?.social_audit_completed || `${wardCountNp} वटै वडामा सामाजिक परीक्षण`}
          </div>
          <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 0.65rem 0' }}>
            नागरिक तथा सरोकारवालाहरूको प्रत्यक्ष सहभागितामा सार्वजनिक सुनुवाइ तथा सामाजिक परीक्षण।
          </p>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={14} />
            <span>खुला तथ्याङ्क पोर्टलमा उपलब्ध</span>
          </div>
        </div>

        <div className="dt-card" style={{ padding: '1.15rem', borderRadius: '12px', borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#8b5cf6', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
            <Clock size={17} />
            <span>नागरिक बडापत्र सेवा मानक</span>
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.2rem' }}>
            {toNepaliDigits(overview?.pillars?.citizen_charter?.total_services || activeDisclosure?.serviceGovernance?.citizenCharterServices || 0)} प्रकारका नागरिक सेवा
          </div>
          <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 0.65rem 0' }}>
            {overview?.pillars?.citizen_charter?.average_delivery_time || 'डिजिटल नागरिक बडापत्र अनुसार तोकिएको समयसीमाभित्र सेवा प्रवाह।'}
          </p>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={14} />
            <span>डिजिटल सेवा तथा सिफारिस</span>
          </div>
        </div>

        <div className="dt-card" style={{ padding: '1.15rem', borderRadius: '12px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f59e0b', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
            <TrendingUp size={17} />
            <span>वित्तीय सुशासन र पारदर्शिता</span>
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.2rem' }}>
            {overview?.pillars?.financial_transparency?.budget_publication_status || 'बजेट तथा खर्च सार्वजनिक'}
          </div>
          <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 0.65rem 0' }}>
            वार्षिक बजेट, त्रैमासिक खर्च र सार्वजनिक खरिद (e-GP) विवरण नियमित रूपमा अद्यावधिक।
          </p>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={14} />
            <span>त्रैमासिक प्रतिवेदन सार्वजनिक</span>
          </div>
        </div>
      </div>

      {/* RTI 20-Point Proactive Disclosure Table & Information Officer */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        <div className="dt-card" style={{ padding: '1.25rem', borderRadius: '12px', gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              सूचनाको हक ऐन, २०६४ (दफा ५) बमोजिम २० बुँदे स्वतः प्रकाशन विवरण
              {activeDisclosure ? ` — ${activeDisclosure.periodLabelNp}` : ''}
            </h3>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', backgroundColor: '#dcfce7', padding: '0.25rem 0.65rem', borderRadius: '12px' }}>
              {toNepaliDigits(rti20Items.length)}/२० बुँदा
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.65rem' }}>
            {rti20Items.map((item) => (
              <div
                key={item.no}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                  padding: '0.65rem 0.8rem',
                  borderRadius: '9px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ color: '#0284c7', fontWeight: 800 }}>{toNepaliDigits(item.no)}.</span>
                    <span style={{ color: '#0f172a', fontWeight: 700 }}>{item.title}</span>
                  </div>
                  <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                    <CheckCircle2 size={12} />
                    <span>{item.status || 'प्रकाशित'}</span>
                  </span>
                </div>
                {item.summary && (
                  <div style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.45, paddingLeft: '1rem' }}>
                    {item.summary}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RTI Officer Info Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            className="dt-card"
            style={{
              padding: '1.25rem',
              borderRadius: '12px',
              backgroundColor: '#f0f9ff',
              border: '1px solid #bae6fd',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0284c7', fontWeight: 800, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
              <UserCheck size={18} />
              <span>सूचना अधिकारी (Information Officer)</span>
            </div>

            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.2rem' }}>
              {infoOfficerName}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: 600, marginBottom: '0.85rem' }}>
              {infoOfficerDesig}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.8rem', color: '#334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={14} color="#0284c7" />
                <span>फोन: {infoOfficerPhone}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Mail size={14} color="#0284c7" />
                <span>इमेल: {infoOfficerEmail}</span>
              </div>
            </div>

            <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #bae6fd', fontSize: '0.75rem', color: '#475569' }}>
              सूचनाको हकसम्बन्धी ऐन, २०६४ बमोजिम सूचना माग दर्ता भएको १५ दिनभित्र अनिवार्य रूपमा सूचना उपलब्ध गराइनेछ।
            </div>
          </div>

          <div
            className="dt-card"
            style={{
              padding: '1.25rem',
              borderRadius: '12px',
              backgroundColor: '#fdf4ff',
              border: '1px solid #f0abfc',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#a21caf', marginBottom: '0.35rem' }}>
              सार्वजनिक सुनुवाइ तथा नागरिक सहायता कक्ष
            </div>
            <p style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.5, margin: 0 }}>
              {palikaName} का {wardCountNp} वटै वडा कार्यालय तथा पालिका केन्द्रमा नागरिक सहायता कक्ष तथा सुझाव पेटिकाको व्यवस्था गरिएको छ।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

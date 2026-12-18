import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Printer,
  Share2,
  MapPin,
  Users,
  Home,
  Award,
  Globe,
  Filter,
  Scale,
  Building2,
  HeartPulse,
  GraduationCap,
} from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { reportsApi } from '../../api/reports';
import { getNepalTodayBs, toNepaliDigits } from '../../utils/nepaliCalendar';

export type ReportDurationType = '10_year' | '5_year' | '1_year' | 'best_practice';

const formatNprCompact = (amount: number): string => {
  const val = Number(amount || 0);
  if (val <= 0) return 'रु. ०';
  if (val >= 10000000) return `रु. ${toNepaliDigits((val / 10000000).toFixed(2))} करोड`;
  if (val >= 100000) return `रु. ${toNepaliDigits((val / 100000).toFixed(2))} लाख`;
  return `रु. ${toNepaliDigits(val.toLocaleString('en-IN'))}`;
};

export const OnePagerPublicReportPage: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const { settings: tenantSettings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear } = useFiscalYear();

  const palikaName = tenantSettings?.palika_name || tenantSettings?.office_name || 'स्थानीय तह';
  const logoUrl =
    tenantSettings?.logo_url ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/240px-Emblem_of_Nepal.svg.png';
  const province = tenantSettings?.province || '';
  const district = tenantSettings?.district || '';
  const address = tenantSettings?.address || `${palikaName} कार्यपालिकाको कार्यालय`;
  const phone = tenantSettings?.phone || '';
  const email = tenantSettings?.email || '';
  const website = tenantSettings?.website || '';
  const activeFy = activeFiscalYear || currentFiscalYear?.name || 'चालु आ.व.';

  const [reportDuration, setReportDuration] = useState<ReportDurationType>(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('type') as ReportDurationType;
    return ['10_year', '5_year', '1_year', 'best_practice'].includes(t) ? t : '5_year';
  });

  const { data: kpis } = useQuery({
    queryKey: ['onepager-kpis', tenantId],
    queryFn: () => reportsApi.getDashboardKpis(),
  });

  const { data: generated } = useQuery({
    queryKey: ['onepager-generate', tenantId, reportDuration, activeFy],
    queryFn: () =>
      reportsApi.generateReport({
        type: reportDuration,
        fiscalYear: reportDuration === '1_year' ? activeFy : undefined,
      }),
  });

  const handleDurationChange = (type: ReportDurationType) => {
    setReportDuration(type);
    const url = new URL(window.location.href);
    url.searchParams.set('type', type);
    window.history.replaceState({}, '', url.toString());
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const titleLabel =
    generated?.metadata?.title ||
    (reportDuration === '5_year'
      ? '५ वर्षे जनप्रतिनिधि आवधिक प्रगति पुस्तिका'
      : reportDuration === '1_year'
        ? 'वार्षिक प्रगति तथा कार्यसम्पादन प्रतिवेदन'
        : reportDuration === 'best_practice'
          ? 'असल अभ्यास तथा गौरवका कार्यहरू'
          : '१० वर्षे दीर्घकालीन विकास परिदृश्य');

  return (
    <div
      style={{
        backgroundColor: '#E2E8F0',
        minHeight: '100vh',
        padding: '1.25rem 1rem 3rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        fontFamily: '"Noto Sans Devanagari", Inter, sans-serif',
      }}
    >
      {/* Top Toolbar */}
      <div
        className="no-print"
        style={{
          width: '100%',
          maxWidth: '1120px',
          backgroundColor: '#0F4C81',
          color: '#FFFFFF',
          borderRadius: '12px',
          padding: '0.75rem 1.25rem',
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', backgroundColor: '#10B981', color: '#FFFFFF', padding: '0.18rem 0.6rem', borderRadius: '999px', fontWeight: 800 }}>
            सार्वजनिक खुला प्रतिवेदन (SSoT)
          </span>
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>
            {palikaName} — {titleLabel}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <a
            href="/"
            style={{
              padding: '0.42rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(255,255,255,0.14)',
              color: '#FFFFFF',
              fontSize: '0.78rem',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <Globe size={14} /> नागरिक पोर्टल
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            style={{
              padding: '0.42rem 0.85rem',
              borderRadius: '8px',
              border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(255,255,255,0.1)',
              color: '#FFFFFF',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <Share2 size={14} /> {copied ? 'लिङ्क कपी भयो!' : 'लिङ्क सेयर'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '0.42rem 1rem',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#E65100',
              color: '#FFFFFF',
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <Printer size={15} /> प्रिन्ट / PDF
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', backgroundColor: 'rgba(255,255,255,0.16)', padding: '0.2rem 0.5rem', borderRadius: '8px' }}>
            <Filter size={14} color="#FDE68A" />
            <select
              value={reportDuration}
              onChange={(e) => handleDurationChange(e.target.value as ReportDurationType)}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#0F4C81',
                fontWeight: 800,
                fontSize: '0.78rem',
                padding: '0.28rem 0.55rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="5_year">५ वर्षे आवधिक प्रतिवेदन</option>
              <option value="1_year">१ वर्षे वार्षिक प्रतिवेदन ({activeFy})</option>
              <option value="best_practice">असल अभ्यास संग्रह</option>
              <option value="10_year">१० वर्षे दीर्घकालीन परिदृश्य</option>
            </select>
          </div>
        </div>
      </div>

      {/* Poster Container */}
      <div
        id="one-pager-poster"
        style={{
          width: '100%',
          maxWidth: '1120px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: '0 10px 35px rgba(15, 23, 42, 0.16)',
          border: '2px solid #0F4C81',
          color: '#0F172A',
        }}
      >
        {/* Hero Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0A2540 0%, #0F4C81 60%, #1E3A8A 100%)',
            color: '#FFFFFF',
            padding: '1.35rem 1.75rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            borderBottom: '4px solid #F59E0B',
          }}
        >
          <img src={logoUrl} alt={palikaName} style={{ width: '78px', height: '78px', objectFit: 'contain' }} />
          <div style={{ textAlign: 'center', flex: 1 }}>
            <div style={{ fontSize: '0.82rem', color: '#FDE68A', fontWeight: 700 }}>
              {province}{district ? ` • ${district}` : ''} • स्थानीय सरकार सञ्चालन ऐन, २०७४
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, margin: '0.15rem 0', color: '#FFFFFF' }}>{palikaName}</h1>
            <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#BAE6FD' }}>{titleLabel}</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.78rem', color: '#E2E8F0', minWidth: '140px' }}>
            <div><strong>आ.व.:</strong> {toNepaliDigits(generated?.metadata?.fiscalYear || activeFy)}</div>
            <div><strong>मिति:</strong> {toNepaliDigits(getNepalTodayBs())}</div>
            <div><strong>वडा संख्या:</strong> {toNepaliDigits(kpis?.wardCount ?? 0)}</div>
          </div>
        </div>

        {/* Palika Foundational Identity Strip (Geography + Demographics + Survey) */}
        {generated?.foundationContext && (
          <div
            style={{
              padding: '0.85rem 1.4rem',
              backgroundColor: '#EFF6FF',
              borderBottom: '1px solid #BFDBFE',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '0.75rem',
              fontSize: '0.77rem',
            }}
          >
            <div>
              <strong style={{ color: '#0F4C81' }}>१. भौगोलिक परिचय: </strong>
              क्षेत्रफल {toNepaliDigits(generated.foundationContext.geography.areaSqKm)} व.कि.मि. •{' '}
              {toNepaliDigits(generated.foundationContext.geography.totalWards)} वडा • केन्द्र:{' '}
              {generated.foundationContext.geography.headquarters || palikaName}
            </div>
            <div>
              <strong style={{ color: '#1E3A8A' }}>२. जनसाङ्ख्यिक विवरण: </strong>
              जनसंख्या {toNepaliDigits(generated.foundationContext.demographics.totalPopulation.toLocaleString())} • घरधुरी{' '}
              {toNepaliDigits(generated.foundationContext.demographics.totalHouseholds.toLocaleString())}
              {generated.foundationContext.demographics.literacyRate > 0
                ? ` • साक्षरता ${toNepaliDigits(generated.foundationContext.demographics.literacyRate)}%`
                : ''}
            </div>
            {generated.foundationContext.survey.hasSurveyData && (
              <div>
                <strong style={{ color: '#065F46' }}>३. सम्पन्न सर्वेक्षण: </strong>
                {generated.foundationContext.survey.surveyedHouseholds > 0
                  ? `${toNepaliDigits(generated.foundationContext.survey.surveyedHouseholds.toLocaleString())} घरधुरी लगत (${toNepaliDigits(generated.foundationContext.survey.coveragePercent)}%) • GPS: ${toNepaliDigits(generated.foundationContext.survey.gpsMappedHouseholds.toLocaleString())}`
                  : generated.foundationContext.survey.landUseSurvey?.hasLandSurvey
                    ? `भू-उपयोग र ${toNepaliDigits((generated.foundationContext.survey.landUseSurvey.totalCadastreParcels || 0).toLocaleString())} कित्ता GIS सर्वेक्षण`
                    : `${toNepaliDigits(generated.foundationContext.survey.baselineIndicators?.length || 0)} आधारभूत सर्वेक्षण सूचक`}
              </div>
            )}
          </div>
        )}

        {/* 6 Live KPI Tiles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem', padding: '1.1rem 1.4rem', backgroundColor: '#F8FAFC', borderBottom: '1px solid #CBD5E1' }}>
          {[
            { icon: Users, label: 'कुल जनसंख्या', val: `${toNepaliDigits((kpis?.totalPopulation ?? 0).toLocaleString('en-IN'))} जना`, color: '#0F4C81' },
            { icon: Home, label: 'कुल घरधुरी', val: `${toNepaliDigits((kpis?.totalHouseholds ?? 0).toLocaleString('en-IN'))} घर`, color: '#0369A1' },
            { icon: Award, label: 'सम्पन्न / चालु योजना', val: `${toNepaliDigits(kpis?.completedProjectsCount ?? 0)} / ${toNepaliDigits(kpis?.ongoingProjectsCount ?? 0)}`, color: '#059669' },
            { icon: Scale, label: 'न्यायिक मेलमिलाप', val: `${toNepaliDigits(kpis?.judicialCasesResolved ?? 0)} / ${toNepaliDigits(kpis?.judicialCasesTotal ?? 0)} मुद्दा`, color: '#6D28D9' },
            { icon: GraduationCap, label: 'विद्यालय / स्वास्थ्य', val: `${toNepaliDigits(kpis?.schoolCount ?? 0)} / ${toNepaliDigits(kpis?.healthFacilityCount ?? 0)}`, color: '#D97706' },
            { icon: Building2, label: 'बजेट उपयोग %', val: `${toNepaliDigits(kpis?.budgetUtilizationPercent ?? 0)}% (${formatNprCompact(kpis?.spentBudgetTotal ?? 0)})`, color: '#BE123C' },
          ].map((tile, idx) => {
            const Icon = tile.icon;
            return (
              <div key={idx} style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', padding: '0.75rem', border: '1px solid #E2E8F0', borderLeft: `4px solid ${tile.color}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>
                  <Icon size={14} color={tile.color} /> {tile.label}
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', marginTop: '0.25rem' }}>{tile.val}</div>
              </div>
            );
          })}
        </div>

        {/* Live Sector Summaries + Comparative Table */}
        <div style={{ padding: '1.25rem 1.4rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F4C81', margin: '0 0 0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <MapPin size={16} /> LGOA २०७४ क्षेत्रगत प्रगति सारांश
            </h2>
            {!generated?.sectorSummaries?.length ? (
              <div style={{ padding: '1.2rem', backgroundColor: '#F8FAFC', borderRadius: '8px', color: '#64748B', fontSize: '0.8rem' }}>
                विषयगत प्रगति अभिलेख प्रविष्ट भएपछि क्षेत्रगत सारांश यहाँ स्वतः देखिनेछ।
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.45rem' }}>क्षेत्र</th>
                    <th style={{ padding: '0.45rem', textAlign: 'center' }}>सम्पन्न/कुल</th>
                    <th style={{ padding: '0.45rem', textAlign: 'right' }}>खर्च</th>
                    <th style={{ padding: '0.45rem', textAlign: 'center' }}>प्रगति</th>
                  </tr>
                </thead>
                <tbody>
                  {generated.sectorSummaries.map((s) => (
                    <tr key={s.moduleKey} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '0.45rem', fontWeight: 700 }}>{s.title}</td>
                      <td style={{ padding: '0.45rem', textAlign: 'center' }}>{toNepaliDigits(s.completedCount)}/{toNepaliDigits(s.targetCount)}</td>
                      <td style={{ padding: '0.45rem', textAlign: 'right' }}>{toNepaliDigits(s.expenditure)}</td>
                      <td style={{ padding: '0.45rem', textAlign: 'center', fontWeight: 800, color: '#059669' }}>{toNepaliDigits(s.utilization)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div>
            <h2 style={{ fontSize: '0.96rem', fontWeight: 800, color: '#065F46', margin: '0 0 0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <HeartPulse size={16} /> उल्लेखनीय असल अभ्यास र तुलनात्मक सूचकाङ्क
            </h2>
            {generated?.bestPractices && generated.bestPractices.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {generated.bestPractices.slice(0, 6).map((bp) => (
                  <div key={bp.id} style={{ padding: '0.6rem 0.8rem', borderRadius: '8px', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, color: '#065F46' }}>★ {bp.assetName}</div>
                    <div style={{ color: '#334155', marginTop: '0.15rem' }}>
                      {bp.thematicData?.achievedMilestone || bp.thematicData?.narrativeHighlight || `प्रगति: ${bp.physicalProgressPercent}%`}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '1.2rem', backgroundColor: '#F8FAFC', borderRadius: '8px', color: '#64748B', fontSize: '0.8rem' }}>
                प्रणालीमा असल अभ्यास वा तुलनात्मक अभिलेख थपिएपछि मुख्य उपलब्धिहरू यहाँ प्रकाशित हुनेछन्।
              </div>
            )}
          </div>
        </div>

        {/* Contact Footer */}
        <div style={{ backgroundColor: '#0A2540', color: '#CBD5E1', padding: '0.75rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.74rem' }}>
          <span>{address}</span>
          <span>{[phone && `फोन: ${phone}`, email && `ईमेल: ${email}`, website].filter(Boolean).join(' • ')}</span>
        </div>
      </div>
    </div>
  );
};

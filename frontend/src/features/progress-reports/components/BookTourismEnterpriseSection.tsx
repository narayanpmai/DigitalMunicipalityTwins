import React, { useMemo } from 'react';
import { npNum, npText } from '../progressReportsShared';
import { renderChapterMasthead } from './bookPublicationUtils';

export interface BookTourismEnterpriseSectionProps {
  palikaName: string;
  selectedWard: number;
  destinations: any[];
  hotels: any[];
  localProducts: any[];
  heritageSites: any[];
  cooperatives: any[];
  businessStats: any;
  includeStoriesAndPhotos: boolean;
  includeFullBusinessList?: boolean;
  onToggleFullBusinessList?: () => void;
  businesses?: any[];
  isLoadingBusinesses?: boolean;
}

const DEST_CATEGORY_NP: Record<string, string> = {
  lake: 'ताल / हिमताल',
  peak: 'चुचुरो / हिमशृङ्खला',
  temple: 'मन्दिर / धार्मिक स्थल',
  monastery: 'गुम्बा / बौद्ध सम्पदा',
  waterfall: 'झरना / प्राकृतिक छहरा',
  cave: 'गुफा / ऐतिहासिक स्थल',
  park: 'पार्क / उद्यान',
  viewpoint: 'भ्यू पोइन्ट / दृश्यावलोकन',
  heritage: 'सांस्कृतिक सम्पदा',
  trekking: 'पदमार्ग / ट्रेकिङ',
  homestay: 'होमस्टे / गाउँ पर्यटन',
  eco: 'इको-पर्यटन',
};

/**
 * Part 4 of the tenure publication book:
 * Tourism, Heritage & Enterprise Management System (Live PostgreSQL data only; zero demo fallbacks).
 * Displays businesses in summary form by default (KPIs, category breakdown & ward-wise table),
 * with an optional toggle to include the full registered business directory (excluding sensitive PII).
 */
export const BookTourismEnterpriseSection: React.FC<BookTourismEnterpriseSectionProps> = ({
  palikaName,
  selectedWard,
  destinations,
  hotels,
  localProducts,
  heritageSites,
  cooperatives,
  businessStats,
  includeStoriesAndPhotos,
  includeFullBusinessList = false,
  onToggleFullBusinessList,
  businesses = [],
  isLoadingBusinesses = false,
}) => {
  const filteredDestinations = useMemo(() => {
    const list = Array.isArray(destinations) ? destinations : [];
    const scoped =
      selectedWard > 0
        ? list.filter((d) => Number(d?.wardNo ?? d?.wardNumber ?? d?.ward_no ?? 0) === selectedWard)
        : list;
    return [...scoped].sort(
      (a, b) =>
        Number(a?.wardNo ?? a?.wardNumber ?? 99) - Number(b?.wardNo ?? b?.wardNumber ?? 99)
    );
  }, [destinations, selectedWard]);

  const filteredHotels = useMemo(() => {
    const list = Array.isArray(hotels) ? hotels : [];
    return selectedWard > 0
      ? list.filter((h) => Number(h?.wardNo ?? h?.wardNumber ?? 0) === selectedWard)
      : list;
  }, [hotels, selectedWard]);

  const filteredProducts = useMemo(() => {
    const list = Array.isArray(localProducts) ? localProducts : [];
    return selectedWard > 0
      ? list.filter((p) => Number(p?.wardNo ?? p?.wardNumber ?? 0) === selectedWard)
      : list;
  }, [localProducts, selectedWard]);

  const filteredHeritage = useMemo(() => {
    const list = Array.isArray(heritageSites) ? heritageSites : [];
    return selectedWard > 0
      ? list.filter((s) => Number(s?.wardNo ?? s?.wardNumber ?? s?.ward_no ?? 0) === selectedWard)
      : list;
  }, [heritageSites, selectedWard]);

  const filteredCoops = useMemo(() => {
    const list = Array.isArray(cooperatives) ? cooperatives : [];
    return selectedWard > 0
      ? list.filter((c) => Number(c?.wardNo ?? c?.wardNumber ?? c?.ward_no ?? 0) === selectedWard)
      : list;
  }, [cooperatives, selectedWard]);

  const filteredBusinesses = useMemo(() => {
    const list = Array.isArray(businesses) ? businesses : [];
    const scoped =
      selectedWard > 0
        ? list.filter((b) => Number(b?.wardNumber ?? b?.wardNo ?? b?.ward_no ?? 0) === selectedWard)
        : list;
    return [...scoped].sort((a, b) => {
      const wa = Number(a?.wardNumber ?? a?.wardNo ?? 99);
      const wb = Number(b?.wardNumber ?? b?.wardNo ?? 99);
      if (wa !== wb) return wa - wb;
      return String(a?.businessName || '').localeCompare(String(b?.businessName || ''), 'ne');
    });
  }, [businesses, selectedWard]);

  const categoryRows = useMemo(() => {
    const raw = businessStats?.categoryBreakdown;
    if (!raw || typeof raw !== 'object') return [];
    return Object.entries(raw)
      .map(([name, count]) => ({ name, count: Number(count) || 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [businessStats]);

  const wardBusinessRows = useMemo(() => {
    const raw = businessStats?.wardBreakdown;
    if (!raw || typeof raw !== 'object') return [];
    return Object.entries(raw)
      .map(([label, count]) => ({ label, count: Number(count) || 0 }))
      .filter((r) => {
        if (selectedWard <= 0) return r.count > 0;
        const m = r.label.match(/(\d+)/);
        return m ? Number(m[1]) === selectedWard : false;
      });
  }, [businessStats, selectedWard]);

  const totalBusinesses = Number(businessStats?.totalRegistered || 0);
  const activeBusinesses = Number(businessStats?.activeCount || 0);
  const renewedBusinesses = Number(businessStats?.renewedCount || 0);
  const pendingRenewal = Number(businessStats?.pendingRenewalCount || 0);
  const photoDestinations = useMemo(
    () => filteredDestinations.filter((d) => typeof d?.imageUrl === 'string' && d.imageUrl.trim().length > 0).slice(0, 6),
    [filteredDestinations]
  );

  const hasAnyData =
    filteredDestinations.length > 0 ||
    filteredHotels.length > 0 ||
    filteredProducts.length > 0 ||
    filteredHeritage.length > 0 ||
    filteredCoops.length > 0 ||
    totalBusinesses > 0;

  if (!hasAnyData) return null;

  return (
    <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {renderChapterMasthead(
        'भाग ४ • पर्यटन, सम्पदा तथा उद्यमशीलता व्यवस्थापन प्रणाली',
        `४. ${palikaName} : पर्यटन, सम्पदा तथा उद्यमशीलता व्यवस्थापन प्रणाली`,
        selectedWard > 0
          ? `वडा नं. ${npNum(selectedWard)} को प्रत्यक्ष अभिलेख सारांश`
          : 'पर्यटकीय गन्तव्य, सांस्कृतिक सम्पदा र दर्ता व्यवसायको एकीकृत सारांश विवरण',
        '#264F8B',
      )}

      {/* Summary KPI Strip */}
      <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem' }}>
        <div style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #264F8B', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F4F8FF' }}>
          <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700 }}>पर्यटकीय गन्तव्य</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#264F8B', marginTop: '2px' }}>
            {npNum(filteredDestinations.length)} वटा
          </div>
          <div style={{ fontSize: '0.66rem', color: '#64748B' }}>प्राकृतिक तथा धार्मिक स्थल</div>
        </div>
        <div style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #0B3B66', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
          <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700 }}>दर्ता व्यवसाय / उद्यम</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
            {npNum(totalBusinesses)} वटा
          </div>
          <div style={{ fontSize: '0.66rem', color: '#64748B' }}>सक्रिय: {npNum(activeBusinesses)} वटा</div>
        </div>
        <div style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #065F46', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
          <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700 }}>सम्पदा तथा होमस्टे</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#065F46', marginTop: '2px' }}>
            {npNum(filteredHeritage.length + filteredHotels.length)} वटा
          </div>
          <div style={{ fontSize: '0.66rem', color: '#64748B' }}>
            सम्पदा: {npNum(filteredHeritage.length)} • होटल/होमस्टे: {npNum(filteredHotels.length)}
          </div>
        </div>
        <div style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #CC1424', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
          <div style={{ fontSize: '0.68rem', color: '#475569', fontWeight: 700 }}>स्थानीय उत्पादन र सहकारी</div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#CC1424', marginTop: '2px' }}>
            {npNum(filteredProducts.length + filteredCoops.length)} वटा
          </div>
          <div style={{ fontSize: '0.66rem', color: '#64748B' }}>
            उत्पादन: {npNum(filteredProducts.length)} • सहकारी: {npNum(filteredCoops.length)}
          </div>
        </div>
      </div>

      {/* 4.1 Tourism Destinations Table */}
      {filteredDestinations.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#264F8B', margin: '0.1rem 0 0' }}>
            ४.१ प्रमुख पर्यटकीय, प्राकृतिक तथा धार्मिक गन्तव्यहरू ({npNum(filteredDestinations.length)} स्थल)
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#264F8B', color: '#FFFFFF', textAlign: 'left' }}>
                <th style={{ padding: '0.38rem', border: '1px solid #264F8B', textAlign: 'center', width: '36px' }}>क्र.सं.</th>
                <th style={{ padding: '0.38rem', border: '1px solid #264F8B' }}>गन्तव्यको नाम</th>
                <th style={{ padding: '0.38rem', border: '1px solid #264F8B', textAlign: 'center', width: '58px' }}>वडा</th>
                <th style={{ padding: '0.38rem', border: '1px solid #264F8B', width: '105px' }}>प्रकार</th>
                <th style={{ padding: '0.38rem', border: '1px solid #264F8B', textAlign: 'right', width: '74px' }}>उचाइ (मि.)</th>
                <th style={{ padding: '0.38rem', border: '1px solid #264F8B' }}>संक्षिप्त विवरण / आकर्षण</th>
              </tr>
            </thead>
            <tbody>
              {filteredDestinations.map((d, idx) => {
                const catKey = String(d?.category || '').toLowerCase();
                const catLabel = DEST_CATEGORY_NP[catKey] || d?.category || '—';
                const wardVal = Number(d?.wardNo ?? d?.wardNumber ?? d?.ward_no ?? 0);
                const rawDesc = String(d?.description || '');
                const shortDesc = rawDesc.length > 150 ? `${rawDesc.slice(0, 150).trim()}...` : rawDesc;
                return (
                  <tr key={d?.id || idx} className="book-avoid-break">
                    <td style={{ padding: '0.34rem', border: '1px solid #CBD5E1', textAlign: 'center', verticalAlign: 'top' }}>
                      {npNum(idx + 1)}
                    </td>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700, color: '#0F172A', verticalAlign: 'top' }}>
                      {d?.name || '—'}
                      {d?.bestSeason && (
                        <div style={{ fontSize: '0.64rem', color: '#475569', fontWeight: 500, marginTop: '2px' }}>
                          उत्कृष्ट मौसम: {npText(d.bestSeason)}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.34rem', border: '1px solid #CBD5E1', textAlign: 'center', verticalAlign: 'top', fontWeight: 700 }}>
                      {wardVal > 0 ? `वडा ${npNum(wardVal)}` : '—'}
                    </td>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1', verticalAlign: 'top', color: '#334155' }}>
                      {catLabel}
                    </td>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right', verticalAlign: 'top' }}>
                      {d?.altitudeMeters ? npNum(d.altitudeMeters) : '—'}
                    </td>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1', verticalAlign: 'top', color: '#334155', lineHeight: 1.5 }}>
                      {shortDesc || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {includeStoriesAndPhotos && photoDestinations.length > 0 && (
            <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginTop: '0.2rem' }}>
              {photoDestinations.map((d, idx) => (
                <figure key={d?.id || idx} style={{ margin: 0, border: '1px solid #E2E8F0', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#F8FAFC' }}>
                  <img
                    src={d.imageUrl}
                    alt={d.name}
                    style={{ width: '100%', height: '108px', objectFit: 'cover', display: 'block' }}
                  />
                  <figcaption style={{ padding: '0.3rem 0.45rem', fontSize: '0.68rem', fontWeight: 700, color: '#1E293B' }}>
                    {d.name}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4.2 Registered Heritage Sites (Shown only when DB has rows) */}
      {filteredHeritage.length > 0 && (
        <div className="book-avoid-break">
          <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#264F8B', margin: '0.1rem 0 0.45rem' }}>
            ४.२ सूचीकृत ऐतिहासिक तथा सांस्कृतिक सम्पदा स्थल ({npNum(filteredHeritage.length)} वटा)
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A', textAlign: 'left' }}>
                <th style={{ padding: '0.36rem', border: '1px solid #CBD5E1', width: '36px', textAlign: 'center' }}>क्र.सं.</th>
                <th style={{ padding: '0.36rem', border: '1px solid #CBD5E1' }}>सम्पदाको नाम</th>
                <th style={{ padding: '0.36rem', border: '1px solid #CBD5E1', width: '64px', textAlign: 'center' }}>वडा</th>
                <th style={{ padding: '0.36rem', border: '1px solid #CBD5E1' }}>प्रकार / अवस्था</th>
              </tr>
            </thead>
            <tbody>
              {filteredHeritage.map((h: any, idx: number) => (
                <tr key={h?.id || idx}>
                  <td style={{ padding: '0.32rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npNum(idx + 1)}</td>
                  <td style={{ padding: '0.32rem 0.4rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{h?.name || h?.title || '—'}</td>
                  <td style={{ padding: '0.32rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>
                    {Number(h?.wardNo ?? h?.wardNumber ?? 0) > 0 ? `वडा ${npNum(h.wardNo ?? h.wardNumber)}` : '—'}
                  </td>
                  <td style={{ padding: '0.32rem 0.4rem', border: '1px solid #CBD5E1', color: '#334155' }}>
                    {[h?.category, h?.condition || h?.status].filter(Boolean).join(' • ') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4.3 Enterprise & Registered Business Summary (Default concise view + optional full list toggle) */}
      {totalBusinesses > 0 && (
        <div className="book-avoid-break" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#264F8B', margin: 0 }}>
                ४.३ दर्ता व्यवसाय तथा उद्यमशीलता सारांश (कुल {npNum(totalBusinesses)} व्यवसाय)
              </h3>
              <span style={{ fontSize: '0.7rem', color: '#475569', fontWeight: 600 }}>
                सक्रिय: {npNum(activeBusinesses)} • नवीकृत: {npNum(renewedBusinesses)} • नवीकरण बाँकी: {npNum(pendingRenewal)}
              </span>
            </div>
            {onToggleFullBusinessList && (
              <label
                className="no-print"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: includeFullBusinessList ? '#FFFFFF' : '#264F8B',
                  backgroundColor: includeFullBusinessList ? '#264F8B' : '#F4F8FF',
                  border: '1px solid #264F8B',
                  borderRadius: '6px',
                  padding: '0.28rem 0.65rem',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={includeFullBusinessList}
                  onChange={onToggleFullBusinessList}
                  style={{ accentColor: '#CC1424', cursor: 'pointer' }}
                />
                <span>पूरा व्यवसाय सूची ({npNum(totalBusinesses)}) समावेश गर्नुहोस्</span>
              </label>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '0.85rem', alignItems: 'start' }}>
            {categoryRows.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.36rem 0.42rem', border: '1px solid #0B3B66' }}>व्यवसाय / उद्यमको वर्ग</th>
                    <th style={{ padding: '0.36rem 0.42rem', border: '1px solid #0B3B66', textAlign: 'right', width: '72px' }}>सङ्ख्या</th>
                    <th style={{ padding: '0.36rem 0.42rem', border: '1px solid #0B3B66', textAlign: 'right', width: '64px' }}>हिस्सा %</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryRows.map((row) => {
                    const pct = totalBusinesses > 0 ? ((row.count / totalBusinesses) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={row.name}>
                        <td style={{ padding: '0.32rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 600, color: '#1E293B' }}>
                          {row.name}
                        </td>
                        <td style={{ padding: '0.32rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 700 }}>
                          {npNum(row.count)}
                        </td>
                        <td style={{ padding: '0.32rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#475569' }}>
                          {npText(pct)}%
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 800 }}>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1' }}>जम्मा दर्ता व्यवसाय</td>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(totalBusinesses)}</td>
                    <td style={{ padding: '0.34rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>१००%</td>
                  </tr>
                </tbody>
              </table>
            )}

            {wardBusinessRows.length > 0 && (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#264F8B', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.36rem 0.42rem', border: '1px solid #264F8B' }}>वडागत विवरण</th>
                    <th style={{ padding: '0.36rem 0.42rem', border: '1px solid #264F8B', textAlign: 'right', width: '74px' }}>सङ्ख्या</th>
                    <th style={{ padding: '0.36rem 0.42rem', border: '1px solid #264F8B', textAlign: 'right', width: '64px' }}>हिस्सा %</th>
                  </tr>
                </thead>
                <tbody>
                  {wardBusinessRows.map((row) => {
                    const pct = totalBusinesses > 0 ? ((row.count / totalBusinesses) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={row.label}>
                        <td style={{ padding: '0.32rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700, color: '#1E293B' }}>
                          {npText(row.label)}
                        </td>
                        <td style={{ padding: '0.32rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 700 }}>
                          {npNum(row.count)}
                        </td>
                        <td style={{ padding: '0.32rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#475569' }}>
                          {npText(pct)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* 4.4 Optional Full Registered Business Directory (Only rendered when user enables toggle) */}
      {includeFullBusinessList && totalBusinesses > 0 && (
        <div className="book-page-break" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.4rem' }}>
            <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: 0 }}>
              ४.४ दर्ता व्यवसाय तथा उद्यमहरूको पूर्ण सूची ({npNum(filteredBusinesses.length)} अभिलेख)
            </h3>
            <span style={{ fontSize: '0.67rem', color: '#64748B', fontWeight: 600 }}>
              नोट: गोपनीयताका लागि फोन, नागरिकता तथा प्यान नं. मुद्रण सूचीबाट हटाइएको छ।
            </span>
          </div>
          {isLoadingBusinesses ? (
            <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.76rem', color: '#475569', border: '1px dashed #CBD5E1', borderRadius: '6px', backgroundColor: '#F8FAFC' }}>
              दर्ता व्यवसायहरूको पूर्ण सूची लोड हुँदैछ...
            </div>
          ) : filteredBusinesses.length === 0 ? (
            <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.76rem', color: '#64748B', border: '1px dashed #CBD5E1', borderRadius: '6px', backgroundColor: '#F8FAFC' }}>
              चयन गरिएको वडामा कुनै दर्ता व्यवसाय अभिलेख फेला परेन।
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.66rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                  <th style={{ padding: '0.32rem', border: '1px solid #0B3B66', textAlign: 'center', width: '32px' }}>क्र.सं.</th>
                  <th style={{ padding: '0.32rem 0.36rem', border: '1px solid #0B3B66', width: '82px' }}>दर्ता नं.</th>
                  <th style={{ padding: '0.32rem 0.36rem', border: '1px solid #0B3B66' }}>व्यवसाय / फर्मको नाम</th>
                  <th style={{ padding: '0.32rem 0.36rem', border: '1px solid #0B3B66', width: '115px' }}>प्रोप्राइटर</th>
                  <th style={{ padding: '0.32rem 0.36rem', border: '1px solid #0B3B66', width: '125px' }}>वर्ग / प्रकार</th>
                  <th style={{ padding: '0.32rem 0.36rem', border: '1px solid #0B3B66', width: '82px' }}>वडा / टोल</th>
                  <th style={{ padding: '0.32rem 0.36rem', border: '1px solid #0B3B66', textAlign: 'center', width: '76px' }}>अवस्था</th>
                </tr>
              </thead>
              <tbody>
                {filteredBusinesses.map((b, idx) => {
                  const wardNo = Number(b?.wardNumber ?? b?.wardNo ?? 0);
                  const locText = [
                    wardNo > 0 ? `वडा ${npNum(wardNo)}` : 'वडा नखुलेको',
                    b?.tole || b?.toleAddress || '',
                  ]
                    .filter(Boolean)
                    .join(' • ');
                  return (
                    <tr key={b?.id || b?.registrationNo || idx} className="book-avoid-break" style={{ backgroundColor: idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF' }}>
                      <td style={{ padding: '0.26rem', border: '1px solid #CBD5E1', textAlign: 'center', verticalAlign: 'top' }}>
                        {npNum(idx + 1)}
                      </td>
                      <td style={{ padding: '0.26rem 0.34rem', border: '1px solid #CBD5E1', verticalAlign: 'top', color: '#334155', wordBreak: 'break-word' }}>
                        {b?.registrationNo ? npText(b.registrationNo) : '—'}
                      </td>
                      <td style={{ padding: '0.26rem 0.34rem', border: '1px solid #CBD5E1', verticalAlign: 'top', fontWeight: 700, color: '#0F172A' }}>
                        {b?.businessName || '—'}
                      </td>
                      <td style={{ padding: '0.26rem 0.34rem', border: '1px solid #CBD5E1', verticalAlign: 'top', color: '#1E293B' }}>
                        {b?.proprietorName || '—'}
                      </td>
                      <td style={{ padding: '0.26rem 0.34rem', border: '1px solid #CBD5E1', verticalAlign: 'top', color: '#334155' }}>
                        {b?.category || b?.firmType || '—'}
                      </td>
                      <td style={{ padding: '0.26rem 0.34rem', border: '1px solid #CBD5E1', verticalAlign: 'top', color: '#334155' }}>
                        {locText}
                      </td>
                      <td style={{ padding: '0.26rem 0.34rem', border: '1px solid #CBD5E1', textAlign: 'center', verticalAlign: 'top', fontWeight: 600, color: b?.status === 'रद्द' ? '#B91C1C' : '#065F46' }}>
                        {b?.status || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 4.5 Hotels/Homestays, Local Products & Cooperatives (Rendered only when DB has rows) */}
      {(filteredHotels.length > 0 || filteredProducts.length > 0 || filteredCoops.length > 0) && (
        <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem' }}>
          {filteredHotels.length > 0 && (
            <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.6rem 0.75rem', backgroundColor: '#FFFFFF' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#264F8B', marginBottom: '0.35rem' }}>
                होटल तथा होमस्टे ({npNum(filteredHotels.length)})
              </div>
              {filteredHotels.slice(0, 8).map((h: any, idx: number) => (
                <div key={h?.id || idx} style={{ fontSize: '0.71rem', padding: '0.2rem 0', borderBottom: '1px dotted #E2E8F0' }}>
                  <strong>{h?.name}</strong> {Number(h?.wardNo) > 0 ? `(वडा ${npNum(h.wardNo)})` : ''}
                </div>
              ))}
            </div>
          )}
          {filteredProducts.length > 0 && (
            <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.6rem 0.75rem', backgroundColor: '#FFFFFF' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#264F8B', marginBottom: '0.35rem' }}>
                स्थानीय उत्पादन ({npNum(filteredProducts.length)})
              </div>
              {filteredProducts.slice(0, 8).map((p: any, idx: number) => (
                <div key={p?.id || idx} style={{ fontSize: '0.71rem', padding: '0.2rem 0', borderBottom: '1px dotted #E2E8F0' }}>
                  <strong>{p?.name}</strong> {p?.category ? `• ${p.category}` : ''}
                </div>
              ))}
            </div>
          )}
          {filteredCoops.length > 0 && (
            <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.6rem 0.75rem', backgroundColor: '#FFFFFF' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#264F8B', marginBottom: '0.35rem' }}>
                दर्ता सहकारी संस्था ({npNum(filteredCoops.length)})
              </div>
              {filteredCoops.slice(0, 8).map((c: any, idx: number) => (
                <div key={c?.id || idx} style={{ fontSize: '0.71rem', padding: '0.2rem 0', borderBottom: '1px dotted #E2E8F0' }}>
                  <strong>{c?.name || c?.cooperativeName}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

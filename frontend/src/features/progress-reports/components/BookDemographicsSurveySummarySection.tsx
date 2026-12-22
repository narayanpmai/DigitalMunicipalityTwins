import React from 'react';
import type { GeneratedReportData } from '../../../api/reports';
import type { WardProfileSummaryData } from '../../palika-profile/components/WardSocioEconomicProfilePanel';
import { npNum, npText } from '../progressReportsShared';
import { renderChapterMasthead as chapterMasthead } from './bookPublicationUtils';

interface BookDemographicsSurveySummarySectionProps {
  palikaName: string;
  includeDemographics: boolean;
  demo: any;
  demographicNarrativeProse?: string;
  filteredWardSummaries: WardProfileSummaryData[];
  includeSurvey: boolean;
  hasSurvey: boolean;
  survey: any;
  hasHhSurvey: boolean;
  hasLandSurvey: boolean;
  hasBaselineInd: boolean;
  surveySummaryTag: string;
  termRangeLabel: string;
  isTenYearContext: boolean;
  report: GeneratedReportData;
  includeBeforeAfter: boolean;
  sectionMode?: 'all' | 'demographics_survey' | 'executive_summary';
}

/**
 * Renders Parts 2 (Demographics & Survey Report) and 5 (Multi-Year Executive Progress Summary)
 * of the publication book. Supports split rendering via `sectionMode` so Ward Snapshots (Part 3)
 * and Tourism/Heritage/Enterprise (Part 4) sit cleanly in between.
 */
export const BookDemographicsSurveySummarySection: React.FC<BookDemographicsSurveySummarySectionProps> = ({
  palikaName,
  includeDemographics,
  demo,
  demographicNarrativeProse,
  filteredWardSummaries,
  includeSurvey,
  hasSurvey,
  survey,
  hasHhSurvey,
  hasLandSurvey,
  hasBaselineInd,
  surveySummaryTag,
  termRangeLabel,
  isTenYearContext,
  report,
  includeBeforeAfter,
  sectionMode = 'all',
}) => {
  const showDemoAndSurvey = sectionMode === 'all' || sectionMode === 'demographics_survey';
  const showSummary = sectionMode === 'all' || sectionMode === 'executive_summary';
  return (
    <>
      {showDemoAndSurvey && includeDemographics && demo && (
        <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {chapterMasthead(
            `भाग २ • तथ्याङ्क प्रतिवेदन तथा जनसांख्यिकी विश्लेषण (${npText(demo.censusYear)})`,
            `२. ${palikaName}को तथ्याङ्क प्रतिवेदन तथा जनसांख्यिकी विश्लेषण`,
            `स्रोत: ${npText(demo.sourceAgency)}`,
          )}

          {demographicNarrativeProse && (
            <div
              className="book-avoid-break"
              style={{
                borderLeft: '3.5px solid #0B3B66',
                backgroundColor: '#F8FAFC',
                padding: '0.8rem 1rem',
                borderRadius: '0 8px 8px 0',
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0B3B66', marginBottom: '0.35rem' }}>
                जनसाङ्ख्यिक संरचनाको भाषागत विश्लेषण
              </div>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#1E293B', lineHeight: 1.78, textAlign: 'justify', whiteSpace: 'pre-line' }}>
                {demographicNarrativeProse}
              </p>
            </div>
          )}

          <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem' }}>
            {[
              { label: 'कुल जनसंख्या', val: `${npNum(demo.totalPopulation)} जना`, sub: `लैङ्गिक अनुपात: ${npText(demo.sexRatio)}` },
              { label: 'पुरुष / महिला', val: `${npNum(demo.malePopulation)} / ${npNum(demo.femalePopulation)}`, sub: `पुरुष ${npText(demo.malePercent)}% • महिला ${npText(demo.femalePercent)}%` },
              { label: 'कुल घरधुरी र परिवार', val: `${npNum(demo.totalHouseholds)} घर`, sub: `औसत परिवार: ${npText(demo.averageHouseholdSize)} जना` },
              {
                label: 'जनघनत्व र साक्षरता',
                val: `${npText(demo.populationDensity)} / व.कि.मि.`,
                sub: demo.literacyRate > 0 ? `साक्षरता: ${npText(demo.literacyRate)}% (पु. ${npText(demo.maleLiteracyRate)}% / म. ${npText(demo.femaleLiteracyRate)}%)` : 'जनगणना सूचक',
              },
            ].map((card, i) => (
              <div key={i} style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #0B3B66', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                <div style={{ fontSize: '0.69rem', color: '#64748B', fontWeight: 700 }}>{card.label}</div>
                <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>{card.val}</div>
                <div style={{ fontSize: '0.66rem', color: '#475569', marginTop: '2px' }}>{card.sub}</div>
              </div>
            ))}
          </div>

          {(demo.wardDemographics?.length ?? 0) > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.45rem' }}>
                २.१ वडागत जनसंख्या तथा घरधुरी वितरण तालिका
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'center', width: '54px' }}>वडा</th>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66' }}>वडा / मुख्य बस्ती</th>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>पुरुष</th>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>महिला</th>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>कुल जनसंख्या</th>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right' }}>घरधुरी</th>
                    <th style={{ padding: '0.4rem', border: '1px solid #0B3B66', textAlign: 'right', width: '78px' }}>हिस्सा %</th>
                  </tr>
                </thead>
                <tbody>
                  {demo.wardDemographics.map((w: any) => (
                    <tr key={w.wardNumber}>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>{npNum(w.wardNumber)}</td>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{w.name}</td>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(w.male)}</td>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(w.female)}</td>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>{npNum(w.population)}</td>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{w.households > 0 ? npNum(w.households) : '—'}</td>
                      <td style={{ padding: '0.35rem 0.4rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 700 }}>{npText(w.sharePercent)}%</td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 900 }}>
                    <td colSpan={2} style={{ padding: '0.4rem', border: '1px solid #CBD5E1' }}>जम्मा ({palikaName})</td>
                    <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(demo.malePopulation)}</td>
                    <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(demo.femalePopulation)}</td>
                    <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#0B3B66' }}>{npNum(demo.totalPopulation)}</td>
                    <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(demo.totalHouseholds)}</td>
                    <td style={{ padding: '0.4rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>१००%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {((demo.casteEthnicity?.length ?? 0) > 0 || (demo.motherTongue?.length ?? 0) > 0 || (demo.religion?.length ?? 0) > 0) && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.1rem 0 0.45rem' }}>
                २.२ जातजाति, मातृभाषा तथा धार्मिक संरचना
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                {(demo.casteEthnicity?.length ?? 0) > 0 && (
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0B3B66', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                      प्रमुख जातजाति / समुदाय
                    </div>
                    {demo.casteEthnicity.slice(0, 7).map((c: any, idx: number) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                        <span>{c.name_np}</span>
                        <strong>{npText(c.percentage)}% ({npNum(c.population || 0)})</strong>
                      </div>
                    ))}
                  </div>
                )}
                {(demo.motherTongue?.length ?? 0) > 0 && (
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0B3B66', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                      प्रमुख मातृभाषाहरू
                    </div>
                    {demo.motherTongue.slice(0, 6).map((m: any, idx: number) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                        <span>{m.name_np}</span>
                        <strong>{npText(m.percentage)}% ({npNum(m.speakers || 0)})</strong>
                      </div>
                    ))}
                  </div>
                )}
                {(demo.religion?.length ?? 0) > 0 && (
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0B3B66', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                      धार्मिक संरचना
                    </div>
                    {demo.religion.slice(0, 6).map((r: any, idx: number) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                        <span>{r.name_np}</span>
                        <strong>{npText(r.percentage)}% ({npNum(r.population || 0)})</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {filteredWardSummaries.length > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.25rem 0 0.45rem' }}>
                २.३ वडागत जनसाङ्ख्यिक सूचक विवरण (उमेर समूह, अपाङ्गता, एकल तथा बसाइँसराइ)
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.69rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'right' }}>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66', textAlign: 'center', width: '48px' }}>वडा</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>जनसंख्या</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>पु. / म.</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>घरधुरी (औसत)</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>बाल (०–१५)</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>युवा (१६–४०)</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>ज्येष्ठ (६०+)</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>अपाङ्गता</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>एकल म./पु.</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #0B3B66' }}>बसाइँसराइ (आ/बा)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWardSummaries.map((ws) => {
                    const p = ws.population;
                    const childrenTotal = (p.children0To5 || 0) + (p.children6To15 || 0);
                    return (
                      <tr key={ws.wardNumber}>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>
                          वडा {npNum(ws.wardNumber)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>
                          {npNum(p.totalPopulation)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.male)} / {npNum(p.female)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.totalHouseholds)} ({npText(p.averageFamilySize)})
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(childrenTotal)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.youth16To40)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.senior60Plus)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.disabilityTotal)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.singleWomen)} / {npNum(p.singleMen)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(p.inMigrationHouseholds)} / {npNum(p.outMigrationHouseholds)}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredWardSummaries.length > 1 && (
                    <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 900 }}>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>जम्मा</td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#0B3B66' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.totalPopulation || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.male || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.female || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.totalHouseholds || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(
                          filteredWardSummaries.reduce(
                            (s, w) => s + (w.population.children0To5 || 0) + (w.population.children6To15 || 0),
                            0,
                          ),
                        )}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.youth16To40 || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.senior60Plus || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.disabilityTotal || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.singleWomen || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.singleMen || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.inMigrationHouseholds || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.population.outMigrationHouseholds || 0), 0))}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {filteredWardSummaries.length > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.25rem 0 0.45rem' }}>
                २.४ वडागत घरधुरी तथा आर्थिक अवस्था (आवास, रोजगारी, वित्तीय पहुँच तथा सामाजिक सुरक्षा)
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.68rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#065F46', color: '#FFFFFF', textAlign: 'right' }}>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46', textAlign: 'center', width: '48px' }}>वडा</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>पक्की / अर्ध / कच्ची</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>भूमिहीन</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>आफ्नै / भाडा</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>गरिबी रेखामुनि</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>वैदेशिक रोजगारी</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>बेरोजगार यु./म.</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>स्वरोजगार</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>बैंक / सहकारी</th>
                    <th style={{ padding: '0.35rem', border: '1px solid #065F46' }}>सा.सु. भत्ता</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWardSummaries.map((ws) => {
                    const e = ws.economic;
                    return (
                      <tr key={ws.wardNumber}>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>
                          वडा {npNum(ws.wardNumber)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.houseTypes?.pakki)} / {npNum(e.houseTypes?.ardhapakki)} / {npNum(e.houseTypes?.kachhi)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.landlessHouseholds)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.ownHouseHouseholds)} / {npNum(e.rentedHouseHouseholds)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.belowPovertyHouseholds)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.foreignMigrantsCount)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.unemployedYouth)} / {npNum(e.unemployedWomen)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.selfEmployedEntrepreneurs)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                          {npNum(e.bankAccountHouseholds)} / {npNum(e.cooperativeHouseholds)}
                        </td>
                        <td style={{ padding: '0.3rem 0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>
                          {npNum(e.socialSecurityBeneficiaries)}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredWardSummaries.length > 1 && (
                    <tr style={{ backgroundColor: '#F1F5F9', fontWeight: 900 }}>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>जम्मा</td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.houseTypes?.pakki || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.houseTypes?.ardhapakki || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.houseTypes?.kachhi || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.landlessHouseholds || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.ownHouseHouseholds || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.rentedHouseHouseholds || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.belowPovertyHouseholds || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.foreignMigrantsCount || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.unemployedYouth || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.unemployedWomen || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.selfEmployedEntrepreneurs || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.bankAccountHouseholds || 0), 0))} /{' '}
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.cooperativeHouseholds || 0), 0))}
                      </td>
                      <td style={{ padding: '0.35rem', border: '1px solid #CBD5E1', textAlign: 'right', color: '#065F46' }}>
                        {npNum(filteredWardSummaries.reduce((s, w) => s + (w.economic.socialSecurityBeneficiaries || 0), 0))}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showDemoAndSurvey && includeSurvey && hasSurvey && survey && (
        <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {chapterMasthead(
            'भाग २ (खण्ड ख) • स्थानीय तहको सर्वेक्षण प्रतिवेदन',
            `२.ख ${palikaName}बाट सम्पन्न सर्वेक्षण तथा आधारभूत लगत विवरण`,
            `${survey.surveySourceNote}${surveySummaryTag ? ` • ${surveySummaryTag}` : ''}`,
            '#065F46',
          )}

          {hasHhSurvey && (
            <>
              <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.6rem' }}>
                {[
                  { label: 'सर्वेक्षण घरधुरी', val: `${npNum(survey.surveyedHouseholds)} घर`, sub: `कभरेज: ${npText(survey.coveragePercent)}%` },
                  { label: 'सर्वेक्षण सदस्य / महिला मूली', val: `${npNum(survey.surveyedPopulation)} जना`, sub: `महिला घरमूली: ${npText(survey.femaleHeadedPercent)}%` },
                  { label: 'GPS तथा प्रमाणित लगत', val: `${npNum(survey.gpsMappedHouseholds)} GPS`, sub: `प्रमाणित: ${npNum(survey.verifiedHouseholds)} (${npText(survey.verifiedPercent)}%)` },
                  { label: 'खानेपानी / शौचालय / जोखिम', val: `${npText(survey.safeWaterPercent)}% / ${npText(survey.toiletAccessPercent)}%`, sub: `जोखिमयुक्त घर: ${npNum(survey.atRiskHouseholds)}` },
                ].map((item, idx) => (
                  <div key={idx} style={{ border: '1px solid #CBD5E1', borderTop: '3px solid #065F46', borderRadius: '6px', padding: '0.6rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>{item.label}</div>
                    <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', marginTop: '2px' }}>{item.val}</div>
                    <div style={{ fontSize: '0.66rem', color: '#475569', marginTop: '2px' }}>{item.sub}</div>
                  </div>
                ))}
              </div>

              <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                {[
                  { title: 'आवास संरचना प्रकार', rows: survey.housingTypes },
                  { title: 'खानेपानीको स्रोत', rows: survey.waterSources },
                  { title: 'खाना पकाउने इन्धन', rows: survey.cookingFuels },
                ].map((block, bIdx) => (
                  <div key={bIdx} style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.65rem 0.75rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#065F46', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.28rem', marginBottom: '0.4rem' }}>
                      {block.title}
                    </div>
                    {block.rows.map((r: any, rIdx: number) => (
                      <div key={rIdx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', padding: '0.18rem 0', borderBottom: '1px dotted #F1F5F9' }}>
                        <span>{r.label}</span>
                        <strong>{npText(r.pct)}% ({npNum(r.count)})</strong>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {(survey.wardSurveyBreakdown?.length ?? 0) > 0 && (
                <div className="book-avoid-break">
                  <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0.1rem 0 0.45rem' }}>
                    २.ख.१ वडागत घरधुरी सर्वेक्षण तथा समेटिएका टोल/बस्तीहरू
                  </h3>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#065F46', color: '#FFFFFF', textAlign: 'left' }}>
                        <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'center', width: '50px' }}>वडा</th>
                        <th style={{ padding: '0.38rem', border: '1px solid #065F46' }}>वडाको नाम</th>
                        <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'right' }}>सर्वेक्षण घर</th>
                        <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'right' }}>सदस्य</th>
                        <th style={{ padding: '0.38rem', border: '1px solid #065F46', textAlign: 'right' }}>GPS</th>
                        <th style={{ padding: '0.38rem', border: '1px solid #065F46' }}>प्रमुख टोल / बस्ती</th>
                      </tr>
                    </thead>
                    <tbody>
                      {survey.wardSurveyBreakdown.map((ws: any) => (
                        <tr key={ws.wardNumber}>
                          <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>{npNum(ws.wardNumber)}</td>
                          <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{ws.wardName}</td>
                          <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>{npNum(ws.surveyedHouseholds)}</td>
                          <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(ws.surveyedPopulation)}</td>
                          <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(ws.gpsMapped)}</td>
                          <td style={{ padding: '0.34rem 0.38rem', border: '1px solid #CBD5E1', color: '#475569' }}>{ws.sampleToles}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {hasLandSurvey && survey.landUseSurvey && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#065F46', margin: '0.1rem 0 0.45rem' }}>
                {hasHhSurvey ? '२.ख.२ ' : '२.ख.१ '}
                {survey.landUseSurvey.surveyName || 'भू-उपयोग वर्गीकरण तथा डिजिटल नापी कित्ता GIS सर्वेक्षण'}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem', marginBottom: '0.65rem' }}>
                <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>वर्गीकृत भू-उपयोग क्षेत्र</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#065F46' }}>{npNum(survey.landUseSurvey.totalPolygons || 0)} पोलिगन</div>
                </div>
                <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>कुल क्षेत्रफल</div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#0B3B66' }}>{npText(survey.landUseSurvey.totalAreaHectare || 0)} हेक्टर</div>
                  {survey.landUseSurvey.totalAreaRopani && (
                    <div style={{ fontSize: '0.66rem', color: '#475569' }}>{npText(survey.landUseSurvey.totalAreaRopani)}</div>
                  )}
                </div>
                {(survey.landUseSurvey.totalCadastreParcels || 0) > 0 && (
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '0.55rem 0.7rem', backgroundColor: '#F8FAFC' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>डिजिटल नापी कित्ता</div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 900, color: '#B45309' }}>{npNum(survey.landUseSurvey.totalCadastreParcels || 0)} कित्ता</div>
                    {survey.landUseSurvey.cadastreAreaRopani && (
                      <div style={{ fontSize: '0.66rem', color: '#475569' }}>{npText(survey.landUseSurvey.cadastreAreaRopani)}</div>
                    )}
                  </div>
                )}
              </div>

              {survey.landUseSurvey.zones.length > 0 && (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#065F46', color: '#FFFFFF', textAlign: 'left' }}>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46' }}>भू-उपयोग क्षेत्र</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46', textAlign: 'right' }}>पोलिगन</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46', textAlign: 'right' }}>क्षेत्रफल (हेक्टर)</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46' }}>रोपनी विवरण</th>
                      <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #065F46', textAlign: 'right' }}>हिस्सा %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {survey.landUseSurvey.zones.map((z: any) => (
                      <tr key={z.zoneCode}>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{z.zoneNameNp}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npNum(z.polygonCount)}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 700 }}>{npText(z.areaHectare)}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', color: '#475569' }}>{npText(z.areaRopaniStr) || '—'}</td>
                        <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right', fontWeight: 800 }}>{npText(z.percentage)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {hasBaselineInd && (survey.baselineIndicators?.length ?? 0) > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.15rem 0 0.45rem' }}>
                पालिकास्तरीय विषयगत आधारभूत तथा आवधिक सर्वेक्षण सूचकाङ्कहरू
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.73rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66' }}>सर्वेक्षण सूचकाङ्क</th>
                    <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>आधारभूत</th>
                    <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>हालको नतिजा</th>
                    <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>लक्ष्य</th>
                    <th style={{ padding: '0.38rem 0.45rem', border: '1px solid #0B3B66' }}>स्रोत शाखा</th>
                  </tr>
                </thead>
                <tbody>
                  {survey.baselineIndicators.map((ind: any, idx: number) => (
                    <tr key={ind.code || idx}>
                      <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{ind.titleNp}</td>
                      <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npText(ind.baselineValue)}</td>
                      <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: '#065F46' }}>{npText(ind.currentValue)}</td>
                      <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npText(ind.targetValue)}</td>
                      <td style={{ padding: '0.34rem 0.45rem', border: '1px solid #CBD5E1', color: '#475569' }}>{ind.sourceDepartment || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showSummary && (
      <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        {chapterMasthead(
          `भाग ५ • आवधिक प्रगति प्रतिवेदन (${npText(termRangeLabel)})`,
          `५. ${palikaName}को ${isTenYearContext ? '१० वर्षे (२०७४–२०८४)' : '५ वर्षे आवधिक'} समग्र प्रगति सारांश`,
          'स्थानीय सरकार सञ्चालन ऐन, २०७४ बमोजिम १९ विषयगत क्षेत्रको भौतिक तथा वित्तीय प्रगति संश्लेषण',
        )}

        <div className="book-avoid-break">
          {report.sectorSummaries.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                  <th style={{ padding: '0.45rem', border: '1px solid #0B3B66' }}>विषयगत क्षेत्र</th>
                  <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>अभिलेख</th>
                  <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>सम्पन्न</th>
                  <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'right' }}>यथार्थ खर्च</th>
                  <th style={{ padding: '0.45rem', border: '1px solid #0B3B66', textAlign: 'center' }}>प्रगति %</th>
                  <th style={{ padding: '0.45rem', border: '1px solid #0B3B66' }}>प्रमुख उपलब्धि टिपोट</th>
                </tr>
              </thead>
              <tbody>
                {report.sectorSummaries.map((s) => (
                  <tr key={s.moduleKey}>
                    <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{s.title}</td>
                    <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>{npNum(s.targetCount)}</td>
                    <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 700, color: '#065F46' }}>{npNum(s.completedCount)}</td>
                    <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>{npText(s.expenditure)}</td>
                    <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 700 }}>{npText(s.utilization)}</td>
                    <td style={{ padding: '0.4rem 0.45rem', border: '1px solid #CBD5E1', color: '#334155' }}>{npText(s.achievementNote) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '1rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '0.82rem', color: '#64748B' }}>
              यो अवधिमा विषयगत अभिलेख प्रविष्ट भएपछि सारांश स्वतः तयार हुनेछ।
            </div>
          )}
        </div>

        {includeBeforeAfter && (report.beforeAfterData?.length ?? 0) > 0 && (
          <div className="book-avoid-break">
            <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0B3B66', margin: '0.2rem 0 0.45rem' }}>
              ५.२ ऐतिहासिक तथा कार्यकालगत तुलनात्मक सूचकाङ्क (२०७४ → २०७९ → २०८४)
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#F1F5F9', color: '#0F172A', textAlign: 'left' }}>
                  <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1' }}>तुलनात्मक सूचक</th>
                  <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>आधारभूत (२०७४)</th>
                  <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>प्रथम कार्यकाल (२०७९)</th>
                  <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>हाल (२०८४)</th>
                  <th style={{ padding: '0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>परिवर्तन %</th>
                </tr>
              </thead>
              <tbody>
                {report.beforeAfterData.map((row, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{npText(row.indicator)}</td>
                    <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>
                      {npText(row.baseline2074)} {row.unit}
                    </td>
                    <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center' }}>
                      {npText(row.midline2079)} {row.unit}
                    </td>
                    <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: '#065F46' }}>
                      {npText(row.current2084)} {row.unit}
                    </td>
                    <td style={{ padding: '0.38rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800, color: row.growthPercent >= 0 ? '#065F46' : '#B91C1C' }}>
                      {row.growthPercent >= 0 ? `+${npText(row.growthPercent)}%` : `${npText(row.growthPercent)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      )}
    </>
  );
};

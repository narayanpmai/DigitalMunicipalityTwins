import React from 'react';
import { npNum, npText } from '../progressReportsShared';
import { renderChapterMasthead as chapterMasthead } from './bookPublicationUtils';

interface BookTocAndPartOneSectionProps {
  includeToc: boolean;
  includeGeography: boolean;
  includeDemographics: boolean;
  includeSurvey: boolean;
  hasSurvey: boolean;
  surveySummaryTag: string;
  isTenYearContext: boolean;
  includeTourismEnterprise?: boolean;
  tourismCount?: number;
  businessCount?: number;
  includeBestPracticesChapter: boolean;
  bestPracticesCount: number;
  chapters: Array<{
    chapterNo: number;
    domain: { id: string; titleNp: string };
    totalRecords: number;
    populatedModules: Array<{ schema: { category: string }; records: any[] }>;
  }>;
  includeWardSnapshots: boolean;
  filteredLiveWardsCount: number;
  palikaName: string;
  district: string;
  province: string;
  demoCensusYear?: string;
  geo: any;
  sevenIntroSections: Array<{ num: string; title: string; body: string }>;
  coverHeroPhoto?: string | null;
  palikaGallery: Array<{ imageUrl: string; title: string; caption?: string }>;
}

/**
 * Renders the dotted Table of Contents and Part 1 (Geographical & Administrative Profile).
 */
export const BookTocAndPartOneSection: React.FC<BookTocAndPartOneSectionProps> = ({
  includeToc,
  includeGeography,
  includeDemographics,
  includeSurvey,
  hasSurvey,
  surveySummaryTag,
  isTenYearContext,
  includeTourismEnterprise = false,
  tourismCount = 0,
  businessCount = 0,
  includeBestPracticesChapter,
  bestPracticesCount,
  chapters,
  includeWardSnapshots,
  filteredLiveWardsCount,
  palikaName,
  district,
  province,
  demoCensusYear,
  geo,
  sevenIntroSections,
  coverHeroPhoto,
  palikaGallery,
}) => {
  return (
    <>
      {includeToc && (
        <div className="book-avoid-break" style={{ padding: '0.95rem 1.1rem', border: '1px solid #CBD5E1', borderRadius: '8px' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0B3B66', margin: '0 0 0.7rem', borderBottom: '1.5px solid #0B3B66', paddingBottom: '0.3rem' }}>
            विषय सूची
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem' }}>
            {includeGeography && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                <strong>भाग १: भौगोलिक तथा प्रशासनिक अवस्थिति (परिचय, चार किल्ला र संस्कृति)</strong>
                <span style={{ color: '#475569' }}>आधारभूत चिनारी</span>
              </div>
            )}
            {(includeDemographics || (includeSurvey && hasSurvey)) && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                <strong>भाग २: तथ्याङ्क प्रतिवेदन तथा जनसांख्यिकी विश्लेषण</strong>
                <span style={{ color: '#475569' }}>
                  {[npText(demoCensusYear || '२०७८'), includeSurvey && hasSurvey ? surveySummaryTag : ''].filter(Boolean).join(' • ')}
                </span>
              </div>
            )}
            {includeWardSnapshots && filteredLiveWardsCount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                <strong>भाग ३: वडा नं. १ देखि {npNum(filteredLiveWardsCount)} सम्मको विस्तृत वडा परिचय</strong>
                <span style={{ color: '#264F8B', fontWeight: 700 }}>{npNum(filteredLiveWardsCount)} वडा</span>
              </div>
            )}
            {includeTourismEnterprise && (tourismCount > 0 || businessCount > 0) && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                <strong>भाग ४: पर्यटन, सम्पदा तथा उद्यमशीलता व्यवस्थापन प्रणाली</strong>
                <span style={{ color: '#065F46', fontWeight: 700 }}>
                  {[
                    tourismCount > 0 ? `${npNum(tourismCount)} गन्तव्य` : '',
                    businessCount > 0 ? `${npNum(businessCount)} व्यवसाय` : '',
                  ].filter(Boolean).join(' • ')}
                </span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
              <strong>भाग ५: {isTenYearContext ? '१० वर्षे' : '५ वर्षे'} कार्यकारी सारांश तथा तुलनात्मक प्रगति</strong>
              <span style={{ color: '#475569' }}>आवधिक संश्लेषण</span>
            </div>
            {includeBestPracticesChapter && bestPracticesCount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.25rem' }}>
                <strong>भाग ६: स्थानीय तहका उत्कृष्ट असल अभ्यास तथा गौरवका कार्यहरू</strong>
                <span style={{ color: '#065F46', fontWeight: 700 }}>{npNum(bestPracticesCount)} केस-स्टडी</span>
              </div>
            )}
            {chapters.map((ch) => (
              <div key={ch.domain.id} style={{ borderBottom: '1px dotted #CBD5E1', paddingBottom: '0.28rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#0F172A' }}>
                  <span>
                    भाग ७ (अध्याय {npNum(ch.chapterNo)}): {ch.domain.titleNp}
                  </span>
                  <span style={{ color: '#475569' }}>{npNum(ch.totalRecords)} अभिलेख</span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', paddingLeft: '1rem', marginTop: '2px' }}>
                  {ch.populatedModules.map((m) => `${m.schema.category} (${npNum(m.records.length)})`).join(' • ')}
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.1rem' }}>
              <strong>अन्तिम खण्ड: प्रतिवेदन प्रमाणीकरण तथा प्रकाशन अभिलेख</strong>
              <span style={{ color: '#475569' }}>अन्तिम पृष्ठ</span>
            </div>
          </div>
        </div>
      )}

      {includeGeography && geo && (
        <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {chapterMasthead(
            'भाग १ • भौगोलिक तथा प्रशासनिक अवस्थिति',
            `१. ${palikaName} : भौगोलिक तथा प्रशासनिक अवस्थिति`,
            `${[district ? `${district} जिल्ला` : '', province, geo.headquarters ? `केन्द्र: ${geo.headquarters}` : ''].filter(Boolean).join(' • ')}`,
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {sevenIntroSections.map((sec, idx) => (
              <div
                key={sec.num}
                className="book-avoid-break"
                style={{
                  borderLeft: '3px solid #0B3B66',
                  paddingLeft: '0.85rem',
                  paddingTop: '0.15rem',
                  paddingBottom: '0.15rem',
                }}
              >
                <h3 style={{ fontSize: '0.92rem', fontWeight: 900, color: '#0B3B66', margin: '0 0 0.32rem' }}>
                  {sec.num} {sec.title}
                </h3>
                {idx === 0 && coverHeroPhoto ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.35fr 1fr',
                      gap: '1rem',
                      alignItems: 'start',
                    }}
                  >
                    <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.75, color: '#1E293B', textAlign: 'justify' }}>
                      {npText(sec.body)}
                    </p>
                    <figure style={{ margin: 0 }}>
                      <img
                        src={coverHeroPhoto}
                        alt={palikaName}
                        style={{ width: '100%', height: '155px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #CBD5E1' }}
                      />
                      <figcaption style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '0.25rem', textAlign: 'center' }}>
                        तस्बिर: {palikaName}को भौगोलिक तथा प्राकृतिक परिदृश्य
                      </figcaption>
                    </figure>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.75, color: '#1E293B', textAlign: 'justify' }}>
                    {npText(sec.body)}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="book-avoid-break" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '1rem' }}>
            <div>
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.45rem' }}>
                १.८ मुख्य प्रशासनिक तथा भौगोलिक विवरण
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                <tbody>
                  {[
                    { k: 'स्थानीय तहको नाम', v: geo.municipalityName },
                    { k: 'तहको प्रकार / जिल्ला / प्रदेश', v: [geo.type, district, province].filter(Boolean).join(' • ') },
                    { k: 'प्रशासनिक केन्द्र', v: geo.headquarters || '—' },
                    { k: 'कुल क्षेत्रफल / वडा संख्या', v: `${npText(geo.areaSqKm)} वर्ग कि.मि. (${npNum(geo.totalWards)} वडा)` },
                    geo.elevationMeters ? { k: 'उचाइ सीमा', v: npText(geo.elevationMeters) } : null,
                    geo.coordinates?.lat
                      ? {
                          k: 'भौगोलिक अवस्थिति (GPS)',
                          v: `${npText(Number(geo.coordinates.lat).toFixed(4))}° उ., ${npText(Number(geo.coordinates.lng).toFixed(4))}° पू.`,
                        }
                      : null,
                  ]
                    .filter(Boolean)
                    .map((row: any, i) => (
                      <tr key={i}>
                        <td style={{ padding: '0.38rem 0.5rem', border: '1px solid #CBD5E1', backgroundColor: '#F8FAFC', fontWeight: 700, color: '#475569', width: '44%' }}>
                          {row.k}
                        </td>
                        <td style={{ padding: '0.38rem 0.5rem', border: '1px solid #CBD5E1', fontWeight: 700, color: '#0F172A' }}>
                          {row.v}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0 0 0.45rem' }}>
                १.९ चार किल्ला भौगोलिक सिमाना
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                <tbody>
                  {[
                    { dir: 'पूर्व (East)', val: geo.boundaries?.east },
                    { dir: 'पश्चिम (West)', val: geo.boundaries?.west },
                    { dir: 'उत्तर (North)', val: geo.boundaries?.north },
                    { dir: 'दक्षिण (South)', val: geo.boundaries?.south },
                  ].map((b, i) => (
                    <tr key={i}>
                      <td style={{ padding: '0.42rem 0.5rem', border: '1px solid #CBD5E1', width: '105px', fontWeight: 800, backgroundColor: '#F8FAFC', color: '#0B3B66' }}>
                        {b.dir}
                      </td>
                      <td style={{ padding: '0.42rem 0.5rem', border: '1px solid #CBD5E1', fontWeight: 600, color: '#0F172A' }}>
                        {b.val || 'पालिका सिमाना अभिलेख अनुसार'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {(geo.majorRivers || geo.majorTouristSites || geo.majorReligiousSites) && (
                <div style={{ marginTop: '0.55rem', fontSize: '0.74rem', color: '#334155', lineHeight: 1.55 }}>
                  {geo.majorRivers && (
                    <div>
                      <strong>प्रमुख नदीनाला:</strong> {geo.majorRivers}
                    </div>
                  )}
                  {(geo.majorTouristSites || geo.majorReligiousSites) && (
                    <div>
                      <strong>प्रमुख सम्पदा / पर्यटन:</strong> {[geo.majorTouristSites, geo.majorReligiousSites].filter(Boolean).join(' • ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {((geo.culturalIdentity?.length ?? 0) > 0 || palikaGallery.length > 0) && (
            <div className="book-avoid-break" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: 0 }}>
                १.१० प्राकृतिक, धार्मिक तथा सांस्कृतिक पहिचान
              </h3>

              {(geo.culturalIdentity?.length ?? 0) > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.7rem' }}>
                  {geo.culturalIdentity.map((ci: any, idx: number) => (
                    <div
                      key={idx}
                      style={{
                        border: '1px solid #E2E8F0',
                        borderLeft: '3px solid #D97706',
                        borderRadius: '6px',
                        padding: '0.65rem 0.8rem',
                        backgroundColor: '#FFFFFF',
                        fontSize: '0.76rem',
                      }}
                    >
                      {ci.photoUrl && (
                        <img
                          src={ci.photoUrl}
                          alt={ci.title}
                          style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '4px', marginBottom: '0.45rem' }}
                        />
                      )}
                      <div style={{ fontWeight: 800, color: '#0F172A', marginBottom: '3px' }}>{ci.title}</div>
                      <div style={{ color: '#475569', lineHeight: 1.55 }}>{npText(ci.desc)}</div>
                    </div>
                  ))}
                </div>
              )}

              {palikaGallery.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(3, palikaGallery.length)}, 1fr)`, gap: '0.7rem', marginTop: '0.2rem' }}>
                  {palikaGallery.slice(0, 3).map((ph, idx) => (
                    <figure key={idx} style={{ margin: 0, border: '1px solid #E2E8F0', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#F8FAFC' }}>
                      <img
                        src={ph.imageUrl}
                        alt={ph.title}
                        style={{ width: '100%', height: '120px', objectFit: 'cover', display: 'block' }}
                      />
                      <figcaption style={{ padding: '0.35rem 0.5rem', fontSize: '0.7rem', color: '#334155', fontWeight: 700 }}>
                        {ph.title}
                        {ph.caption ? ` • ${npText(ph.caption)}` : ''}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          )}

          {(geo.wards?.length ?? 0) > 0 && (
            <div className="book-avoid-break">
              <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0B3B66', margin: '0.1rem 0 0.45rem' }}>
                १.११ वडागत प्रशासनिक केन्द्र, क्षेत्रफल तथा जनप्रतिनिधि विवरण
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.74rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0B3B66', color: '#FFFFFF', textAlign: 'left' }}>
                    <th style={{ padding: '0.42rem', border: '1px solid #0B3B66', textAlign: 'center', width: '56px' }}>वडा नं.</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #0B3B66' }}>वडाको नाम / मुख्य बस्ती</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #0B3B66', textAlign: 'right' }}>क्षेत्रफल (व.कि.मि.)</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #0B3B66' }}>वडा अध्यक्ष</th>
                    <th style={{ padding: '0.42rem', border: '1px solid #0B3B66' }}>सम्पर्क / वडा कार्यालय</th>
                  </tr>
                </thead>
                <tbody>
                  {geo.wards.map((w: any) => (
                    <tr key={w.wardNumber}>
                      <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: 800 }}>
                        {npNum(w.wardNumber)}
                      </td>
                      <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>{w.name}</td>
                      <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', textAlign: 'right' }}>
                        {w.areaSqKm > 0 ? npText(w.areaSqKm) : '—'}
                      </td>
                      <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', fontWeight: 700 }}>
                        {w.chairperson || '—'}
                      </td>
                      <td style={{ padding: '0.36rem 0.42rem', border: '1px solid #CBD5E1', color: '#475569' }}>
                        {npText([w.phone, w.officeLocation].filter(Boolean).join(' • ')) || '—'}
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

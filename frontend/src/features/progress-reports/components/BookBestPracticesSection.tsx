import React from 'react';
import type { ThematicRecordItem } from '../../../api/reports';
import {
  getBestPracticeCategoryMeta,
  getLgoaDomain,
  getModuleSchema,
} from '../thematicModuleSchemas';
import { formatNprShort, npNum, npText } from '../progressReportsShared';
import { renderChapterMasthead } from './bookPublicationUtils';

export interface BookBestPracticesSectionProps {
  palikaName: string;
  bestPracticesList: ThematicRecordItem[];
  includeStoriesAndPhotos: boolean;
}

export const BookBestPracticesSection: React.FC<BookBestPracticesSectionProps> = ({
  palikaName,
  bestPracticesList,
  includeStoriesAndPhotos,
}) => {
  if (!bestPracticesList.length) return null;

  return (
    <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {renderChapterMasthead(
        'भाग ६ • स्थानीय तहका असल अभ्यास तथा गौरवका कार्यहरू',
        `६. ${palikaName}का नमुना असल अभ्यासहरूको सँगालो (${npNum(bestPracticesList.length)} वटा)`,
        'समस्या/पृष्ठभूमि, अवलम्बन गरिएको नवीन अभ्यास, ठोस नतिजा र अन्य स्थानीय तहले अनुकरण गर्न सक्ने पक्ष',
        '#065F46',
      )}

      {bestPracticesList.map((bp, idx) => {
        const td = bp.thematicData || {};
        const mod = getModuleSchema(bp.moduleKey);
        const dom = getLgoaDomain(mod.lgoaDomain);
        const catMeta = getBestPracticeCategoryMeta(td.bestPracticeCategory);

        return (
          <div
            key={bp.id}
            className="book-avoid-break"
            style={{
              border: '1px solid #CBD5E1',
              borderLeft: '4px solid #065F46',
              borderRadius: '6px',
              padding: '0.85rem 1rem',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.4rem', borderBottom: '1px solid #F1F5F9', paddingBottom: '0.4rem' }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#065F46' }}>
                  असल अभ्यास {npNum(idx + 1)} • {dom.titleNp} • {td.bestPracticeCategory ? catMeta.label : mod.category}
                </div>
                <h3 style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', margin: '0.15rem 0 0' }}>
                  {bp.assetName}
                </h3>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#475569', textAlign: 'right' }}>
                <strong>{bp.wardNumber > 0 ? `वडा नं. ${npNum(bp.wardNumber)}` : 'पालिकास्तर'}</strong> • आ.व. {npText(bp.fiscalYear)}
                <br />
                लाभान्वित: <strong>{npNum(bp.beneficiaryPopulation || 0)} जना</strong> • खर्च: <strong>{formatNprShort(bp.expenditureAmount)}</strong>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', fontSize: '0.75rem' }}>
              {td.baselineStatus && (
                <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #B91C1C' }}>
                  <strong style={{ color: '#991B1B', display: 'block', fontSize: '0.68rem' }}>पहिलेको अवस्था / चुनौती:</strong>
                  {npText(td.baselineStatus)}
                </div>
              )}
              {(td.innovationMethod || td.midterm2079Status) && (
                <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #0B3B66' }}>
                  <strong style={{ color: '#0B3B66', display: 'block', fontSize: '0.68rem' }}>
                    {td.innovationMethod ? 'नवीनतम अभ्यास / प्रक्रिया:' : 'क्रमागत् विकास चरण:'}
                  </strong>
                  {npText(td.innovationMethod || td.midterm2079Status)}
                </div>
              )}
              {(td.achievedMilestone || td.costOrTimeSavingNote) && (
                <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #065F46' }}>
                  <strong style={{ color: '#065F46', display: 'block', fontSize: '0.68rem' }}>मुख्य उपलब्धि र प्रभाव:</strong>
                  {npText([td.achievedMilestone, td.costOrTimeSavingNote].filter(Boolean).join(' • '))}
                </div>
              )}
              {td.replicabilityNote && (
                <div style={{ backgroundColor: '#F8FAFC', padding: '0.45rem 0.6rem', borderRadius: '4px', borderLeft: '2.5px solid #6D28D9' }}>
                  <strong style={{ color: '#5B21B6', display: 'block', fontSize: '0.68rem' }}>अनुकरणीय पक्ष:</strong>
                  {npText(td.replicabilityNote)}
                </div>
              )}
            </div>

            {td.narrativeHighlight && (
              <div style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.55 }}>
                {npText(td.narrativeHighlight)}
                {td.decisionOrPolicyRef ? ` (सन्दर्भ: ${npText(td.decisionOrPolicyRef)})` : ''}
              </div>
            )}

            {includeStoriesAndPhotos && (bp.beforePhotoUrl || bp.afterPhotoUrl) && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem', marginTop: '0.2rem' }}>
                {bp.beforePhotoUrl && (
                  <figure style={{ margin: 0 }}>
                    <img src={bp.beforePhotoUrl} alt="Before" style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #CBD5E1' }} />
                    <figcaption style={{ fontSize: '0.66rem', color: '#64748B', marginTop: '2px' }}>पहिले (Before)</figcaption>
                  </figure>
                )}
                {bp.afterPhotoUrl && (
                  <figure style={{ margin: 0 }}>
                    <img src={bp.afterPhotoUrl} alt="After" style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #CBD5E1' }} />
                    <figcaption style={{ fontSize: '0.66rem', color: '#065F46', fontWeight: 700, marginTop: '2px' }}>सम्पन्न पछि (After)</figcaption>
                  </figure>
                )}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
};

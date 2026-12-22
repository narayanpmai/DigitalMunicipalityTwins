import React from 'react';
import { npNum, npText } from '../progressReportsShared';
import { renderChapterMasthead } from './bookPublicationUtils';

export interface BookWardSnapshotsSectionProps {
  palikaName: string;
  filteredLiveWards: any[];
}

export const BookWardSnapshotsSection: React.FC<BookWardSnapshotsSectionProps> = ({
  palikaName,
  filteredLiveWards,
}) => {
  if (!filteredLiveWards.length) return null;

  return (
    <section className="book-page-break" style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {renderChapterMasthead(
        'भाग ३ • वडा नं. १ देखि ' + npNum(filteredLiveWards.length) + ' सम्मको विस्तृत वडा परिचय',
        `३. वडा नं. १ देखि ${npNum(filteredLiveWards.length)} सम्मको विस्तृत वडा परिचय`,
        `${palikaName} • वडा कार्यालयगत अद्यावधिक अभिलेख`,
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {filteredLiveWards.map((w: any) => {
          const wNo = Number(w.wardNo ?? w.wardNumber ?? 0);
          const bounds = w.boundaries || {};
          const hasBounds = bounds.east || bounds.west || bounds.north || bounds.south;
          return (
            <div
              key={wNo}
              className="book-avoid-break"
              style={{
                border: '1px solid #CBD5E1',
                borderTop: '3.5px solid #0B3B66',
                borderRadius: '8px',
                padding: '0.85rem 1rem',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.4rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.45rem', marginBottom: '0.55rem' }}>
                <div style={{ fontSize: '0.94rem', fontWeight: 900, color: '#0B3B66' }}>
                  वडा नं. {npNum(wNo)} — {w.name || `वडा नं. ${npNum(wNo)}`}
                </div>
                <div style={{ fontSize: '0.73rem', color: '#475569', fontWeight: 700 }}>
                  क्षेत्रफल: {w.areaSqKm ? `${npText(w.areaSqKm)} व.कि.मि.` : '—'} • जनसंख्या: {npNum(w.totalPopulation || w.population || 0)} • घरधुरी: {npNum(w.households || 0)}
                </div>
              </div>

              {w.description && (
                <p style={{ margin: '0 0 0.55rem', fontSize: '0.78rem', color: '#1E293B', lineHeight: 1.7, textAlign: 'justify', whiteSpace: 'pre-line' }}>
                  {w.description}
                </p>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', fontSize: '0.73rem', backgroundColor: '#F8FAFC', padding: '0.55rem 0.7rem', borderRadius: '6px' }}>
                <div><strong>वडा अध्यक्ष:</strong> {w.wardChairName || w.chairperson || '—'}</div>
                <div><strong>वडा सचिव:</strong> {w.secretary || '—'}</div>
                <div><strong>सम्पर्क:</strong> {w.phone ? npText(w.phone) : '—'}</div>
                <div><strong>कार्यालय स्थान:</strong> {w.officeLocation || '—'}</div>
                <div><strong>साक्षरता दर:</strong> {w.literacyRate ? `${npText(w.literacyRate)}%` : '—'}</div>
                <div><strong>विद्यालय / स्वास्थ्य:</strong> {npNum(w.schools || 0)} / {npNum(w.healthPosts || 0)}</div>
              </div>

              {w.mainSettlement && (
                <div style={{ marginTop: '0.45rem', fontSize: '0.74rem', color: '#334155' }}>
                  <strong>मुख्य बस्ती तथा टोलहरू:</strong> {w.mainSettlement}
                </div>
              )}

              {hasBounds && (
                <div style={{ marginTop: '0.4rem', fontSize: '0.72rem', color: '#475569', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.25rem 0.8rem' }}>
                  <span><strong>पूर्व:</strong> {bounds.east || '—'}</span>
                  <span><strong>पश्चिम:</strong> {bounds.west || '—'}</span>
                  <span><strong>उत्तर:</strong> {bounds.north || '—'}</span>
                  <span><strong>दक्षिण:</strong> {bounds.south || '—'}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

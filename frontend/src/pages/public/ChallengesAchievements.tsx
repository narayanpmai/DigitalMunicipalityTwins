import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trophy, TrendingUp, AlertCircle, Star } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { reportsApi } from '../../api/reports';
import { npNum, npText } from '../../features/progress-reports/progressReportsShared';

export const ChallengesAchievements: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: report, isLoading } = useQuery({
    queryKey: ['public-challenges-achievements', tenantId],
    queryFn: () => reportsApi.generateReport({ type: '5_year' }),
  });

  const achievements = (report?.bestPractices || []).slice(0, 8);
  const attentionItems = (report?.records || [])
    .filter((r) => r.condition === 'needs_repair' || r.condition === 'abandoned' || Number(r.physicalProgressPercent || 0) < 50)
    .slice(0, 8);

  return (
    <div style={{ padding: '2rem', maxWidth: '1160px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <Trophy size={30} color="#d97706" /> प्रमुख उपलब्धि तथा सुधार आवश्यक क्षेत्रहरू
        </h1>
        <p style={{ color: '#64748b', margin: '0.35rem 0 0' }}>
          {palikaName}को डेटाबेस अभिलेखमा आधारित प्रमाणित उपलब्धि र प्राथमिकतामा रहेका विषयहरू
        </p>
      </div>

      {isLoading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          विवरण लोड हुँदैछ...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
          <div style={{ backgroundColor: '#ffffff', padding: '1.6rem', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#065F46', margin: '0 0 1.15rem', fontSize: '1.08rem', fontWeight: 800 }}>
              <Trophy size={20} /> प्रमुख उपलब्धि तथा असल अभ्यास ({npNum(achievements.length)})
            </h3>
            {achievements.length === 0 ? (
              <p style={{ color: '#64748B', fontSize: '0.86rem' }}>
                हालसम्म असल अभ्यास वा प्रमुख उपलब्धि अभिलेख प्रविष्ट गरिएको छैन।
              </p>
            ) : (
              achievements.map((a) => (
                <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', marginBottom: '0.85rem', paddingBottom: '0.75rem', borderBottom: '1px solid #F1F5F9' }}>
                  <Star size={16} color="#d97706" style={{ marginTop: '3px', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>{a.assetName}</div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>
                      {npText(a.thematicData?.achievedMilestone || a.moduleTitleNepali)} • प्रगति: {npText(a.physicalProgressPercent)}%
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ backgroundColor: '#ffffff', padding: '1.6rem', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#b91c1c', margin: '0 0 1.15rem', fontSize: '1.08rem', fontWeight: 800 }}>
              <AlertCircle size={20} /> मर्मत / थप प्राथमिकता आवश्यक कार्यहरू ({npNum(attentionItems.length)})
            </h3>
            {attentionItems.length === 0 ? (
              <p style={{ color: '#64748B', fontSize: '0.86rem' }}>
                हाल मर्मत वा न्यून प्रगतिमा रहेका कुनै विशेष चुनौती अभिलेख छैनन्।
              </p>
            ) : (
              attentionItems.map((c) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', marginBottom: '0.85rem', paddingBottom: '0.75rem', borderBottom: '1px solid #F1F5F9' }}>
                  <TrendingUp size={16} color="#dc2626" style={{ marginTop: '3px', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.9rem' }}>{c.assetName}</div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>
                      {c.wardNumber > 0 ? `वडा नं. ${npNum(c.wardNumber)}` : 'पालिकास्तर'} • आ.व. {npText(c.fiscalYear)} • प्रगति: {npText(c.physicalProgressPercent)}%
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

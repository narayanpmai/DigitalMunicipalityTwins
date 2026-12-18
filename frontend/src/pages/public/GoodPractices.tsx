import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star, Award, Lightbulb, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTenant } from '../../context/TenantContext';
import { reportsApi } from '../../api/reports';
import {
  getBestPracticeCategoryMeta,
  getLgoaDomain,
  getModuleSchema,
} from '../../features/progress-reports/thematicModuleSchemas';
import { formatNprShort, npNum, npText } from '../../features/progress-reports/progressReportsShared';

export const GoodPractices: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data, isLoading } = useQuery({
    queryKey: ['public-good-practices', tenantId],
    queryFn: () => reportsApi.getThematicRecords({ bestPracticeOnly: true, limit: 100 }),
  });

  const items = data?.items || [];

  return (
    <div style={{ padding: '2rem', maxWidth: '1160px', margin: '0 auto' }}>
      <div
        style={{
          marginBottom: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.85rem',
              fontWeight: 800,
              color: '#0d1f3c',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              margin: 0,
            }}
          >
            <Award size={30} color="#065f46" /> असल अभ्यासहरू ({npNum(items.length)})
          </h1>
          <p style={{ color: '#64748b', margin: '0.35rem 0 0' }}>
            {palikaName}ले अवलम्बन गरेका प्रमाणित, उत्कृष्ट तथा अनुकरणीय अभ्यासहरू
          </p>
        </div>
        <Link
          to="/progress-reports?type=best_practice"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            backgroundColor: '#0B3B66',
            color: '#FFFFFF',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: '0.84rem',
          }}
        >
          <ExternalLink size={15} />
          <span>पूर्ण असल अभ्यास प्रतिवेदन हेर्नुहोस्</span>
        </Link>
      </div>

      {isLoading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          असल अभ्यास अभिलेख लोड हुँदैछ...
        </div>
      ) : items.length === 0 ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px dashed #CBD5E1' }}>
          {palikaName}को असल अभ्यास अभिलेख हालसम्म सार्वजनिक रूपमा प्रविष्ट गरिएको छैन।
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {items.map((bp, idx) => {
            const mod = getModuleSchema(bp.moduleKey);
            const dom = getLgoaDomain(mod.lgoaDomain);
            const td = bp.thematicData || {};
            const catMeta = getBestPracticeCategoryMeta(td.bestPracticeCategory);
            return (
              <div
                key={bp.id}
                style={{
                  backgroundColor: '#ffffff',
                  padding: '1.4rem 1.6rem',
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  borderLeft: `5px solid ${dom.color}`,
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.6rem' }}>
                  <h3 style={{ margin: 0, color: '#0f172a', fontWeight: 800, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Lightbulb size={18} color={dom.color} />
                    <span>
                      {npNum(idx + 1)}. {bp.assetName}
                    </span>
                  </h3>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ padding: '3px 10px', backgroundColor: dom.bgSoft, color: dom.color, borderRadius: '999px', fontSize: '0.74rem', fontWeight: 700 }}>
                      {dom.titleNp}
                    </span>
                    <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 700 }}>
                      {bp.wardNumber > 0 ? `वडा नं. ${npNum(bp.wardNumber)}` : 'पालिकास्तर'} • आ.व. {npText(bp.fiscalYear)}
                    </span>
                  </div>
                </div>

                {td.narrativeHighlight && (
                  <p style={{ color: '#334155', lineHeight: 1.68, margin: '0 0 0.75rem', fontSize: '0.88rem' }}>
                    {npText(td.narrativeHighlight)}
                  </p>
                )}

                {(td.baselineStatus || td.achievedMilestone || td.replicabilityNote) && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.55rem', marginBottom: '0.75rem', fontSize: '0.8rem' }}>
                    {td.baselineStatus && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.5rem 0.7rem', borderRadius: '6px', borderLeft: '3px solid #DC2626' }}>
                        <strong style={{ color: '#991B1B' }}>पहिलेको अवस्था: </strong>
                        {npText(td.baselineStatus)}
                      </div>
                    )}
                    {td.achievedMilestone && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.5rem 0.7rem', borderRadius: '6px', borderLeft: '3px solid #059669' }}>
                        <strong style={{ color: '#065F46' }}>मुख्य उपलब्धि: </strong>
                        {npText(td.achievedMilestone)}
                      </div>
                    )}
                    {td.replicabilityNote && (
                      <div style={{ backgroundColor: '#F8FAFC', padding: '0.5rem 0.7rem', borderRadius: '6px', borderLeft: '3px solid #6D28D9' }}>
                        <strong style={{ color: '#5B21B6' }}>अनुकरणीय पक्ष: </strong>
                        {npText(td.replicabilityNote)}
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.78rem', color: '#475569' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#065F46', fontWeight: 700 }}>
                    <Star size={14} fill="#059669" color="#059669" />
                    <span>{catMeta.label}</span>
                  </div>
                  <span>
                    लाभान्वित: <strong>{npNum(bp.beneficiaryPopulation || 0)} जना</strong> • खर्च:{' '}
                    <strong>{formatNprShort(bp.expenditureAmount)}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BarChart3, Globe, ExternalLink, CheckCircle2 } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { reportsApi } from '../../api/reports';
import { formatNprShort, npNum, npText } from '../../features/progress-reports/progressReportsShared';

export const DigitalReport: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: kpis } = useQuery({
    queryKey: ['public-digital-kpis', tenantId],
    queryFn: () => reportsApi.getDashboardKpis(),
  });

  const { data: recordsData, isLoading } = useQuery({
    queryKey: ['public-digital-records', tenantId],
    queryFn: () => reportsApi.getThematicRecords({ moduleKey: 15, limit: 100 }),
  });

  const items = recordsData?.items || [];

  return (
    <div style={{ padding: '2rem', maxWidth: '1160px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <BarChart3 size={30} color="#0284c7" /> डिजिटल सुशासन तथा ई-सेवा प्रतिवेदन
          </h1>
          <p style={{ color: '#64748b', margin: '0.35rem 0 0' }}>
            {palikaName}को सूचना प्रविधि, ई-सिफारिस र डिजिटल सेवा प्रवाहको वास्तविक अभिलेख
          </p>
        </div>
        <Link
          to="/progress-reports"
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
          <span>सार्वजनिक प्रगति पोष्टर</span>
        </Link>
      </div>

      {/* Live KPI Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'जारी ई-प्रमाणपत्र', val: `${npNum(kpis?.eServicesIssuedCount ?? 0)} वटा` },
          { label: 'अनलाइन घरनक्सा (e-BPS)', val: `${npNum(kpis?.ebpsApprovedCount ?? 0)} वटा` },
          { label: 'गुनासो समाधान', val: `${npNum(kpis?.complaintsResolved ?? 0)} / ${npNum(kpis?.complaintsTotal ?? 0)}` },
          { label: 'डिजिटल सुशासन अभिलेख', val: `${npNum(items.length)} वटा` },
        ].map((tile, idx) => (
          <div key={idx} style={{ backgroundColor: '#FFFFFF', padding: '1.1rem', borderRadius: '10px', border: '1px solid #E2E8F0', borderTop: '3px solid #0B3B66' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700 }}>{tile.label}</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0F172A', marginTop: '0.25rem' }}>{tile.val}</div>
          </div>
        ))}
      </div>

      {isLoading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
          डिजिटल सुशासन अभिलेख लोड हुँदैछ...
        </div>
      ) : items.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px dashed #CBD5E1' }}>
          {palikaName}को डिजिटल सुशासन विषयगत अभिलेख प्रविष्ट भएपछि यहाँ स्वतः देखिनेछ।
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {items.map((r) => (
            <div key={r.id} style={{ backgroundColor: '#ffffff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Globe size={18} color="#0284c7" />
                <h4 style={{ margin: 0, fontWeight: 800, color: '#0f172a', fontSize: '0.96rem' }}>{r.assetName}</h4>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: '0.5rem' }}>
                आ.व. {npText(r.fiscalYear)} • {r.wardNumber > 0 ? `वडा नं. ${npNum(r.wardNumber)}` : 'पालिकास्तर'} • खर्च: {formatNprShort(r.expenditureAmount)}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: '#065F46', fontWeight: 700 }}>
                <CheckCircle2 size={14} /> प्रगति: {npText(r.physicalProgressPercent)}%
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

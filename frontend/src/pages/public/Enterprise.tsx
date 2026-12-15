import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, Factory, Users, TrendingUp } from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export const Enterprise: React.FC = () => {
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: bizStats } = useQuery({
    queryKey: ['public-enterprise-biz-stats'],
    queryFn: () => api.get<any>('/businesses/stats').catch(() => ({})),
    staleTime: 1000 * 60 * 5,
  });

  const totalRegistered = Number(bizStats?.totalRegistered || 0);
  const activeCount = Number(bizStats?.activeCount || 0);
  const totalEmployees = Number(bizStats?.totalEmployeeCount || 0);
  const categoryBreakdown: Record<string, number> = bizStats?.categoryBreakdown || {};
  const categories = Object.entries(categoryBreakdown).sort((a, b) => Number(b[1]) - Number(a[1]));

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Briefcase size={32} color="#d97706" /> उद्यम तथा उद्योग — {palikaName}
        </h1>
        <p style={{ color: '#64748b' }}>पालिकामा दर्ता तथा सञ्चालित साना तथा मझौला उद्यमहरूको प्रत्यक्ष विवरण</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {[
          { label: 'जम्मा दर्ता उद्यम', value: toNp(totalRegistered), color: '#d97706', icon: <Factory size={28} color="#d97706" /> },
          { label: 'प्रत्यक्ष रोजगारी', value: toNp(totalEmployees), color: '#0284c7', icon: <Users size={28} color="#0284c7" /> },
          { label: 'सक्रिय उद्यम', value: toNp(activeCount), color: '#16a34a', icon: <TrendingUp size={28} color="#16a34a" /> },
        ].map((s) => (
          <div key={s.label} style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>{s.icon}</div>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, color: s.color, margin: '0 0 0.25rem 0' }}>{s.value}</h2>
            <p style={{ color: '#64748b', margin: 0 }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <h4 style={{ color: '#0d1f3c', marginBottom: '1.5rem' }}>उद्यम वर्गीकरण</h4>
        {categories.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>यस पालिकामा हालसम्म उद्यम वर्गीकरण तथ्याङ्क प्रविष्ट गरिएको छैन।</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {categories.map(([type, count]) => (
              <div key={type} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                <span style={{ color: '#334155', fontWeight: 500 }}>{type}</span>
                <span style={{ color: '#d97706', fontWeight: 700 }}>{toNp(count)} वटा</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

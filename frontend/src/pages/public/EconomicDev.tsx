import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, Banknote, Factory, BarChart2 } from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);
const formatNprShort = (amount: number): string => {
  if (!amount) return 'रु. ०';
  if (amount >= 1e7) return `रु. ${toNp((amount / 1e7).toFixed(2))} करोड`;
  if (amount >= 1e5) return `रु. ${toNp((amount / 1e5).toFixed(2))} लाख`;
  return `रु. ${toNp(Math.round(amount).toLocaleString('en-IN'))}`;
};

export const EconomicDev: React.FC = () => {
  const { settings } = useTenant();
  const { activeFiscalYear } = useFiscalYear();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: dashStats } = useQuery({
    queryKey: ['public-econ-dashboard'],
    queryFn: () => api.get<any>('/dashboard/stats').catch(() => ({})),
    staleTime: 1000 * 60 * 5,
  });

  const { data: revStats } = useQuery({
    queryKey: ['public-econ-revenue'],
    queryFn: () => api.get<any>('/revenue/stats').catch(() => ({})),
    staleTime: 1000 * 60 * 5,
  });

  const { data: bizStats } = useQuery({
    queryKey: ['public-econ-business'],
    queryFn: () => api.get<any>('/businesses/stats').catch(() => ({})),
    staleTime: 1000 * 60 * 5,
  });

  const totalBudget = Number(dashStats?.totalBudget || dashStats?.budget?.totalAllocated || 0);
  const totalSpent = Number(dashStats?.totalSpent || dashStats?.budget?.totalSpent || 0);
  const spendPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  const totalRevenue = Number(revStats?.totalRevenue || dashStats?.totalRevenue || 0);
  const totalEnterprises = Number(bizStats?.totalRegistered || 0);

  const categoryBreakdown: Record<string, number> = bizStats?.categoryBreakdown || {};
  const catEntries = Object.entries(categoryBreakdown).sort((a, b) => Number(b[1]) - Number(a[1]));
  const catTotal = catEntries.reduce((acc, [, v]) => acc + Number(v || 0), 0);

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <TrendingUp size={32} color="#16a34a" /> आर्थिक विकास — {palikaName}
        </h1>
        <p style={{ color: '#64748b' }}>आर्थिक वर्ष {activeFiscalYear} को बजेट, राजस्व संकलन र व्यवसाय क्षेत्रको प्रत्यक्ष विवरण</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {[
          { label: 'वार्षिक बजेट', value: formatNprShort(totalBudget), color: '#0284c7', icon: <Banknote size={28} color="#0284c7" /> },
          { label: 'राजस्व संकलन', value: formatNprShort(totalRevenue), color: '#16a34a', icon: <TrendingUp size={28} color="#16a34a" /> },
          { label: 'बजेट खर्च प्रतिशत', value: `${toNp(spendPct)}%`, color: '#d97706', icon: <BarChart2 size={28} color="#d97706" /> },
          { label: 'दर्ता व्यवसाय / उद्योग', value: toNp(totalEnterprises), color: '#7c3aed', icon: <Factory size={28} color="#7c3aed" /> },
        ].map((s) => (
          <div key={s.label} style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>{s.icon}</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, color: s.color, margin: '0 0 0.25rem 0' }}>{s.value}</h3>
            <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <h4 style={{ color: '#0d1f3c', marginBottom: '1.5rem' }}>व्यवसाय तथा आर्थिक क्षेत्रगत वितरण (प्रत्यक्ष डाटाबेस)</h4>
        {catEntries.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>यस पालिकाको क्षेत्रगत व्यवसाय तथ्याङ्क हालसम्म प्रविष्ट गरिएको छैन।</p>
        ) : (
          catEntries.slice(0, 8).map(([name, count]) => {
            const pct = catTotal > 0 ? Math.round((Number(count) / catTotal) * 100) : 0;
            return (
              <div key={name} style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ color: '#334155', fontWeight: 500 }}>{name}</span>
                  <span style={{ color: '#0284c7', fontWeight: 700 }}>{toNp(count)} ({toNp(pct)}%)</span>
                </div>
                <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px' }}>
                  <div style={{ height: '100%', width: `${pct}%`, backgroundColor: '#0284c7', borderRadius: '4px', transition: 'width 0.5s ease' }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

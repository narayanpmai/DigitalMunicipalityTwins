import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Beef, Milk, Egg, TrendingUp } from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export const Livestock: React.FC = () => {
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: records = [] } = useQuery({
    queryKey: ['public-livestock-records'],
    queryFn: () => api.get<any[]>('/livestock/').catch(() => []),
    staleTime: 1000 * 60 * 5,
  });

  const rows = Array.isArray(records) ? records : [];
  const sumMatching = (keywords: string[]) =>
    rows
      .filter((r: any) => {
        const name = String(r.species || r.animalType || r.type || r.name || '').toLowerCase();
        return keywords.some((k) => name.includes(k));
      })
      .reduce((acc: number, r: any) => acc + Number(r.count || r.population || r.totalCount || 0), 0);

  const cattle = sumMatching(['गाई', 'भैंसी', 'cow', 'buffalo', 'cattle']);
  const goats = sumMatching(['बाख्रा', 'भेडा', 'goat', 'sheep']);
  const yak = sumMatching(['याक', 'चौंरी', 'yak', 'chauri']);
  const poultry = sumMatching(['कुखुरा', 'हाँस', 'poultry', 'chicken']);
  const totalMilk = rows.reduce((acc: number, r: any) => acc + Number(r.milkProductionLiters || r.milk_production || 0), 0);
  const totalMeat = rows.reduce((acc: number, r: any) => acc + Number(r.meatProductionKg || r.meat_production || 0), 0);
  const totalEggs = rows.reduce((acc: number, r: any) => acc + Number(r.eggProduction || r.eggs || 0), 0);

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Beef size={32} color="#d97706" /> पशुपन्छी तथा डेरी विकास — {palikaName}
        </h1>
        <p style={{ color: '#64748b' }}>पालिकाको पशुपन्छी पालन, उत्पादन र बजारीकरणको प्रत्यक्ष डाटाबेस विवरण</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {[
          { label: 'गाई/भैंसी', value: toNp(cattle.toLocaleString('en-IN')), emoji: '🐄', color: '#d97706' },
          { label: 'भेडा/बाख्रा', value: toNp(goats.toLocaleString('en-IN')), emoji: '🐑', color: '#16a34a' },
          { label: 'याक/चौंरी', value: toNp(yak.toLocaleString('en-IN')), emoji: '🐂', color: '#0284c7' },
          { label: 'कुखुरा/पन्छी', value: toNp(poultry.toLocaleString('en-IN')), emoji: '🐔', color: '#e11d48' },
        ].map((s) => (
          <div key={s.label} style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center', borderTop: `4px solid ${s.color}` }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{s.emoji}</div>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, color: s.color, margin: 0 }}>{s.value}</h2>
            <p style={{ color: '#64748b', margin: 0 }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <h4 style={{ color: '#0d1f3c', marginBottom: '1.5rem' }}>उत्पादन विवरण (वार्षिक • जम्मा {toNp(rows.length)} अभिलेख)</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          {[
            { label: 'दूध उत्पादन', value: `${toNp(totalMilk.toLocaleString('en-IN'))} लिटर`, icon: <Milk size={24} color="#0284c7" /> },
            { label: 'अण्डा उत्पादन', value: `${toNp(totalEggs.toLocaleString('en-IN'))} थान`, icon: <Egg size={24} color="#d97706" /> },
            { label: 'मासु उत्पादन', value: `${toNp(totalMeat.toLocaleString('en-IN'))} केजी`, icon: <TrendingUp size={24} color="#16a34a" /> },
          ].map((p) => (
            <div key={p.label} style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {p.icon}
              <div>
                <h5 style={{ margin: 0, fontWeight: 700, color: '#0f172a' }}>{p.value}</h5>
                <span style={{ color: '#64748b', fontSize: '0.875rem' }}>{p.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

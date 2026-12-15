import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Heart, Baby, UserCheck, HandHeart } from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export const SocialDev: React.FC = () => {
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: ssStats } = useQuery({
    queryKey: ['public-social-dev-ss-stats'],
    queryFn: () => api.get<any>('/social-security/stats').catch(() => ({})),
    staleTime: 1000 * 60 * 5,
  });

  const totalBeneficiaries = Number(ssStats?.totalBeneficiaries || 0);
  const byCategory: Record<string, number> = ssStats?.byCategory || {};
  const countMatching = (keys: string[]) =>
    Object.entries(byCategory)
      .filter(([k]) => keys.some((kw) => k.toLowerCase().includes(kw)))
      .reduce((acc, [, v]) => acc + Number(v || 0), 0);

  const seniorCount = countMatching(['ज्येष्ठ', 'वृद्ध', 'senior', 'elderly']);
  const childCount = countMatching(['बाल', 'child']);
  const singleWomenCount = countMatching(['एकल', 'विधवा', 'single', 'widow']);

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <HandHeart size={32} color="#e11d48" /> सामाजिक विकास — {palikaName}
        </h1>
        <p style={{ color: '#64748b' }}>सामाजिक सुरक्षा, गरिबी न्यूनीकरण र सामुदायिक विकास कार्यक्रमहरूको प्रत्यक्ष विवरण</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {[
          { label: 'सामाजिक सुरक्षा लाभार्थी', value: toNp(totalBeneficiaries.toLocaleString('en-IN')), color: '#e11d48', icon: <Heart size={28} color="#e11d48" /> },
          { label: 'ज्येष्ठ नागरिक भत्ता', value: toNp(seniorCount.toLocaleString('en-IN')), color: '#d97706', icon: <UserCheck size={28} color="#d97706" /> },
          { label: 'बाल पोषण लाभार्थी', value: toNp(childCount.toLocaleString('en-IN')), color: '#0284c7', icon: <Baby size={28} color="#0284c7" /> },
          { label: 'एकल महिला लाभार्थी', value: toNp(singleWomenCount.toLocaleString('en-IN')), color: '#16a34a', icon: <HandHeart size={28} color="#16a34a" /> },
        ].map((s) => (
          <div key={s.label} style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>{s.icon}</div>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, color: s.color, margin: '0 0 0.25rem 0' }}>{s.value}</h2>
            <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <h4 style={{ color: '#0d1f3c', marginBottom: '1.5rem' }}>सामाजिक सुरक्षा भत्ताका प्रचलित दरहरू (नेपाल सरकार)</h4>
        {[
          { type: 'जेष्ठ नागरिक भत्ता (६८ वर्ष+)', amount: 'रु. ४,०००/महिना' },
          { type: 'एकल महिला तथा विधवा भत्ता', amount: 'रु. २,६६०/महिना' },
          { type: 'पूर्ण अशक्त अपाङ्गता भत्ता (क वर्ग)', amount: 'रु. ३,९९०/महिना' },
          { type: 'बाल पोषण भत्ता', amount: 'रु. ५३२/महिना' },
        ].map((b) => (
          <div key={b.type} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: '#f8fafc', borderRadius: '8px', marginBottom: '0.75rem' }}>
            <span style={{ color: '#334155', fontWeight: 500 }}>{b.type}</span>
            <span style={{ color: '#16a34a', fontWeight: 700 }}>{b.amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

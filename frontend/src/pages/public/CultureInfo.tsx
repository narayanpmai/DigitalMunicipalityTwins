import React from 'react';
import { Music, Palette, Calendar, Heart } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';

export const CultureInfo: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  return (
  <div style={{ padding: '2rem' }}>
    <div style={{ marginBottom: '2rem' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Palette size={32} color="#7c3aed" /> संस्कृति, धर्म तथा परम्परा
      </h1>
      <p style={{ color: '#64748b' }}>{palikaName}को विविध सांस्कृतिक सम्पदा र परम्पराहरू</p>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
      {[
        { title: 'प्रमुख जातजाति', items: isPanchpokhari ? ['तामाङ', 'शेर्पा', 'नेवार', 'ब्राह्मण', 'क्षेत्री'] : ['ब्राह्मण', 'क्षेत्री', 'जनजाति', 'मधेसी/दलित', 'अन्य'], color: '#7c3aed' },
        { title: 'प्रमुख भाषाहरू', items: isPanchpokhari ? ['तामाङ', 'नेपाली', 'शेर्पा', 'नेवारी'] : ['नेपाली', 'मातृभाषा / स्थानीय भाषा'], color: '#0284c7' },
        { title: 'धर्म', items: ['हिन्दू', 'बौद्ध', 'किराँत/अन्य'], color: '#d97706' },
      ].map(c => (
        <div key={c.title} style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderTop: `4px solid ${c.color}` }}>
          <h5 style={{ color: c.color, marginBottom: '1rem', fontWeight: 700 }}>{c.title}</h5>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {c.items.map(item => (
              <li key={item} style={{ padding: '0.4rem 0', borderBottom: '1px solid #f1f5f9', color: '#334155', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Heart size={14} color={c.color} /> {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
    <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
      <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0d1f3c', marginBottom: '1.5rem' }}>
        <Calendar size={24} color="#7c3aed" /> प्रमुख पर्वहरू
      </h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {(isPanchpokhari ? ['पाँचपोखरी मेला (जनैपूर्णिमा)', 'तामाङ लोसार', 'ल्होसार', 'देउसी-भैलो', 'इन्द्रजात्रा'] : ['दशैं / तिहार', 'छठ / माघे संक्रान्ति', 'लोसार / उधौली', 'स्थानीय जात्रा तथा मेला']).map(f => (
          <div key={f} style={{ padding: '0.75rem 1rem', backgroundColor: '#f5f3ff', borderRadius: '8px', color: '#4c1d95', fontWeight: 500, fontSize: '0.9rem' }}>
            🎉 {f}
          </div>
        ))}
      </div>
    </div>
  </div>
  );
};

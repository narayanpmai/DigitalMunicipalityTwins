import React from 'react';
import { Star, Award, ThumbsUp, Lightbulb } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';

export const GoodPractices: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  return (
  <div style={{ padding: '2rem' }}>
    <div style={{ marginBottom: '2rem' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Award size={32} color="#d97706" /> असल अभ्यासहरू
      </h1>
      <p style={{ color: '#64748b' }}>{palikaName}ले अवलम्बन गरेका उत्कृष्ट र अनुकरणीय अभ्यासहरू</p>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {[
        {
          title: 'डिजिटल ट्विन प्रणाली',
          category: 'प्रविधि',
          desc: 'GIS आधारित म्युनिसिपल डिजिटल ट्विन प्रणाली लागू गरी नागरिकलाई रियल-टाइम तथ्याङ्क उपलब्ध गराइयो।',
          award: 'राष्ट्रिय डिजिटल सुशासन अभ्यास',
          color: '#0284c7',
        },
        {
          title: isPanchpokhari ? 'पाँचपोखरी संरक्षण अभियान' : 'स्थानीय पर्यावरण तथा सम्पदा संरक्षण अभियान',
          category: 'वातावरण',
          desc: 'समुदाय सहभागितामा स्थानीय प्राकृतिक स्रोत तथा सम्पदा क्षेत्रको संरक्षण र पर्यावरणीय पर्यटन विकास गरिएको।',
          award: 'हरित पालिका अभ्यास',
          color: '#16a34a',
        },
        {
          title: '१००% खोप अभियान',
          category: 'स्वास्थ्य',
          desc: 'सम्पूर्ण वडामा स्वयंसेवकहरू परिचालन गरी दुर्गम क्षेत्रमा पनि खोप पुर्याउन सफलता हासिल।',
          award: 'स्वास्थ्य उत्कृष्टता पुरस्कार २०८०',
          color: '#e11d48',
        },
      ].map(p => (
        <div key={p.title} style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: `5px solid ${p.color}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h4 style={{ margin: 0, color: '#0f172a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Lightbulb size={20} color={p.color} /> {p.title}
            </h4>
            <span style={{ padding: '4px 12px', backgroundColor: `${p.color}20`, color: p.color, borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600 }}>{p.category}</span>
          </div>
          <p style={{ color: '#334155', lineHeight: '1.7', margin: '0 0 1rem 0' }}>{p.desc}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#d97706' }}>
            <Star size={16} fill="#d97706" />
            <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{p.award}</span>
          </div>
        </div>
      ))}
    </div>
  </div>
  );
};

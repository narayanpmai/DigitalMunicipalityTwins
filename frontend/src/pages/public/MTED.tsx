import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap, BookOpen } from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export const MTED: React.FC = () => {
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';

  const { data: programsRaw } = useQuery({
    queryKey: ['public-mted-training-programs'],
    queryFn: () => api.get<any>('/open-training/public-programs').catch(() => []),
    staleTime: 1000 * 60 * 5,
  });

  const { data: empStats } = useQuery({
    queryKey: ['public-mted-emp-stats'],
    queryFn: () => api.get<any>('/employment/stats').catch(() => ({})),
    staleTime: 1000 * 60 * 5,
  });

  const programs: any[] = Array.isArray(programsRaw) ? programsRaw : programsRaw?.programs || programsRaw?.items || [];
  const totalSeats = programs.reduce((acc, p) => acc + Number(p.maxParticipants || p.seats || p.quota || 0), 0);
  const totalRegistered = Number(empStats?.totalRegistered || 0);
  const totalDeployed = Number(empStats?.totalDeployed || 0);

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0d1f3c', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <GraduationCap size={32} color="#0284c7" /> प्राविधिक शिक्षा तथा सीप विकास (MTED) — {palikaName}
        </h1>
        <p style={{ color: '#64748b' }}>प्राविधिक तथा व्यावसायिक सीप विकास कार्यक्रम र रोजगार सेवा केन्द्रको प्रत्यक्ष विवरण</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {[
          { label: 'सक्रिय तालिम कार्यक्रम', value: toNp(programs.length), color: '#0284c7' },
          { label: 'कुल तालिम सिट', value: toNp(totalSeats), color: '#16a34a' },
          { label: 'दर्ता श्रमिक / युवा', value: toNp(totalRegistered), color: '#d97706' },
          { label: 'रोजगार खटाइएका', value: toNp(totalDeployed), color: '#e11d48' },
        ].map((s) => (
          <div key={s.label} style={{ backgroundColor: '#ffffff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center', borderTop: `4px solid ${s.color}` }}>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 700, color: s.color, margin: '0 0 0.5rem 0' }}>{s.value}</h2>
            <p style={{ color: '#64748b', margin: 0 }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <h4 style={{ color: '#0d1f3c', marginBottom: '1.5rem' }}>सञ्चालित तालिम तथा प्रशिक्षण कार्यक्रमहरू</h4>
        {programs.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>हाल कुनै खुला तालिम कार्यक्रम प्रकाशित छैन। नयाँ तालिम खुल्ने बित्तिकै यहाँ देखिनेछ।</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            {programs.map((p: any, i: number) => (
              <div key={p.id || i} style={{ padding: '1rem', backgroundColor: '#eff6ff', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <BookOpen size={18} color="#0284c7" />
                <span style={{ color: '#1e40af', fontWeight: 500 }}>{p.title || p.titleNp || p.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

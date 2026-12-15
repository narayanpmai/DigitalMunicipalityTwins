import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Users, Phone, Mail, Award, CheckCircle2, Loader2 } from 'lucide-react';
import { useTenant } from '../../context/TenantContext';
import { representativesApi } from '../../api/representatives';
import { api } from '../../api/client';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export const AdminInfoPage: React.FC = () => {
  const { settings } = useTenant();
  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const totalWards = Math.max(1, Number(settings?.total_wards || 8));
  const headquarters = settings?.headquarters || settings?.address || '—';
  const establishedYear = (settings as any)?.established_year || '२०७३';

  const { data: rawReps = [], isLoading: repsLoading } = useQuery({
    queryKey: ['admin-info-representatives'],
    queryFn: () => representativesApi.getAll(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: rawEmployees = [], isLoading: empLoading } = useQuery({
    queryKey: ['admin-info-employees'],
    queryFn: () => api.get<any>('/employees').catch(() => []),
    staleTime: 1000 * 60 * 5,
  });

  const officials = React.useMemo(() => {
    const repsArr = Array.isArray(rawReps) ? rawReps : (rawReps as any)?.data || [];
    const empsArr = Array.isArray(rawEmployees) ? rawEmployees : (rawEmployees as any)?.data || [];

    const repItems = repsArr.slice(0, 12).map((r: any) => {
      const pos = r.position || r.designation || r.role || 'जनप्रतिनिधि';
      const isHead =
        pos.includes('अध्यक्ष') ||
        pos.includes('प्रमुख') ||
        pos.includes('Mayor') ||
        pos.includes('Chair');
      return {
        name: r.name || r.fullName || r.full_name || '—',
        role: r.wardNumber || r.ward_number ? `${pos} (वडा नं. ${toNp(r.wardNumber || r.ward_number)})` : pos,
        phone: r.phone || r.mobile || '—',
        email: r.email || '—',
        isHead: isHead && !pos.includes('उपाध्यक्ष') && !pos.includes('उपप्रमुख') && !pos.includes('वडा'),
      };
    });

    const cao = empsArr.find((e: any) => {
      const des = String(e.designation || e.position || e.role || '').toLowerCase();
      return des.includes('प्रमुख प्रशासकीय') || des.includes('cao') || des.includes('chief administrative');
    });
    if (cao) {
      repItems.splice(Math.min(2, repItems.length), 0, {
        name: cao.name || cao.fullName || cao.full_name || '—',
        role: cao.designation || cao.position || 'प्रमुख प्रशासकीय अधिकृत',
        phone: cao.phone || cao.mobile || '—',
        email: cao.email || '—',
        isHead: false,
      });
    }

    return repItems;
  }, [rawReps, rawEmployees]);

  const isLoading = repsLoading || empLoading;

  return (
    <div style={{ padding: '2rem', width: '100%', fontFamily: "'Outfit', 'Noto Sans Devanagari', sans-serif" }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Building2 size={32} color="var(--primary)" />
          प्रशासनिक अवस्था — {palikaName}
        </h1>
        <p style={{ color: '#64748b', fontSize: '1rem' }}>{palikaName}को प्रशासनिक विवरण तथा जनप्रतिनिधिहरूको आधिकारिक जानकारी</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', borderTop: '4px solid #0284c7' }}>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, color: '#0284c7', margin: '0 0 0.5rem 0' }}>{toNp(totalWards)}</h1>
          <h5 style={{ color: '#64748b', margin: 0, fontWeight: 500 }}>जम्मा वडाहरू</h5>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', borderTop: '4px solid #16a34a' }}>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16a34a', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            {headquarters}
          </h1>
          <h5 style={{ color: '#64748b', margin: 0, fontWeight: 500 }}>पालिका केन्द्र / ठेगाना</h5>
        </div>

        <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '1.5rem', textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', borderTop: '4px solid #d97706' }}>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, color: '#d97706', margin: '0 0 0.5rem 0' }}>{toNp(establishedYear)}</h1>
          <h5 style={{ color: '#64748b', margin: 0, fontWeight: 500 }}>स्थापना वर्ष</h5>
        </div>
      </div>

      <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Users size={24} color="var(--primary)" />
          <h4 style={{ margin: 0, fontWeight: 700, color: '#0f172a' }}>जनप्रतिनिधि तथा प्रशासनिक नेतृत्व विवरण</h4>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <div className="dt-responsive-table-wrapper">
            {isLoading ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                <Loader2 size={20} className="animate-spin" />
                <span>विवरण लोड हुँदैछ...</span>
              </div>
            ) : officials.length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                यस पालिकाको जनप्रतिनिधि विवरण हालसम्म प्रविष्ट गरिएको छैन।
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ backgroundColor: '#f8fafc' }}>
                  <tr>
                    <th style={{ padding: '1rem 1.5rem', color: '#475569', fontWeight: 600, fontSize: '0.9rem', borderBottom: '1px solid #e2e8f0' }}>नाम</th>
                    <th style={{ padding: '1rem 1.5rem', color: '#475569', fontWeight: 600, fontSize: '0.9rem', borderBottom: '1px solid #e2e8f0' }}>पद</th>
                    <th style={{ padding: '1rem 1.5rem', color: '#475569', fontWeight: 600, fontSize: '0.9rem', borderBottom: '1px solid #e2e8f0' }}>सम्पर्क नम्बर</th>
                    <th style={{ padding: '1rem 1.5rem', color: '#475569', fontWeight: 600, fontSize: '0.9rem', borderBottom: '1px solid #e2e8f0' }}>इमेल</th>
                  </tr>
                </thead>
                <tbody>
                  {officials.map((official: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.2s' }}>
                      <td style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: official.isHead ? '#e0f2fe' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: official.isHead ? '#0284c7' : '#64748b' }}>
                          {official.isHead ? <Award size={20} /> : <CheckCircle2 size={20} />}
                        </div>
                        <span style={{ fontWeight: 600, color: '#0f172a' }}>{official.name}</span>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem' }}>
                        <span style={{
                          padding: '0.25rem 0.75rem', borderRadius: '50px', fontSize: '0.85rem', fontWeight: 600,
                          backgroundColor: official.isHead ? '#0ea5e9' : '#64748b', color: 'white'
                        }}>
                          {official.role}
                        </span>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem', color: '#475569' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Phone size={16} />
                          {official.phone}
                        </div>
                      </td>
                      <td style={{ padding: '1.25rem 1.5rem', color: '#475569' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Mail size={16} />
                          {official.email}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

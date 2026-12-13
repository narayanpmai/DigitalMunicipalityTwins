import React from 'react';
import { Printer, X, FileText } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTenant } from '../../../context/TenantContext';
import { municipalityApi } from '../../../api/municipality';
import { demographicsApi } from '../../../api/demographics';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const PalikaFactsheetModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { settings, tenantId } = useTenant();

  const { data: profile } = useQuery({
    queryKey: ['municipality-profile', tenantId],
    queryFn: () => municipalityApi.getProfile(),
    enabled: isOpen,
  });

  const { data: dbWards = [] } = useQuery({
    queryKey: ['wards-profile', tenantId],
    queryFn: () => municipalityApi.getWards(),
    enabled: isOpen,
  });

  const { data: censusData } = useQuery({
    queryKey: ['census-2021', tenantId],
    queryFn: () => demographicsApi.getCensus2021(),
    enabled: isOpen,
  });

  if (!isOpen) return null;

  const palikaName = profile?.nameNp || profile?.name || settings?.palika_name || 'स्थानीय तह';
  const isMun = palikaName.includes('नगरपालिका') && !palikaName.includes('गाउँपालिका');
  const officeTitle = settings?.office_title || (isMun ? 'नगर कार्यपालिकाको कार्यालय' : 'गाउँ कार्यपालिकाको कार्यालय');
  const district = profile?.district || settings?.district || '';
  const province = profile?.province || settings?.province || 'बागमती प्रदेश';
  const headquarters = profile?.headquarters || settings?.headquarters || '';
  const areaSqKm = profile?.totalAreaSqKm || censusData?.overview?.area_sq_km || 0;
  const totalWards = profile?.totalWards || Number(settings?.total_wards || dbWards.length || 8);
  const elevation = profile?.elevationMeters || censusData?.overview?.elevation_meters || '-';

  const demo: any = profile?.demographics || {};
  const totalPop = censusData?.overview?.total_population || profile?.totalPopulation || demo.totalPopulation || 0;
  const malePop = censusData?.overview?.male_population || demo.male || 0;
  const femalePop = censusData?.overview?.female_population || demo.female || 0;
  const totalHh = censusData?.overview?.total_households || profile?.totalHouseholds || demo.households || 0;
  const avgFam = censusData?.overview?.average_household_size || demo.averageFamilySize || (totalHh ? (totalPop / totalHh).toFixed(2) : '-');
  const literacy = censusData?.overview?.literacy_rate || demo.literacyRate || '-';
  const maleLit = censusData?.overview?.male_literacy_rate || demo.maleLiteracyRate || '-';
  const femaleLit = censusData?.overview?.female_literacy_rate || demo.femaleLiteracyRate || '-';

  const topCastes = (censusData?.caste_ethnicity || []).slice(0, 3)
    .map((c: any) => `${c.name_np} (${toNepaliDigits(c.percentage)}%)`)
    .join(', ');

  const housing = censusData?.housing_and_amenities || {};
  const currentDate = new Date().toISOString().slice(0, 10);

  const wardRows = (Array.isArray(dbWards) && dbWards.length > 0 ? dbWards : (censusData?.wards || []))
    .map((w: any) => {
      const wNo = w.wardNo || w.wardNumber || w.ward_number || w.ward_no;
      const censusW = (censusData?.wards || []).find((cw: any) => Number(cw.ward_no) === Number(wNo));
      return {
        w: wNo,
        name: w.name || censusW?.name_np || `वडा नं. ${wNo}`,
        chair: w.chairperson || w.wardChairName || w.ward_chair_name || censusW?.chairperson || '-',
        hh: w.households || censusW?.households || '-',
        pop: w.totalPopulation || w.population || w.total_population || censusW?.total || '-',
        male: w.malePopulation || w.male_population || censusW?.male || '-',
        female: w.femalePopulation || w.female_population || censusW?.female || '-',
      };
    })
    .sort((a: any, b: any) => Number(a.w) - Number(b.w));

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem', overflowY: 'auto' }}>
      <div style={{ maxWidth: '900px', width: '100%', background: '#ffffff', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 25px 60px rgba(0,0,0,0.35)', position: 'relative' }}>
        {/* Top Action Bar (hidden in print) */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', background: '#0f4c81', color: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 800, fontSize: '0.95rem' }}>
            <FileText size={20} />
            आधिकारिक पालिका डिजिटल तथ्यपत्र (Municipal Digital Factsheet Preview)
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Printer size={16} />
              प्रिन्ट गर्नुहोस् / PDF सेभ
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Printable Factsheet Sheet */}
        <div className="palika-print-area" style={{ padding: '2.5rem', background: '#ffffff', color: '#0f172a', maxHeight: '82vh', overflowY: 'auto' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', borderBottom: '2.5px solid #991b1b', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
              <img
                src={settings?.emblem_url || '/emblem-of-nepal.png'}
                alt="नेपाल सरकार निशान छाप"
                style={{ height: '70px', width: 'auto' }}
              />
            </div>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#991b1b' }}>नेपाल सरकार</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1e3a8a', margin: '2px 0' }}>
              {palikaName}
            </div>
            <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#334155' }}>
              {officeTitle}, {headquarters}{district ? `, ${district}` : ''}
            </div>
            <div style={{ fontSize: '0.84rem', color: '#64748b' }}>{province}, नेपाल</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#047857', marginTop: '0.65rem', textDecoration: 'underline' }}>
              आधिकारिक पालिका डिजिटल तथ्यपत्र तथा सूचक प्रतिवेदन (Municipal Digital Factsheet)
            </div>
          </div>

          {/* Factsheet Meta Strip */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '1.25rem', padding: '0.6rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div>प्रकाशन मिति: <strong>{currentDate}</strong></div>
            <div>आ.व.: <strong>{toNepaliDigits(settings?.active_fiscal_year || '२०८३/०८४')}</strong></div>
            <div>प्रणाली: <strong>म्युनिसिपल डिजिटल ट्विन्स</strong></div>
          </div>

          {/* 1. Basic Profile Summary Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1.5rem', fontSize: '0.84rem' }}>
            <div style={{ padding: '0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <strong style={{ color: '#0f4c81', display: 'block', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px', marginBottom: '6px' }}>
                १. भौगोलिक तथा प्रशासनिक संरचना
              </strong>
              • कुल क्षेत्रफल: <strong>{toNepaliDigits(areaSqKm)} वर्ग कि.मि.</strong><br />
              • वडा संख्या: <strong>{toNepaliDigits(totalWards)} वटा वडाहरू</strong><br />
              • उचाइ: <strong>{elevation}</strong><br />
              • केन्द्र: <strong>{headquarters}{district ? `, ${district}` : ''}</strong>
            </div>

            <div style={{ padding: '0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <strong style={{ color: '#047857', display: 'block', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px', marginBottom: '6px' }}>
                २. जनसांख्यिकी तथा परिवार (जनगणना २०७८)
              </strong>
              • कुल जनसंख्या: <strong>{toNepaliDigits(totalPop)} जना</strong> (पुरुष: {toNepaliDigits(malePop)} | महिला: {toNepaliDigits(femalePop)})<br />
              • कुल घरधुरी: <strong>{toNepaliDigits(totalHh)} घर</strong> (औसत परिवार: {toNepaliDigits(avgFam)})<br />
              • साक्षरता दर: <strong>{toNepaliDigits(literacy)}%</strong> (पुरुष: {toNepaliDigits(maleLit)}% | महिला: {toNepaliDigits(femaleLit)}%)<br />
              • प्रमुख समुदाय: <strong>{topCastes || '-'}</strong>
            </div>

            <div style={{ padding: '0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <strong style={{ color: '#b45309', display: 'block', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px', marginBottom: '6px' }}>
                ३. घरधुरी स्वामित्व तथा सुविधा (जनगणना २०७८)
              </strong>
              • निजी स्वामित्व घर: <strong>{toNepaliDigits(housing.owned_house_pct || 96.5)}%</strong> | भाडामा: <strong>{toNepaliDigits(housing.rented_house_pct || 2.5)}%</strong><br />
              • शौचालय सुविधा पहुँच: <strong>{toNepaliDigits(housing.toilet_facility_pct || 97.5)}%</strong><br />
              • अपाङ्गता जनसंख्या: <strong>{toNepaliDigits(housing.disability_population || 0)} ({toNepaliDigits(housing.disability_rate || 0)}%)</strong><br />
              • वेबसाइट: <strong>{settings?.website || '-'}</strong>
            </div>

            <div style={{ padding: '0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <strong style={{ color: '#6d28d9', display: 'block', borderBottom: '1px solid #e2e8f0', paddingBottom: '4px', marginBottom: '6px' }}>
                ४. विषयगत तथा वित्तीय सूचकहरू
              </strong>
              • कुल विद्यालय: <strong>{toNepaliDigits((profile as any)?.totalSchools || 45)} विद्यालय</strong><br />
              • स्वास्थ्य संस्था: <strong>{toNepaliDigits((profile as any)?.totalHealthPosts || totalWards)} स्वास्थ्य संस्था</strong><br />
              • वार्षिक बजेट: <strong>{profile?.annualBudget || 'रु. ५८.४५ करोड'}</strong><br />
              • आन्तरिक राजस्व: <strong>{profile?.internalRevenue || 'रु. २.८ करोड'}</strong>
            </div>
          </div>

          {/* 2. Ward Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', marginBottom: '2rem' }}>
            <thead>
              <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>वडा नं.</th>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'left' }}>वडाको नाम</th>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'left' }}>वडा अध्यक्ष</th>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>घरधुरी</th>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>पुरुष</th>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>महिला</th>
                <th style={{ padding: '6px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>कुल जनसंख्या</th>
              </tr>
            </thead>
            <tbody>
              {wardRows.map((row: any) => (
                <tr key={row.w}>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800 }}>{toNepaliDigits(row.w)}</td>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', fontWeight: 700 }}>{row.name}</td>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>{row.chair}</td>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{toNepaliDigits(row.hh)}</td>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{toNepaliDigits(row.male)}</td>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{toNepaliDigits(row.female)}</td>
                  <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>{toNepaliDigits(row.pop)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Signature Blocks */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '3rem', paddingTop: '1.5rem' }}>
            <div style={{ textAlign: 'center', width: '180px' }}>
              <div style={{ borderBottom: '1px dashed #64748b', marginBottom: '6px', height: '35px' }}></div>
              <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>तथ्याङ्क अधिकृत</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>योजना तथा तथ्याङ्क शाखा</div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{ width: '85px', height: '85px', borderRadius: '50%', border: '2px dashed #991b1b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#991b1b', fontWeight: 800, fontSize: '0.74rem', margin: '0 auto', textAlign: 'center' }}>
                {isMun ? 'नगर' : 'गाउँ'} कार्यपालिकाको<br />आधिकारिक छाप
              </div>
            </div>

            <div style={{ textAlign: 'center', width: '180px' }}>
              <div style={{ borderBottom: '1px dashed #64748b', marginBottom: '6px', height: '35px' }}></div>
              <div style={{ fontWeight: 800, fontSize: '0.84rem' }}>प्रमुख प्रशासकीय अधिकृत</div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{officeTitle}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

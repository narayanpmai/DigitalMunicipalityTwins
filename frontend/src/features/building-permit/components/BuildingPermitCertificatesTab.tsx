import React from 'react';
import { Printer } from 'lucide-react';
import { type BuildingPermit } from '../buildingPermitTypes';

export type PrintablePermitDocType =
  | 'dpc'
  | 'superstructure'
  | 'permanent'
  | 'partial_completion'
  | 'completion'
  | 'receipt'
  | 'notice'
  | 'sarjamin'
  | 'storey_addition';

interface BuildingPermitCertificatesTabProps {
  filteredList: BuildingPermit[];
  onPrintDoc: (doc: { permit: BuildingPermit; type: PrintablePermitDocType }) => void;
}

export const BuildingPermitCertificatesTab: React.FC<BuildingPermitCertificatesTabProps> = ({
  filteredList,
  onPrintDoc,
}) => {
  return (
    <div>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          नेपाल सरकार तथा पालिका आधिकारिक डिजिटल प्रमाणपत्र तथा रसिदहरू
        </h2>
        <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.25rem 0 0' }}>
          कुनै पनि नक्सा पास अभिलेख छनोट गरी आधिकारिक लेटरहेड, QR कोड तथा दफा अनुसारको कानुनी प्रमाणपत्र तत्काल प्रिन्ट गर्नुहोस्।
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
        {filteredList.map((p) => (
          <div
            key={p.id}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              border: '1.5px solid #e2e8f0',
              padding: '1.25rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontWeight: 800, color: '#312e81', fontSize: '0.88rem' }}>{p.applicationNo}</span>
              <span style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 700, background: '#dcfce7', padding: '2px 6px', borderRadius: '4px' }}>
                {p.status}
              </span>
            </div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>{p.landOwnerName}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', margin: '0.35rem 0 1rem' }}>
              वडा नं. {p.wardNumber} | कित्ता: {p.kittaNo} | {p.totalFloors} तला ({p.usageType})
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[
                {
                  type: 'dpc' as const,
                  label: '🧱 अस्थायी प्रथम चरण (DPC इजाजत)',
                  border: '1px solid #cbd5e1',
                  bg: '#f8fafc',
                  color: '#1e3a8a',
                  weight: 700,
                },
                {
                  type: 'superstructure' as const,
                  label: '🏗️ दोस्रो चरण (Super Structure इजाजत)',
                  border: '1px solid #bfdbfe',
                  bg: '#eff6ff',
                  color: '#1d4ed8',
                  weight: 700,
                },
                {
                  type: 'partial_completion' as const,
                  label: '🏢 आंशिक निर्माण सम्पन्न प्रमाणपत्र (Partial BCC)',
                  border: '1.5px solid #fde68a',
                  bg: '#fffbeb',
                  color: '#b45309',
                  weight: 800,
                },
                {
                  type: 'permanent' as const,
                  label: '📜 स्थायी घर-नक्सा पास प्रमाणपत्र',
                  border: '1px solid #cbd5e1',
                  bg: '#f8fafc',
                  color: '#4338ca',
                  weight: 700,
                },
                {
                  type: 'completion' as const,
                  label: '🏛️ पूर्ण निर्माण सम्पन्न प्रमाणपत्र (Final BCC)',
                  border: '1.5px solid #86efac',
                  bg: '#f0fdf4',
                  color: '#15803d',
                  weight: 800,
                },
                {
                  type: 'receipt' as const,
                  label: `💰 आधिकारिक राजस्व रसिद (रु. ${p.permitFee})`,
                  border: '1px solid #fde68a',
                  bg: '#fffbeb',
                  color: '#b45309',
                  weight: 700,
                },
                {
                  type: 'notice' as const,
                  label: '📢 १५ दिने सार्वजनिक सूचना पत्र',
                  border: '1px solid #cbd5e1',
                  bg: '#ffffff',
                  color: '#475569',
                  weight: 600,
                },
              ].map((docBtn) => (
                <button
                  key={docBtn.type}
                  type="button"
                  onClick={() => onPrintDoc({ permit: p, type: docBtn.type })}
                  style={{
                    width: '100%',
                    padding: '0.55rem',
                    borderRadius: '8px',
                    border: docBtn.border,
                    background: docBtn.bg,
                    fontSize: '0.78rem',
                    fontWeight: docBtn.weight,
                    color: docBtn.color,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{docBtn.label}</span>
                  <Printer size={14} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

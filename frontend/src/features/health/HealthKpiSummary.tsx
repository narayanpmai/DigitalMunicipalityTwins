import React from 'react';
import { Activity, Baby, CheckCircle2, Pill } from 'lucide-react';

export interface HealthKpiSummaryProps {
  totalOpd: number;
  totalDeliveries: number;
  totalImmunized: number;
  medicineTypes: number;
}

/**
 * MoHP / DHIS2 KPI strip for the Health module.
 * Values are passed in from live tenant-scoped queries — no seeded fallbacks.
 */
export const HealthKpiSummary: React.FC<HealthKpiSummaryProps> = ({
  totalOpd,
  totalDeliveries,
  totalImmunized,
  medicineTypes,
}) => {
  const cards = [
    {
      label: 'कुल बहिरङ्ग (OPD) बिरामी',
      value: totalOpd,
      suffix: 'जना',
      icon: <Activity size={24} />,
      bg: '#ffe4e6',
      fg: '#be123c',
    },
    {
      label: 'संस्थागत सुत्केरी (Delivery)',
      value: totalDeliveries,
      suffix: 'जना',
      icon: <Baby size={24} />,
      bg: '#fff7ed',
      fg: '#ea580c',
    },
    {
      label: 'पूर्ण खोप पाएका बालबालिका',
      value: totalImmunized,
      suffix: 'जना',
      icon: <CheckCircle2 size={24} />,
      bg: '#f0fdf4',
      fg: '#16a34a',
    },
    {
      label: 'औषधि मौज्दात सूची (LMIS)',
      value: medicineTypes,
      suffix: 'प्रकार',
      icon: <Pill size={24} />,
      bg: '#fffbeb',
      fg: '#d97706',
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
      {cards.map((card) => (
        <div key={card.label} className="dt-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '10px', backgroundColor: card.bg, color: card.fg }}>
            {card.icon}
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>{card.label}</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a' }}>
              {(Number(card.value) || 0).toLocaleString('ne-NP')} {card.suffix}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default HealthKpiSummary;

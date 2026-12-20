import React from 'react';
import { AlertTriangle, Banknote, Home, ShieldCheck, UserCheck, Users } from 'lucide-react';

interface HouseholdKpiRowProps {
  isPublicMode: boolean;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalHouseholdsCount: number;
  adminStatusFilter: string;
  onSelectAdminStatus: (status: string) => void;
  kpiValues: {
    totalHouseholds: number;
    totalPopulation: number;
    seniorCitizens: number;
    disability: number;
    socialSecurity: number;
  };
}

/**
 * Displays admin verification status banners/pills and the 5-card demographic KPI strip.
 */
export const HouseholdKpiRow: React.FC<HouseholdKpiRowProps> = ({
  isPublicMode,
  pendingCount,
  approvedCount,
  rejectedCount,
  totalHouseholdsCount,
  adminStatusFilter,
  onSelectAdminStatus,
  kpiValues,
}) => {
  const cards = [
    {
      label: 'कुल घरधुरी',
      value: kpiValues.totalHouseholds.toLocaleString('ne-NP'),
      sub: 'दर्ता भएका घरधुरीहरू',
      accent: '#2563eb',
      bgTint: '#eff6ff',
      icon: <Home size={18} color="#2563eb" />,
    },
    {
      label: 'कुल नागरिक जनसंख्या',
      value: kpiValues.totalPopulation.toLocaleString('ne-NP'),
      sub: 'परिवार सदस्य अभिलेख',
      accent: '#2460B9',
      bgTint: '#EBF3FE',
      icon: <Users size={18} color="#2460B9" />,
    },
    {
      label: 'जेष्ठ नागरिक (६८+)',
      value: kpiValues.seniorCitizens.toLocaleString('ne-NP'),
      sub: 'भत्ताका लागि योग्य',
      accent: '#059669',
      bgTint: '#ecfdf5',
      icon: <UserCheck size={18} color="#059669" />,
    },
    {
      label: 'अपाङ्गता भएका',
      value: kpiValues.disability.toLocaleString('ne-NP'),
      sub: 'क, ख, ग, घ वर्ग',
      accent: '#DC143C',
      bgTint: '#FEF2F2',
      icon: <ShieldCheck size={18} color="#DC143C" />,
    },
    {
      label: 'सामाजिक सुरक्षा',
      value: kpiValues.socialSecurity.toLocaleString('ne-NP'),
      sub: 'कुल लाभग्राही',
      accent: '#d97706',
      bgTint: '#fffbeb',
      icon: <Banknote size={18} color="#d97706" />,
    },
  ];

  return (
    <>
      {!isPublicMode && pendingCount > 0 && (
        <div
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid #f59e0b',
            borderLeft: '4px solid #f59e0b',
            borderRadius: '10px',
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <AlertTriangle size={20} color="#f59e0b" />
            <div>
              <div style={{ fontWeight: 700, color: '#b45309', fontSize: '0.88rem' }}>
                {pendingCount} घरधुरी दर्ता प्रमाणीकरण बाँकी छ — तत्काल समीक्षा गर्नुहोस्!
              </div>
              <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                नागरिक पोर्टलबाट पेश भएका नयाँ घरधुरी दर्ता फारामहरू स्वीकृत वा अस्वीकृत गर्न मिल्छ। स्वीकृत भएपछि मात्र सार्वजनिक Read-Only मोडमा देखिन्छ।
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectAdminStatus('pending')}
            style={{
              backgroundColor: '#f59e0b',
              color: '#000',
              fontWeight: 700,
              padding: '0.4rem 0.9rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.82rem',
            }}
          >
            📄 पेन्डिङ फाराम हेर्नुहोस् ({pendingCount})
          </button>
        </div>
      )}

      {!isPublicMode && (pendingCount > 0 || rejectedCount > 0 || adminStatusFilter !== 'all') && (
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { key: 'all', label: 'सबै घरधुरी', count: totalHouseholdsCount, color: '#2460B9', activeBg: '#EFF6FF', activeText: '#1E40AF' },
            { key: 'approved', label: 'प्रमाणित', count: approvedCount, color: '#059669', activeBg: '#ECFDF5', activeText: '#065F46' },
            { key: 'pending', label: 'स्वीकृति बाँकी', count: pendingCount, color: '#D97706', activeBg: '#FFFBEB', activeText: '#92400E' },
            { key: 'rejected', label: 'अस्वीकृत', count: rejectedCount, color: '#DC2626', activeBg: '#FEF2F2', activeText: '#991B1B' },
          ]
            .filter((tab) => tab.key === 'all' || tab.key === 'approved' || tab.count > 0 || adminStatusFilter === tab.key)
            .map((tab) => {
              const isTabActive = adminStatusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelectAdminStatus(tab.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    border: isTabActive ? `1.5px solid ${tab.color}` : '1px solid #CBD5E1',
                    backgroundColor: isTabActive ? tab.activeBg : '#ffffff',
                    color: isTabActive ? tab.activeText : '#475569',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                  }}
                >
                  {tab.label}
                  <span
                    style={{
                      backgroundColor: isTabActive ? tab.color : '#E2E8F0',
                      color: isTabActive ? '#ffffff' : '#0F172A',
                      padding: '0.08rem 0.45rem',
                      borderRadius: '10px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                    }}
                  >
                    {tab.count.toLocaleString('ne-NP')}
                  </span>
                </button>
              );
            })}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {cards.map((card) => (
          <div
            key={card.label}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '0.95rem 1.05rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div>
              <div style={{ color: '#64748b', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                {card.label}
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 800, color: card.accent, lineHeight: 1.1 }}>
                {card.value}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.3rem' }}>
                {card.sub}
              </div>
            </div>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: card.bgTint,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {card.icon}
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

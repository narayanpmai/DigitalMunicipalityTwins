import React, { useEffect, useState } from 'react';
import { Sprout, Stethoscope, UserCheck } from 'lucide-react';
import { AgriculturePage } from './AgriculturePage';
import { FarmerProfileAdminPage } from './FarmerProfileAdminPage';
import { VetMedicinePage } from './VetMedicinePage';
import './agriculture-pro.css';

export type AgricultureHubTab = 'agriculture' | 'farmer' | 'vet';

export const AgricultureHubPage: React.FC<{ defaultTab?: AgricultureHubTab }> = ({
  defaultTab = 'agriculture',
}) => {
  const [activeTab, setActiveTab] = useState<AgricultureHubTab>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const hubTabs: Array<{
    id: AgricultureHubTab;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'agriculture',
      title: 'कृषि तथा पशुपन्छी शाखा',
      subtitle: 'सामग्री/औषधि माग, बाली, मलखाद र अनुदान',
      badge: 'कृषि पोर्टल',
      icon: <Sprout size={18} />,
    },
    {
      id: 'farmer',
      title: 'कृषक दर्ता र अनुदान',
      subtitle: 'किसान परिचयपत्र, माटो कार्ड र घरधुरी लिंक',
      badge: 'कृषक प्रोफाइल',
      icon: <UserCheck size={18} />,
    },
    {
      id: 'vet',
      title: 'भेटेरिनरी तथा औषधि सेवा',
      subtitle: 'OPD, EHR, खोप अभियान, औषधि भण्डार र AI',
      badge: 'पशु अस्पताल',
      icon: <Stethoscope size={18} />,
    },
  ];

  return (
    <div style={{ padding: '0.65rem 1rem', maxWidth: '1560px', margin: '0 auto', fontFamily: "'Mukta', 'Noto Sans Devanagari', sans-serif" }}>
      <div className="gov-tab-dock gov-tab-dock--3" role="tablist" aria-label="कृषि तथा पशुपन्छी हब खण्डहरू" style={{ marginBottom: '0.75rem' }}>
        {hubTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              title={tab.subtitle}
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`gov-tab-btn${active ? ' active' : ''}`}
            >
              <span className="gov-tab-icon">{tab.icon}</span>
              <span className="gov-tab-text">
                <span className="gov-tab-title">{tab.title}</span>
                <span className="gov-tab-sub">{tab.subtitle}</span>
              </span>
              <span className="gov-tab-badge">{tab.badge}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'agriculture' && <AgriculturePage />}
      {activeTab === 'farmer' && <FarmerProfileAdminPage />}
      {activeTab === 'vet' && <VetMedicinePage isPublic={false} />}
    </div>
  );
};

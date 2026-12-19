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
    iconBg: string;
    iconColor: string;
    activeClass: string;
  }> = [
    {
      id: 'agriculture',
      title: 'कृषि तथा पशुपन्छी शाखा',
      subtitle: 'सामग्री/औषधि माग, बाली, मलखाद र अनुदान',
      badge: 'कृषि पोर्टल',
      icon: <Sprout size={21} />,
      iconBg: '#ecfdf5',
      iconColor: '#059669',
      activeClass: 'is-active-emerald',
    },
    {
      id: 'farmer',
      title: 'कृषक दर्ता र अनुदान',
      subtitle: 'किसान परिचयपत्र, माटो कार्ड र घरधुरी लिंक',
      badge: 'कृषक प्रोफाइल',
      icon: <UserCheck size={21} />,
      iconBg: '#eff6ff',
      iconColor: '#003893',
      activeClass: 'is-active',
    },
    {
      id: 'vet',
      title: 'भेटेरिनरी तथा औषधि सेवा',
      subtitle: 'OPD, EHR, खोप अभियान, औषधि भण्डार र AI',
      badge: 'पशु अस्पताल',
      icon: <Stethoscope size={21} />,
      iconBg: '#fef2f2',
      iconColor: '#DC143C',
      activeClass: 'is-active-crimson',
    },
  ];

  return (
    <div style={{ padding: '1rem 1.25rem', maxWidth: '1560px', margin: '0 auto', fontFamily: "'Mukta', 'Noto Sans Devanagari', sans-serif" }}>
      <div className="agri-rec-tabs-grid" style={{ marginBottom: '1.15rem' }}>
        {hubTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`agri-rec-tab-card ${active ? tab.activeClass : ''}`}
            >
              <div className="agri-rec-tab-left">
                <div
                  className="agri-rec-tab-icon"
                  style={{ background: tab.iconBg, color: tab.iconColor }}
                >
                  {tab.icon}
                </div>
                <div className="agri-rec-tab-text">
                  <div className="agri-rec-tab-title">{tab.title}</div>
                  <div className="agri-rec-tab-subtitle">{tab.subtitle}</div>
                </div>
              </div>
              <span className="agri-rec-tab-badge">{tab.badge}</span>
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

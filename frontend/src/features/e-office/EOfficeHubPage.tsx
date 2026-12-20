import React, { useEffect, useState } from 'react';
import { FileText, Mail, Stamp } from 'lucide-react';
import EOfficeManagement from '../../pages/public/EOfficeManagement';
import { DartaChalaniPage } from '../darta-chalani/DartaChalaniPage';
import { CircularCorrespondencePage } from '../circulars/CircularCorrespondencePage';

export type EOfficeHubTab = 'eoffice' | 'darta' | 'circulars';

export const EOfficeHubPage: React.FC<{ defaultTab?: EOfficeHubTab }> = ({
  defaultTab = 'eoffice',
}) => {
  const [activeTab, setActiveTab] = useState<EOfficeHubTab>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  return (
    <div style={{ padding: '0.85rem 1.15rem', maxWidth: '1500px', margin: '0 auto' }}>
      <div className="gov-tab-dock gov-tab-dock--3" role="tablist" aria-label="एकीकृत ई-अफिस खण्डहरू">
        {[
          {
            id: 'eoffice',
            label: 'ई-अफिस (टिप्पणी र फाइल)',
            sub: 'फाइल पेश, टिप्पणी र डिजिटल स्वीकृति',
            badge: 'ई-अफिस',
            icon: <Stamp size={18} />,
          },
          {
            id: 'darta',
            label: 'दर्ता तथा चलानी',
            sub: 'आगमन दर्ता र बाह्य चलानी अभिलेख',
            badge: 'दर्ता/चलानी',
            icon: <FileText size={18} />,
          },
          {
            id: 'circulars',
            label: 'परिपत्र र चिठ्ठीपत्र',
            sub: 'वडा र निकायगत डिजिटल पत्राचार',
            badge: 'परिपत्र',
            icon: <Mail size={18} />,
          },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id as EOfficeHubTab)}
              className={`gov-tab-btn${active ? ' active' : ''}`}
            >
              <span className="gov-tab-icon">{tab.icon}</span>
              <span className="gov-tab-text">
                <span className="gov-tab-title">{tab.label}</span>
                <span className="gov-tab-sub">{tab.sub}</span>
              </span>
              <span className="gov-tab-badge">{tab.badge}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'eoffice' && <EOfficeManagement />}
      {activeTab === 'darta' && <DartaChalaniPage />}
      {activeTab === 'circulars' && <CircularCorrespondencePage />}
    </div>
  );
};

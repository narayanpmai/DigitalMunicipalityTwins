import React, { useEffect, useState } from 'react';
import { BarChart3, FileCheck2, TrendingUp } from 'lucide-react';
import { ActionPlansPage } from '../action-plans/ActionPlansPage';
import { ProgressReportsPage } from './ProgressReportsPage';
import { OnePagerPublicReportPage } from './OnePagerPublicReportPage';

export type ProgressHubTab = 'branch' | 'annual' | 'onepager';

export const ProgressReportsHubPage: React.FC<{ defaultTab?: ProgressHubTab }> = ({
  defaultTab = 'branch',
}) => {
  const [activeTab, setActiveTab] = useState<ProgressHubTab>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  return (
    <div style={{ padding: '0.85rem 1.15rem', maxWidth: '1500px', margin: '0 auto' }}>
      <div className="gov-tab-dock gov-tab-dock--3" role="tablist" aria-label="प्रगति प्रतिवेदन केन्द्र खण्डहरू">
        {[
          {
            id: 'branch',
            label: 'मासिक / त्रैमासिक शाखा प्रगति',
            sub: '७-दिने SLA र शाखागत प्रगति प्रविष्टि',
            badge: 'शाखा प्रगति',
            icon: <TrendingUp size={18} />,
          },
          {
            id: 'annual',
            label: '३३-क्षेत्र प्रगति प्रतिवेदन',
            sub: 'वार्षिक, आवधिक र १० वर्षे पुस्तक',
            badge: 'प्रतिवेदन केन्द्र',
            icon: <BarChart3 size={18} />,
          },
          {
            id: 'onepager',
            label: 'एक-पृष्ठ समग्र प्रतिवेदन',
            sub: 'सारांश ड्यासबोर्ड र One-Pager पोष्टर',
            badge: 'One-Pager',
            icon: <FileCheck2 size={18} />,
          },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id as ProgressHubTab)}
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

      {activeTab === 'branch' && <ActionPlansPage standaloneMode="reporting" />}
      {activeTab === 'annual' && <ProgressReportsPage embeddedInHub />}
      {activeTab === 'onepager' && <OnePagerPublicReportPage />}
    </div>
  );
};

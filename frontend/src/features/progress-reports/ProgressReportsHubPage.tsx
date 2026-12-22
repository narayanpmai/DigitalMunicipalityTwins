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
    <div style={{ padding: '0.65rem 1rem', maxWidth: '1500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div
        className="no-print"
        role="tablist"
        aria-label="प्रगति प्रतिवेदन केन्द्र खण्डहरू"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          flexWrap: 'wrap',
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderBottom: '2.5px solid #264F8B',
          borderRadius: '10px',
          padding: '0.32rem',
          boxShadow: '0 1px 4px rgba(15, 23, 42, 0.04)',
        }}
      >
        {[
          {
            id: 'branch',
            label: 'शाखा / वडा प्रगति',
            title: 'मासिक ७-दिने SLA र त्रैमासिक शाखा प्रगति',
            icon: <TrendingUp size={15} />,
          },
          {
            id: 'annual',
            label: 'एकीकृत विषयगत प्रतिवेदन',
            title: 'वार्षिक, आवधिक र १० वर्षे पुस्तक प्रकाशन',
            icon: <BarChart3 size={15} />,
          },
          {
            id: 'onepager',
            label: 'एक-पृष्ठ समग्र (One-Pager)',
            title: 'सारांश ड्यासबोर्ड र One-Pager पोष्टर',
            icon: <FileCheck2 size={15} />,
          },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              title={tab.title}
              aria-selected={active}
              onClick={() => setActiveTab(tab.id as ProgressHubTab)}
              style={{
                flex: '1 1 200px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                padding: '0.52rem 0.9rem',
                borderRadius: '7px',
                border: active ? '1px solid #1C3B6A' : '1px solid transparent',
                backgroundColor: active ? '#264F8B' : 'transparent',
                color: active ? '#FFFFFF' : '#1E293B',
                fontWeight: active ? 800 : 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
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

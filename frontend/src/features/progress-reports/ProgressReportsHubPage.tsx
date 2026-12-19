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
      <div
        style={{
          background: '#f1f5f9',
          padding: '5px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginBottom: '1rem',
          overflowX: 'auto',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(180px, 1fr))', gap: '5px' }}>
          {[
            { id: 'branch', label: 'मासिक / त्रैमासिक शाखा प्रगति', icon: <TrendingUp size={15} /> },
            { id: 'annual', label: '३३-क्षेत्र प्रगति प्रतिवेदन', icon: <BarChart3 size={15} /> },
            { id: 'onepager', label: 'एक-पृष्ठ समग्र प्रतिवेदन (One-Pager)', icon: <FileCheck2 size={15} /> },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ProgressHubTab)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '9px',
                  border: 'none',
                  background: active ? '#0f4c81' : 'transparent',
                  color: active ? '#fff' : '#334155',
                  fontWeight: active ? 800 : 700,
                  cursor: 'pointer',
                  fontSize: '0.86rem',
                  whiteSpace: 'nowrap',
                  boxShadow: active ? '0 2px 8px rgba(15, 76, 129, 0.25)' : 'none',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'branch' && <ActionPlansPage standaloneMode="reporting" />}
      {activeTab === 'annual' && <ProgressReportsPage />}
      {activeTab === 'onepager' && <OnePagerPublicReportPage />}
    </div>
  );
};

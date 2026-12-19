import React, { useEffect, useState } from 'react';
import { BarChart3, ClipboardList, Database, Home } from 'lucide-react';
import { DemographicsPage } from './DemographicsPage';

export type DemographicsHubTab = 'households' | 'analytics' | 'survey_engine' | 'raw_data';

export const DemographicsHubPage: React.FC<{ defaultTab?: DemographicsHubTab }> = ({
  defaultTab = 'households',
}) => {
  const [activeTab, setActiveTab] = useState<DemographicsHubTab>(defaultTab);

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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(160px, 1fr))', gap: '5px' }}>
          {[
            { id: 'households', label: 'घरधुरी म्याट्रिक्स लगत', icon: <Home size={15} /> },
            { id: 'analytics', label: 'तथ्याङ्क तथा सर्भे विश्लेषण', icon: <BarChart3 size={15} /> },
            { id: 'survey_engine', label: 'डिजिटल सर्भे (Kobo)', icon: <ClipboardList size={15} /> },
            { id: 'raw_data', label: 'विस्तृत सर्भे डाटा (Raw)', icon: <Database size={15} /> },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as DemographicsHubTab)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  padding: '0.6rem 0.75rem',
                  borderRadius: '9px',
                  border: 'none',
                  background: active ? '#0f4c81' : 'transparent',
                  color: active ? '#fff' : '#334155',
                  fontWeight: active ? 800 : 700,
                  cursor: 'pointer',
                  fontSize: '0.85rem',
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

      <DemographicsPage key={activeTab} standaloneTab={activeTab} />
    </div>
  );
};

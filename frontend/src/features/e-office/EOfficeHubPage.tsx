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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(170px, 1fr))', gap: '5px' }}>
          {[
            { id: 'eoffice', label: 'ई-अफिस (टिप्पणी र फाइल)', icon: <Stamp size={15} /> },
            { id: 'darta', label: 'दर्ता तथा चलानी', icon: <FileText size={15} /> },
            { id: 'circulars', label: 'परिपत्र र चिठ्ठीपत्र', icon: <Mail size={15} /> },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as EOfficeHubTab)}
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

      {activeTab === 'eoffice' && <EOfficeManagement />}
      {activeTab === 'darta' && <DartaChalaniPage />}
      {activeTab === 'circulars' && <CircularCorrespondencePage />}
    </div>
  );
};

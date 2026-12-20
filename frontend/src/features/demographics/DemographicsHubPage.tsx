import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, ClipboardList, Database, Home } from 'lucide-react';
import { DemographicsPage } from './DemographicsPage';
import { demographicsApi } from '../../api/demographics';
import { useTenant } from '../../context/TenantContext';
import './DemographicsPage.css';

export type DemographicsHubTab = 'households' | 'analytics' | 'survey_engine' | 'raw_data';

export const DemographicsHubPage: React.FC<{ defaultTab?: DemographicsHubTab }> = ({
  defaultTab = 'households',
}) => {
  const [activeTab, setActiveTab] = useState<DemographicsHubTab>(defaultTab);
  const { tenantId } = useTenant();

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const { data: lgStats } = useQuery({
    queryKey: ['demographics-lg-stats', tenantId],
    queryFn: () => demographicsApi.getLgStats(),
    staleTime: 60 * 1000,
  });

  const hhCount = lgStats?.totalHouseholds ?? 0;

  const tabs: Array<{
    id: DemographicsHubTab;
    title: string;
    subtitle: string;
    pill: string;
    tone: 'sky' | 'blue' | 'emerald' | 'violet';
    icon: React.ReactNode;
  }> = [
    {
      id: 'households',
      title: 'घरधुरी म्याट्रिक्स लगत',
      subtitle: 'आधिकारिक लगत, परिवार विवरण र GIS नक्सा',
      pill: hhCount > 0 ? `${hhCount.toLocaleString('ne-NP')} घरधुरी` : 'Master Hub',
      tone: 'sky',
      icon: <Home size={20} />,
    },
    {
      id: 'analytics',
      title: 'तथ्याङ्क तथा विश्लेषण',
      subtitle: 'वडागत जनसंख्या, जोखिम र सामाजिक सुरक्षा',
      pill: 'BI रिपोर्ट',
      tone: 'blue',
      icon: <BarChart3 size={20} />,
    },
    {
      id: 'survey_engine',
      title: 'डिजिटल सर्भे (Kobo)',
      subtitle: 'XForm / ODK घरधुरी सर्भेक्षण इन्जिन',
      pill: 'Kobo / ODK',
      tone: 'emerald',
      icon: <ClipboardList size={20} />,
    },
    {
      id: 'raw_data',
      title: 'कच्चा सर्भे डाटा',
      subtitle: 'केन्द्रीकृत JSON अभिलेख र गुणस्तर जाँच',
      pill: 'Raw JSON',
      tone: 'violet',
      icon: <Database size={20} />,
    },
  ];

  return (
    <div style={{ padding: '0.85rem 1.15rem', maxWidth: '1500px', margin: '0 auto' }}>
      <div className="demo-hub-tabs-grid" role="tablist" aria-label="घरधुरी तथा जनसांख्यिकी ट्याबहरू">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`demo-hub-tab-card tone-${tab.tone} ${active ? 'active' : ''}`}
            >
              <div className="demo-hub-tab-left">
                <div className="demo-hub-tab-icon">{tab.icon}</div>
                <div className="demo-hub-tab-text">
                  <div className="demo-hub-tab-title">{tab.title}</div>
                  <div className="demo-hub-tab-subtitle">{tab.subtitle}</div>
                </div>
              </div>
              <span className="demo-hub-tab-pill">{tab.pill}</span>
            </button>
          );
        })}
      </div>

      <DemographicsPage key={activeTab} standaloneTab={activeTab} />
    </div>
  );
};

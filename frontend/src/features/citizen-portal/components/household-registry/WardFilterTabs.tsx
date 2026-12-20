import React from 'react';
import { MapPin } from 'lucide-react';
import { toNepaliDigits } from '../../../../utils/nepaliCalendar';
import '../../../demographics/DemographicsPage.css';

export interface WardTabItem {
  id: string;
  name: string;
  count: number;
}

interface WardFilterTabsProps {
  wards: WardTabItem[];
  selectedWard: string;
  onSelectWard: (wardId: string) => void;
  isWardScopedUser: boolean;
  assignedWard?: number | string | null;
  wardLabel?: string;
  totalScopedCount: number;
}

function splitWardLabel(rawName: string): { title: string; place?: string } {
  const match = rawName.match(/^([^(]+?)\s*\(([^)]+)\)\s*$/);
  if (match) {
    return { title: match[1].trim(), place: match[2].trim() };
  }
  return { title: rawName.trim() };
}

/**
 * Balanced card-tab grid for selecting municipal wards in the household registry.
 */
export const WardFilterTabs: React.FC<WardFilterTabsProps> = ({
  wards,
  selectedWard,
  onSelectWard,
  isWardScopedUser,
  assignedWard,
  wardLabel,
  totalScopedCount,
}) => {
  if (isWardScopedUser && assignedWard) {
    return (
      <div className="hh-ward-tabs-panel">
        <div className="hh-ward-tabs-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <div className="hh-ward-tabs-heading">
            <span className="hh-ward-tabs-heading-icon">
              <MapPin size={16} />
            </span>
            <div>
              <div className="hh-ward-tabs-title">तोकिएको वडा कार्यक्षेत्र</div>
              <div className="hh-ward-tabs-subtitle">वडा स्तरमा सीमित आधिकारिक पहुँच</div>
            </div>
          </div>
          <span
            style={{
              padding: '0.38rem 0.9rem',
              borderRadius: '9999px',
              border: '1px solid #059669',
              backgroundColor: '#047857',
              color: '#ffffff',
              fontSize: '0.78rem',
              fontWeight: 700,
            }}
          >
            🔒 {wardLabel} ({totalScopedCount.toLocaleString('ne-NP')} घरधुरी)
          </span>
        </div>
      </div>
    );
  }

  const allOption = wards.find((w) => w.id === 'all');
  const individualWards = wards.filter((w) => w.id !== 'all');

  return (
    <div className="hh-ward-tabs-panel">
      <div className="hh-ward-tabs-header">
        <div className="hh-ward-tabs-heading">
          <span className="hh-ward-tabs-heading-icon">
            <MapPin size={16} />
          </span>
          <div>
            <div className="hh-ward-tabs-title">वडा छनोट</div>
            <div className="hh-ward-tabs-subtitle">वडाअनुसार घरधुरी लगत तथा GIS नक्सा फिल्टर</div>
          </div>
        </div>

        {allOption && (
          <button
            type="button"
            onClick={() => onSelectWard('all')}
            aria-pressed={selectedWard === 'all'}
            className={`hh-ward-all-btn ${selectedWard === 'all' ? 'active' : ''}`}
          >
            <span>{allOption.name}</span>
            <span className="hh-ward-all-pill">{allOption.count.toLocaleString('ne-NP')}</span>
          </button>
        )}
      </div>

      <div className="hh-ward-tabs-grid" role="tablist" aria-label="वडागत फिल्टर ट्याबहरू">
        {individualWards.map((w) => {
          const isActive = selectedWard === w.id;
          const { title, place } = splitWardLabel(w.name);
          return (
            <button
              key={w.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectWard(w.id)}
              className={`hh-ward-tab-card ${isActive ? 'active' : ''}`}
            >
              <div className="hh-ward-tab-left">
                <span className="hh-ward-num-badge">{toNepaliDigits(w.id)}</span>
                <div className="hh-ward-tab-text">
                  <span className="hh-ward-tab-name">{title}</span>
                  {place && <span className="hh-ward-tab-place">{place}</span>}
                </div>
              </div>
              <span className="hh-ward-count-pill">{w.count.toLocaleString('ne-NP')}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

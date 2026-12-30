import React from 'react';
import { FileCheck2, FileText, Home, LayoutGrid } from 'lucide-react';

export interface BottomDockProps {
  activeTab: string;
  onSelectHome: () => void;
  onSelectCharter: () => void;
  onOpenAiChat: () => void;
  onSelectSifarish: () => void;
  onSelectMore: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onSelectHome,
  onSelectCharter,
  onOpenAiChat,
  onSelectSifarish,
  onSelectMore,
}) => {
  return (
    <nav className="dt-mobile-dock" aria-label="मोबाइल मुख्य नेभिगेसन">
      <button
        type="button"
        onClick={onSelectHome}
        aria-current={activeTab === 'home' ? 'page' : undefined}
        aria-label="गृहपृष्ठ"
        className="dt-mobile-dock-btn"
        style={{
          color: activeTab === 'home' ? 'var(--dt-dock-active, #F59E0B)' : '#ffffff',
          opacity: activeTab === 'home' ? 1 : 0.82,
        }}
      >
        <Home size={19} />
        <span className="dt-mobile-dock-label" style={{ fontWeight: activeTab === 'home' ? 800 : 600 }}>
          गृहपृष्ठ
        </span>
      </button>

      <button
        type="button"
        onClick={onSelectCharter}
        aria-current={activeTab === 'charter' ? 'page' : undefined}
        aria-label="नागरिक बडापत्र"
        className="dt-mobile-dock-btn"
        style={{
          color: activeTab === 'charter' ? 'var(--dt-dock-active, #F59E0B)' : '#ffffff',
          opacity: activeTab === 'charter' ? 1 : 0.82,
        }}
      >
        <FileText size={19} />
        <span className="dt-mobile-dock-label" style={{ fontWeight: activeTab === 'charter' ? 800 : 600 }}>
          बडापत्र
        </span>
      </button>

      {/* Center Hero SmartPalika Assistant Trigger */}
      <div style={{ position: 'relative', width: '56px', height: '36px', display: 'flex', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={onOpenAiChat}
          aria-label="नमस्ते स्मार्ट AI सहायक खोल्नुहोस्"
          style={{
            position: 'absolute',
            top: '-18px',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: '#ffffff',
            border: '3px solid #DC2626',
            boxShadow: '0 4px 18px rgba(0,0,0,0.35)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 0,
            overflow: 'hidden',
            transition: 'transform 0.15s ease',
          }}
          title="नमस्ते स्मार्ट सहायक"
          onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        >
          <div style={{ fontSize: '1.35rem', lineHeight: 1 }}>🙏</div>
          <span style={{ fontSize: '0.64rem', fontWeight: 900, color: '#DC2626', marginTop: '1px', lineHeight: 1 }}>सहायक</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onSelectSifarish}
        aria-current={activeTab === 'sifarish' ? 'page' : undefined}
        aria-label="ई-सिफारिस"
        className="dt-mobile-dock-btn"
        style={{
          color: activeTab === 'sifarish' ? 'var(--dt-dock-active, #F59E0B)' : '#ffffff',
          opacity: activeTab === 'sifarish' ? 1 : 0.82,
        }}
      >
        <FileCheck2 size={19} />
        <span className="dt-mobile-dock-label" style={{ fontWeight: activeTab === 'sifarish' ? 800 : 600 }}>
          सिफारिस
        </span>
      </button>

      <button
        type="button"
        onClick={onSelectMore}
        aria-current={activeTab === 'more' ? 'page' : undefined}
        aria-label="थप नागरिक सेवाहरू"
        className="dt-mobile-dock-btn"
        style={{
          color: activeTab === 'more' ? 'var(--dt-dock-active, #F59E0B)' : '#ffffff',
          opacity: activeTab === 'more' ? 1 : 0.82,
        }}
      >
        <LayoutGrid size={19} />
        <span className="dt-mobile-dock-label" style={{ fontWeight: activeTab === 'more' ? 800 : 600 }}>
          थप सेवा
        </span>
      </button>
    </nav>
  );
};

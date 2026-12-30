import React from 'react';
import { Bot, ChevronLeft, Menu, UserCheck } from 'lucide-react';
import { CitizenUser } from '../../types';

const TAB_TITLES: Record<string, string> = {
  sifarish: 'ई-सिफारिस',
  charter: 'नागरिक बडापत्र',
  scanner: 'कागजात स्क्यानर',
  survey: 'एकिकृत घरधुरी सर्भे',
  elibrary: 'डिजिटल ई-पुस्तकालय',
  revenue: 'डिजिटल कर',
  complaints: 'नागरिक गुनासो',
  sos: 'आपतकालीन SOS',
  directory: 'कर्मचारी डाइरेक्टरी',
  projects: 'योजना ट्र्याकर',
  'tourism-twin': 'पर्यटन तथा सम्पदा डिजिटल ट्विन',
  'cultural-museum': 'सांस्कृतिक सङ्ग्रहालय',
};

export interface MobileHeaderProps {
  activeTab: string;
  palikaName: string;
  logoUrl: string;
  currentUser: CitizenUser | null;
  onGoHome: () => void;
  onOpenProfileOrAuth: () => void;
  onOpenAiChat: () => void;
  onOpenSideDrawer: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  activeTab,
  palikaName,
  logoUrl,
  currentUser,
  onGoHome,
  onOpenProfileOrAuth,
  onOpenAiChat,
  onOpenSideDrawer,
}) => {
  const headerTitle = TAB_TITLES[activeTab] || palikaName;

  return (
    <header className="dt-mobile-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        <button
          type="button"
          onClick={onGoHome}
          aria-label="गृहपृष्ठमा फर्कनुहोस्"
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: 'none',
            color: '#ffffff',
            padding: '6px 12px',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            flexShrink: 0,
          }}
        >
          <ChevronLeft size={16} />
          <span>गृहपृष्ठ</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          <img
            src={logoUrl}
            alt={palikaName}
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              objectFit: 'contain',
              backgroundColor: '#ffffff',
              padding: '1px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.18)',
              flexShrink: 0,
            }}
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
            }}
          />
          <span
            style={{
              fontSize: '0.88rem',
              fontWeight: 900,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {headerTitle}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        <button
          type="button"
          onClick={onOpenProfileOrAuth}
          aria-label={currentUser ? `${currentUser.fullName} प्रोफाइल` : 'नागरिक लगइन'}
          style={{
            background: currentUser ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255,255,255,0.18)',
            border: currentUser ? '1px solid #10B981' : 'none',
            color: '#ffffff',
            padding: '5px 9px',
            borderRadius: '16px',
            fontSize: '0.75rem',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
          title={currentUser ? `${currentUser.fullName} - प्रोफाइल` : 'नागरिक लगइन'}
        >
          <UserCheck size={13} color={currentUser ? '#86EFAC' : '#ffffff'} />
          <span>{currentUser ? currentUser.fullName.split(' ')[0] : 'लगइन'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAiChat}
          aria-label="AI साथी सहायक खोल्नुहोस्"
          style={{
            background: 'rgba(255,255,255,0.18)',
            border: 'none',
            color: '#ffffff',
            padding: '5px 9px',
            borderRadius: '16px',
            fontSize: '0.75rem',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Bot size={13} />
          <span>AI साथी</span>
        </button>

        <button
          type="button"
          onClick={onOpenSideDrawer}
          aria-label="मुख्य मेनु खोल्नुहोस्"
          style={{
            background: 'rgba(255,255,255,0.18)',
            border: 'none',
            color: '#ffffff',
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Menu size={18} />
        </button>
      </div>
    </header>
  );
};

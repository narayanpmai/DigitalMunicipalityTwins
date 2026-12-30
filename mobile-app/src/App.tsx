import React, { useState, useMemo, useRef, useEffect, lazy, Suspense } from 'react';
import {
  FileText,
  FileCheck2,
  Coins,
  AlertOctagon,
  AlertTriangle,
  Bell,
  Search,
  Bookmark,
  Share2,
  CheckCircle2,
  X,
  MapPin,
  Download,
  QrCode,
  ShieldCheck,
  Send,
  Sparkles,
  Wifi,
  WifiOff,
  ChevronRight,
  ExternalLink,
  ClipboardList,
  BookOpen,
  LayoutGrid,
  User,
} from 'lucide-react';
import {
  MOCK_SERVICES,
  MOCK_SIFARISH_TEMPLATES,
  EMERGENCY_CONTACTS,
  MOCK_NOTIFICATIONS,
} from './data/mockData';
import { BadapatraService, SifarishTemplate, ComplaintData, CitizenUser } from './types';
import { DigiHomeDashboard } from './components/DigiDashboard/DigiHomeDashboard';
import { DigiSideDrawer } from './components/DigiDashboard/DigiSideDrawer';
import { AppLanguage, TRANSLATIONS } from './utils/localization';
import { initializePushNotifications } from './services/pushNotifications';
import apiClient from './services/api';
import { fetchLiveTenantSettings, useMobileTenantBranding } from './services/tenant';
import { MobileHeader } from './components/shell/MobileHeader';
import { BottomDock } from './components/shell/BottomDock';
import { NotificationsDrawer } from './components/modals/NotificationsDrawer';
import { CharterDetailModal } from './components/modals/CharterDetailModal';
import { SifarishFormModal } from './components/modals/SifarishFormModal';
import { SosSirenPanel } from './components/modals/SosSirenPanel';
import { MobileFeedbackHost } from './components/shell/MobileFeedbackHost';
import { showMobileToast } from './utils/mobileFeedback';

function lazyNamed<T, K extends keyof T>(
  importer: () => Promise<T>,
  name: K
): React.LazyExoticComponent<T[K] extends React.ComponentType<any> ? T[K] : React.ComponentType<any>> {
  return lazy(() => importer().then((m) => ({ default: m[name] as any })));
}

const DocumentScanner = lazyNamed(() => import('./components/DocumentScanner/DocumentScanner'), 'DocumentScanner');
const DynamicSurveyEngine = lazyNamed(() => import('./components/DynamicSurvey/DynamicSurveyEngine'), 'DynamicSurveyEngine');
const ELibrary = lazyNamed(() => import('./components/ELibrary/ELibrary'), 'ELibrary');
const CitizenServicesHub = lazyNamed(() => import('./components/CitizenServices/CitizenServicesHub'), 'CitizenServicesHub');
const AiPalikaChat = lazyNamed(() => import('./components/AiAssistant/AiPalikaChat'), 'AiPalikaChat');
const SifarishCategoryHub = lazyNamed(() => import('./components/Sifarish/SifarishCategoryHub'), 'SifarishCategoryHub');
const CitizenCharterHub = lazyNamed(() => import('./components/CitizenCharter/CitizenCharterHub'), 'CitizenCharterHub');
const TourismHeritageTwin = lazyNamed(() => import('./components/Tourism/TourismHeritageTwin'), 'TourismHeritageTwin');
const CulturalMuseum = lazyNamed(() => import('./components/Museum/CulturalMuseum'), 'CulturalMuseum');
const CitizenAuthModal = lazyNamed(() => import('./components/CitizenAuth/CitizenAuthModal'), 'CitizenAuthModal');
const CitizenProfileModal = lazyNamed(() => import('./components/CitizenAuth/CitizenProfileModal'), 'CitizenProfileModal');
const PrivacyPolicyModal = lazyNamed(() => import('./components/Legal/PrivacyPolicyModal'), 'PrivacyPolicyModal');
const HealthFacilities = lazyNamed(() => import('./components/Health/HealthFacilities'), 'HealthFacilities');
const WardAnalytics = lazyNamed(() => import('./components/Demographics/WardAnalytics'), 'WardAnalytics');
const WeatherDashboard = lazyNamed(() => import('./components/Weather/WeatherDashboard'), 'WeatherDashboard');
const EventCalendarDashboard = lazyNamed(() => import('./components/EventCalendar/EventCalendarDashboard'), 'EventCalendarDashboard');

const MobileTabFallback: React.FC = () => (
  <div role="status" aria-live="polite" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
    <span className="dt-mobile-skeleton" style={{ width: '55%', height: '22px' }} />
    <span className="dt-mobile-skeleton" style={{ width: '100%', height: '84px', borderRadius: '14px' }} />
    <span className="dt-mobile-skeleton" style={{ width: '100%', height: '84px', borderRadius: '14px' }} />
  </div>
);

export const App: React.FC = () => {
  const { palikaName: tenantPalikaName, logoUrl: tenantLogoUrl } = useMobileTenantBranding();
  // Active Tab - Defaulting to Home Dashboard
  const urlTab = new URLSearchParams(window.location.search).get('tab');
  const [activeTab, setActiveTab] = useState<
    'home' | 'charter' | 'sifarish' | 'scanner' | 'survey' | 'elibrary' | 'more' | 'revenue' | 'complaints' | 'sos' | 'projects' | 'directory' | 'tourism-twin' | 'cultural-museum' | 'health-facilities' | 'ward-analytics' | 'weather' | 'calendar'
  >((urlTab as any) || 'home');
  const [moreSubTab, setMoreSubTab] = useState<'hub' | 'revenue' | 'complaints' | 'sos'>('hub');
  const [attachedDocName, setAttachedDocName] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState(false);

  // Citizen Authentication & Profile State
  const [currentUser, setCurrentUser] = useState<CitizenUser | null>(() => {
    try {
      const saved = localStorage.getItem('palika_citizen_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    // Initialize push notifications and hydrate live tenant settings on app launch
    initializePushNotifications();
    fetchLiveTenantSettings(apiClient);
  }, []);

  const handleLoginSuccess = (user: CitizenUser) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('palika_citizen_user', JSON.stringify(user));
    } catch {}
    setIsAuthModalOpen(false);
    setIsProfileModalOpen(true);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('palika_citizen_user');
    } catch {}
    setIsProfileModalOpen(false);
  };

  const handleOpenProfileOrAuth = () => {
    if (currentUser) {
      setIsProfileModalOpen(true);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  // Language & Privacy Policy State
  const [currentLang, setCurrentLang] = useState<AppLanguage>(() => {
    return (localStorage.getItem('palika_app_language') as AppLanguage) || 'ne';
  });
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  const handleLanguageChange = (lang: AppLanguage) => {
    setCurrentLang(lang);
    localStorage.setItem('palika_app_language', lang);
  };

  // Notifications Drawer
  const [showNotifications, setShowNotifications] = useState(false);

  // 1. Charter State
  const [charterSearch, setCharterSearch] = useState('');
  const [selectedCharterCat, setSelectedCharterCat] = useState('सबै');
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);
  const [selectedService, setSelectedService] = useState<BadapatraService | null>(null);

  // 2. Sifarish State
  const [sifarishSearch, setSifarishSearch] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<SifarishTemplate | null>(null);
  const [sifarishForm, setSifarishForm] = useState({
    name: '',
    phone: '',
    ward: 3,
    citizenshipNo: '',
    purpose: '',
  });
  const [submittedAppNo, setSubmittedAppNo] = useState<string | null>(null);
  const [trackingNoInput, setTrackingNoInput] = useState('');
  const [trackedResult, setTrackedResult] = useState<any>(null);

  // 3. Tax & Revenue State
  const [citizenIdInput, setCitizenIdInput] = useState('');
  const [kittaInput, setKittaInput] = useState('');
  const [taxData, setTaxData] = useState<any>(null);
  const [paymentSuccessReceipt, setPaymentSuccessReceipt] = useState<any>(null);

  // 4. Complaints State
  const [complaintForm, setComplaintForm] = useState({
    title: '',
    desc: '',
    ward: 3,
    category: 'पूर्वाधार (सडक, खानेपानी, पुल)',
    name: '',
    phone: '',
    isAnonymous: false,
  });
  const [complaintGps, setComplaintGps] = useState<{ lat: number; lng: number } | null>(null);
  const [complaintSuccess, setComplaintSuccess] = useState<string | null>(null);

  // 5. SOS State (Web Audio Siren)
  const [isSirenActive, setIsSirenActive] = useState(false);
  const [isStrobeActive, setIsStrobeActive] = useState(false);
  const [strobeColor, setStrobeColor] = useState<'red' | 'blue'>('red');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sirenIntervalRef = useRef<any>(null);

  // Online / Offline listener
  useEffect(() => {
    const handleOn = () => setIsOnline(true);
    const handleOff = () => setIsOnline(false);
    window.addEventListener('online', handleOn);
    window.addEventListener('offline', handleOff);
    return () => {
      window.removeEventListener('online', handleOn);
      window.removeEventListener('offline', handleOff);
    };
  }, []);

  // Filtered charter services
  const filteredServices = useMemo(() => {
    return MOCK_SERVICES.filter((s) => {
      const matchCat = selectedCharterCat === 'सबै' || s.category === selectedCharterCat;
      const q = charterSearch.toLowerCase();
      const matchQ = !q || s.title.toLowerCase().includes(q) || s.document.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [charterSearch, selectedCharterCat]);

  // Voice TTS
  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ne-NP';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Toggle Bookmark
  const toggleBookmark = (id: number) => {
    setBookmarkedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // SOS Siren Engine
  const startSiren = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      let toggle = false;
      osc1.frequency.setValueAtTime(880, ctx.currentTime);
      osc2.frequency.setValueAtTime(885, ctx.currentTime);

      sirenIntervalRef.current = setInterval(() => {
        if (toggle) {
          osc1.frequency.setTargetAtTime(880, ctx.currentTime, 0.1);
          osc2.frequency.setTargetAtTime(885, ctx.currentTime, 0.1);
        } else {
          osc1.frequency.setTargetAtTime(1320, ctx.currentTime, 0.1);
          osc2.frequency.setTargetAtTime(1325, ctx.currentTime, 0.1);
        }
        toggle = !toggle;
      }, 350);

      osc1.start();
      osc2.start();
      setIsSirenActive(true);
      setIsStrobeActive(true);
    } catch (e) {
      console.error('Audio siren error:', e);
    }
  };

  const stopSiren = () => {
    if (sirenIntervalRef.current) clearInterval(sirenIntervalRef.current);
    if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    setIsSirenActive(false);
    setIsStrobeActive(false);
  };

  // Strobe effect
  useEffect(() => {
    let t: any;
    if (isStrobeActive) {
      t = setInterval(() => {
        setStrobeColor((c) => (c === 'red' ? 'blue' : 'red'));
      }, 200);
    }
    return () => clearInterval(t);
  }, [isStrobeActive]);

  // Global Escape dismissal for mobile overlays & modals
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedTemplate) setSelectedTemplate(null);
      else if (selectedService) setSelectedService(null);
      else if (showNotifications) setShowNotifications(false);
      else if (isAiChatOpen) setIsAiChatOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [selectedTemplate, selectedService, showNotifications, isAiChatOpen]);

  return (
    <div className="dt-mobile-shell">
      {/* ─── NATIVE APP HEADER: SHOWN ON NON-HOME SCREENS (digi AESTHETIC) ─── */}
      {activeTab !== 'home' && (
        <MobileHeader
          activeTab={activeTab}
          palikaName={tenantPalikaName}
          logoUrl={tenantLogoUrl}
          currentUser={currentUser}
          onGoHome={() => setActiveTab('home')}
          onOpenProfileOrAuth={handleOpenProfileOrAuth}
          onOpenAiChat={() => setIsAiChatOpen(true)}
          onOpenSideDrawer={() => setIsSideDrawerOpen(true)}
        />
      )}

      {/* ─── MAIN CONTENT CONTAINER ─── */}
      <main
        className="dt-mobile-main"
        style={{
          padding: activeTab === 'home' ? '0 0.85rem' : '1rem',
        }}
      >
        <Suspense fallback={<MobileTabFallback />}>
        {/* ========================================================================= */}
        {/* TAB 0: HOME DASHBOARD (पाँचपोखरी थाङपाल गाउँपालिका • Municipal Digital Twins) */}
        {/* ========================================================================= */}
        {activeTab === 'home' && (
          <DigiHomeDashboard
            onNavigateTab={(tab) => {
              setActiveTab(tab as any);
              if (tab === 'more') setMoreSubTab('hub');
            }}
            onOpenAiChat={() => setIsAiChatOpen(true)}
            onOpenNotifications={() => setShowNotifications(true)}
            onOpenMenuDrawer={() => setIsSideDrawerOpen(true)}
            currentUser={currentUser}
            onOpenProfile={() => setIsProfileModalOpen(true)}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            currentLang={currentLang}
            onLanguageChange={handleLanguageChange}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB: WEATHER DASHBOARD (मौसम जानकारी) */}
        {/* ========================================================================= */}
        {activeTab === 'weather' && (
          <WeatherDashboard onBack={() => setActiveTab('home')} />
        )}

        {/* ========================================================================= */}
        {/* TAB: EVENT CALENDAR (कार्यक्रम क्यालेन्डर) */}
        {/* ========================================================================= */}
        {activeTab === 'calendar' && (
          <EventCalendarDashboard onBack={() => setActiveTab('home')} />
        )}

        {/* ========================================================================= */}
        {/* TAB 1: CITIZEN CHARTER (बडापत्र - MATCHING E-SIFARISH AESTHETICS) */}
        {/* ========================================================================= */}
        {activeTab === 'charter' && (
          <CitizenCharterHub
            onSelectService={setSelectedService}
            charterSearch={charterSearch}
            setCharterSearch={setCharterSearch}
          />
        )}

        {/* ========================================================================= */}
        {/* SUBTAB SHORTCUTS: DIRECTORY OR PROJECTS                                   */}
        {/* ========================================================================= */}
        {(activeTab === 'projects' || activeTab === 'directory') && (
          <CitizenServicesHub
            initialCategory="development"
            initialTab={activeTab === 'directory' ? 'directory' : 'projects'}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 2: E-SIFARISH (ई-सिफारिस - MATCHING REFERENCE UI SPECIFICATION) */}
        {/* ========================================================================= */}
        {activeTab === 'sifarish' && (
          <SifarishCategoryHub
            onSelectTemplate={setSelectedTemplate}
            trackingNoInput={trackingNoInput}
            setTrackingNoInput={setTrackingNoInput}
            trackedResult={trackedResult}
            setTrackedResult={setTrackedResult}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 3: SMART DOCUMENT SCANNER (स्मार्ट कागजात स्क्यानर) */}
        {/* ========================================================================= */}
        {activeTab === 'scanner' && (
          <DocumentScanner
            onSelectForSifarish={(doc) => {
              setAttachedDocName(doc.title);
              setActiveTab('sifarish');
            }}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 4: DYNAMIC HOUSEHOLD SURVEY ENGINE (एकिकृत घरधुरी सर्भे) */}
        {/* ========================================================================= */}
        {activeTab === 'survey' && (
          <DynamicSurveyEngine />
        )}

        {/* ========================================================================= */}
        {/* TAB 5: E-LIBRARY (पालिका डिजिटल ई-पुस्तकालय) */}
        {/* ========================================================================= */}
        {activeTab === 'elibrary' && (
          <ELibrary />
        )}

        {/* ========================================================================= */}
        {/* TAB 5B: TOURISM & HERITAGE DIGITAL TWIN (पर्यटन तथा सम्पदा डिजिटल ट्विन) */}
        {/* ========================================================================= */}
        {activeTab === 'tourism-twin' && (
          <TourismHeritageTwin onBackToHome={() => setActiveTab('home')} />
        )}

        {/* ========================================================================= */}
        {/* TAB 5C: CULTURAL MUSEUM (सांस्कृतिक सङ्ग्रहालय) */}
        {/* ========================================================================= */}
        {activeTab === 'cultural-museum' && (
          <CulturalMuseum onBackToHome={() => setActiveTab('home')} />
        )}

        {/* ========================================================================= */}
        {/* TAB 6: MORE SERVICES (थप सेवा तथा सुशासन केन्द्र) */}
        {/* ========================================================================= */}
        {activeTab === 'more' && moreSubTab === 'hub' && (
          <div>
            {/* ─── 3 PRIMARY ACTION CARDS (MATCHING E-SIFARISH AESTHETICS) ─── */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '0.65rem',
                marginBottom: '1rem',
              }}
            >
              {/* Card 1: डिजिटल कर */}
              <div
                onClick={() => setMoreSubTab('revenue')}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1.5px solid #fde68a',
                  borderRadius: '16px',
                  padding: '12px 6px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.08)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(245, 158, 11, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(245, 158, 11, 0.08)';
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#fffbeb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(217, 119, 6, 0.15)',
                  }}
                >
                  <Coins size={22} color="#d97706" />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F4C81' }}>
                    डिजिटल कर
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                    सम्पत्ति/व्यवसाय
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    backgroundColor: '#FFF3E0',
                    color: '#E65100',
                    padding: '1px 6px',
                    borderRadius: '10px',
                  }}
                >
                  अनलाइन तिर्नुहोस्
                </span>
              </div>

              {/* Card 2: नागरिक गुनासो */}
              <div
                onClick={() => setMoreSubTab('complaints')}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1.5px solid #bfdbfe',
                  borderRadius: '16px',
                  padding: '12px 6px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(15, 76, 129, 0.08)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(15, 76, 129, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(15, 76, 129, 0.08)';
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#eff6ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(15, 76, 129, 0.15)',
                  }}
                >
                  <AlertTriangle size={22} color="#0F4C81" />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0F4C81' }}>
                    नागरिक गुनासो
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                    समस्या/उजुरी
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    backgroundColor: '#EBF3FA',
                    color: '#0F4C81',
                    padding: '1px 6px',
                    borderRadius: '10px',
                  }}
                >
                  ट्र्याकिङ कोड
                </span>
              </div>

              {/* Card 3: आपतकालीन SOS */}
              <div
                onClick={() => setMoreSubTab('sos')}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1.5px solid #fecdd3',
                  borderRadius: '16px',
                  padding: '12px 6px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 12px rgba(225, 29, 72, 0.08)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(225, 29, 72, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(225, 29, 72, 0.08)';
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#fff1f2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(225, 29, 72, 0.15)',
                  }}
                >
                  <AlertOctagon size={22} color="#e11d48" />
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#e11d48' }}>
                    आपतकालीन SOS
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                    प्रहरी/एम्बुलेन्स
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    backgroundColor: '#ffe4e6',
                    color: '#e11d48',
                    padding: '1px 6px',
                    borderRadius: '10px',
                  }}
                >
                  २४/७ सेवा
                </span>
              </div>
            </div>

            {/* Public Projects Tracker & Staff Directory Hub */}
            <CitizenServicesHub />
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB: DIGITAL TAX & REVENUE (डिजिटल कर) */}
        {/* ========================================================================= */}
        {(activeTab === 'revenue' || (activeTab === 'more' && moreSubTab === 'revenue')) && (
          <div>
            {activeTab === 'more' && (
              <button
                type="button"
                onClick={() => setMoreSubTab('hub')}
                style={{
                  backgroundColor: '#e2e8f0',
                  color: '#334155',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginBottom: '0.75rem',
                }}
              >
                ← सेवा केन्द्रमा फर्कनुहोस्
              </button>
            )}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '1rem',
                border: '1.5px solid #e2e8f0',
                marginBottom: '1rem',
              }}
            >
              <h2 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f172a', marginBottom: '0.35rem' }}>
                💳 स्थानीय कर तथा अनलाइन भुक्तानी
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: 0, lineHeight: 1.4 }}>
                सम्पत्ति कर, भूमि कर र व्यवसाय करको बक्यौता जाँच गरी eSewa, Khalti वा Fonepay बाट तत्काल तिर्नुहोस्।
              </p>
            </div>

            {/* Quick Tax Lookup */}
            <div style={{ backgroundColor: '#ffffff', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.5rem' }}>
                करदाता बक्यौता खोज्नुहोस्:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <input
                  type="text"
                  value={citizenIdInput}
                  onChange={(e) => setCitizenIdInput(e.target.value)}
                  placeholder="नागरिकता नं. वा करदाता संकेत..."
                  style={{
                    height: '42px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setTaxData({
                      owner: 'हरिकृष्ण तामाङ',
                      ward: 3,
                      kitta: '२३४, २३५ (थाङपालकोट)',
                      propertyTax: 450,
                      wasteCharge: 300,
                      discount: 75,
                      total: 675,
                    });
                  }}
                  style={{
                    backgroundColor: '#0284c7',
                    color: '#fff',
                    border: 'none',
                    height: '40px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  कर विवरण हेर्नुहोस्
                </button>
              </div>

              {taxData && (
                <div style={{ marginTop: '1rem', padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
                    करदाता: {taxData.owner} (वडा नं. {taxData.ward})
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#475569' }}>कित्ता नं: {taxData.kitta}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginTop: '0.4rem', borderTop: '1px dashed #cbd5e1', paddingTop: '0.4rem' }}>
                    <span>सम्पत्ति कर:</span>
                    <strong>रु. {taxData.propertyTax}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                    <span>सरसफाइ सेवा शुल्क:</span>
                    <strong>रु. {taxData.wasteCharge}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#16a34a' }}>
                    <span>छुट (१०%):</span>
                    <strong>- रु. {taxData.discount}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: 900, color: '#b91c1c', marginTop: '0.4rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.4rem' }}>
                    <span>कुल तिर्नुपर्ने:</span>
                    <span>रु. {taxData.total}</span>
                  </div>

                  <div style={{ marginTop: '0.85rem', display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentSuccessReceipt({
                          receiptNo: 'PPK-REC-2081-9921',
                          date: '२०८१/०६/१२',
                          amount: taxData.total,
                          owner: taxData.owner,
                        });
                      }}
                      style={{
                        flex: 1,
                        backgroundColor: '#16a34a',
                        color: '#fff',
                        border: 'none',
                        padding: '10px',
                        borderRadius: '8px',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <Coins size={16} />
                      <span>eSewa / Fonepay बाट तिर्नुहोस्</span>
                    </button>
                  </div>
                </div>
              )}

              {paymentSuccessReceipt && (
                <div style={{ marginTop: '1rem', backgroundColor: '#f0fdf4', padding: '1rem', borderRadius: '12px', border: '1.5px solid #86efac' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#16a34a', fontWeight: 800, fontSize: '0.9rem' }}>
                    <CheckCircle2 size={18} />
                    <span>भुक्तानी सफल भयो! (मलेप फारम नं. १०२)</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '0.4rem' }}>
                    रसिद नं: <strong>{paymentSuccessReceipt.receiptNo}</strong>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                    जम्मा बुझाएको: <strong>रु. {paymentSuccessReceipt.amount}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => showMobileToast('डिजिटल कर चुक्ता प्रमाणपत्र (PDF) डाउनलोड हुँदैछ...', 'info')}
                    style={{
                      marginTop: '0.65rem',
                      backgroundColor: '#0284c7',
                      color: '#fff',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Download size={14} />
                    <span>रसिद PDF डाउनलोड गर्नुहोस्</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB: COMPLAINTS & GRIEVANCE (नागरिक गुनासो) */}
        {/* ========================================================================= */}
        {(activeTab === 'complaints' || (activeTab === 'more' && moreSubTab === 'complaints')) && (
          <div>
            {activeTab === 'more' && (
              <button
                type="button"
                onClick={() => setMoreSubTab('hub')}
                style={{
                  backgroundColor: '#e2e8f0',
                  color: '#334155',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  marginBottom: '0.75rem',
                }}
              >
                ← सेवा केन्द्रमा फर्कनुहोस्
              </button>
            )}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '14px',
                padding: '1rem',
                border: '1.5px solid #e2e8f0',
                marginBottom: '1rem',
              }}
            >
              <h2 style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f172a', marginBottom: '0.35rem' }}>
                📢 नागरिक गुनासो तथा समस्या दर्ता
              </h2>
              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: 0, lineHeight: 1.4 }}>
                सडक, खानेपानी, बिजुली वा सेवा ढिलाइ सम्बन्धी गुनासो फोटो र जीपीएस लोकेसन सहित पठाउनुहोस्।
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setComplaintSuccess(`CMP-2081-${Math.floor(1000 + Math.random() * 9000)}`);
              }}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                padding: '1rem',
                border: '1px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155' }}>गुनासोको विषय:</label>
                <input
                  type="text"
                  required
                  value={complaintForm.title}
                  onChange={(e) => setComplaintForm({ ...complaintForm, title: e.target.value })}
                  placeholder="उदा. वडा नं. २ मा खानेपानी पाइप फुटेको..."
                  style={{
                    width: '100%',
                    height: '40px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.85rem',
                    marginTop: '2px',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155' }}>गुनासो विवरण:</label>
                <textarea
                  required
                  rows={3}
                  value={complaintForm.desc}
                  onChange={(e) => setComplaintForm({ ...complaintForm, desc: e.target.value })}
                  placeholder="समस्याको विस्तृत जानकारी खुलाउनुहोस्..."
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                    marginTop: '2px',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#334155' }}>सम्बन्धित वडा:</label>
                  <select
                    value={complaintForm.ward}
                    onChange={(e) => setComplaintForm({ ...complaintForm, ward: Number(e.target.value) })}
                    style={{ width: '100%', height: '38px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                      <option key={w} value={w}>वडा नं. {w}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 800, color: '#334155' }}>जीपीएस लोकेसन:</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.geolocation) {
                        navigator.geolocation.getCurrentPosition((pos) => {
                          setComplaintGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                        });
                      } else {
                        setComplaintGps({ lat: 27.8721, lng: 85.6214 });
                      }
                    }}
                    style={{
                      width: '100%',
                      height: '38px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: complaintGps ? '#f0fdf4' : '#f8fafc',
                      color: complaintGps ? '#16a34a' : '#475569',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <MapPin size={14} />
                    <span>{complaintGps ? 'GPS सुरक्षित भयो' : 'लोकेसन लिनुहोस्'}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                style={{
                  backgroundColor: '#0284c7',
                  color: '#fff',
                  border: 'none',
                  height: '42px',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  marginTop: '0.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Send size={16} />
                <span>गुनासो दर्ता गर्नुहोस्</span>
              </button>

              {complaintSuccess && (
                <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', padding: '0.75rem', borderRadius: '8px', marginTop: '0.5rem' }}>
                  <div style={{ color: '#16a34a', fontWeight: 800, fontSize: '0.85rem' }}>
                    ✓ गुनासो सफलतापूर्वक दर्ता भयो!
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#334155', marginTop: '2px' }}>
                    ट्र्याकिङ कोड: <strong>{complaintSuccess}</strong>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUBTAB: EMERGENCY SOS (आपतकालीन SOS) */}
        {/* ========================================================================= */}
        {(activeTab === 'sos' || (activeTab === 'more' && moreSubTab === 'sos')) && (
          <SosSirenPanel
            contacts={EMERGENCY_CONTACTS}
            isSirenActive={isSirenActive}
            isStrobeActive={isStrobeActive}
            strobeColor={strobeColor}
            showBackToHub={activeTab === 'more'}
            onBackToHub={() => setMoreSubTab('hub')}
            onStartSiren={startSiren}
            onStopSiren={stopSiren}
          />
        )}
        </Suspense>
      </main>

      {/* ─── digi OFFICIAL SMARTPALIKA BOTTOM NAVIGATION DOCK ─── */}
      <BottomDock
        activeTab={activeTab}
        onSelectHome={() => setActiveTab('home')}
        onSelectCharter={() => setActiveTab('charter')}
        onOpenAiChat={() => setIsAiChatOpen(true)}
        onSelectSifarish={() => setActiveTab('sifarish')}
        onSelectMore={() => {
          setActiveTab('more');
          setMoreSubTab('hub');
        }}
      />

      {/* ─── NOTIFICATIONS DRAWER ─── */}
      <NotificationsDrawer
        isOpen={showNotifications}
        notifications={MOCK_NOTIFICATIONS}
        onClose={() => setShowNotifications(false)}
      />

      {/* ─── CHARTER DETAIL MODAL ─── */}
      <CharterDetailModal
        service={selectedService}
        onClose={() => setSelectedService(null)}
        onSpeak={speakText}
        onApplySifarish={() => {
          setSelectedService(null);
          setActiveTab('sifarish');
        }}
      />

      {/* ─── SIFARISH APPLICATION MODAL ─── */}
      <SifarishFormModal
        template={selectedTemplate}
        form={sifarishForm}
        attachedDocName={attachedDocName}
        onChangeForm={setSifarishForm}
        onClearAttachment={() => setAttachedDocName(null)}
        onOpenScanner={() => {
          setSelectedTemplate(null);
          setActiveTab('scanner');
        }}
        onClose={() => setSelectedTemplate(null)}
        onSubmit={(appNo) => {
          if (!selectedTemplate) return;
          setSubmittedAppNo(appNo);
          setSelectedTemplate(null);
          setTrackingNoInput(appNo);
          setTrackedResult({
            appNo,
            name: sifarishForm.name,
            service: selectedTemplate.name,
            ward: sifarishForm.ward,
            status: 'दर्ता सम्पन्न (वडा सचिव प्रमाणिकरण प्रतीक्षा)',
            date: '२०८१/०६/१२',
          });
        }}
      />

      {/* Non-home screens already provide AI assistant access via the sticky header & center dock. */}
      <Suspense fallback={null}>
        {activeTab === 'health-facilities' && (
          <div className="dt-mobile-overlay-page">
            <HealthFacilities onBack={() => setActiveTab('home')} />
          </div>
        )}

        {activeTab === 'ward-analytics' && (
          <div className="dt-mobile-overlay-page">
            <WardAnalytics onBack={() => setActiveTab('home')} />
          </div>
        )}

        {/* ─── AI PALIKA ASSISTANT CHATBOT MODAL ─── */}
        {isAiChatOpen && (
          <AiPalikaChat
            isOpen={isAiChatOpen}
            onClose={() => setIsAiChatOpen(false)}
            onNavigateTab={(tab) => {
              setActiveTab(tab);
              setIsAiChatOpen(false);
            }}
          />
        )}
      </Suspense>

      {/* ─── digi OFFICIAL SIDE DRAWER (HAMBURGER MENU) ─── */}
      <DigiSideDrawer
        isOpen={isSideDrawerOpen}
        onClose={() => setIsSideDrawerOpen(false)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'more') setMoreSubTab('hub');
        }}
        currentUser={currentUser}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        currentLang={currentLang}
        onLanguageChange={handleLanguageChange}
        onOpenPrivacyPolicy={() => setIsPrivacyModalOpen(true)}
      />

      <Suspense fallback={null}>
        {/* ─── CITIZEN AUTHENTICATION MODAL (OTP / NAGARIK APP / NIN) ─── */}
        {isAuthModalOpen && (
          <CitizenAuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            onLoginSuccess={handleLoginSuccess}
          />
        )}

        {/* ─── CITIZEN DIGITAL PROFILE MODAL (ID CARD / SIFARISH / TAXES) ─── */}
        {currentUser && isProfileModalOpen && (
          <CitizenProfileModal
            isOpen={isProfileModalOpen}
            onClose={() => setIsProfileModalOpen(false)}
            user={currentUser}
            onLogout={handleLogout}
            onNavigateTab={(tab) => {
              setActiveTab(tab);
              setIsProfileModalOpen(false);
            }}
          />
        )}

        {/* ─── PLAY STORE / APP STORE PRIVACY POLICY MODAL ─── */}
        {isPrivacyModalOpen && (
          <PrivacyPolicyModal
            isOpen={isPrivacyModalOpen}
            onClose={() => setIsPrivacyModalOpen(false)}
          />
        )}
      </Suspense>
      <MobileFeedbackHost />
    </div>
  );
};

export default App;


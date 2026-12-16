import React, { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import {
  FileText,
  AlertOctagon,
  Bell,
  Wifi,
  WifiOff,
  Search,
  Bookmark,
  BookmarkCheck,
  Clock,
  Coins,
  X,
  Compass,
  FileCheck2,
  Navigation,
} from 'lucide-react';
import type { SifarishTemplate } from '../../features/citizen-services/sifarishTemplates';
import type { RevenueRecord } from '../../api/revenue';
import { isPanchpokhariTenant } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import { FALLBACK_SERVICES, matchServiceToTemplate, type BadapatraService } from '../../features/citizen-pwa/citizenPwaData';
import type { MobileTaxPrefill } from '../../features/citizen-pwa/components/CitizenPwaRevenueTab';

const CitizenPwaSifarishTab = lazy(() =>
  import('../../features/citizen-pwa/components/CitizenPwaSifarishTab').then((m) => ({
    default: m.CitizenPwaSifarishTab,
  })),
);
const CitizenPwaRevenueTab = lazy(() =>
  import('../../features/citizen-pwa/components/CitizenPwaRevenueTab').then((m) => ({
    default: m.CitizenPwaRevenueTab,
  })),
);
const CitizenPwaTrekkingTab = lazy(() =>
  import('../../features/citizen-pwa/components/CitizenPwaTrekkingTab').then((m) => ({
    default: m.CitizenPwaTrekkingTab,
  })),
);
const CitizenPwaEmergencyVaultTabs = lazy(() =>
  import('../../features/citizen-pwa/components/CitizenPwaEmergencyVaultTabs').then((m) => ({
    default: m.CitizenPwaEmergencyVaultTabs,
  })),
);
const MobileSifarishModal = lazy(() =>
  import('../../features/citizen-services/components/MobileSifarishModal').then((m) => ({
    default: m.MobileSifarishModal,
  })),
);
const RevenuePaymentModal = lazy(() =>
  import('../../features/revenue/components/RevenuePaymentModal').then((m) => ({
    default: m.RevenuePaymentModal,
  })),
);
const MalepaReceiptModal = lazy(() =>
  import('../../features/revenue/components/MalepaReceiptModal').then((m) => ({
    default: m.MalepaReceiptModal,
  })),
);
const OfficialSifarishLetterhead = lazy(() =>
  import('../../features/citizen-services/OfficialSifarishLetterhead').then((m) => ({
    default: m.OfficialSifarishLetterhead,
  })),
);

export const CitizenPwa: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const palikaName = settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह');
  const palikaInitials = isPanchpokhari ? 'P5' : (tenantId || 'LG').toUpperCase().slice(0, 2);

  // Main 6-Dock Mobile Navigation
  const [activeTab, setActiveTab] = useState<'charter' | 'sifarish' | 'revenue' | 'trekking' | 'sos' | 'alerts_vault'>(() => {
    const urlTab = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null;
    if (isPanchpokhari && (urlTab === 'trekking' || urlTab === 'trail' || urlTab === 'gis' || urlTab === 'map')) return 'trekking';
    if (urlTab === 'sifarish') return 'sifarish';
    if (urlTab === 'revenue') return 'revenue';
    if (urlTab === 'sos') return 'sos';
    if (urlTab === 'notifications' || urlTab === 'alerts_vault') return 'alerts_vault';
    return 'charter';
  });

  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [services, setServices] = useState<BadapatraService[]>(FALLBACK_SERVICES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('सबै');
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);
  const [selectedServiceForModal, setSelectedServiceForModal] = useState<BadapatraService | null>(null);

  // --- E-Sifarish State ---
  const [selectedSifarishTemplate, setSelectedSifarishTemplate] = useState<SifarishTemplate | null>(null);
  const [showSifarishModal, setShowSifarishModal] = useState<boolean>(false);
  const [trackingAppNo, setTrackingAppNo] = useState('');
  const [trackedApp, setTrackedApp] = useState<any>(null);
  const [previewTrackedApp, setPreviewTrackedApp] = useState<any>(null);

  // --- Mobile Revenue & e-Payment State ---
  const [showMobileTaxPayModal, setShowMobileTaxPayModal] = useState<boolean>(false);
  const [mobileTaxPrefill, setMobileTaxPrefill] = useState<MobileTaxPrefill>({
    revenueHead: 'सम्पत्ति कर (Integrated Property Tax)',
    baseAmount: 15000,
    discountAmount: 1500,
    fineAmount: 0,
    netAmount: 13500,
    details: undefined as any,
  });
  const [mobileReceiptData, setMobileReceiptData] = useState<RevenueRecord | null>(null);
  const [revenueRecords, setRevenueRecords] = useState<RevenueRecord[]>([]);
  // Online/Offline Listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  // Filtered Badapatra Services
  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach(s => set.add(s.category));
    return ['सबै', ...Array.from(set)];
  }, [services]);

  const filteredServices = useMemo(() => {
    return services.filter(s => {
      const matchCat = selectedCategory === 'सबै' || s.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch = !q || s.title.toLowerCase().includes(q) || s.document.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [services, selectedCategory, searchQuery]);

  const toggleBookmark = (id: number) => {
    setBookmarkedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const bookmarkedServices = useMemo(() => {
    return services.filter(s => bookmarkedIds.includes(s.id));
  }, [services, bookmarkedIds]);

  return (
    <div style={{ width: '100%', maxWidth: '100%', margin: '0', padding: '0.5rem 0', minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a' }}>
      {/* Top Mobile Bar */}
      <div style={{
        background: 'linear-gradient(135deg, #07193b 0%, #0d2757 100%)',
        color: '#ffffff',
        padding: '1.25rem 1.5rem',
        borderRadius: '16px',
        marginBottom: '1rem',
        boxShadow: '0 10px 25px -5px rgba(7, 25, 59, 0.3)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #38bdf8, #0284c7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.85rem' }}>
              {palikaInitials}
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#93c5fd', fontWeight: 700, letterSpacing: '0.5px' }}>
                {palikaName}
              </div>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 900, margin: 0 }}>
                नागरिक मोबाइल एप (Citizen PWA)
              </h1>
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: isOnline ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.25)',
            color: isOnline ? '#86efac' : '#fca5a5',
            padding: '0.3rem 0.65rem',
            borderRadius: '20px',
            fontSize: '0.72rem',
            fontWeight: 800
          }}>
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            <span>{isOnline ? 'अनलाइन' : 'अफलाइन मोड'}</span>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.4 }}>
          ३२+ वडा ई-सिफारिस, डिजिटल कर तथा ई-पेमेन्ट गेटवे र आपतकालीन SOS साइरन (बिना इन्टरनेट पनि चल्ने)
        </p>
      </div>

      {/* 6-Tab Main Mobile Navigation Dock */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isPanchpokhari ? 'repeat(6, 1fr)' : 'repeat(5, 1fr)',
        gap: '0.25rem',
        background: '#ffffff',
        padding: '0.4rem 0.25rem',
        borderRadius: '14px',
        border: '1.5px solid #e2e8f0',
        marginBottom: '1.25rem',
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
        overflowX: 'auto'
      }}>
        {[
          { id: 'charter', label: 'बडापत्र', sub: '११० सेवा', icon: <FileText size={15} /> },
          { id: 'sifarish', label: 'ई-सिफारिस', sub: '३२+ ढाँचा', icon: <FileCheck2 size={15} /> },
          { id: 'revenue', label: 'डिजिटल कर', sub: 'ई-पेमेन्ट', icon: <Coins size={15} /> },
          ...(isPanchpokhari ? [{ id: 'trekking', label: 'पदमार्ग', sub: '५ कुण्ड र रुट', icon: <Compass size={15} /> }] : []),
          { id: 'sos', label: 'आपतकालीन', sub: 'SOS साइरन', icon: <AlertOctagon size={15} /> },
          { id: 'alerts_vault', label: 'सूचना/भल्ट', sub: 'अलर्ट र भल्ट', icon: <Bell size={15} /> }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0.5rem 0.15rem',
                borderRadius: '9px',
                border: 'none',
                background: isActive ? '#0284c7' : 'transparent',
                color: isActive ? '#ffffff' : '#475569',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              {tab.icon}
              <span style={{ fontSize: '0.74rem', fontWeight: 800, marginTop: '0.15rem' }}>{tab.label}</span>
              <span style={{ fontSize: '0.62rem', opacity: isActive ? 0.9 : 0.65, whiteSpace: 'nowrap' }}>{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: CITIZEN CHARTER (बडापत्र) */}
      {/* ========================================================================= */}
      {activeTab === 'charter' && (
        <div>
          {/* Search & Category Filter Bar */}
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            border: '1.5px solid #e2e8f0',
            padding: '1rem',
            marginBottom: '1rem'
          }}>
            <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                placeholder="कुनै पनि सेवा खोज्नुहोस् (उदा. नागरिकता, जन्म दर्ता, जग्गा, कर)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem 0.6rem 2.4rem',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                  background: '#f8fafc'
                }}
              />
            </div>

            {/* Category Filter Chips */}
            <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: selectedCategory === cat ? '#0284c7' : '#cbd5e1',
                    background: selectedCategory === cat ? '#e0f2fe' : '#ffffff',
                    color: selectedCategory === cat ? '#0369a1' : '#475569',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', fontSize: '0.8rem', color: '#64748b' }}>
            <span>फेला परेका सेवाहरू: <strong>{filteredServices.length}</strong> वटा</span>
            <span>📱 अफलाइन क्यास सक्रिय</span>
          </div>

          {/* Services List Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.85rem' }}>
            {filteredServices.map(srv => {
              const isBookmarked = bookmarkedIds.includes(srv.id);
              return (
                <div
                  key={srv.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '12px',
                    border: '1.5px solid #e2e8f0',
                    padding: '1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.4rem' }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: srv.type === 'ward' ? '#e0f2fe' : '#f3e8ff',
                      color: srv.type === 'ward' ? '#0369a1' : '#7e22ce',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '6px'
                    }}>
                      {srv.category} • {srv.type === 'ward' ? 'वडा सेवा' : 'पालिका सेवा'}
                    </span>

                    <button
                      onClick={() => toggleBookmark(srv.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: isBookmarked ? '#0284c7' : '#94a3b8', padding: '0.2rem' }}
                      title={isBookmarked ? 'बुकमार्क हटाइयो' : 'अफलाइन सुरक्षित गर्नुहोस्'}
                    >
                      {isBookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                    </button>
                  </div>

                  <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem', color: '#0f172a', fontWeight: 800 }}>
                    {srv.title}
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', color: '#475569', marginBottom: '0.85rem', background: '#f8fafc', padding: '0.65rem', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Coins size={13} color="#0284c7" />
                      <span>दस्तुर/शुल्क: <strong style={{ color: '#0f172a' }}>{srv.price}</strong></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Clock size={13} color="#0284c7" />
                      <span>लाग्ने समय: <strong>{srv.serviceTime}</strong></span>
                    </div>
                  </div>

                  {/* 1-Tap e-Sifarish Apply Button right on card */}
                  <div style={{ marginTop: 'auto', display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => setSelectedServiceForModal(srv)}
                      style={{
                        flex: 1,
                        background: '#f1f5f9',
                        color: '#0f172a',
                        border: '1px solid #cbd5e1',
                        padding: '0.55rem',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}
                    >
                      विवरण / कागजात
                    </button>

                    <button
                      onClick={() => {
                        const matched = matchServiceToTemplate(srv.title, srv.category);
                        setSelectedSifarishTemplate(matched);
                        setShowSifarishModal(true);
                      }}
                      style={{
                        background: '#0d9488',
                        color: '#ffffff',
                        border: 'none',
                        padding: '0.55rem 0.85rem',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem'
                      }}
                    >
                      <FileCheck2 size={14} />
                      <span>ई-सिफारिस</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {activeTab === 'sifarish' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <CitizenPwaSifarishTab
            trackingAppNo={trackingAppNo}
            setTrackingAppNo={setTrackingAppNo}
            trackedApp={trackedApp}
            setTrackedApp={setTrackedApp}
            onSelectTemplate={(tpl) => {
              setSelectedSifarishTemplate(tpl);
              setShowSifarishModal(true);
            }}
            onPreviewTracked={(app, tpl) => {
              setSelectedSifarishTemplate(tpl);
              setPreviewTrackedApp(app);
            }}
          />
        </Suspense>
      )}

      {activeTab === 'revenue' && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <CitizenPwaRevenueTab
            revenueRecords={revenueRecords}
            setRevenueRecords={setRevenueRecords}
            onOpenPayModal={(prefill) => {
              setMobileTaxPrefill(prefill);
              setShowMobileTaxPayModal(true);
            }}
            onSelectReceipt={(rec) => setMobileReceiptData(rec)}
          />
        </Suspense>
      )}

      {activeTab === 'trekking' && isPanchpokhari && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>नक्सा र पदमार्ग लोड हुँदैछ...</div>}>
          <CitizenPwaTrekkingTab />
        </Suspense>
      )}

      {(activeTab === 'sos' || activeTab === 'alerts_vault') && (
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>लोड हुँदैछ...</div>}>
          <CitizenPwaEmergencyVaultTabs
            activeTab={activeTab}
            bookmarkedServices={bookmarkedServices}
            toggleBookmark={toggleBookmark}
            onSelectService={(srv) => setSelectedServiceForModal(srv)}
          />
        </Suspense>
      )}
      {selectedServiceForModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.5rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1', background: '#e0f2fe', padding: '0.2rem 0.6rem', borderRadius: '6px' }}>
                  {selectedServiceForModal.category} • {selectedServiceForModal.type === 'ward' ? 'वडा सेवा' : 'गाउँपालिका सेवा'}
                </span>
                <h2 style={{ margin: '0.4rem 0 0', fontSize: '1.25rem', color: '#0f172a', fontWeight: 800 }}>
                  {selectedServiceForModal.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedServiceForModal(null)}
                style={{ background: '#f1f5f9', border: 'none', color: '#475569', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.65rem', background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', marginBottom: '1.15rem', fontSize: '0.82rem' }}>
              <div>दस्तुर/शुल्क: <strong style={{ color: '#0284c7' }}>{selectedServiceForModal.price}</strong></div>
              <div>लाग्ने समय: <strong>{selectedServiceForModal.serviceTime}</strong></div>
              <div>सेवा दिने निकाय: <strong>{selectedServiceForModal.provider}</strong></div>
              <div>जिम्मेवार अधिकारी: <strong>{selectedServiceForModal.official}</strong></div>
            </div>

            <div style={{ marginBottom: '1.15rem' }}>
              <h4 style={{ margin: '0 0 0.35rem', fontSize: '0.9rem', color: '#0f172a', fontWeight: 800 }}>
                📋 आवश्यक प्रमाण तथा कागजातहरू:
              </h4>
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', padding: '0.85rem', borderRadius: '10px', fontSize: '0.82rem', color: '#78350f', lineHeight: 1.5 }}>
                {selectedServiceForModal.document}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                onClick={() => {
                  toggleBookmark(selectedServiceForModal.id);
                  setSelectedServiceForModal(null);
                }}
                style={{
                  flex: 1,
                  background: bookmarkedIds.includes(selectedServiceForModal.id) ? '#f1f5f9' : '#0284c7',
                  color: bookmarkedIds.includes(selectedServiceForModal.id) ? '#0f172a' : '#fff',
                  border: '1px solid #cbd5e1',
                  padding: '0.6rem',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                {bookmarkedIds.includes(selectedServiceForModal.id) ? '✓ सुरक्षित छ' : '🔖 अफलाइन सुरक्षित गर्नुहोस्'}
              </button>

              <button
                onClick={() => {
                  const matched = matchServiceToTemplate(selectedServiceForModal.title, selectedServiceForModal.category);
                  setSelectedServiceForModal(null);
                  setSelectedSifarishTemplate(matched);
                  setShowSifarishModal(true);
                }}
                style={{
                  background: '#0d9488',
                  color: '#fff',
                  border: 'none',
                  padding: '0.6rem 1.15rem',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <FileCheck2 size={16} />
                <span>ई-सिफारिस दरखास्त</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MOBILE SIFARISH APPLICATION MODAL */}
      {/* ========================================================================= */}
      {showSifarishModal && (
        <Suspense fallback={null}>
          <MobileSifarishModal
            template={selectedSifarishTemplate}
            isOpen={showSifarishModal}
            onClose={() => setShowSifarishModal(false)}
            onSuccess={(app) => {
              setTrackingAppNo(app.applicationNo);
              setTrackedApp(app);
            }}
          />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* MOBILE TAX E-PAYMENT MODAL */}
      {/* ========================================================================= */}
      {showMobileTaxPayModal && (
        <Suspense fallback={null}>
          <RevenuePaymentModal
            isOpen={showMobileTaxPayModal}
            onClose={() => setShowMobileTaxPayModal(false)}
            revenueHead={mobileTaxPrefill.revenueHead}
            baseAmount={mobileTaxPrefill.baseAmount}
            discountAmount={mobileTaxPrefill.discountAmount}
            fineAmount={mobileTaxPrefill.fineAmount}
            netAmount={mobileTaxPrefill.netAmount}
            taxAssessmentDetails={mobileTaxPrefill.details}
            onPaymentSuccess={(newRec) => {
              setShowMobileTaxPayModal(false);
              setMobileReceiptData(newRec);
              setRevenueRecords(prev => [newRec, ...prev]);
            }}
          />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* MALEPA 102 RECEIPT MODAL */}
      {/* ========================================================================= */}
      {mobileReceiptData && (
        <Suspense fallback={null}>
          <MalepaReceiptModal
            receipt={mobileReceiptData}
            isOpen={!!mobileReceiptData}
            onClose={() => setMobileReceiptData(null)}
          />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* PREVIEW TRACKED APPLICATION LETTERHEAD */}
      {/* ========================================================================= */}
      {previewTrackedApp && selectedSifarishTemplate && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            zIndex: 10001,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.75rem',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              maxWidth: '850px',
              width: '100%',
              maxHeight: '94vh',
              overflowY: 'auto',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ position: 'sticky', top: 0, zIndex: 10, display: 'flex', justifyContent: 'flex-end', padding: '0.75rem', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={() => setPreviewTrackedApp(null)}
                style={{ background: '#f1f5f9', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 700 }}
              >
                बन्द गर्नुहोस् ✕
              </button>
            </div>
            <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>पत्र लोड हुँदैछ...</div>}>
              <OfficialSifarishLetterhead
                template={selectedSifarishTemplate}
                applicantData={{
                  applicantName: previewTrackedApp.applicantName,
                  applicantPhone: previewTrackedApp.applicantPhone,
                  wardNumber: previewTrackedApp.wardNumber,
                  purpose: previewTrackedApp.purpose,
                  applicationNo: previewTrackedApp.applicationNo,
                  certificateNo: previewTrackedApp.certificateNo || `PPK-SIF-${previewTrackedApp.wardNumber}-2081-0042`,
                  dispatchNo: previewTrackedApp.dispatchNo || '342',
                  status: previewTrackedApp.status,
                  formData: previewTrackedApp.formData || {},
                }}
                onClose={() => setPreviewTrackedApp(null)}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
};

export default CitizenPwa;

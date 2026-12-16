import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  FolderArchive,
  MapPin,
  Volume2,
  VolumeX,
  Radio,
  Bookmark,
  BookmarkCheck,
  Compass,
} from 'lucide-react';
import { type BadapatraService } from '../citizenPwaData';

interface CitizenPwaEmergencyVaultTabsProps {
  activeTab: 'sos' | 'alerts_vault';
  bookmarkedServices: BadapatraService[];
  toggleBookmark: (id: number) => void;
  onSelectService: (srv: BadapatraService) => void;
}

export const CitizenPwaEmergencyVaultTabs: React.FC<CitizenPwaEmergencyVaultTabsProps> = ({
  activeTab,
  bookmarkedServices,
  toggleBookmark,
  onSelectService,
}) => {
  const [isSirenActive, setIsSirenActive] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sirenIntervalRef = useRef<any>(null);

  // --- Strobe Light State ---
  const [isStrobeActive, setIsStrobeActive] = useState<boolean>(false);
  const [strobeColor, setStrobeColor] = useState<'red' | 'blue' | 'white'>('red');

  // --- GPS Location State ---
  const [gpsLocation, setGpsLocation] = useState<{ lat: number; lng: number; accuracy: number; time: string } | null>(null);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // --- Push Notifications State ---
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [notificationLog, setNotificationLog] = useState<Array<{ id: string; title: string; body: string; time: string; level: 'critical' | 'info' | 'warning' }>>([
    {
      id: 'notif-1',
      title: '⚠️ मेलम्ची तथा याङ्ग्री नदी जलसतह सतर्कता',
      body: 'माथिल्लो जलाधार क्षेत्रमा भारी वर्षा भइरहेको हुँदा तटीय क्षेत्रका बासिन्दाहरूलाई पूर्वसतर्कता अपनाउन अनुरोध छ।',
      time: '१० मिनेट अगाडि',
      level: 'warning'
    },
    {
      id: 'notif-2',
      title: '📢 आ.व. २०८१/०८२ सामाजिक सुरक्षा भत्ता नवीकरण',
      body: 'सबै वडा कार्यालयहरूमा सामाजिक सुरक्षा भत्ताको बायोमेट्रिक नवीकरण कार्य सुरु भएको छ।',
      time: 'आज बिहान ९:०० बजे',
      level: 'info'
    }
  ]);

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
      osc1Ref.current = osc1;
      osc2Ref.current = osc2;
      gainNodeRef.current = gain;
      setIsSirenActive(true);
      setIsStrobeActive(true);
    } catch (e) {
      console.error('AudioContext error:', e);
    }
  };

  const stopSiren = () => {
    if (sirenIntervalRef.current) clearInterval(sirenIntervalRef.current);
    if (osc1Ref.current) try { osc1Ref.current.stop(); } catch(e){}
    if (osc2Ref.current) try { osc2Ref.current.stop(); } catch(e){}
    if (audioCtxRef.current) try { audioCtxRef.current.close(); } catch(e){}
    setIsSirenActive(false);
    setIsStrobeActive(false);
  };

  // GPS Dispatcher
  const getGpsCoordinates = () => {
    setGpsLoading(true);
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('तपाईंको उपकरणमा GPS सेवा उपलब्ध छैन।');
      setGpsLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGpsLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          time: new Date().toLocaleTimeString('ne-NP')
        });
        setGpsLoading(false);
      },
      err => {
        setGpsError('GPS स्थान प्राप्त गर्न सकिएन। कृपया अनुमति दिनुहोस्।');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    return () => stopSiren();
  }, []);

  const setSelectedServiceForModal = onSelectService;

  return (
    <>
      {activeTab === 'sos' && (
        <div>
          {/* Main Siren Controller Card */}
          <div style={{
            background: isSirenActive ? 'linear-gradient(135deg, #7f1d1d 0%, #dc2626 100%)' : '#ffffff',
            color: isSirenActive ? '#ffffff' : '#0f172a',
            borderRadius: '20px',
            border: isSirenActive ? '2px solid #ef4444' : '1px solid #e2e8f0',
            padding: '2rem 1.5rem',
            textAlign: 'center',
            marginBottom: '1.5rem',
            boxShadow: isSirenActive ? '0 0 35px rgba(220, 38, 38, 0.5)' : '0 4px 10px rgba(0,0,0,0.03)',
            transition: 'all 0.3s'
          }}>
            <div style={{ maxWidth: '480px', margin: '0 auto' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', background: isSirenActive ? 'rgba(0,0,0,0.3)' : '#fee2e2', color: isSirenActive ? '#fecaca' : '#b91c1c', padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 800, marginBottom: '1rem' }}>
                <Radio size={14} /> Web Audio API आपतकालीन साइरन (Offline Sound Engine)
              </div>

              <h2 style={{ fontSize: '1.65rem', fontWeight: 900, margin: '0 0 0.5rem' }}>
                {isSirenActive ? '🚨 आपतकालीन साइरन बजिरहेको छ!' : 'आपतकालीन SOS साइरन'}
              </h2>
              <p style={{ margin: '0 0 1.5rem', fontSize: '0.85rem', opacity: 0.9 }}>
                बाढी, पहिरो, आगलागी वा उद्धार आवश्यक परेमा यो ठूलो आवाजको साइरन बजाउनुहोस्। बिना इन्टरनेट पनि तपाईंको फोनको स्पिकरबाट उच्च ध्वनिको अलार्म बज्नेछ।
              </p>

              <button
                onClick={isSirenActive ? stopSiren : startSiren}
                style={{
                  width: '120px',
                  height: '120px',
                  borderRadius: '50%',
                  background: isSirenActive ? '#ffffff' : '#dc2626',
                  color: isSirenActive ? '#dc2626' : '#ffffff',
                  border: isSirenActive ? '4px solid #fecaca' : 'none',
                  boxShadow: isSirenActive ? '0 0 40px #ffffff' : '0 10px 25px rgba(220, 38, 38, 0.45)',
                  cursor: 'pointer',
                  fontSize: '1.1rem',
                  fontWeight: 900,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.3rem',
                  margin: '0 auto 1.5rem',
                  transition: 'all 0.2s',
                  animation: isSirenActive ? 'pulse 0.6s infinite' : 'none'
                }}
              >
                {isSirenActive ? <VolumeX size={36} /> : <Volume2 size={36} />}
                <span>{isSirenActive ? 'साइरन बन्द' : 'SOS साइरन'}</span>
              </button>
            </div>
          </div>

          {/* GPS Location Dispatcher */}
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '1.5rem',
            marginBottom: '1.5rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Compass size={20} color="#0284c7" />
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  मेरो प्रत्यक्ष GPS स्थान (Live Rescue Coordinates)
                </h3>
              </div>
              <button
                onClick={getGpsCoordinates}
                disabled={gpsLoading}
                style={{
                  background: '#0284c7',
                  color: '#fff',
                  border: 'none',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: gpsLoading ? 'wait' : 'pointer'
                }}
              >
                {gpsLoading ? 'खोजी हुँदै...' : 'पुनः स्थान पत्ता लगाउनुहोस्'}
              </button>
            </div>

            {gpsLocation ? (
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', textAlign: 'center', fontSize: '0.85rem' }}>
                  <div>अक्षांश (Latitude): <strong>{gpsLocation.lat.toFixed(6)}° N</strong></div>
                  <div>देशान्तर (Longitude): <strong>{gpsLocation.lng.toFixed(6)}° E</strong></div>
                  <div>सटीकता: <strong>± {gpsLocation.accuracy}m</strong></div>
                </div>
              </div>
            ) : (
              <button
                onClick={getGpsCoordinates}
                style={{
                  width: '100%',
                  background: '#f8fafc',
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: '10px',
                  padding: '1.25rem',
                  fontSize: '0.88rem',
                  color: '#0369a1',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <MapPin size={18} /> १-ट्याप GPS स्थान लिङ्क निकाल्नुहोस्
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: ALERTS & OFFLINE VAULT (सूचना, बाढी पूर्वचेतावनी र अफलाइन भल्ट) */}
      {/* ========================================================================= */}
      {activeTab === 'alerts_vault' && (
        <div>
          {/* Notification Feed List */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.25rem', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem', color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Bell size={18} color="#0284c7" /> मेलम्ची तथा याङ्ग्री जलाधार सतर्कता तथा सूचनाहरू
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {notificationLog.map(item => (
                <div
                  key={item.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '10px',
                    borderLeft: `4px solid ${item.level === 'critical' ? '#ef4444' : item.level === 'warning' ? '#f59e0b' : '#0284c7'}`,
                    border: '1px solid #e2e8f0',
                    padding: '0.85rem 1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.9rem', color: '#0f172a', fontWeight: 800 }}>{item.title}</h4>
                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{item.time}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#334155', lineHeight: 1.4 }}>{item.body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bookmarked Offline Services */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.25rem' }}>
            <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem', color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <FolderArchive size={18} color="#0284c7" /> अफलाइन सुरक्षित गरिएका सेवाहरू ({bookmarkedServices.length})
            </h3>

            {bookmarkedServices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#64748b', fontSize: '0.85rem' }}>
                <Bookmark size={28} style={{ opacity: 0.35, marginBottom: '0.5rem' }} />
                <div>कुनै सेवा बुकमार्क गरिएको छैन।</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {bookmarkedServices.map(srv => (
                  <div
                    key={srv.id}
                    style={{
                      background: '#f8fafc',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      padding: '0.85rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>{srv.title}</span>
                      <button onClick={() => toggleBookmark(srv.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0284c7' }}>
                        <BookmarkCheck size={18} />
                      </button>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                      <strong>आवश्यक कागजात:</strong> {srv.document}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </>
  );
};

export default CitizenPwaEmergencyVaultTabs;

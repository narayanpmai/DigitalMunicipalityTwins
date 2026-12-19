import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ossdApi } from '../../api/ossd';
import { useTenant } from '../../context/TenantContext';
import { adToBs } from '../../utils/nepaliCalendar';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number | null | undefined) =>
  String(v ?? '').replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export const OssdLiveDisplayPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const wardNumber = Number(searchParams.get('ward') || 0);
  const { settings } = useTenant();

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowClock, setNowClock] = useState<string>('');
  const lastAnnouncedRef = useRef<string>('');

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const officeTitle = settings?.office_title || 'गाउँ/नगर कार्यपालिकाको कार्यालय';
  const emblemUrl = settings?.emblem_url || '/emblem-of-nepal.png';

  const { data } = useQuery({
    queryKey: ['ossd-live-display', wardNumber],
    queryFn: () => ossdApi.getLiveDisplay(wardNumber),
    refetchInterval: 5000,
  });

  const { data: activeMaint = [] } = useQuery({
    queryKey: ['ossd-maintenance-active-tv'],
    queryFn: () => ossdApi.getActiveMaintenance(),
    refetchInterval: 30000,
  });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setNowClock(
        toNp(
          now.toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        )
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Announce newly called token via browser speech synthesis
  useEffect(() => {
    if (!voiceEnabled || !data?.nowServing?.length) return;
    const latest = data.nowServing[0];
    const announceKey = `${latest.id}-${latest.calledAt || latest.status}`;
    if (announceKey === lastAnnouncedRef.current) return;
    lastAnnouncedRef.current = announceKey;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(
          `टोकन नम्बर ${latest.tokenNo}, कृपया ${latest.currentCounterNo} मा आउनुहोस्।`
        );
        utter.lang = 'ne-NP';
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore browser autoplay restrictions
      }
    }
  }, [data?.nowServing, voiceEnabled]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const todayBs = (() => {
    try {
      return adToBs(new Date().toISOString().slice(0, 10));
    } catch {
      return '';
    }
  })();

  const nowServing = data?.nowServing || [];
  const priorityWaiting = data?.priorityWaiting || [];
  const generalWaiting = data?.generalWaiting || [];
  const recentlyCompleted = data?.recentlyCompleted || [];
  const summary = data?.summary;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(160deg, #0b192c 0%, #0f294a 55%, #102a43 100%)',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Top Government Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 1.75rem',
          background: 'rgba(15, 23, 42, 0.72)',
          borderBottom: '2px solid #dc2626',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <img
            src={emblemUrl}
            alt="Emblem"
            style={{ width: '58px', height: '58px', objectFit: 'contain' }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <div>
            <div style={{ fontSize: '0.85rem', color: '#93c5fd', fontWeight: 700 }}>{officeTitle}</div>
            <div style={{ fontSize: '1.55rem', fontWeight: 900, letterSpacing: '0.3px' }}>
              {palikaName} — एकद्वार सेवाकेन्द्र (OSSD)
            </div>
            <div style={{ fontSize: '0.85rem', color: '#fde047', fontWeight: 700 }}>
              प्रतीक्षा कक्ष लाइभ टोकन तथा सेवा प्रगति डिस्प्ले •{' '}
              {wardNumber === 0 ? 'पालिका केन्द्र' : `वडा नं. ${toNp(wardNumber)}`}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#38bdf8', fontVariantNumeric: 'tabular-nums' }}>
              {nowClock}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              {todayBs ? `मिति: ${toNp(todayBs)} बि.सं.` : data?.tokenDate}
            </div>
          </div>

          <button
            onClick={() => setVoiceEnabled((v) => !v)}
            title="आवाज घोषणा"
            style={{
              padding: '0.55rem 0.75rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: voiceEnabled ? '#16a34a' : 'rgba(255,255,255,0.1)',
              color: '#fff',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontWeight: 700,
            }}
          >
            {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            {voiceEnabled ? 'आवाज चालु' : 'मौन'}
          </button>

          <button
            onClick={toggleFullscreen}
            title="फुलस्क्रिन"
            style={{
              padding: '0.55rem 0.75rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.1)',
              color: '#fff',
              cursor: 'pointer',
            }}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      {/* Active Planned Maintenance Banner (दफा ९(२)) */}
      {activeMaint.length > 0 && (
        <div
          style={{
            background: '#b45309',
            color: '#fff',
            padding: '0.65rem 1.75rem',
            fontWeight: 700,
            fontSize: '0.95rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span>⚠ {activeMaint[0].title}{activeMaint[0].scheduledWindow ? ` (${activeMaint[0].scheduledWindow})` : ''}:</span>
          <span>{activeMaint[0].message}</span>
        </div>
      )}

      {/* Main Split Grid */}
      <main
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.45fr) minmax(0, 1fr)',
          gap: '1.25rem',
          padding: '1.25rem 1.75rem',
        }}
      >
        {/* Left: Now Serving */}
        <section
          style={{
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            borderRadius: '18px',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bell size={22} /> अहिले सेवामा रहेका टोकन (NOW SERVING)
            </h2>
            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              जम्मा सक्रिय: {toNp(nowServing.length)}
            </span>
          </div>

          {nowServing.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '1.2rem' }}>
              अहिले कुनै टोकन बोलाइएको छैन। कृपया प्रतीक्षा गर्नुहोस्।
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              {nowServing.map((tok, idx) => (
                <div
                  key={tok.id}
                  style={{
                    background: idx === 0
                      ? 'linear-gradient(135deg, #1d4ed8 0%, #0f4c81 100%)'
                      : 'rgba(30, 41, 59, 0.85)',
                    border: idx === 0 ? '2px solid #fde047' : '1px solid rgba(148,163,184,0.3)',
                    borderRadius: '16px',
                    padding: '1.2rem',
                    boxShadow: idx === 0 ? '0 0 28px rgba(56, 189, 248, 0.3)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        background: tok.isPriority ? '#db2777' : '#0ea5e9',
                        color: '#fff',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                      }}
                    >
                      {tok.isPriority ? '★ प्राथमिकता' : 'सामान्य'}
                    </span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 900, color: '#fde047' }}>
                      {tok.currentCounterNo}
                    </span>
                  </div>

                  <div style={{ fontSize: '3.2rem', fontWeight: 900, letterSpacing: '2px', margin: '0.4rem 0', color: '#fff' }}>
                    {tok.tokenNo}
                  </div>

                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#e2e8f0' }}>{tok.serviceName}</div>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
                    {tok.currentDeskNameNp}
                    {tok.applicationNo ? ` • दर्ता: ${tok.applicationNo}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Priority & General Waiting Queues */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Priority Queue */}
          <div
            style={{
              background: 'rgba(131, 24, 67, 0.35)',
              border: '1px solid rgba(244, 114, 182, 0.45)',
              borderRadius: '16px',
              padding: '1.1rem',
            }}
          >
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.1rem', fontWeight: 800, color: '#f9a8d4', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <HeartHandshake size={20} /> प्राथमिकता पालो (दफा ५(४)) — {toNp(priorityWaiting.length)}
            </h3>
            {priorityWaiting.length === 0 ? (
              <div style={{ color: '#fbcfe8', fontSize: '0.9rem', opacity: 0.75 }}>प्राथमिकता पालोमा कोही छैनन्।</div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                {priorityWaiting.slice(0, 8).map((tok) => (
                  <div
                    key={tok.id}
                    style={{
                      background: 'rgba(15, 23, 42, 0.7)',
                      border: '1px solid #f472b6',
                      borderRadius: '10px',
                      padding: '0.55rem 0.9rem',
                      minWidth: '125px',
                    }}
                  >
                    <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#f472b6' }}>{tok.tokenNo}</div>
                    <div style={{ fontSize: '0.75rem', color: '#e2e8f0' }}>{tok.currentCounterNo}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* General Waiting Queue */}
          <div
            style={{
              flex: 1,
              background: 'rgba(15, 23, 42, 0.55)',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              borderRadius: '16px',
              padding: '1.1rem',
            }}
          >
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.1rem', fontWeight: 800, color: '#fde047', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Clock size={20} /> प्रतीक्षारत पालो (WAITING) — {toNp(generalWaiting.length)}
            </h3>
            {generalWaiting.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: '0.92rem' }}>हाल सामान्य प्रतीक्षा सूची खाली छ।</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.6rem' }}>
                {generalWaiting.slice(0, 12).map((tok) => (
                  <div
                    key={tok.id}
                    style={{
                      background: 'rgba(30, 41, 59, 0.8)',
                      border: '1px solid rgba(148,163,184,0.25)',
                      borderRadius: '10px',
                      padding: '0.55rem 0.85rem',
                    }}
                  >
                    <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#f8fafc' }}>{tok.tokenNo}</div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                      {tok.currentCounterNo} • ~{toNp(tok.estimatedWaitMinutes)} मि.
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Summary & Recently Completed Ticker */}
      <footer
        style={{
          padding: '0.85rem 1.75rem',
          background: 'rgba(15, 23, 42, 0.85)',
          borderTop: '1px solid rgba(148,163,184,0.2)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          fontSize: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span style={{ color: '#4ade80', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <CheckCircle2 size={16} /> भर्खरै सम्पन्न:
          </span>
          {recentlyCompleted.length === 0 ? (
            <span style={{ color: '#94a3b8' }}>—</span>
          ) : (
            recentlyCompleted.map((tok) => (
              <span
                key={tok.id}
                style={{
                  background: 'rgba(34, 197, 94, 0.18)',
                  color: '#86efac',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '999px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                }}
              >
                {tok.tokenNo} ({tok.serviceName})
              </span>
            ))
          )}
        </div>

        <div style={{ display: 'flex', gap: '1.25rem', color: '#cbd5e1', fontWeight: 700, fontSize: '0.86rem' }}>
          <span>आजको कुल: {toNp(summary?.totalToday ?? 0)}</span>
          <span>सम्पन्न: {toNp(summary?.completedToday ?? 0)}</span>
          <span>औसत सेवा समय: {toNp(summary?.avgServiceMinutes ?? 0)} मि.</span>
          <span style={{ color: '#4ade80' }}>SLA पालना: {toNp(summary?.slaCompliancePct ?? 100)}%</span>
        </div>
      </footer>
    </div>
  );
};

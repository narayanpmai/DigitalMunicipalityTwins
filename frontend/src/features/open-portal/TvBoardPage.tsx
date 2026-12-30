import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  FileText,
  MapPin,
  Maximize2,
  Megaphone,
  Minimize2,
  Monitor,
  Music,
  Newspaper,
  Pause,
  PhoneCall,
  Play,
  RefreshCw,
  Square,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { publicNoticesApi, type PublicNoticeNewsItem } from '../../api/publicNotices';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { adToBs } from '../../utils/nepaliCalendar';
import { ANTHEM_LYRICS_LINES, useNationalAnthem0910 } from '../../hooks/useNationalAnthem0910';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);
const SLIDE_SECONDS = 12;

type StageSlide =
  | { kind: 'activity'; item: PublicNoticeNewsItem }
  | { kind: 'notice'; item: PublicNoticeNewsItem }
  | { kind: 'charter'; services: any[] };

export const TvBoardPage: React.FC = () => {
  const navigate = useNavigate();
  const { settings } = useTenant();
  const { activeFiscalYear } = useFiscalYear();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const officeTitle = settings?.office_title || 'गाउँ/नगर कार्यपालिकाको कार्यालय';
  const palikaPhone = settings?.phone || '';
  const emblemUrl = settings?.emblem_url || '/emblem-of-nepal.png';
  const logoUrl = settings?.logo_url || emblemUrl;

  const [slideIdx, setSlideIdx] = useState(0);
  const [progressSec, setProgressSec] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [brokenCovers, setBrokenCovers] = useState<Record<string, boolean>>({});

  const {
    audioEnabled,
    isAnthemPlaying,
    anthemAutoplayBlocked,
    anthemProgress,
    nowClock,
    nextAnthemLabel,
    toggleAnthemSchedule,
    playNationalAnthem,
    stopNationalAnthem,
  } = useNationalAnthem0910();

  const { data: bundle, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['public-tv-board-bundle'],
    queryFn: () => publicNoticesApi.getTvBoard(),
    refetchInterval: 60000,
  });

  const slides: StageSlide[] = useMemo(() => {
    const out: StageSlide[] = [];
    const acts = bundle?.activities || [];
    const notices = bundle?.notices || [];
    const charters = bundle?.charterHighlights || [];

    // Interleave Daily Activities, Important Notices, and Citizen Charter pairs
    const maxLen = Math.max(acts.length, notices.length, Math.ceil(charters.length / 2), 1);
    for (let i = 0; i < maxLen; i++) {
      if (acts[i]) out.push({ kind: 'activity', item: acts[i] });
      if (notices[i]) out.push({ kind: 'notice', item: notices[i] });
      const pair = charters.slice(i * 2, i * 2 + 2);
      if (pair.length > 0) out.push({ kind: 'charter', services: pair });
    }
    return out;
  }, [bundle]);

  const totalSlides = Math.max(1, slides.length);
  const safeIdx = slideIdx % totalSlides;
  const activeSlide = slides[safeIdx] || null;

  useEffect(() => {
    if (isPaused || isAnthemPlaying || totalSlides <= 1) return;
    const t = setInterval(() => {
      setProgressSec((prev) => {
        if (prev + 1 >= SLIDE_SECONDS) {
          setSlideIdx((s) => (s + 1) % totalSlides);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isPaused, isAnthemPlaying, totalSlides]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {}
  };

  const todayBs = useMemo(() => {
    try {
      return toNp((adToBs(nowClock.toISOString().split('T')[0]) || '').replace(/-/g, '/'));
    } catch {
      return '';
    }
  }, [nowClock]);

  const timeStr = toNp(
    `${String(nowClock.getHours()).padStart(2, '0')}:${String(nowClock.getMinutes()).padStart(2, '0')}:${String(nowClock.getSeconds()).padStart(2, '0')}`
  );

  const schedules = bundle?.schedules || [];
  const tickerItems = bundle?.tickerItems || [];

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(155deg, #07142C 0%, #0D2653 50%, #113573 100%)',
        color: '#F8FAFC',
        fontFamily: "'Noto Sans Devanagari', 'Mukta', 'Inter', sans-serif",
        overflowX: 'hidden',
      }}
    >
      <style>{`
        @keyframes tvMarqueeScroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .tv-board-marquee {
          display: inline-flex;
          white-space: nowrap;
          animation: tvMarqueeScroll 45s linear infinite;
        }
        .tv-board-marquee:hover {
          animation-play-state: paused;
        }
        .tv-board-grid {
          display: grid;
          grid-template-columns: 1.75fr 1fr;
          gap: 18px;
          flex: 1;
          padding: 18px 22px;
        }
        .tv-board-header {
          background: rgba(5, 16, 38, 0.92);
          border-bottom: 3px solid #DC143C;
          padding: 11px 22px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
        }
        .tv-board-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .tv-board-logo {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          object-fit: contain;
          background: #FFFFFF;
          padding: 3px;
          flex-shrink: 0;
        }
        .tv-board-title {
          margin: 2px 0 0;
          font-size: clamp(16px, 2.2vw, 20px);
          font-weight: 800;
          color: #FFFFFF;
          line-height: 1.25;
        }
        .tv-board-controls {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .tv-board-stage {
          background: #FFFFFF;
          color: #0F172A;
          border-radius: 14px;
          padding: 22px 24px;
          box-shadow: 0 12px 30px rgba(0,0,0,0.24);
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          min-width: 0;
        }
        .tv-board-slide-title {
          margin: 0 0 10px;
          font-size: clamp(18px, 3vw, 25px);
          font-weight: 800;
          color: #0F172A;
          line-height: 1.35;
        }
        .tv-board-slide-body {
          margin: 0 0 12px;
          font-size: clamp(14.5px, 2vw, 16px);
          color: #334155;
          line-height: 1.65;
          word-break: break-word;
        }
        .tv-board-charter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 14px;
        }
        @media (max-width: 1024px) {
          .tv-board-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 640px) {
          .tv-board-header {
            padding: 10px 12px;
            gap: 8px;
          }
          .tv-board-logo {
            width: 38px;
            height: 38px;
          }
          .tv-board-eyebrow-badge {
            display: none !important;
          }
          .tv-board-controls {
            width: 100%;
            gap: 6px;
          }
          .tv-board-controls button {
            min-height: 38px;
          }
          .tv-board-hide-mobile {
            display: none !important;
          }
          .tv-board-clock {
            padding: 4px 8px !important;
            text-align: left !important;
            margin-right: auto;
          }
          .tv-board-grid {
            padding: 10px;
            gap: 12px;
          }
          .tv-board-stage {
            padding: 14px;
            border-radius: 12px;
          }
          .tv-board-charter-grid {
            grid-template-columns: 1fr;
            gap: 10px;
          }
        }
      `}</style>

      {/* Top Broadcast Header */}
      <header className="tv-board-header">
        <div className="tv-board-brand">
          <img
            src={logoUrl}
            alt={palikaName}
            className="tv-board-logo"
            onError={(e: any) => {
              e.currentTarget.src = emblemUrl;
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="tv-board-eyebrow-badge" style={{ fontSize: '12px', fontWeight: 800, background: '#DC143C', color: '#FFFFFF', padding: '2px 10px', borderRadius: '999px' }}>
                पालिका डिजिटल सूचना, गतिविधि तथा कार्यक्रम पाटी
              </span>
              <span style={{ fontSize: '12px', color: '#93C5FD', fontWeight: 700 }}>
                {officeTitle} • आ.व. {activeFiscalYear || '२०८३/०८४'}
              </span>
            </div>
            <h1 className="tv-board-title">
              {bundle?.municipalityName || palikaName} — प्रत्यक्ष प्रसारण बोर्ड
            </h1>
          </div>
        </div>

        <div className="tv-board-controls">
          <div className="tv-board-clock" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '9px', padding: '5px 12px', textAlign: 'right' }}>
            <div style={{ fontSize: '12px', color: '#BFDBFE' }}>वि.सं. {todayBs}</div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#FDE047', fontVariantNumeric: 'tabular-nums' }}>{timeStr}</div>
          </div>

          <button
            type="button"
            onClick={() => playNationalAnthem(false)}
            aria-label={isAnthemPlaying ? 'राष्ट्रिय गान रोक्नुहोस्' : 'राष्ट्रिय गान बजाउनुहोस्'}
            style={{
              background: isAnthemPlaying ? '#DC2626' : '#D97706',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 11px',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            {isAnthemPlaying ? <Square size={12} fill="#FFFFFF" /> : <Music size={14} />}
            <span className="tv-board-hide-mobile">{isAnthemPlaying ? 'रोक्नुहोस्' : 'राष्ट्रिय गान'}</span>
          </button>

          <button
            type="button"
            className="tv-board-hide-mobile"
            onClick={toggleAnthemSchedule}
            aria-label={nextAnthemLabel}
            style={{
              background: audioEnabled ? 'rgba(16,185,129,0.25)' : 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '8px 10px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
            title={nextAnthemLabel}
          >
            {audioEnabled ? <Volume2 size={14} color="#6EE7B7" /> : <VolumeX size={14} />}
            <span>०९:०५</span>
          </button>

          <button
            type="button"
            className="tv-board-hide-mobile"
            onClick={() => navigate('/badapatra-tv')}
            style={{
              background: 'rgba(29, 78, 216, 0.85)',
              color: '#FFFFFF',
              border: '1px solid rgba(147, 197, 253, 0.45)',
              borderRadius: '8px',
              padding: '8px 11px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <Monitor size={14} />
            <span>वडापत्र TV</span>
          </button>

          <button
            type="button"
            onClick={() => refetch()}
            aria-label="तुरुन्त ताजा गर्नुहोस्"
            style={{
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '8px 9px',
              cursor: 'pointer',
            }}
            title="तुरुन्त ताजा गर्नुहोस्"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'प्रसारण चालु गर्नुहोस्' : 'प्रसारण रोक्नुहोस्'}
            style={{
              background: isPaused ? '#2563EB' : 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '8px 9px',
              cursor: 'pointer',
            }}
          >
            {isPaused ? <Play size={14} /> : <Pause size={14} />}
          </button>

          <button
            type="button"
            className="tv-board-hide-mobile"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'पूर्ण स्क्रिन बन्द गर्नुहोस्' : 'पूर्ण स्क्रिन'}
            style={{
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '8px 9px',
              cursor: 'pointer',
            }}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>

          <button
            type="button"
            onClick={() => navigate('/notices')}
            style={{
              background: '#FFFFFF',
              color: '#0F172A',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 11px',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <ArrowLeft size={14} />
            <span>पोर्टल</span>
          </button>
        </div>
      </header>

      {/* Slide Progress */}
      <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)' }}>
        <div
          style={{
            width: `${isPaused ? 0 : Math.min(100, ((progressSec + 1) / SLIDE_SECONDS) * 100)}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #38BDF8, #FDE047)',
            transition: 'width 0.9s linear',
          }}
        />
      </div>

      {/* National Anthem Banner */}
      {(isAnthemPlaying || anthemAutoplayBlocked) && (
        <div
          style={{
            margin: '16px 22px 0',
            padding: '16px 22px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 50%, #1E3A8A 100%)',
            border: '2px solid #FDE047',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div style={{ fontSize: '19px', fontWeight: 900, color: '#FFFFFF' }}>
              🇳🇵 नेपाली राष्ट्रिय गान — “सयौं थुँगा फूलका हामी, एउटै माला नेपाली...”
            </div>
            <button
              type="button"
              onClick={() => (isAnthemPlaying ? stopNationalAnthem() : playNationalAnthem(false))}
              style={{ background: '#FFFFFF', color: '#991B1B', border: 'none', borderRadius: '8px', padding: '7px 14px', fontWeight: 800, cursor: 'pointer' }}
            >
              {isAnthemPlaying ? 'बन्द गर्नुहोस्' : 'अहिले बजाउनुहोस्'}
            </button>
          </div>
          <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.2)', borderRadius: '999px', overflow: 'hidden', marginBottom: '8px' }}>
            <div style={{ width: `${anthemProgress}%`, height: '100%', background: '#FDE047' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '4px 16px', fontSize: '13.5px', color: '#FEF3C7', fontWeight: 700 }}>
            {ANTHEM_LYRICS_LINES.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split Digital Signage Grid */}
      <main className="tv-board-grid">
        {/* LEFT MAIN STAGE (65%): Activities / Notices / Citizen Charter Slideshow */}
        <section className="tv-board-stage">
          {isLoading ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', color: '#475569' }}>
              प्रसारण सामग्री लोड हुँदैछ...
            </div>
          ) : !activeSlide ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
              प्रकाशन गरिएको गतिविधि वा सूचना उपलब्ध छैन।
            </div>
          ) : activeSlide.kind === 'charter' ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', padding: '4px 12px', borderRadius: '999px', fontSize: '13px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <FileText size={15} /> डिजिटल नागरिक वडापत्र हाइलाइट
                </span>
                <span style={{ fontSize: '12.5px', color: '#64748B', fontWeight: 700 }}>
                  स्लाइड {toNp(safeIdx + 1)} / {toNp(totalSlides)}
                </span>
              </div>
              <div className="tv-board-charter-grid">
                {activeSlide.services.map((srv: any, idx: number) => {
                  const docs = Array.isArray(srv.requiredDocuments) ? srv.requiredDocuments : [];
                  return (
                    <div key={srv.id || idx} style={{ border: '1px solid #CBD5E1', borderTop: '5px solid #1D4ED8', borderRadius: '14px', padding: '16px', background: '#F8FAFC' }}>
                      <h2 style={{ margin: '0 0 10px', fontSize: '19px', fontWeight: 900, color: '#0F172A', lineHeight: 1.35 }}>
                        {srv.title || srv.serviceName || srv.name}
                      </h2>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', fontSize: '13px' }}>
                        <span style={{ background: '#FFFBEB', border: '1px solid #FDE68A', padding: '4px 10px', borderRadius: '8px', fontWeight: 700 }}>
                          <Clock size={12} style={{ marginRight: '4px' }} /> {srv.serviceTime || srv.processingTime || 'सोही दिन'}
                        </span>
                        <span style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '4px 10px', borderRadius: '8px', fontWeight: 700 }}>
                          <Coins size={12} style={{ marginRight: '4px' }} /> {srv.price || srv.fee || 'निःशुल्क'}
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: '#1E40AF', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckSquare size={14} /> आवश्यक कागजात:
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#334155', lineHeight: 1.45 }}>
                        {docs.slice(0, 4).map((d: string, di: number) => (
                          <li key={di}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <span
                  style={{
                    background: activeSlide.kind === 'activity' ? '#ECFDF5' : '#FEF2F2',
                    color: activeSlide.kind === 'activity' ? '#065F46' : '#991B1B',
                    border: `1px solid ${activeSlide.kind === 'activity' ? '#A7F3D0' : '#FECACA'}`,
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '13px',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {activeSlide.kind === 'activity' ? <Newspaper size={15} /> : <Megaphone size={15} />}
                  {activeSlide.kind === 'activity' ? 'दैनिक गतिविधि तथा समाचार' : 'आधिकारिक सूचना / विज्ञप्ति'}
                </span>
                <span style={{ fontSize: '13px', color: '#475569', fontWeight: 700 }}>
                  {activeSlide.item.publishedDateBs ? `मिति: ${toNp(activeSlide.item.publishedDateBs)}` : ''}{' '}
                  {activeSlide.item.branchName ? `• ${activeSlide.item.branchName}` : ''}
                </span>
              </div>

              {activeSlide.item.coverImageUrl && !brokenCovers[activeSlide.item.coverImageUrl] && (
                <div style={{ marginBottom: '14px', borderRadius: '10px', overflow: 'hidden', maxHeight: '270px', border: '1px solid #E2E8F0', background: '#F8FAFC' }}>
                  <img
                    src={activeSlide.item.coverImageUrl}
                    alt={activeSlide.item.title || 'सूचना चित्र'}
                    style={{ width: '100%', maxHeight: '270px', height: 'auto', objectFit: 'cover', display: 'block' }}
                    onError={() =>
                      setBrokenCovers((prev) => ({
                        ...prev,
                        [activeSlide.item.coverImageUrl!]: true,
                      }))
                    }
                  />
                </div>
              )}

              {activeSlide.item.title && (
                <h2 className="tv-board-slide-title">
                  {activeSlide.item.title}
                </h2>
              )}

              <p className="tv-board-slide-body">
                {activeSlide.item.bodyContent || activeSlide.item.summary}
              </p>
            </div>
          )}

          {/* Slide Navigation Controls */}
          <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '12px', marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {slides.slice(0, 12).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setProgressSec(0);
                    setSlideIdx(idx);
                  }}
                  style={{
                    width: idx === safeIdx ? '24px' : '9px',
                    height: '9px',
                    borderRadius: '999px',
                    border: 'none',
                    background: idx === safeIdx ? '#1D4ED8' : '#CBD5E1',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                aria-label="अघिल्लो स्लाइड"
                onClick={() => {
                  setProgressSec(0);
                  setSlideIdx((s) => (s - 1 + totalSlides) % totalSlides);
                }}
                style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: '7px', padding: '8px 10px', minWidth: '38px', minHeight: '38px', cursor: 'pointer', color: '#0F172A', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="अर्को स्लाइड"
                onClick={() => {
                  setProgressSec(0);
                  setSlideIdx((s) => (s + 1) % totalSlides);
                }}
                style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: '7px', padding: '8px 10px', minWidth: '38px', minHeight: '38px', cursor: 'pointer', color: '#0F172A', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT SIDEBOARD (35%): Program Schedule & Helpline */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              flex: 1,
              background: '#FFFFFF',
              color: '#0F172A',
              borderRadius: '18px',
              borderTop: '5px solid #D97706',
              padding: '18px 20px',
              boxShadow: '0 16px 36px rgba(0,0,0,0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #F1F5F9', paddingBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Calendar size={18} color="#D97706" /> कार्यक्रम समय तालिका
              </h2>
              <span style={{ fontSize: '12px', fontWeight: 800, background: '#FEF3C7', color: '#92400E', padding: '2px 9px', borderRadius: '999px' }}>
                {toNp(schedules.length)} तालिका
              </span>
            </div>

            {schedules.length === 0 ? (
              <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#64748B', fontSize: '13.5px' }}>
                हाल आगामी कार्यक्रम तालिका प्रविष्ट गरिएको छैन।
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', maxHeight: '420px' }}>
                {schedules.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderLeft: '4px solid #D97706',
                      borderRadius: '10px',
                      padding: '10px 12px',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '14.5px', color: '#0F172A', marginBottom: '4px' }}>
                      {ev.title}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '12px', color: '#475569', fontWeight: 600 }}>
                      {(ev.eventDateBs || ev.publishedDateBs) && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#1E40AF' }}>
                          <Calendar size={12} /> {ev.eventDateBs || ev.publishedDateBs}
                        </span>
                      )}
                      {ev.startTime && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#B45309' }}>
                          <Clock size={12} /> {ev.startTime}{ev.endTime ? ` - ${ev.endTime}` : ''}
                        </span>
                      )}
                      {ev.venue && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#047857' }}>
                          <MapPin size={12} /> {ev.venue}
                        </span>
                      )}
                      {ev.organizer && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Users size={12} /> {ev.organizer}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.22)',
              borderRadius: '14px',
              padding: '14px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: '#BFDBFE', fontWeight: 700 }}>नागरिक वडापत्र र हेल्पलाइन</div>
              <div style={{ fontSize: '15px', fontWeight: 900, color: '#FFFFFF', marginTop: '2px' }}>
                कुल {toNp(bundle?.charterTotal || 0)} सेवाहरू उपलब्ध
              </div>
            </div>
            {palikaPhone && (
            <div style={{ background: '#FDE047', color: '#0F172A', borderRadius: '8px', padding: '6px 12px', fontWeight: 900, fontSize: '13.5px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <PhoneCall size={14} /> {toNp(palikaPhone)}
            </div>
            )}
          </div>
        </aside>
      </main>

      {/* Bottom Breaking Ticker */}
      <footer
        style={{
          background: '#991B1B',
          color: '#FFFFFF',
          borderTop: '2px solid #FDE047',
          padding: '9px 0',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: '#FDE047',
            color: '#7F1D1D',
            fontWeight: 900,
            fontSize: '13px',
            padding: '4px 14px',
            marginLeft: '14px',
            borderRadius: '6px',
            flexShrink: 0,
            zIndex: 2,
          }}
        >
          ताजा सूचना / गतिविधि
        </div>
        <div style={{ flex: 1, overflow: 'hidden', marginLeft: '14px' }}>
          <div className="tv-board-marquee" style={{ fontSize: '14px', fontWeight: 700, gap: '48px' }}>
            {(tickerItems.length > 0
              ? tickerItems
              : [{ id: 'def', title: `${palikaName} — पारदर्शी, जवाफदेही र प्रविधिमैत्री स्थानीय सरकार` } as any]
            )
              .concat(tickerItems)
              .map((t, i) => (
                <span key={`${t.id}-${i}`}>★ {t.title}</span>
              ))}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default TvBoardPage;

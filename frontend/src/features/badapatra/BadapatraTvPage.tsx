import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  PhoneCall,
  Play,
  Square,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { badapatraApi } from '../../api/badapatra';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';
import { adToBs } from '../../utils/nepaliCalendar';
import { ANTHEM_LYRICS_LINES, useNationalAnthem0910 } from '../../hooks/useNationalAnthem0910';
import type { CitizenCharterService } from '../../types/badapatra';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);
const CARDS_PER_SLIDE = 3;
const SLIDE_SECONDS = 14;

export const BadapatraTvPage: React.FC = () => {
  const navigate = useNavigate();
  const { settings } = useTenant();
  const { activeFiscalYear } = useFiscalYear();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const officeTitle = settings?.office_title || 'गाउँ/नगर कार्यपालिकाको कार्यालय';
  const palikaPhone = settings?.phone || '';
  const emblemUrl = settings?.emblem_url || '/emblem-of-nepal.png';
  const logoUrl = settings?.logo_url || emblemUrl;

  const [scope, setScope] = useState<'all' | 'ward' | 'palika' | 'free'>('all');
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [playingServiceId, setPlayingServiceId] = useState<string | null>(null);
  const [isVoiceLoading, setIsVoiceLoading] = useState<string | null>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopServiceAudio = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingServiceId(null);
    setIsVoiceLoading(null);
  };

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
  } = useNationalAnthem0910(stopServiceAudio);

  const { data: rawServices = [], isLoading } = useQuery({
    queryKey: ['badapatra-tv-services'],
    queryFn: () => badapatraApi.getAllServices(),
    refetchInterval: 60000,
  });

  const services: CitizenCharterService[] = useMemo(() => {
    const arr = Array.isArray(rawServices)
      ? rawServices
      : Array.isArray((rawServices as any)?.data)
      ? (rawServices as any).data
      : [];
    return arr.filter((s: CitizenCharterService) => {
      if (scope === 'ward') return !!s.isWardLevel;
      if (scope === 'palika') return !s.isWardLevel;
      if (scope === 'free') {
        const f = (s.fee || '').toLowerCase();
        return f.includes('निःशुल्क') || f.includes('निशुल्क') || f.includes('नलाग्ने');
      }
      return true;
    });
  }, [rawServices, scope]);

  const totalSlides = Math.max(1, Math.ceil(services.length / CARDS_PER_SLIDE));
  const safeSlideIdx = slideIdx % totalSlides;
  const visibleServices = services.slice(
    safeSlideIdx * CARDS_PER_SLIDE,
    safeSlideIdx * CARDS_PER_SLIDE + CARDS_PER_SLIDE
  );

  // Auto-advance presentation slides
  useEffect(() => {
    setSlideIdx(0);
    setProgressSec(0);
  }, [scope, services.length]);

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
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      stopServiceAudio();
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const speakService = async (service: CitizenCharterService) => {
    if (playingServiceId === service.id || isVoiceLoading === service.id) {
      stopServiceAudio();
      return;
    }
    stopServiceAudio();
    const docs = Array.isArray(service.requiredDocuments) ? service.requiredDocuments : [];
    const text = `नमस्कार। ${palikaName}को डिजिटल नागरिक वडापत्र। सेवाको नाम: ${service.name}। लाग्ने समय: ${service.timeRequired}। दस्तुर: ${service.fee}। सेवा प्रवाह कक्ष: ${service.roomNo || ''}। जिम्मेवार अधिकारी: ${service.responsibleOfficial}। आवश्यक कागजातहरू: ${docs.join('। ')}।`;

    try {
      setIsVoiceLoading(service.id);
      const blob = await badapatraApi.generateSpeech(text, 'female');
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      currentAudioRef.current = audio;
      audio.onended = () => {
        setPlayingServiceId(null);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlayingServiceId(null);
        URL.revokeObjectURL(url);
      };
      setIsVoiceLoading(null);
      setPlayingServiceId(service.id);
      await audio.play();
    } catch {
      setIsVoiceLoading(null);
      setPlayingServiceId(null);
    }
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

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(160deg, #06132B 0%, #0C234B 48%, #102F66 100%)',
        color: '#F8FAFC',
        fontFamily: "'Noto Sans Devanagari', 'Mukta', 'Inter', sans-serif",
        overflowX: 'hidden',
      }}
    >
      <style>{`
        @keyframes charterTicker {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .badapatra-tv-marquee {
          display: inline-flex;
          white-space: nowrap;
          animation: charterTicker 42s linear infinite;
        }
        .badapatra-tv-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* Top Broadcast Header */}
      <header
        style={{
          background: 'rgba(6, 19, 43, 0.88)',
          borderBottom: '3px solid #DC143C',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src={logoUrl}
            alt={palikaName}
            style={{ width: '50px', height: '50px', borderRadius: '50%', objectFit: 'contain', background: '#FFFFFF', padding: '3px' }}
            onError={(e: any) => {
              e.currentTarget.src = emblemUrl;
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11.5px', fontWeight: 800, background: '#DC143C', color: '#FFFFFF', padding: '2px 10px', borderRadius: '999px' }}>
                डिजिटल नागरिक वडापत्र • प्रस्तुति मोड
              </span>
              <span style={{ fontSize: '12px', color: '#93C5FD', fontWeight: 700 }}>
                {officeTitle} • आ.व. {activeFiscalYear || '२०८३/०८४'}
              </span>
            </div>
            <h1 style={{ margin: '2px 0 0', fontSize: '21px', fontWeight: 900, color: '#FFFFFF' }}>
              {palikaName} — सार्वजनिक सेवा प्रवाह तालिका
            </h1>
          </div>
        </div>

        {/* Controls & Live Clock */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '10px',
              padding: '6px 12px',
              textAlign: 'right',
            }}
          >
            <div style={{ fontSize: '11px', color: '#BFDBFE', fontWeight: 600 }}>वि.सं. {todayBs}</div>
            <div style={{ fontSize: '17px', fontWeight: 900, color: '#FDE047', fontVariantNumeric: 'tabular-nums' }}>
              {timeStr}
            </div>
          </div>

          <button
            type="button"
            onClick={() => playNationalAnthem(false)}
            style={{
              background: isAnthemPlaying ? '#DC2626' : '#D97706',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12.5px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            {isAnthemPlaying ? <Square size={13} fill="#FFFFFF" /> : <Music size={14} />}
            <span>{isAnthemPlaying ? 'रोक्नुहोस्' : 'राष्ट्रिय गान'}</span>
          </button>

          <button
            type="button"
            onClick={toggleAnthemSchedule}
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
              gap: '5px',
            }}
            title={nextAnthemLabel}
          >
            {audioEnabled ? <Volume2 size={14} color="#6EE7B7" /> : <VolumeX size={14} />}
            <span>०९:०५ अटो</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            style={{
              background: isPaused ? '#2563EB' : 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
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
            {isPaused ? <Play size={13} /> : <Pause size={13} />}
            <span>{isPaused ? 'सुरु' : 'रोक्नुहोस्'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            style={{
              background: 'rgba(255,255,255,0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '8px',
              padding: '8px 10px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
            title="Fullscreen (F11)"
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>

          <button
            type="button"
            onClick={() => navigate('/badapatra')}
            style={{
              background: '#FFFFFF',
              color: '#0F172A',
              border: 'none',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12.5px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <ArrowLeft size={14} />
            <span>सामान्य दृश्य</span>
          </button>
        </div>
      </header>

      {/* Scope Filter & Slide Progress Strip */}
      <div
        style={{
          padding: '10px 24px',
          background: 'rgba(255,255,255,0.06)',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'all' as const, label: 'सबै सेवाहरू' },
            { id: 'ward' as const, label: 'वडा कार्यालय सेवा' },
            { id: 'palika' as const, label: 'गाउँकार्यपालिका केन्द्र' },
            { id: 'free' as const, label: 'निःशुल्क सेवा मात्र' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: scope === tab.id ? '1px solid #FDE047' : '1px solid rgba(255,255,255,0.2)',
                background: scope === tab.id ? '#1D4ED8' : 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '12.5px',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12.5px', color: '#CBD5E1', fontWeight: 700 }}>
            स्लाइड {toNp(safeSlideIdx + 1)} / {toNp(totalSlides)} ({toNp(services.length)} सेवा)
          </span>
          <button
            type="button"
            onClick={() => {
              setProgressSec(0);
              setSlideIdx((s) => (s - 1 + totalSlides) % totalSlides);
            }}
            style={{ background: 'rgba(255,255,255,0.14)', border: 'none', borderRadius: '6px', padding: '5px 8px', color: '#FFFFFF', cursor: 'pointer' }}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => {
              setProgressSec(0);
              setSlideIdx((s) => (s + 1) % totalSlides);
            }}
            style={{ background: 'rgba(255,255,255,0.14)', border: 'none', borderRadius: '6px', padding: '5px 8px', color: '#FFFFFF', cursor: 'pointer' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Smooth Slide Timer Bar */}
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

      {/* National Anthem Fullscreen Stage (if playing at 09:05 AM or manual trigger) */}
      {(isAnthemPlaying || anthemAutoplayBlocked) && (
        <div
          style={{
            margin: '18px 24px 0',
            padding: '20px 26px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 50%, #1E3A8A 100%)',
            border: '2px solid #FDE047',
            boxShadow: '0 14px 36px rgba(0,0,0,0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#FDE047' }}>
                🇳🇵 नेपाली राष्ट्रिय गान प्रसारण ({nextAnthemLabel})
              </div>
              <div style={{ fontSize: '22px', fontWeight: 900, color: '#FFFFFF' }}>
                “सयौं थुँगा फूलका हामी, एउटै माला नेपाली...”
              </div>
            </div>
            <button
              type="button"
              onClick={() => (isAnthemPlaying ? stopNationalAnthem() : playNationalAnthem(false))}
              style={{
                background: '#FFFFFF',
                color: '#991B1B',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 16px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {isAnthemPlaying ? 'बन्द गर्नुहोस्' : 'अहिले बजाउनुहोस्'}
            </button>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.22)', borderRadius: '999px', overflow: 'hidden', marginBottom: '10px' }}>
            <div style={{ width: `${anthemProgress}%`, height: '100%', background: '#FDE047' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '4px 18px', fontSize: '14.5px', color: '#FEF3C7', fontWeight: 700 }}>
            {ANTHEM_LYRICS_LINES.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </div>
      )}

      {/* Main Presentation Cards Stage (3 Large TV Cards per Slide) */}
      <main style={{ flex: 1, padding: '20px 24px', display: 'flex', alignItems: 'stretch' }}>
        {isLoading ? (
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#BFDBFE' }}>
            नागरिक वडापत्र प्रस्तुति लोड हुँदैछ...
          </div>
        ) : visibleServices.length === 0 ? (
          <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', color: '#CBD5E1' }}>
            छनोट गरिएको वर्गमा सेवा फेला परेन।
          </div>
        ) : (
          <div
            style={{
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '18px',
            }}
          >
            {visibleServices.map((service, idx) => {
              const globalNo = safeSlideIdx * CARDS_PER_SLIDE + idx + 1;
              const docs = Array.isArray(service.requiredDocuments) ? service.requiredDocuments : [];
              return (
                <div
                  key={service.id}
                  style={{
                    background: '#FFFFFF',
                    color: '#0F172A',
                    borderRadius: '18px',
                    borderTop: `6px solid ${service.isWardLevel ? '#059669' : '#1D4ED8'}`,
                    padding: '20px 22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
                    boxShadow: '0 16px 38px rgba(0, 0, 0, 0.28)',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ background: '#0F2942', color: '#FFFFFF', padding: '3px 10px', borderRadius: '8px', fontSize: '13px', fontWeight: 800 }}>
                          सेवा #{toNp(globalNo)}
                        </span>
                        <span
                          style={{
                            background: service.isWardLevel ? '#ECFDF5' : '#EFF6FF',
                            color: service.isWardLevel ? '#065F46' : '#1E40AF',
                            border: `1px solid ${service.isWardLevel ? '#A7F3D0' : '#BFDBFE'}`,
                            padding: '3px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 800,
                          }}
                        >
                          {service.isWardLevel ? 'वडा कार्यालय' : 'गाउँकार्यपालिका'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => speakService(service)}
                        style={{
                          background: playingServiceId === service.id ? '#1D4ED8' : '#F1F5F9',
                          color: playingServiceId === service.id ? '#FFFFFF' : '#1E293B',
                          border: '1px solid #CBD5E1',
                          borderRadius: '8px',
                          padding: '6px 10px',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        {isVoiceLoading === service.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : playingServiceId === service.id ? (
                          <Square size={12} fill="#FFFFFF" />
                        ) : (
                          <Volume2 size={14} />
                        )}
                        <span>{playingServiceId === service.id ? 'रोक्नुहोस्' : 'सुन्नुहोस्'}</span>
                      </button>
                    </div>

                    <h2 style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 900, lineHeight: 1.38, color: '#0F172A' }}>
                      {service.name}
                    </h2>

                    {/* Fee & Time High-Visibility Boxes */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                      <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '10px 12px' }}>
                        <div style={{ fontSize: '11.5px', color: '#92400E', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={13} /> लाग्ने समय
                        </div>
                        <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                          {service.timeRequired}
                        </div>
                      </div>
                      <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '10px 12px' }}>
                        <div style={{ fontSize: '11.5px', color: '#065F46', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Coins size={13} /> सेवा दस्तुर
                        </div>
                        <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#0F172A', marginTop: '2px' }}>
                          {service.fee}
                        </div>
                      </div>
                    </div>

                    {/* Documents Checklist */}
                    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px 14px' }}>
                      <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#1E40AF', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CheckSquare size={15} /> आवश्यक कागजातहरू:
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13.5px', color: '#1E293B', lineHeight: 1.45 }}>
                        {docs.slice(0, 5).map((doc, dIdx) => (
                          <li key={dIdx}>{doc}</li>
                        ))}
                        {docs.length > 5 && (
                          <li style={{ color: '#475569', fontWeight: 700 }}>
                            + थप {toNp(docs.length - 5)} कागजात...
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Footer Metadata Strip */}
                  <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px', color: '#334155' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <UserCheck size={14} color="#1D4ED8" />
                      <span>जिम्मेवार: <strong style={{ color: '#0F172A' }}>{service.responsibleOfficial}</strong></span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <MapPin size={14} color="#059669" />
                        <span>कक्ष: <strong>{service.roomNo || service.department}</strong></span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#1E40AF', fontWeight: 800 }}>
                        <Building size={13} /> {service.department}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom Broadcast Ticker */}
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
        {palikaPhone && (
        <div
          style={{
            background: '#FDE047',
            color: '#7F1D1D',
            fontWeight: 900,
            fontSize: '13px',
            padding: '4px 16px',
            flexShrink: 0,
            zIndex: 2,
            marginLeft: '14px',
            borderRadius: '6px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <PhoneCall size={14} /> हेल्पलाइन: {toNp(palikaPhone)}
        </div>
        )}
        <div style={{ flex: 1, overflow: 'hidden', marginLeft: '14px' }}>
          <div className="badapatra-tv-marquee" style={{ fontSize: '14px', fontWeight: 700, gap: '48px' }}>
            <span>★ {palikaName} — पारदर्शी, छिटो र प्रविधिमैत्री सेवा हाम्रो प्रतिबद्धता ★</span>
            <span>★ कुल {toNp(services.length)} वटा नागरिक सेवाहरू डिजिटल वडापत्रमा उपलब्ध छन् ★</span>
            <span>★ दैनिक बिहान ०९:०५ बजे नेपाली राष्ट्रिय गान स्वतः प्रसारण हुन्छ ★</span>
            <span>★ निःशुल्क सेवा र सोही दिन सम्पन्न हुने सेवाहरूको पूर्ण विवरण स्क्रिनमा हेर्नुहोस् ★</span>
            <span>★ {palikaName} — पारदर्शी, छिटो र प्रविधिमैत्री सेवा हाम्रो प्रतिबद्धता ★</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default BadapatraTvPage;

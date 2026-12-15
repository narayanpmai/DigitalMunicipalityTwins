import { useState, useEffect, useRef, useMemo, useCallback } from 'react';

export const ANTHEM_LYRICS_LINES = [
  'सयौं थुँगा फूलका हामी, एउटै माला नेपाली',
  'सार्वभौम भई फैलिएका, मेची-महाकाली।',
  'प्रकृतिका कोटी-कोटी सम्पदाको आंचल',
  'वीरहरूका रगतले स्वतन्त्र र अटल।',
  'ज्ञानभूमि, शान्तिभूमि तराई, पहाड, हिमाल',
  'अखण्ड यो प्यारो हाम्रो मातृभूमि नेपाल।',
  'बहुल जाति, भाषा, धर्म, संस्कृति छन् विशाल',
  'अग्रगामी राष्ट्र हाम्रो, जय जय नेपाल।',
];

export const ANTHEM_SCHEDULE_HOUR = 9;
export const ANTHEM_SCHEDULE_MINUTE = 5;
export const ANTHEM_SCHEDULE_LABEL_NP = '०९:०५';

const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const toNp = (v: string | number) => String(v).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

export function useNationalAnthem0910(onBeforePlay?: () => void) {
  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => {
    try {
      const saved =
        localStorage.getItem('badapatra_anthem_0905_enabled') ??
        localStorage.getItem('badapatra_anthem_0910_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);
  const [isAnthemPlaying, setIsAnthemPlaying] = useState<boolean>(false);
  const [anthemAutoplayBlocked, setAnthemAutoplayBlocked] = useState<boolean>(false);
  const [anthemProgress, setAnthemProgress] = useState<number>(0);
  const [nowClock, setNowClock] = useState<Date>(() => new Date());

  const anthemAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastAnthemDateRef = useRef<string>('');
  const onBeforePlayRef = useRef(onBeforePlay);
  onBeforePlayRef.current = onBeforePlay;

  const toggleAnthemSchedule = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('badapatra_anthem_0905_enabled', String(next));
      } catch {}
      return next;
    });
  }, []);

  const stopNationalAnthem = useCallback(() => {
    if (anthemAudioRef.current) {
      anthemAudioRef.current.pause();
      anthemAudioRef.current.currentTime = 0;
      anthemAudioRef.current = null;
    }
    setIsAnthemPlaying(false);
    setAnthemProgress(0);
    setAnthemAutoplayBlocked(false);
  }, []);

  const playNationalAnthem = useCallback(
    async (fromAutoSchedule = false) => {
      if (anthemAudioRef.current && !fromAutoSchedule) {
        stopNationalAnthem();
        return;
      }
      onBeforePlayRef.current?.();
      stopNationalAnthem();

      try {
        const audio = new Audio('/national-anthem.ogg');
        audio.volume = 0.92;
        anthemAudioRef.current = audio;

        audio.ontimeupdate = () => {
          if (audio.duration && Number.isFinite(audio.duration)) {
            setAnthemProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
          }
        };
        audio.onended = () => {
          setIsAnthemPlaying(false);
          setAnthemProgress(0);
          anthemAudioRef.current = null;
        };
        audio.onerror = () => {
          setIsAnthemPlaying(false);
          setAnthemProgress(0);
          anthemAudioRef.current = null;
        };

        await audio.play();
        setAudioUnlocked(true);
        setAnthemAutoplayBlocked(false);
        setIsAnthemPlaying(true);
      } catch (err) {
        setIsAnthemPlaying(false);
        if (fromAutoSchedule) {
          setAnthemAutoplayBlocked(true);
        }
        console.warn('National Anthem play blocked or failed:', err);
      }
    },
    [stopNationalAnthem]
  );

  // Unlock browser AudioContext on first user gesture so 09:05 AM autoplays cleanly
  useEffect(() => {
    const unlock = () => {
      setAudioUnlocked(true);
      try {
        const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          setTimeout(() => ctx.close().catch(() => {}), 250);
        }
      } catch {}
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Exact 09:05 AM daily scheduler
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setNowClock(now);
      if (!audioEnabled) return;

      const hh = now.getHours();
      const mm = now.getMinutes();
      const ss = now.getSeconds();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      if (
        hh === ANTHEM_SCHEDULE_HOUR &&
        mm === ANTHEM_SCHEDULE_MINUTE &&
        ss < 50 &&
        lastAnthemDateRef.current !== todayKey
      ) {
        lastAnthemDateRef.current = todayKey;
        try {
          localStorage.setItem('badapatra_anthem_last_date', todayKey);
        } catch {}
        playNationalAnthem(true);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [audioEnabled, playNationalAnthem]);

  useEffect(() => {
    return () => {
      if (anthemAudioRef.current) {
        anthemAudioRef.current.pause();
        anthemAudioRef.current = null;
      }
    };
  }, []);

  const nextAnthemLabel = useMemo(() => {
    const h = nowClock.getHours();
    const m = nowClock.getMinutes();
    if (h < ANTHEM_SCHEDULE_HOUR || (h === ANTHEM_SCHEDULE_HOUR && m < ANTHEM_SCHEDULE_MINUTE)) {
      const diffMins = (ANTHEM_SCHEDULE_HOUR - h) * 60 + (ANTHEM_SCHEDULE_MINUTE - m);
      const hrs = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      return hrs > 0
        ? `आज बिहान ${ANTHEM_SCHEDULE_LABEL_NP} बजे (${toNp(hrs)} घण्टा ${toNp(mins)} मिनेट बाँकी)`
        : `आज बिहान ${ANTHEM_SCHEDULE_LABEL_NP} बजे (${toNp(mins)} मिनेट बाँकी)`;
    }
    if (h === ANTHEM_SCHEDULE_HOUR && m === ANTHEM_SCHEDULE_MINUTE) {
      return `अहिले ${ANTHEM_SCHEDULE_LABEL_NP} बज्यो — राष्ट्रिय गान समय!`;
    }
    return `दैनिक बिहान ${ANTHEM_SCHEDULE_LABEL_NP} बजे (भोलि पुनः बज्ने)`;
  }, [nowClock]);

  return {
    audioEnabled,
    audioUnlocked,
    isAnthemPlaying,
    anthemAutoplayBlocked,
    anthemProgress,
    nowClock,
    nextAnthemLabel,
    toggleAnthemSchedule,
    playNationalAnthem,
    stopNationalAnthem,
  };
}
